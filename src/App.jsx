import React,{Suspense,lazy,useCallback,useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Button,Icon,Modal} from './ui.jsx';
import {TaskForm,TaskTable,ProjectForm} from './TaskViews.jsx';
import Gantt from './Gantt.jsx';
import ProjectTree from './ProjectTree.jsx';
import DesktopWindow from './DesktopWindow.jsx';
import ChoiceInput from './ChoiceInput.jsx';
import ThemeSettings,{ThemeButton} from './themes/ThemeSettings.jsx';
import {animatePageEntry,initializeAppearance} from './themes/store.js';
import {Backups,History,Projects} from './Records.jsx';
import {projectReadOnly} from './model.js';
import './styles.css';
import './revision1.css';
import './revision2.css';
import './revision3.css';
import './phantom-theme.css';
import './themes/theme-ui.css';
import './themes/custom-theme.css';
import './themes/warhammer-theme.css';
const Notes=lazy(()=>import('./Notes.jsx'));
function clearRemovedDrafts(projects){
 const ids=new Set(projects.map(p=>p.id));
 try{for(const key of Object.keys(localStorage)){if(key.startsWith('workbench-note-draft-')&&!ids.has(key.slice('workbench-note-draft-'.length)))localStorage.removeItem(key);}}catch{}
}

function App(){
 const [state,setState]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[toast,setToast]=useState('');
 const [projectId,setProjectId]=useState('demo-meeting'),[view,setView]=useState('tasks'),[selected,setSelected]=useState('task-4');
 const [taskModal,setTaskModal]=useState(null),[projectModal,setProjectModal]=useState(null),[confirm,setConfirm]=useState(null);
 const [expanded,setExpanded]=useState(()=>{try{return JSON.parse(localStorage.getItem('workbench-tree-expanded'))||{};}catch{return {};}});
 const stateRef=useRef(null),queue=useRef(Promise.resolve()),timer=useRef(null),noteFlush=useRef(null);
 const contentRef=useRef(null),ready=!!state;
 useEffect(()=>{
  if(!ready)return;
  const animation=animatePageEntry(contentRef.current);
  return()=>animation?.cancel();
 },[projectId,view,ready]);
 const registerSave=useCallback(fn=>{noteFlush.current=fn;},[]);
 useEffect(()=>{
  if(!window.desktopWorkbench)return;
  return window.desktopWorkbench.onCloseRequested(async requestId=>{
   try{
    if(noteFlush.current&&!await noteFlush.current()){window.desktopWorkbench.respondToClose(requestId,false);return;}
    await queue.current;
    if(document.querySelector('dialog[open] form')&&!window.confirm('还有打开的编辑窗口，未提交的表单内容将不会保存。确定退出？')){window.desktopWorkbench.respondToClose(requestId,false);return;}
    window.desktopWorkbench.respondToClose(requestId,true);
   }catch{window.desktopWorkbench.respondToClose(requestId,false);}
  });
 },[]);
 function expand(id,value){setExpanded(old=>{const next={...old,[id]:value??!old[id]};try{localStorage.setItem('workbench-tree-expanded',JSON.stringify(next));}catch{}return next;});}
 useEffect(()=>{
  fetch('/api/state').then(async r=>{if(!r.ok)throw Error('无法读取本机数据');return r.json();}).then(s=>{clearRemovedDrafts(s.projects);stateRef.current=s;setState(s);setProjectId(s.projects.find(p=>!projectReadOnly(s.projects,p))?.id||'all');}).catch(e=>setError(e.message));
  return()=>clearTimeout(timer.current);
 },[]);
 function save(action,payload){
  const work=async()=>{
   setBusy(true);setError('');
   try{
    const r=await fetch('/api/mutate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:stateRef.current.revision,action,payload})});
    const next=await r.json();if(!r.ok)throw Error(next.error||'保存失败');
    stateRef.current=next;setState(next);
    if(action!=='note.save'){setToast(action==='project.delete'?'项目及全部内容已永久删除':'已保存');clearTimeout(timer.current);timer.current=setTimeout(()=>setToast(''),2500);}
    if(action==='project.delete'||action==='restore'){
     clearRemovedDrafts(next.projects);
     setExpanded(old=>{const ids=new Set(next.projects.map(p=>p.id));const pruned=Object.fromEntries(Object.entries(old).filter(([id])=>ids.has(id)));try{localStorage.setItem('workbench-tree-expanded',JSON.stringify(pruned));}catch{}return pruned;});
    }
    if(action==='project.delete'){setProjectId('all');setView('tasks');setSelected('');}
    if(action==='project.save'&&!payload.id){const added=next.projects.at(-1);setProjectId(added.id);setView('tasks');setSelected('');if(added.parentId)expand(added.parentId,true);}
    if(action==='task.save'&&!payload.id)setSelected(next.tasks.at(-1).id);
    if(action==='restore'){setProjectId(next.projects.find(p=>!projectReadOnly(next.projects,p))?.id||'all');setView('tasks');setSelected('');}
    return true;
   }catch(e){setError(e.message==='Failed to fetch'?'无法连接本机服务，输入尚未保存。请重新启动网页端后重试。':e.message);return false;}
   finally{setBusy(false);}
  };
  const next=queue.current.then(work,work);queue.current=next;return next;
 }
 const ask=(title,body,action,options={})=>setConfirm({title,body,action,...options});
 async function navigate(action){if(noteFlush.current&&!await noteFlush.current())return false;action();return true;}
 function openProject(id){return navigate(()=>{setProjectId(id);setView('tasks');setSelected(stateRef.current.tasks.find(t=>t.projectId===id&&!t.deleted)?.id||'');});}
 function newProject(parentId=null){navigate(()=>setProjectModal({parentId}));}
 if(!state)return <div className="loading"><Icon name="grid" size={36}/><h2>项目工作台</h2><p>{error||'正在读取本机项目…'}</p>{error&&<Button onClick={()=>location.reload()}>重试</Button>}</div>;
 const project=state.projects.find(p=>p.id===projectId),parent=state.projects.find(p=>p.id===project?.parentId),all=projectId==='all',backup=projectId==='backups';
 const tasks=state.tasks.filter(t=>t.projectId===projectId&&!t.deleted),readOnly=projectReadOnly(state.projects,project);
 const title=all?'全部项目':backup?'记录与备份':project?.name||'选择一个项目';
 const tabs=[['tasks','排期任务表'],['gantt','甘特图'],['notes','情况说明'],['history','历史记录']];
 const label=state.settings?.projectsLabel||'我的项目';
 const ordered=state.projects.filter(p=>!p.parentId).flatMap(p=>[p,...state.projects.filter(c=>c.parentId===p.id)]);
 return <div className="app-shell">
  <aside className="sidebar"><div className="brand"><Icon name="grid" size={29}/><span>项目工作台</span></div><button className={`nav-item ${all?'active':''}`} onClick={()=>openProject('all')}><Icon name="grid"/>全部项目</button>
   <ProjectTree projects={state.projects} selected={projectId} onSelect={openProject} onNew={newProject} onSave={save} busy={busy} label={label} expanded={expanded} onToggle={expand}/>
   <button className="nav-item" onClick={()=>newProject()}><Icon name="plus"/>新建项目</button>
   <div className="sidebar-bottom"><button className={`nav-item ${backup?'active':''}`} onClick={()=>openProject('backups')}><Icon name="database"/>记录与备份</button></div>
  </aside>
  <div className="mobile-nav"><strong>项目工作台</strong><ChoiceInput label="选择项目" value={projectId} onChange={openProject} options={[{value:'all',label:'全部项目'},...ordered.filter(p=>!projectReadOnly(state.projects,p)).map(p=>({value:p.id,label:(p.parentId?'↳ ':'')+p.name})),{value:'backups',label:'记录与备份'}]}/></div>
  <main><header><div className="topline"><span>{label} <span className="slash">/</span>{parent&&<><button className="link" onClick={()=>openProject(parent.id)}>{parent.name}</button><span className="slash">/</span></>}<strong>{title}</strong></span><ThemeButton/></div><h1>{title}</h1></header>
   {error&&<div className="error-banner" role="alert"><Icon name="info"/><span>{error}</span><button onClick={()=>setError('')} aria-label="关闭错误提示"><Icon name="close" size={18}/></button></div>}
   {!all&&!backup&&project&&<><div className="tabs">{tabs.map(([key,text])=><button key={key} className={view===key?'active':''} onClick={()=>navigate(()=>setView(key))}>{text}</button>)}</div>{readOnly&&<div className="hint">该项目或父项目已归档，记录可查看。前往“全部项目”恢复后即可编辑。</div>}</>}
   <div className="content" ref={contentRef}>{all?<Projects state={state} onOpen={openProject} onNew={()=>newProject()} onChild={newProject} onEdit={p=>setProjectModal(p)} onSave={save} onConfirm={ask} busy={busy} expanded={expanded} onToggle={expand}/>:backup?<Backups state={state} onSave={save} busy={busy} onConfirm={ask} saveError={error}/>:project?<>
    {view==='tasks'&&<TaskTable key={projectId} tasks={tasks} selected={selected} onSelect={setSelected} onEdit={setTaskModal} onNew={()=>setTaskModal({})} onTrash={t=>ask('将任务移入回收区？',`“${t.name}”及其历史记录会保留，可在“记录与备份”中恢复。`,()=>save('task.trash',{id:t.id}))} readOnly={readOnly}/>}
    {view==='gantt'&&<Gantt key={projectId} tasks={tasks} selected={selected} onSelect={setSelected} onSave={save} onEdit={setTaskModal} onNew={()=>setTaskModal({})} busy={busy} readOnly={readOnly}/>}
    {view==='notes'&&<Suspense fallback={<p>正在打开编辑器…</p>}><Notes key={projectId} project={project} notes={state.notes||[]} onSave={save} readOnly={readOnly} registerSave={registerSave}/></Suspense>}
    {view==='history'&&<History history={state.history.filter(h=>h.projectId===projectId||!h.projectId)} tasks={state.tasks.filter(t=>t.projectId===projectId)} legacyRecords={state.records.filter(r=>state.tasks.some(t=>t.id===r.taskId&&t.projectId===projectId))}/>}
   </>:<p>请从左侧选择或新建项目。</p>}</div>
  </main>
  {toast&&<div className="toast" role="status"><Icon name="check" size={18}/>{toast}</div>}
  {taskModal&&<TaskForm task={taskModal.id?taskModal:null} projectId={projectId} onClose={()=>setTaskModal(null)} onSave={save} busy={busy} saveError={error}/>}
  {projectModal&&<ProjectForm project={projectModal.id?projectModal:null} parent={state.projects.find(p=>p.id===projectModal.parentId)} onClose={()=>setProjectModal(null)} onSave={save} busy={busy} saveError={error}/>}
  {confirm&&<Modal title={confirm.title} onClose={()=>!busy&&setConfirm(null)}><p className="confirmation-body">{confirm.body}</p>{error&&<p role="alert" className="inline-error">{error}</p>}<footer><Button disabled={busy} onClick={()=>setConfirm(null)}>取消</Button><Button primary className={confirm.danger?'danger':''} disabled={busy} onClick={async()=>{const ok=await confirm.action();if(ok!==false)setConfirm(null);}}>{confirm.confirmLabel||'确认'}</Button></footer></Modal>}
 </div>;
}
initializeAppearance();
createRoot(document.getElementById('root')).render(<><DesktopWindow><App/></DesktopWindow><ThemeSettings/></>);
