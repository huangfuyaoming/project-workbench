import fs from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {fork} from 'node:child_process';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const temporary=await fs.mkdtemp(path.join(tmpdir(),'workbench-manual-'));
const output=path.join(root,'docs','screenshots');
await fs.mkdir(output,{recursive:true});
const child=fork(path.join(root,'server.mjs'),[],{cwd:root,env:{...process.env,PORT:'0',PROJECT_DATA_DIR:path.join(temporary,'data'),PROJECT_CONFIG_FILE:path.join(temporary,'location.json'),PROJECT_EMPTY_WORKSPACE:'1'},stdio:['ignore','pipe','pipe','ipc'],windowsHide:true});
let serverLog='',browser;child.stdout.on('data',b=>serverLog+=b);child.stderr.on('data',b=>serverLog+=b);
const report={schemaVersion:1,generatedAt:new Date().toISOString(),data:'fresh synthetic demo only',screenshots:[],checks:[]};
try{
 const port=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Demo server timeout: '+serverLog)),15000);child.once('error',reject);child.once('message',m=>{clearTimeout(timer);resolve(m.port);});});
 const base=`http://127.0.0.1:${port}`;
 const get=()=>fetch(base+'/api/state').then(r=>r.json());
 async function mutate(action,payload){const state=await get();const response=await fetch(base+'/api/mutate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:state.revision,action,payload})});const result=await response.json();assert.equal(response.status,200,JSON.stringify(result));return result;}
 let state=await mutate('project.save',{name:'产品迭代 · 演示',description:'虚构示例：从需求梳理到版本交付'});const parent=state.projects.at(-1).id;
 state=await mutate('project.save',{name:'界面与交互',description:'演示子项目：页面与交互实现',parentId:parent});
 await mutate('project.save',{name:'个人学习计划',description:'虚构示例：阅读、实践与复盘'});
 const day=new Date().toISOString().slice(0,10),date=n=>new Date(Date.parse(day+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
 const rows=[['需求范围与验收','产品','演示负责人 A',-3,-1,'已完成',100],['原型与页面','前端','演示负责人 B',-1,5,'进行中',65],['接口与存储','后端','演示负责人 A',0,8,'进行中',40],['联调与体验检查','测试','演示负责人 C',4,11,'阻塞',20],['交付与复盘','文档','演示负责人 B',10,14,'未开始',0]];
 for(const [name,category,owner,start,end,status,progress] of rows)await mutate('task.save',{projectId:parent,name,category,owner,start:date(start),end:date(end),status,progress,detail:'本任务为用户手册虚构演示，不包含真实项目资料。'});
 const p=text=>({type:'paragraph',content:[{type:'text',text}]});
 const rich={type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'本周迭代情况说明',marks:[{type:'bold'}]}]},p('目标：完成主要页面和本机存储联调，逐项核对验收标准。'),{type:'paragraph',content:[{type:'text',text:'风险：联调样例仍需补齐；先完成可验证的基础流程。',marks:[{type:'textStyle',attrs:{color:'#b43b39'}}]}]},p('下表为演示检查清单：'),{type:'table',content:[['事项','当前结果','下一步'],['页面交互','基础流程可用','检查键盘操作'],['数据保存','本机保存正常','导出备份验证']].map((row,i)=>({type:'tableRow',content:row.map(text=>({type:i===0?'tableHeader':'tableCell',attrs:{colspan:1,rowspan:1,colwidth:null},content:[p(text)]}))}))},p('以上全部内容仅用于展示功能。') ]};
 await mutate('note.save',{projectId:parent,content:rich});
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:1600,height:1000},deviceScaleFactor:1,locale:'zh-CN',timezoneId:'Asia/Shanghai',reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);await page.getByRole('heading',{name:'产品迭代 · 演示',exact:true}).waitFor();await page.evaluate(()=>document.fonts.ready);
 async function shot(name,mask=[]){await page.screenshot({path:path.join(output,name),fullPage:true,animations:'disabled',mask,maskColor:'#dce5ef'});report.screenshots.push(name);}
 await page.getByRole('button',{name:'全部项目',exact:true}).click();await page.locator('.projects-table .tree-toggle').click();await shot('01-projects.png');
 await page.locator('.project-open').filter({hasText:'产品迭代 · 演示'}).click();
 await shot('02-tasks.png');
 await page.getByRole('button',{name:'新建任务',exact:true}).click();
 await page.getByLabel('任务名称',{exact:true}).fill('用户手册操作验证');
 await page.getByLabel('负责人',{exact:true}).fill('演示负责人 C');
 await page.getByLabel('问题详述 / 任务说明',{exact:true}).fill('演示通过表单创建任务并验证持久保存。');
 await shot('03-task-form.png');
 await page.getByRole('button',{name:'保存任务',exact:true}).click();await page.locator('dialog[open]').waitFor({state:'hidden'});assert.ok((await get()).tasks.some(t=>t.name==='用户手册操作验证'));report.checks.push('UI task creation persisted');
 const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'导出任务',exact:true}).click();const download=await downloadPromise;assert.match(download.suggestedFilename(),/\.csv$/i);report.checks.push('CSV export initiated');
 await page.getByRole('button',{name:'甘特图',exact:true}).click();await page.getByRole('button',{name:'周',exact:true}).click();
 const firstBar=page.locator('.gantt-bar').first(),before=(await get()).tasks[0].start;await firstBar.focus();await firstBar.press('ArrowRight');await page.waitForFunction(async old=>(await fetch('/api/state').then(r=>r.json())).tasks[0].start!==old,before);report.checks.push('Gantt keyboard reschedule persisted');await shot('04-gantt.png');
 await page.getByRole('button',{name:'情况说明',exact:true}).click();const editor=page.getByRole('textbox',{name:'情况说明编辑器'});await editor.waitFor();
 await editor.fill('演示自动保存验证');await page.waitForFunction(async()=>{const s=await fetch('/api/state').then(r=>r.json());return s.notes.some(n=>JSON.stringify(n.content).includes('演示自动保存验证'));});
 // Wait for the editor's save response, then unmount it before replacing demo data.
 await page.locator('.notes-heading [role="status"]').filter({hasText:/^已保存$/}).waitFor();report.checks.push('Note autosave persisted');
 await page.getByRole('button',{name:'排期任务表',exact:true}).click();await editor.waitFor({state:'hidden'});
 await mutate('note.save',{projectId:parent,content:rich});await page.reload();await page.getByRole('button',{name:'情况说明',exact:true}).click();await editor.waitFor();await page.getByText('本周迭代情况说明',{exact:true}).waitFor();await shot('05-notes.png');
 await page.getByRole('button',{name:'历史记录',exact:true}).click();await shot('06-history.png');
 const current=await get();await mutate('task.trash',{id:current.tasks.find(t=>t.name==='用户手册操作验证').id});await page.reload();await page.getByRole('button',{name:'记录与备份',exact:true}).click();await page.getByRole('button',{name:'更改数据目录',exact:true}).waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('.data-directory')?.textContent.includes('正在读取'));
 await shot('07-backups.png',[page.locator('.data-directory p')]);
 await page.getByRole('button',{name:'更改数据目录',exact:true}).click();await page.getByLabel('新数据目录',{exact:true}).fill('D:\\项目工作台数据');await shot('08-data-directory.png',[page.locator('.directory-current'),page.locator('.data-directory p')]);await page.getByRole('button',{name:'取消',exact:true}).click();
 await page.getByRole('button',{name:'界面风格',exact:true}).click();await shot('09-themes.png');
 const snapshot=JSON.stringify(await get());await page.getByRole('button',{name:'使用原版清爽风格',exact:true}).click();await page.getByRole('button',{name:'关闭风格设置',exact:true}).click();
 await page.locator('.tree-name').filter({hasText:'产品迭代 · 演示'}).first().click();await page.getByRole('button',{name:'排期任务表',exact:true}).waitFor();await shot('10-classic.png');assert.equal(JSON.stringify(await get()),snapshot);report.checks.push('Theme switch leaves business data unchanged');
 await page.getByRole('button',{name:'情况说明',exact:true}).click();await editor.waitFor();await page.getByRole('button',{name:'界面风格',exact:true}).click();await page.getByRole('button',{name:'使用战锤 40K风格',exact:true}).click();await page.getByRole('button',{name:'关闭风格设置',exact:true}).click();await shot('11-warhammer.png');
 await page.reload();await page.locator('.task-table').waitFor();assert.equal(await page.locator('html').getAttribute('data-theme'),'warhammer');report.checks.push('Appearance persists across reload');
 // Keep the selection and work area identical across each set of three previews.
 const themes=[['classic','原版清爽'],['phantom','P5 红黑'],['warhammer','战锤 40K']];
 const views=[['tasks','排期任务表','.task-table'],['gantt','甘特图','.gantt-bar'],['notes','情况说明','.note-content .tiptap']];
 for(const [view,label,selector] of views){
  await page.getByRole('button',{name:label,exact:true}).click();
  await page.locator(selector).first().waitFor();
  if(view==='tasks')await page.locator('.task-table tbody tr').first().click();
  if(view==='gantt')await page.getByRole('button',{name:'周',exact:true}).click();
  if(view==='notes')await page.locator('.notes-heading [role="status"]').filter({hasText:/^已保存$/}).waitFor();
  const baseline=JSON.stringify(await get());
  for(const [id,name] of themes){
   await page.getByRole('button',{name:'界面风格',exact:true}).click();
   await page.getByRole('button',{name:'使用'+name+'风格',exact:true}).click();
   await page.getByRole('button',{name:'关闭风格设置',exact:true}).click();
   await page.mouse.move(0,0);
   assert.equal(await page.locator('html').getAttribute('data-theme'),id);
   await page.evaluate(async()=>{
    await document.fonts.ready;
    const assets=[...performance.getEntriesByType('resource')].filter(e=>/\.png$/.test(e.name));
    await Promise.all(assets.map(e=>{const image=new Image();image.src=e.name;return image.decode();}));
   });
   await shot(view+'-'+id+'.png');
  }
  assert.equal(JSON.stringify(await get()),baseline);
 }
 report.checks.push('Three themes compared on tasks, Gantt and notes with unchanged data');
 assert.deepEqual(errors,[]);report.checks.push('No browser page errors');report.result='passed';
 await fs.writeFile(path.join(output,'capture-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{
 await browser?.close();
 if(child.exitCode===null){await new Promise(resolve=>{const timer=setTimeout(()=>{child.kill();resolve();},5000);child.once('exit',()=>{clearTimeout(timer);resolve();});if(child.connected)child.send({type:'shutdown'});else child.kill();});}
 // Only remove this run's newly created temporary directory.
 await fs.rm(temporary,{recursive:true,force:true});
}
