import React,{useEffect,useState} from 'react';
import {Button,Empty,Status,Icon} from './ui.jsx';
import DataDirectory from './DataDirectory.jsx';
import ChoiceInput from './ChoiceInput.jsx';
import {exportBackup} from './backup-export.js';
import {currentNoteState} from './note-data.js';
import './color-palette.css';
import {today,projectReadOnly} from './model.js';
import {projectBranchIds} from './project-data.js';
export function History({history,tasks,legacyRecords=[]}){
 const [query,setQuery]=useState(''),[taskId,setTaskId]=useState('');
 const list=history.filter(h=>(!taskId||h.taskId===taskId)&&`${h.label} ${h.detail}`.includes(query)).slice().reverse();
 return <><div className="toolbar"><input placeholder="搜索历史记录" aria-label="搜索历史记录" value={query} onChange={e=>setQuery(e.target.value)}/><ChoiceInput label="历史任务筛选" value={taskId} onChange={setTaskId} options={[{value:'',label:'全部任务'},...tasks.map(t=>({value:t.id,label:t.name+(t.deleted?'（已回收）':'')}))]}/><span className="muted">共 {list.length} 条变更</span></div><div className="table-wrap"><table className="history-table"><thead><tr><th>操作时间</th><th>操作</th><th>变更详情</th></tr></thead><tbody>{list.map(h=><tr key={h.id}><td className="nowrap">{new Date(h.at).toLocaleString('zh-CN')}</td><td className="nowrap">{h.label}</td><td>{h.detail}</td></tr>)}</tbody></table>{!list.length&&<Empty>新建任务或调整排期后，会自动记录在这里。</Empty>}</div>{legacyRecords.length>0&&<details className="legacy-records"><summary>旧版推进记录（{legacyRecords.length} 条）</summary><div className="table-wrap"><table><thead><tr><th>日期 / 任务</th><th>负责人</th><th>完成情况</th><th>进度</th><th>阻塞问题</th><th>下一步</th></tr></thead><tbody>{legacyRecords.map(r=><tr key={r.id}><td>{r.date}<small>{tasks.find(t=>t.id===r.taskId)?.name}</small></td><td>{r.owner}</td><td>{r.done}</td><td>{r.progress}%</td><td>{r.blocker}</td><td>{r.next}</td></tr>)}</tbody></table></div></details>}</>;
}
export function Backups({state,onSave,busy,onConfirm,saveError}){
 const [info,setInfo]=useState(null),[pending,setPending]=useState(null),[error,setError]=useState(''),[exporting,setExporting]=useState(false),[exportMessage,setExportMessage]=useState('');
 useEffect(()=>{fetch('/api/info').then(r=>r.json()).then(setInfo).catch(()=>setError('无法读取备份目录，请检查本机服务是否运行'));},[state.revision]);
 async function choose(file){if(!file)return;try{if(file.size>15*1024*1024)throw Error('文件超过 15MB 限制');const s=JSON.parse(await file.text());if(![1,2].includes(s.schemaVersion)||![s.projects,s.tasks,s.records,s.history].every(Array.isArray))throw Error('请选择项目工作台导出的 JSON 备份');setPending(s.schemaVersion===2?currentNoteState(s):s);setError('');}catch(e){setError(e.message);}}
 async function saveBackup(sourceName=null){
  setExporting(true);setError('');setExportMessage('');
  try{
   const result=await exportBackup(sourceName?async()=>{const response=await fetch('/api/backup?name='+encodeURIComponent(sourceName));if(!response.ok)throw Error('读取备份失败');return response.json();}:state,sourceName||`项目工作台备份-${today()}.json`,sourceName);
   if(result.error)throw Error(result.error);
   setExportMessage(result.canceled?'已取消导出，未保存备份文件。':result.filePath?`已保存至：${result.filePath}`:`已保存：${result.fileName}`);
  }catch(e){setError(e.message||'备份导出失败，请检查保存位置后重试。');}
  finally{setExporting(false);}
 }
 const trash=state.tasks.filter(t=>t.deleted);
 return <><section className="panel backup-panel"><h3>本机保存与备份</h3><p>项目、子项目、任务、当前情况说明及修改历史均保存在本机。关闭后记录仍会保留。</p><DataDirectory info={info} setInfo={setInfo} onSave={onSave} busy={busy} disabled={exporting} saveError={saveError}/><div className="toolbar"><Button primary icon="download" disabled={busy||exporting} onClick={()=>saveBackup()}>{exporting?'正在导出…':'导出完整备份'}</Button><label className="button file-button">选择备份恢复<input type="file" disabled={busy||exporting} accept=".json,application/json" aria-label="选择备份恢复" onChange={e=>{choose(e.target.files?.[0]);e.target.value='';}}/></label></div><p className="muted small">导出时可选择保存文件夹和文件名。仅手动备份，不自动生成备份文件。</p><p className="muted small">恢复会替换当前数据；如需保留当前内容，请先导出完整备份。情况说明仅保留当前内容，旧备份中的说明也仅恢复最后保存的一份。</p>{exportMessage&&<p role="status" className="backup-export-result">{exportMessage}</p>}{error&&<p role="alert" className="inline-error">{error}</p>}
 {pending&&<div className="restore-preview"><h4>备份预览</h4><p>{pending.projects.length} 个项目 · {pending.tasks.length} 项任务 · {pending.notes?.length||0} 份情况说明 · {pending.history.length} 条历史{pending.records.length?` · ${pending.records.length} 条旧版推进`:''}</p><Button primary disabled={busy} onClick={()=>onConfirm('恢复这份备份？','当前数据将被这份备份替换，不会自动备份。请确认需要保留的内容已手动导出。',async()=>{const ok=await onSave('restore',{state:pending});if(ok)setPending(null);return ok;})}>确认恢复</Button><Button onClick={()=>setPending(null)}>取消</Button></div>}
 {!!info?.backups?.length&&<><h4>已有备份文件</h4><p className="muted small">以下是旧版保留的文件，今后不会自动生成新备份。删除项目时，这些文件中的对应项目内容也会清除。</p><ul className="backup-list">{info.backups.map(name=><li key={name}><span>{name}</span><button className="link" disabled={busy||exporting} onClick={()=>saveBackup(name)}>另存备份</button></li>)}</ul></>}</section>
 <section className="panel backup-panel"><h3>任务回收区</h3><p className="muted small">回收的任务及其历史记录仍然保留。恢复后会重新出现在原项目中。</p>{trash.length?<div className="table-wrap"><table><thead><tr><th>任务</th><th>所属项目</th><th>状态</th><th>操作</th></tr></thead><tbody>{trash.map(t=><tr key={t.id}><td>{t.name}</td><td>{state.projects.find(p=>p.id===t.projectId)?.name}</td><td><Status status={t.status}/></td><td><Button disabled={busy||projectReadOnly(state.projects,state.projects.find(p=>p.id===t.projectId))} onClick={()=>onSave('task.trash',{id:t.id})}>恢复任务</Button></td></tr>)}</tbody></table></div>:<p className="muted">回收区为空。</p>}<p className="small muted">已归档项目中的任务，请先恢复项目后再恢复任务。</p></section></>;
}
export function Projects({state,onOpen,onNew,onChild,onEdit,onSave,onConfirm,busy,expanded,onToggle}){
 const children=new Map();for(const p of state.projects){if(p.parentId){if(!children.has(p.parentId))children.set(p.parentId,[]);children.get(p.parentId).push(p);}}
 const ordered=state.projects.filter(p=>!p.parentId).flatMap(p=>[p,...(expanded[p.id]?children.get(p.id)||[]:[])]);
 function deleteProject(p){
  const ids=projectBranchIds(state.projects,[p.id]),taskCount=state.tasks.filter(t=>ids.has(t.projectId)).length,noteCount=(state.notes||[]).filter(n=>ids.has(n.projectId)).length;
  onConfirm('永久删除项目？',`将永久删除“${p.name}”${ids.size>1?`及其 ${ids.size-1} 个子项目`:''}，包括 ${taskCount} 项任务（含回收区）、${noteCount} 份情况说明，以及全部排期、旧版推进记录、历史记录和本机草稿。\n程序已有备份中的对应内容也会清除，无法从回收区恢复。已导出到其他位置的备份需自行删除。`,()=>onSave('project.delete',{id:p.id}),{danger:true,confirmLabel:'永久删除'});
 }
 return <><div className="toolbar"><span className="spacer"/><Button primary icon="plus" onClick={onNew}>新建项目</Button></div><div className="table-wrap"><table className="projects-table"><thead><tr><th>项目名称</th><th>说明</th><th>任务</th><th>状态</th><th>操作</th></tr></thead><tbody>{ordered.map(p=>{
  const ts=state.tasks.filter(t=>t.projectId===p.id&&!t.deleted),childCount=children.get(p.id)?.length||0,parentArchived=!!state.projects.find(parent=>parent.id===p.parentId)?.archived;
  return <tr key={p.id} data-project-id={p.id} className={p.parentId?'project-child-row':'project-parent-row'}><td><div className={`project-directory-name ${p.parentId?'is-child':''}`}>
   {!p.parentId&&childCount>0?<button className="tree-toggle" aria-label={`${expanded[p.id]?'收起':'展开'} ${p.name}`} aria-expanded={!!expanded[p.id]} onClick={()=>onToggle(p.id)}><svg className={expanded[p.id]?'expanded':''} viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="m6 3 5 5-5 5"/></svg></button>:<span className="directory-indent"/>}
   <button className="link project-open" onClick={()=>onOpen(p.id)}><Icon name="folder" size={18}/><span>{p.name}</span></button>{!p.parentId&&childCount>0&&<span className="project-child-count" title={`${childCount} 个子项目`}>{childCount}</span>}
  </div></td><td>{p.description||'—'}</td><td className="nowrap">{ts.filter(t=>t.status==='已完成').length} / {ts.length} 已完成</td><td className="nowrap">{projectReadOnly(state.projects,p)?'已归档':'进行中'}</td><td><div className="row-actions"><Button disabled={busy} onClick={()=>onEdit(p)}>编辑</Button>{!p.parentId&&!p.archived&&<Button icon="plus" disabled={busy} aria-label={`在 ${p.name} 下新建子项目`} title="新建子项目" onClick={()=>onChild(p.id)}/>}
   <Button disabled={busy||parentArchived} title={parentArchived?'请先恢复父项目':undefined} onClick={()=>onConfirm(p.archived?'恢复项目？':'归档项目？',p.archived?'恢复后可继续编辑。':'项目及其下级目录将从侧栏收起，全部任务和历史记录继续保留。',()=>onSave('project.archive',{id:p.id}))}>{parentArchived||p.archived?'恢复':'归档'}</Button><Button className="danger" disabled={busy} onClick={()=>deleteProject(p)}>删除</Button>
  </div></td></tr>;
 })}</tbody></table>{!state.projects.length&&<Empty>还没有项目，点击右上角新建。</Empty>}</div></>;
}
