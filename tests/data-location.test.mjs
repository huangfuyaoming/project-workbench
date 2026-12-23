import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {fork} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {openStorage} from '../data-location.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const doc={type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'迁移后保留的当前说明',marks:[{type:'textStyle',attrs:{color:'#4472c4'}}]}]}]};

test('数据目录迁移保留全部内容，失败不覆盖，重启使用新位置且继续保存',async()=>{
 const fixture=fs.mkdtempSync(path.join(tmpdir(),'workbench-location-'));
 const original=path.join(fixture,'原目录'),target=path.join(fixture,'新目录 空间'),configFile=path.join(fixture,'control','location.json');
 let child,base;
 const start=()=>new Promise((resolve,reject)=>{
  child=fork(path.join(root,'server.mjs'),[],{execArgv:[],windowsHide:true,stdio:['ignore','pipe','pipe','ipc'],env:{...process.env,PORT:'0',PROJECT_DATA_DIR:original,PROJECT_CONFIG_FILE:configFile,PROJECT_EMPTY_WORKSPACE:'1'}});
  child.once('error',reject);child.once('exit',code=>{if(code)reject(Error('server exit '+code));});child.on('message',message=>{if(message.type==='ready'){base=`http://127.0.0.1:${message.port}`;resolve();}});
 });
 const stop=()=>new Promise(resolve=>{child.once('exit',resolve);child.send({type:'shutdown'});});
 const state=()=>fetch(base+'/api/state').then(r=>r.json());
 const info=()=>fetch(base+'/api/info').then(r=>r.json());
 const mutate=async(action,payload,expected=200,extra={})=>{const response=await fetch(base+'/api/mutate',{method:'POST',headers:{'Content-Type':'application/json',...extra},body:JSON.stringify({revision:(await state()).revision,action,payload})});assert.equal(response.status,expected,await response.clone().text());return response.json();};
 try{
  await start();let current=await mutate('project.save',{name:'父项目',description:'迁移验证'});const projectId=current.projects[0].id;
  current=await mutate('project.save',{name:'子项目',description:'',parentId:projectId});
  await mutate('note.save',{projectId,content:doc});
  await mutate('task.save',{projectId,name:'延期任务',category:'前端',owner:'张三',detail:'排期持久化',start:'2026-09-16',end:'2026-09-20',progress:35,status:'延期'});
  const before=await state();
  fs.mkdirSync(path.join(original,'backups','原有子目录'),{recursive:true});
  const oldBackup=Buffer.from(JSON.stringify(before));fs.writeFileSync(path.join(original,'backups','已有备份.json'),oldBackup);fs.writeFileSync(path.join(original,'backups','原有子目录','说明.txt'),'已有文件');fs.writeFileSync(path.join(original,'其他文件.txt'),'不属于数据库，不移动');
  assert.match((await mutate('storage.move',{directory:'relative-path'},400)).error,/完整/);
  assert.match((await mutate('storage.move',{directory:original},400)).error,/相同/);
  assert.match((await mutate('storage.move',{directory:path.join(original,'子文件夹')},400)).error,/上级或下级/);
  fs.mkdirSync(target);fs.writeFileSync(path.join(target,'workbench.sqlite'),'原有内容');
  assert.match((await mutate('storage.move',{directory:target},400)).error,/空文件夹/);assert.equal(fs.readFileSync(path.join(target,'workbench.sqlite'),'utf8'),'原有内容');fs.unlinkSync(path.join(target,'workbench.sqlite'));
  const blocked=await mutate('storage.move',{directory:target},403,{Origin:'https://other.example'});assert.match(blocked.error,/来源/);
  const choose=await fetch(base+'/api/storage/choose',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://other.example'},body:'{}'});assert.equal(choose.status,403);
  // Simulate an unwritable location pointer: the verified destination must be rolled back.
  fs.mkdirSync(configFile);
  assert.match((await mutate('storage.move',{directory:target},400)).error,/原记录仍保留/);
  assert.equal((await info()).dataDir,original);assert.deepEqual(await state(),before);assert.deepEqual(fs.readdirSync(target),[]);assert.ok(fs.existsSync(path.join(original,'workbench.sqlite')));fs.rmdirSync(configFile);
  assert.deepEqual(await mutate('storage.move',{directory:target}),before);
  assert.equal((await info()).dataDir,target);assert.equal((await info()).storageWarning,'');assert.equal((await info()).automaticBackups,false);
  assert.equal(fs.existsSync(path.join(original,'workbench.sqlite')),false);assert.equal(fs.existsSync(path.join(original,'backups')),false);assert.equal(fs.readFileSync(path.join(original,'其他文件.txt'),'utf8'),'不属于数据库，不移动');
  assert.ok(fs.readFileSync(path.join(target,'backups','已有备份.json')).equals(oldBackup));assert.equal(fs.readFileSync(path.join(target,'backups','原有子目录','说明.txt'),'utf8'),'已有文件');
  assert.equal(JSON.parse(fs.readFileSync(configFile,'utf8')).dataDir,target);
  await stop();await start();assert.deepEqual(await state(),before);assert.equal((await info()).dataDir,target);
  const saved=await mutate('note.save',{projectId,content:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'切换目录之后的新内容'}]}]}});
  assert.equal(saved.notes.length,1);assert.deepEqual(saved.tasks,before.tasks);assert.equal(fs.existsSync(path.join(original,'workbench.sqlite')),false);
  const nextTarget=path.join(fixture,'再次迁移');assert.deepEqual(await mutate('storage.move',{directory:nextTarget}),saved);
  await stop();await start();assert.equal((await info()).dataDir,nextTarget);assert.deepEqual(await state(),saved);assert.deepEqual((await info()).backups,['已有备份.json']);
  await stop();fs.renameSync(path.join(nextTarget,'workbench.sqlite'),path.join(nextTarget,'missing.sqlite'));
  assert.throws(()=>openStorage({defaultDirectory:original,configFile}),/无法读取/);assert.equal(fs.existsSync(path.join(original,'workbench.sqlite')),false);
 }finally{
  if(child&&child.exitCode===null)await stop();
  const resolved=fs.realpathSync(fixture);assert.ok(resolved.startsWith(fs.realpathSync(tmpdir())+path.sep));assert.ok(path.basename(resolved).startsWith('workbench-location-'));fs.rmSync(resolved,{recursive:true,force:true});
 }
});
