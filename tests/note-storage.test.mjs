import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {fork} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const doc=text=>({type:'doc',content:[{type:'paragraph',content:[{type:'text',text,marks:[{type:'textStyle',attrs:{color:'#4472c4'}}]}]}]});

test('旧说明只保留最后内容；恢复旧备份不恢复版本；重启不重复升级',async()=>{
 const dir=fs.mkdtempSync(path.join(tmpdir(),'workbench-current-notes-'));let child,base;
 const now=new Date().toISOString();
 const projects=[{id:'root',name:'父项目',description:'',parentId:null,archived:false},{id:'child',name:'子项目',description:'',parentId:'root',archived:false}];
 const legacy={schemaVersion:2,revision:7,projects,tasks:[],records:[],settings:{projectsLabel:'项目目录'},history:[{id:'log',at:now,label:'保存情况说明',detail:'父项目 · 已淘汰内容',projectId:'root',taskId:''}],notes:[{id:'old',projectId:'root',createdAt:now,content:doc('已淘汰内容')},{id:'child-note',projectId:'child',createdAt:now,content:doc('子项目保留内容')},{id:'last',projectId:'root',createdAt:now,content:doc('父项目当前内容')}]};
 const db=new DatabaseSync(path.join(dir,'workbench.sqlite'));db.exec('CREATE TABLE workspace(id INTEGER PRIMARY KEY,body TEXT NOT NULL)');db.prepare('INSERT INTO workspace VALUES(1,?)').run(JSON.stringify(legacy));db.close();
 const start=()=>new Promise((resolve,reject)=>{child=fork(path.join(root,'server.mjs'),[],{execArgv:[],env:{...process.env,PORT:'0',PROJECT_DATA_DIR:dir},windowsHide:true,stdio:['ignore','pipe','pipe','ipc']});child.once('error',reject);child.on('message',message=>{if(message.type==='ready'){base=`http://127.0.0.1:${message.port}`;resolve();}});});
 const stop=()=>new Promise(resolve=>{child.once('exit',resolve);child.send({type:'shutdown'});});
 const state=()=>fetch(base+'/api/state').then(r=>r.json());
 const mutate=async(action,payload)=>{const response=await fetch(base+'/api/mutate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:(await state()).revision,action,payload})});assert.equal(response.status,200);return response.json();};
 try{
  await start();const first=await state();assert.equal(first.revision,8);assert.deepEqual(first.projects,projects);assert.deepEqual(first.tasks,legacy.tasks);assert.deepEqual(first.settings,legacy.settings);assert.deepEqual(first.notes,legacy.notes.slice(1));assert.ok(!JSON.stringify(first).includes('已淘汰内容'));assert.deepEqual(first.history,[]);
  await stop();await start();assert.deepEqual(await state(),first);
  const saved=await mutate('note.save',{projectId:'root',content:doc('新当前内容')});assert.equal(saved.notes.length,2);assert.deepEqual(saved.history,first.history);assert.equal(saved.revision,first.revision+1);assert.equal(saved.notes.find(n=>n.projectId==='root').content.content[0].content[0].text,'新当前内容');assert.deepEqual(saved.notes.find(n=>n.projectId==='child'),legacy.notes[1]);
  const restored=await mutate('restore',{state:legacy});assert.deepEqual(restored.notes,legacy.notes.slice(1));assert.deepEqual(restored.history.map(h=>h.label),['恢复备份']);assert.ok(!JSON.stringify(restored).includes('已淘汰内容'));
  const exported=await fetch(base+'/api/backup').then(r=>r.json());assert.deepEqual(exported,restored);
  assert.equal(fs.existsSync(path.join(dir,'backups')),false);
  fs.mkdirSync(path.join(dir,'backups'));fs.writeFileSync(path.join(dir,'backups','旧备份.json'),JSON.stringify(legacy));
  const oldExport=await fetch(base+'/api/backup?name='+encodeURIComponent('旧备份.json')).then(r=>r.json());assert.deepEqual(oldExport.notes,legacy.notes.slice(1));assert.deepEqual(oldExport.history,[]);assert.ok(!JSON.stringify(oldExport).includes('已淘汰内容'));
  await stop();await start();assert.deepEqual(await state(),restored);
 }finally{if(child&&child.exitCode===null)await stop();fs.rmSync(dir,{recursive:true,force:true});}
});
