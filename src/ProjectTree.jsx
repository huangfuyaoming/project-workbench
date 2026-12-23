import React,{useEffect,useRef,useState} from 'react';
import {Icon} from './ui.jsx';

function InlineName({value,label,onSave,onCancel,busy}){
 const [name,setName]=useState(value),[error,setError]=useState('');const input=useRef(null);
 useEffect(()=>{input.current?.focus();input.current?.select();},[]);
 async function submit(){if(!name.trim()){setError('名称不能为空');return;}if(name.trim()===value){onCancel();return;}if(await onSave(name.trim()))onCancel();else setError('保存失败，请重试');}
 return <div className="inline-rename"><input ref={input} aria-label={label} maxLength={label==='目录名称'?50:100} value={name} onChange={e=>setName(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();submit();}if(e.key==='Escape')onCancel();}}/><button className="icon-button" aria-label="保存名称" disabled={busy} onClick={submit}><Icon name="check" size={16}/></button><button className="icon-button" aria-label="取消改名" onClick={onCancel}><Icon name="close" size={16}/></button>{error&&<small>{error}</small>}</div>;
}
function ProjectNode({project,childrenProjects,expanded,onToggle,onSelect,selected,onNew,onSave,busy}){
 const [renaming,setRenaming]=useState(false);const clickTimer=useRef(null);
 useEffect(()=>()=>clearTimeout(clickTimer.current),[]);
 function click(){clearTimeout(clickTimer.current);clickTimer.current=setTimeout(async()=>{if(await onSelect(project.id)!==false&&!project.parentId)onToggle(project.id);},230);}
 function doubleClick(){clearTimeout(clickTimer.current);setRenaming(true);}
 return <div className={project.parentId?'tree-child':'tree-parent'}><div className={`tree-row ${selected===project.id?'active':''}`}>
 {!project.parentId&&<button className="tree-toggle" aria-label={`${expanded?'收起':'展开'} ${project.name}`} aria-expanded={expanded} onClick={()=>onToggle(project.id)}><svg className={expanded?'expanded':''} viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="m6 3 5 5-5 5"/></svg></button>}
 {renaming?<InlineName value={project.name} label="项目名称" onSave={name=>onSave('project.save',{...project,name})} onCancel={()=>setRenaming(false)} busy={busy}/>:<button className="tree-name" title={`${project.name}（双击改名）`} onClick={click} onDoubleClick={doubleClick} onKeyDown={e=>{if(e.key==='F2'){e.preventDefault();doubleClick();}}}><Icon name="folder" size={18}/><span>{project.name}</span></button>}
 {!project.parentId&&!renaming&&<button className="tree-add icon-button" aria-label={`在 ${project.name} 下新建子项目`} onClick={()=>onNew(project.id)}><Icon name="plus" size={16}/></button>}</div>
 {!project.parentId&&expanded&&childrenProjects.length>0&&<div className="tree-children">{childrenProjects.map(child=><ProjectNode key={child.id} project={child} childrenProjects={[]} onSelect={onSelect} selected={selected} onSave={onSave} busy={busy}/>)}</div>}</div>;
}
export default function ProjectTree({projects,selected,onSelect,onNew,onSave,busy,label,expanded,onToggle}){
 const [renameLabel,setRenameLabel]=useState(false),[collapsed,setCollapsed]=useState(false),clickTimer=useRef(null);
 useEffect(()=>()=>clearTimeout(clickTimer.current),[]);
 return <><div className="tree-section-heading">{renameLabel?<InlineName value={label} label="目录名称" onSave={name=>onSave('settings.rename',{name})} onCancel={()=>setRenameLabel(false)} busy={busy}/>:<button aria-label={label} aria-expanded={!collapsed} onClick={()=>{clearTimeout(clickTimer.current);clickTimer.current=setTimeout(()=>setCollapsed(x=>!x),230);}} onDoubleClick={()=>{clearTimeout(clickTimer.current);setRenameLabel(true);}}>{label}<span>{collapsed?'＋':'−'}</span></button>}</div><nav aria-label="项目目录">{!collapsed&&projects.filter(p=>!p.parentId&&!p.archived).map(p=><ProjectNode key={p.id} project={p} childrenProjects={projects.filter(c=>c.parentId===p.id&&!c.archived)} expanded={!!expanded[p.id]} onToggle={onToggle} onSelect={onSelect} selected={selected} onNew={onNew} onSave={onSave} busy={busy}/>)}</nav></>;
}
