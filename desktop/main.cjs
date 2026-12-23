const {app,BrowserWindow,protocol,session,ipcMain,dialog,Menu,screen}=require('electron');
const {fork}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const {randomBytes,randomUUID}=require('node:crypto');

protocol.registerSchemesAsPrivileged([{scheme:'workbench',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true}}]);
app.setName('项目工作台');
app.setAppUserModelId('cn.local.projectworkbench');
const profile=process.env.WORKBENCH_PROFILE_DIR?path.resolve(process.env.WORKBENCH_PROFILE_DIR):path.join(app.getPath('appData'),'ProjectWorkbench');
fs.mkdirSync(path.join(profile,'browser'),{recursive:true});
app.setPath('userData',profile);app.setPath('sessionData',path.join(profile,'browser'));
const ownsLock=app.requestSingleInstanceLock();
let window=null,backend=null,backendUrl='',ready=false,closing=false,closeRequest=null,stoppingBackend=false;
let backupExport=null,lastBackupDirectory='';
const token=randomBytes(32).toString('hex');
const logFile=path.join(profile,'desktop.log');
if(fs.existsSync(logFile)&&fs.statSync(logFile).size>1024*1024)fs.truncateSync(logFile,0);
const log=text=>fs.appendFileSync(logFile,new Date().toISOString()+' '+String(text)+'\n');
const contentTypes={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
const csp="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-src 'none'";

function startBackend(){return new Promise((resolve,reject)=>{
 const runtime=app.isPackaged?path.join(process.resourcesPath,'runtime','node.exe'):path.join(__dirname,'..','runtime','node.exe');
 const server=path.join(__dirname,'backend','server.mjs');
 backend=fork(server,[],{execPath:runtime,execArgv:[],cwd:profile,windowsHide:true,stdio:['ignore','pipe','pipe','ipc'],env:{...process.env,PORT:'0',PROJECT_DATA_DIR:path.join(profile,'data'),PROJECT_CONFIG_FILE:path.join(profile,'data-location.json'),PROJECT_EMPTY_WORKSPACE:'1',PROJECT_DESKTOP_TOKEN:token}});
 const timer=setTimeout(()=>reject(Error('本机数据服务启动超时')),15000);
 backend.stdout.on('data',b=>log(b.toString().trim()));backend.stderr.on('data',b=>log(b.toString().trim()));
 backend.once('error',e=>{clearTimeout(timer);reject(e);});
 backend.on('message',message=>{if(message?.type==='ready'&&Number.isInteger(message.port)){clearTimeout(timer);backendUrl=`http://127.0.0.1:${message.port}`;resolve();}});
 backend.once('exit',(code,signal)=>{clearTimeout(timer);if(!stoppingBackend){ready=false;log(`数据服务退出 ${code} ${signal}`);if(window&&!window.isDestroyed())dialog.showErrorBox('数据服务已停止','请重新打开项目工作台。已保存的记录保留在本机。');reject(Error('本机数据服务启动失败'));}});
 });}
async function stopBackend(){
 if(stoppingBackend)return;stoppingBackend=true;
 if(!backend||backend.exitCode!==null)return;
 await new Promise(resolve=>{const timer=setTimeout(()=>{backend.kill();resolve();},5000);backend.once('exit',()=>{clearTimeout(timer);resolve();});if(backend.connected)backend.send({type:'shutdown'});else{backend.kill();clearTimeout(timer);resolve();}});
}
async function handleRequest(request){
 try{
  const url=new URL(request.url);if(url.host!=='app')return new Response('Not found',{status:404});
  if(url.pathname.startsWith('/api/')){
   const headers={Authorization:`Bearer ${token}`};if(request.headers.has('content-type'))headers['Content-Type']=request.headers.get('content-type');
   const response=await fetch(backendUrl+url.pathname+url.search,{method:request.method,headers,...(['GET','HEAD'].includes(request.method)?{}:{body:Buffer.from(await request.arrayBuffer())})});
   return new Response(await response.arrayBuffer(),{status:response.status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
  }
  if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});
  const webRoot=path.join(__dirname,'web'),relative=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname),file=path.resolve(webRoot,'.'+relative);
  if(!file.startsWith(webRoot+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return new Response('Not found',{status:404});
  return new Response(request.method==='HEAD'?null:fs.readFileSync(file),{headers:{'Content-Type':contentTypes[path.extname(file)]||'application/octet-stream','Content-Security-Policy':csp,'X-Content-Type-Options':'nosniff'}});
 }catch(e){log(e.message);return new Response(JSON.stringify({error:'无法连接本机数据服务，请重新打开软件'}),{status:503,headers:{'Content-Type':'application/json'}});}
}
function requestClose(){
 if(closing)return;if(closeRequest)return;
 if(!ready){closing=true;window?.destroy();return;}
 const id=randomUUID();
 const timer=setTimeout(async()=>{if(!closeRequest||closeRequest.id!==id)return;closeRequest=null;const result=await dialog.showMessageBox(window,{type:'warning',title:'正在保存',message:'保存尚未完成，请稍后再关闭。',buttons:['继续使用'],defaultId:0});},20000);
 closeRequest={id,timer};window.webContents.send('workbench:before-close',id);
}
ipcMain.on('workbench:request-close',event=>{
 if(event.sender!==window?.webContents||event.senderFrame!==window.webContents.mainFrame||closing)return;
 window.close();
});
let folderSelection=null;
ipcMain.handle('workbench:choose-data-directory',event=>{
 if(event.sender!==window?.webContents||event.senderFrame!==window.webContents.mainFrame||closing||!ready)return {error:'当前窗口无法选择数据目录。'};
 if(folderSelection)return {error:'请先完成当前文件夹选择。'};
 folderSelection=(async()=>{
  try{
   const info=await fetch(backendUrl+'/api/info',{headers:{Authorization:`Bearer ${token}`}}).then(response=>response.json());
   const result=await dialog.showOpenDialog(window,{title:'选择新的数据目录（空文件夹）',defaultPath:info.dataDir,properties:['openDirectory','createDirectory']});
   return result.canceled||!result.filePaths.length?{canceled:true}:{canceled:false,directory:result.filePaths[0]};
  }catch(error){log('数据目录选择失败：'+error.message);return {error:'无法选择文件夹，请重试或输入完整路径。'};}
 })().finally(()=>{folderSelection=null;});
 return folderSelection;
});
ipcMain.handle('workbench:export-backup',(event,{name,sourceName=null}={})=>{
 if(event.sender!==window?.webContents||event.senderFrame!==window.webContents.mainFrame||closing||!ready)return {error:'当前窗口无法导出备份。'};
 const validName=value=>typeof value==='string'&&value.length<=160&&path.basename(value)===value&&value.toLowerCase().endsWith('.json');
 if(!validName(name)||(sourceName!==null&&!validName(sourceName)))return {error:'备份文件名无效。'};
 if(backupExport)return {error:'请先完成当前备份导出。'};
 backupExport=(async()=>{
  let temporary='';
  try{
   const result=await dialog.showSaveDialog(window,{title:'选择备份保存位置',defaultPath:path.join(lastBackupDirectory||app.getPath('documents'),name),filters:[{name:'项目工作台备份',extensions:['json']}],properties:['showOverwriteConfirmation','createDirectory']});
   if(result.canceled||!result.filePath)return {canceled:true};
   const filePath=result.filePath.toLowerCase().endsWith('.json')?result.filePath:result.filePath+'.json';
   const response=await fetch(backendUrl+'/api/backup'+(sourceName?'?name='+encodeURIComponent(sourceName):''),{headers:{Authorization:`Bearer ${token}`}});
   if(!response.ok)throw Error('无法读取工作区内容，请重试。');
   const content=await response.json();
   temporary=path.join(path.dirname(filePath),'.'+path.basename(filePath)+'.'+randomUUID()+'.tmp');
   await fs.promises.writeFile(temporary,JSON.stringify(content,null,2),{encoding:'utf8',flag:'wx'});
   await fs.promises.rename(temporary,filePath);temporary='';lastBackupDirectory=path.dirname(filePath);
   return {canceled:false,filePath};
  }catch(error){log('备份导出失败：'+error.message);return {error:'备份未保存。请检查所选位置是否可写、磁盘空间是否充足，然后重试。'};}
  finally{if(temporary)await fs.promises.unlink(temporary).catch(()=>{});}
 })().finally(()=>{backupExport=null;});
 return backupExport;
});
ipcMain.on('workbench:close-result',async(event,result)=>{
 if(event.sender!==window?.webContents||event.senderFrame!==window.webContents.mainFrame||!closeRequest||result?.id!==closeRequest.id)return;
 clearTimeout(closeRequest.timer);closeRequest=null;
 if(!result.ok)return;
 closing=true;if(backupExport)await backupExport;await stopBackend();if(window&&!window.isDestroyed())window.destroy();app.quit();
});

if(!ownsLock){app.quit();}
else{
 app.on('second-instance',()=>{if(window&&process.env.WORKBENCH_TEST_HIDDEN!=='1'){if(window.isMinimized())window.restore();window.show();window.focus();}});
 app.whenReady().then(async()=>{
  await startBackend();
  protocol.handle('workbench',handleRequest);
  session.defaultSession.setPermissionRequestHandler((_contents,_permission,callback)=>callback(false));
  session.defaultSession.setPermissionCheckHandler(()=>false);
  session.defaultSession.webRequest.onBeforeRequest((details,callback)=>callback({cancel:!['workbench:','blob:','data:','devtools:'].includes(new URL(details.url).protocol)}));
  session.defaultSession.on('will-download',(_event,item)=>{const ext=path.extname(item.getFilename()).slice(1);item.setSaveDialogOptions({title:'保存导出文件',defaultPath:path.join(app.getPath('documents'),item.getFilename()),filters:[{name:ext==='csv'?'任务表':'项目工作台备份',extensions:[ext||'json']}]});});
  Menu.setApplicationMenu(null);
  const area=screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;
  const unit=Math.max(1,Math.floor(Math.min(90,area.width*.9/16,area.height*.9/9)));
  const width=unit*16,height=unit*9;
  window=new BrowserWindow({title:'项目工作台',frame:false,width,height,x:area.x+Math.round((area.width-width)/2),y:area.y+Math.round((area.height-height)/2),minWidth:Math.min(960,width),minHeight:Math.min(540,height),show:false,backgroundColor:'#ffffff',icon:path.join(__dirname,'assets','icon.png'),autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,spellcheck:false,backgroundThrottling:false,offscreen:process.env.WORKBENCH_TEST_HIDDEN==='1'}});
  window.setAspectRatio(16/9);
  window.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  window.webContents.on('will-navigate',(event,url)=>{if(!url.startsWith('workbench://app/'))event.preventDefault();});
  window.on('close',event=>{if(!closing){event.preventDefault();requestClose();}});
  window.on('closed',()=>{window=null;});
  await window.loadURL('workbench://app/');
  // Apply bounds after the frameless view is ready so Windows DPI/frame adjustments
  // cannot offset the requested initial size and center.
  window.setBounds({width,height});
  const actual=window.getBounds();
  window.setPosition(area.x+Math.round((area.width-actual.width)/2),area.y+Math.round((area.height-actual.height)/2));
  ready=true;
  if(process.env.WORKBENCH_TEST_HIDDEN!=='1')window.show();
 }).catch(async e=>{log(e.stack||e.message);dialog.showErrorBox('项目工作台启动失败',e.message+'\n请重新打开软件。');closing=true;await stopBackend();app.quit();});
 app.on('before-quit',event=>{if(window&&!closing){event.preventDefault();requestClose();}});
 app.on('window-all-closed',async()=>{closing=true;await stopBackend();app.quit();});
}
