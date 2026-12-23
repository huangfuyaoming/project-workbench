import test from 'node:test';
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import fs from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
async function start(dataDir,empty){
 const token=empty?'desktop-test-token':'';
 const child=fork(path.join(root,'server.mjs'),[],{cwd:root,env:{...process.env,PORT:'0',PROJECT_DATA_DIR:dataDir,PROJECT_EMPTY_WORKSPACE:empty?'1':'',PROJECT_DESKTOP_TOKEN:token},stdio:['ignore','pipe','pipe','ipc'],windowsHide:true});
 const port=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('startup timed out')),10000);child.once('error',reject);child.once('message',m=>{clearTimeout(timer);resolve(m.port);});});
 const url=`http://127.0.0.1:${port}`,headers=token?{Authorization:'Bearer '+token}:{};
 return {child,url,headers,get:()=>fetch(url+'/api/state',{headers}).then(r=>r.json()),stop:()=>new Promise(resolve=>{child.once('exit',resolve);child.send({type:'shutdown'});})};
}
test('桌面发行版首次为空、重启保留新数据、独立端口与网页初始化互不影响',async()=>{
 const desktopDir=fs.mkdtempSync(path.join(tmpdir(),'workbench-desktop-server-'));
 const webDir=fs.mkdtempSync(path.join(tmpdir(),'workbench-web-server-'));
 let desktop=await start(desktopDir,true),web=await start(webDir,false);
 try{
  const blank=await desktop.get();assert.equal(blank.revision,0);for(const key of ['projects','tasks','notes','records','history'])assert.deepEqual(blank[key],[]);
  assert.equal((await fetch(desktop.url+'/api/state')).status,403);
  assert.notEqual(desktop.url,web.url);const webBefore=await web.get();assert.ok(webBefore.projects.length>0);
  const response=await fetch(desktop.url+'/api/mutate',{method:'POST',headers:{...desktop.headers,'Content-Type':'application/json'},body:JSON.stringify({revision:0,action:'project.save',payload:{name:'发行版新建项目'}})});assert.equal(response.status,200);
  const saved=await response.json();assert.equal(saved.projects.length,1);assert.equal(fs.existsSync(path.join(desktopDir,'backups')),false);
  await desktop.stop();desktop=await start(desktopDir,true);assert.deepEqual(await desktop.get(),saved);assert.deepEqual(await web.get(),webBefore);
  await desktop.stop();desktop=null;assert.equal((await web.get()).projects.length,webBefore.projects.length);
 }finally{if(desktop)await desktop.stop();await web.stop();}
});
