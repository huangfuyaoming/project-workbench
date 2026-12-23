import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { seedState, validateTask, validDate, statuses, upgradeState, projectReadOnly } from './src/model.js';
import {currentNoteState} from './src/note-data.js';
import { validateNote } from './server-validation.mjs';
import {projectBranchIds,removeProjectData} from './src/project-data.js';
import {listBackups,purgeProjectBackups} from './project-backups.mjs';
import {openStorage} from './data-location.mjs';
import {chooseDataDirectory} from './folder-picker.mjs';

const root=path.dirname(fileURLToPath(import.meta.url));
const defaultDirectory=process.env.PROJECT_DATA_DIR || path.join(root,'data');
const configFile=process.env.PROJECT_CONFIG_FILE || path.join(process.env.PROJECT_DATA_DIR||root,'data-location.json');
const storage=openStorage({defaultDirectory,configFile});
let {dataDir,db}=storage;
let port=Number(process.env.PORT||4318);
const desktopToken=process.env.PROJECT_DESKTOP_TOKEN||'';
db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY CHECK(id=1), body TEXT NOT NULL)');
if(!db.prepare('SELECT id FROM workspace WHERE id=1').get()){
 const initial=process.env.PROJECT_EMPTY_WORKSPACE==='1'?{schemaVersion:2,revision:0,projects:[],tasks:[],records:[],history:[],notes:[],settings:{projectsLabel:'我的项目'}}:upgradeState(seedState());
 db.prepare('INSERT INTO workspace VALUES(1,?)').run(JSON.stringify(initial));
}
const read=()=>JSON.parse(db.prepare('SELECT body FROM workspace WHERE id=1').get().body);
const originalState=read();
const migrated=currentNoteState(upgradeState(originalState));
if(JSON.stringify(migrated)!==JSON.stringify(originalState)){
 migrated.revision+=1;
 db.prepare('UPDATE workspace SET body=? WHERE id=1').run(JSON.stringify(migrated));
 db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
}
function checkText(v,max=10000){ if(typeof v!=='string'||v.length>max) throw Error('文本格式不正确或内容过长'); return v.trim(); }
function checkBackup(s){
  if(!s||![1,2].includes(s.schemaVersion)||!Array.isArray(s.projects)||!Array.isArray(s.tasks)||!Array.isArray(s.records)||!Array.isArray(s.history)) throw Error('不是有效的项目工作台备份文件');
  s=upgradeState(s);
  if(!Array.isArray(s.notes)||!s.settings||!checkText(s.settings.projectsLabel,50))throw Error('情况说明或目录设置无效');
  const ids=a=>{const result=new Set(); for(const x of a){if(!x||typeof x.id!=='string'||!x.id||result.has(x.id))throw Error('备份含有无效或重复编号'); result.add(x.id);}return result;};
  const ps=ids(s.projects),ts=ids(s.tasks);ids(s.records);ids(s.history);ids(s.notes);
  for(const p of s.projects){if(!checkText(p.name,100))throw Error('项目名称不能为空'); checkText(p.description||''); if(typeof p.archived!=='boolean')throw Error('项目归档状态无效');}
  for(const p of s.projects){if(p.parentId!==null){const parent=s.projects.find(x=>x.id===p.parentId);if(!parent||parent.id===p.id||parent.parentId!==null)throw Error('项目目录必须为两级，且子项目必须有有效父项目');}}
  for(const n of s.notes){if(!ps.has(n.projectId)||!Number.isFinite(Date.parse(n.createdAt)))throw Error('情况说明所属项目或时间无效');validateNote(n.content);}
  for(const t of s.tasks){validateTask(t);if(!ps.has(t.projectId)||typeof t.deleted!=='boolean')throw Error('任务所属项目或回收状态无效');}
  for(const r of s.records){if(!ts.has(r.taskId)||!validDate(r.date)||!Number.isInteger(r.progress)||r.progress<0||r.progress>100||!statuses.includes(r.status)||!Number.isFinite(Date.parse(r.createdAt)))throw Error('推进记录格式无效'); for(const k of ['done','blocker','next','owner'])checkText(r[k]); if(typeof r.synced!=='boolean'||!Number.isInteger(r.previousProgress)||r.previousProgress<0||r.previousProgress>100)throw Error('推进记录进度格式无效');}
  for(const h of s.history){for(const k of ['label','detail','projectId','taskId','at'])checkText(h[k]);if(!Number.isFinite(Date.parse(h.at)))throw Error('历史时间无效');}
  return currentNoteState(s);
}
function mutate(s,action,p={}){
  let label='',detail='',projectId=p.projectId||'',taskId=p.id||'';
  const findTask=id=>{const t=s.tasks.find(x=>x.id===id);if(!t)throw Error('找不到任务');return t;};
  const activeProject=id=>{const pr=s.projects.find(x=>x.id===id);if(!pr||projectReadOnly(s.projects,pr))throw Error('项目或父项目已归档，或项目不存在');return pr;};
  if(action==='project.save'){
    const name=checkText(p.name,100);if(!name)throw Error('请输入项目名称');
    const description=checkText(p.description||'');let old=s.projects.find(x=>x.id===p.id);
    if(p.id&&!old)throw Error('找不到项目');
    if(old){detail=old.name+' → '+name;Object.assign(old,{name,description});projectId=old.id;label='修改项目';}
    else{const parentId=p.parentId||null;if(parentId){const parent=activeProject(parentId);if(parent.parentId)throw Error('仅支持项目和子项目两级目录');}projectId=randomUUID();s.projects.push({id:projectId,name,description,parentId,archived:false,demo:false});label=parentId?'新建子项目':'新建项目';detail=name;}
  }else if(action==='settings.rename'){
    const name=checkText(p.name,50);if(!name)throw Error('目录名称不能为空');label='修改目录名称';detail=s.settings.projectsLabel+' → '+name;s.settings.projectsLabel=name;taskId='';
  }else if(action==='note.save'){
    activeProject(p.projectId);validateNote(p.content);const previous=s.notes.findLast(n=>n.projectId===p.projectId);
    if(previous&&JSON.stringify(previous.content)===JSON.stringify(p.content))return s;
    s.notes=s.notes.filter(note=>note.projectId!==p.projectId);
    s.notes.push({id:randomUUID(),projectId:p.projectId,content:p.content,createdAt:new Date().toISOString()});
    s.revision+=1;return s;
  }else if(action==='project.archive'){
    const pr=s.projects.find(x=>x.id===p.id);if(!pr)throw Error('找不到项目');pr.archived=!pr.archived;projectId=pr.id;label=pr.archived?'归档项目':'恢复项目';detail=pr.name;
  }else if(action==='project.delete'){
    if(!s.projects.some(pr=>pr.id===p.id))throw Error('找不到项目');
    const next=removeProjectData(s,[p.id]);next.revision+=1;return next;
  }else if(action==='task.save'){
    activeProject(p.projectId);validateTask(p);const old=s.tasks.find(x=>x.id===p.id);
    if(p.id&&!old)throw Error('找不到任务');if(old&&(old.deleted||old.projectId!==p.projectId))throw Error('任务已移入回收区或所属项目不一致');
    const fields={name:p.name.trim(),projectId:p.projectId,category:p.category.trim(),owner:p.owner.trim(),detail:p.detail.trim(),start:p.start,end:p.end,status:p.status,progress:p.progress};
    if(old){detail=`${old.name}；排期 ${old.start}～${old.end} → ${p.start}～${p.end}；进度 ${old.progress}% → ${p.progress}%；状态 ${old.status} → ${p.status}`;if(old.name!==fields.name||old.owner!==fields.owner||old.category!==fields.category||old.detail!==fields.detail)detail+='；字段变更 '+JSON.stringify({before:{name:old.name,owner:old.owner,category:old.category,detail:old.detail},after:{name:fields.name,owner:fields.owner,category:fields.category,detail:fields.detail}});Object.assign(old,fields);taskId=old.id;label='修改任务';}
    else{taskId=randomUUID();s.tasks.push({id:taskId,...fields,deleted:false});label='新建任务';detail=fields.name;}
  }else if(action==='task.trash'){
    const t=findTask(p.id);activeProject(t.projectId);t.deleted=!t.deleted;projectId=t.projectId;label=t.deleted?'移入回收区':'恢复任务';detail=t.name;
  }else if(action==='restore'){
    const next=checkBackup(p.state);s={...next,revision:s.revision};label='恢复备份';detail=`恢复 ${s.projects.length} 个项目、${s.tasks.length} 项任务、${s.notes.length} 份情况说明`;taskId='';projectId='';
  }else throw Error('不支持的操作');
  s.history.push({id:randomUUID(),at:new Date().toISOString(),label,detail,projectId,taskId});s.revision+=1;return s;
}
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
const json=(res,status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(obj));};
const server=http.createServer(async(req,res)=>{
  try{
    if(!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host))return json(res,403,{error:'仅允许本机访问'});
    const url=new URL(req.url,'http://127.0.0.1:'+port);
    if(desktopToken&&url.pathname.startsWith('/api/')&&req.headers.authorization!=='Bearer '+desktopToken)return json(res,403,{error:'无权访问此工作区'});
    if(url.pathname==='/api/state'&&req.method==='GET')return json(res,200,read());
    if(url.pathname==='/api/info'&&req.method==='GET')return json(res,200,{appRoot:root,dataDir,backups:listBackups(dataDir),automaticBackups:false,storageWarning:storage.warning,canChooseDirectory:process.platform==='win32'});
    if(url.pathname==='/api/backup'&&req.method==='GET'){
      const name=url.searchParams.get('name');if(name){if(path.basename(name)!==name||!name.endsWith('.json'))return json(res,400,{error:'无效备份名称'});return json(res,200,checkBackup(JSON.parse(fs.readFileSync(path.join(dataDir,'backups',name),'utf8'))));}
      return json(res,200,read());
    }
    if(['/api/mutate','/api/storage/choose'].includes(url.pathname)&&req.method==='POST'){
      const allowed=['http://127.0.0.1:'+port,'http://localhost:'+port,'http://127.0.0.1:5173'];
      if(req.headers.origin&&!allowed.includes(req.headers.origin))return json(res,403,{error:'请求来源无效'});
      if(!req.headers['content-type']?.startsWith('application/json'))return json(res,415,{error:'需要 JSON 数据'});
      let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>15*1024*1024)return json(res,413,{error:'备份文件超过 15MB 限制'});}
      if(url.pathname==='/api/storage/choose')return json(res,200,await chooseDataDirectory(dataDir));
      const input=JSON.parse(body),state=read();
      if(input.revision!==state.revision)return json(res,409,{error:'数据已被另一个页面更新。请刷新后重新操作，当前表单内容尚未保存。'});
      if(input.action==='storage.move'){
        storage.move(input.payload?.directory);({dataDir,db}=storage);
        return json(res,200,read());
      }
      const deletedIds=input.action==='project.delete'?projectBranchIds(state.projects,[input.payload?.id]):null;
      const updated=mutate(state,input.action,input.payload);
      if(deletedIds)purgeProjectBackups(dataDir,deletedIds);
      db.prepare('UPDATE workspace SET body=? WHERE id=1').run(JSON.stringify(updated));
      if(deletedIds)db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
      return json(res,200,updated);
    }
    if(url.pathname.startsWith('/api/'))return json(res,404,{error:'接口不存在'});
    if(req.method!=='GET'&&req.method!=='HEAD')return json(res,405,{error:'不支持此请求'});
    const dist=path.resolve(process.env.PROJECT_DIST_DIR||path.join(root,'dist'));let file=path.resolve(dist,'.'+decodeURIComponent(url.pathname));
    if(file!==dist&&!file.startsWith(dist+path.sep))return json(res,403,{error:'无效路径'});
    if(file===dist||!fs.existsSync(file)||fs.statSync(file).isDirectory())file=path.join(dist,'index.html');
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);
  }catch(e){json(res,400,{error:e.message||'操作失败，请重试'});}
});
server.listen(port,'127.0.0.1',()=>{port=server.address().port;console.log(`项目工作台 http://127.0.0.1:${port}\n数据目录 ${dataDir}`);process.send?.({type:'ready',port});});
server.on('error',e=>{console.error(e.message);process.exitCode=1;});
let stopping=false;
function shutdown(){if(stopping)return;stopping=true;server.close(()=>{db.close();process.exit(0);});server.closeIdleConnections?.();}
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,shutdown);
if(process.send){process.on('message',message=>{if(message?.type==='shutdown')shutdown();});process.on('disconnect',shutdown);}
