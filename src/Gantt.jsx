import React,{useRef,useState} from 'react';
import {addDays,diffDays,duration,normalizeProgress,shortDate,statuses,today,validDate} from './model.js';
import {Button,Empty} from './ui.jsx';
import ChoiceInput from './ChoiceInput.jsx';

function TaskBar({task,axisStart,days,dayWidth,selected,onSelect,onSave,onEdit,readOnly,busy}){
 const drag=useRef(null);const [preview,setPreview]=useState(null);
 const shown=preview||task,offset=diffDays(axisStart,shown.start),end=diffDays(axisStart,shown.end);
 if(end<0||offset>=days)return null;
 const left=Math.max(0,offset)*dayWidth,width=(Math.min(days-1,end)-Math.max(0,offset)+1)*dayWidth;
 function nextAt(x){const d=drag.current,delta=Math.round((x-d.x)/dayWidth);let start=d.start,finish=d.end;if(d.mode==='move'){start=addDays(start,delta);finish=addDays(finish,delta);}else if(d.mode==='start'){start=addDays(start,Math.min(delta,diffDays(start,finish)));}else finish=addDays(finish,Math.max(delta,-diffDays(start,finish)));return validDate(start)&&validDate(finish)?{...task,start,end:finish}:task;}
 const down=e=>{onSelect(task.id);if(readOnly||busy||e.button!==0)return; e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,start:task.start,end:task.end,mode:e.target.dataset.handle||'move'};};
 const finish=async e=>{if(!drag.current)return;const next=nextAt(e.clientX);drag.current=null;setPreview(null);if(next.start!==task.start||next.end!==task.end)await onSave('task.save',next);};
 return <div className={`gantt-bar status-${task.status} ${selected?'chosen':''} ${preview?'dragging':''}`} style={{left,width}} role="button" tabIndex={0} aria-label={`${task.name}，${task.status}，${shown.start} 至 ${shown.end}，${duration(shown)}天；左右方向键平移，Shift 加方向键调整结束日期`} onPointerDown={down} onPointerMove={e=>{if(drag.current)setPreview(nextAt(e.clientX));}} onPointerUp={finish} onPointerCancel={()=>{drag.current=null;setPreview(null);}} onDoubleClick={()=>!readOnly&&onEdit(task)} onFocus={()=>onSelect(task.id)} onKeyDown={e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)&&!busy&&!readOnly){e.preventDefault();const n=e.key==='ArrowLeft'?-1:1;const t={...task,start:e.shiftKey?task.start:addDays(task.start,n),end:addDays(task.end,n)};if(t.end>=t.start&&validDate(t.start)&&validDate(t.end))onSave('task.save',t);}if(e.key==='Enter'&&!readOnly)onEdit(task);}}>
 <span className="bar-fill" style={{width:task.progress+'%'}}/><span className="bar-value">{width>28?task.progress+'%':''}</span>{!readOnly&&offset>=0&&<span data-handle="start" className="handle left"/>}{!readOnly&&end<days&&<span data-handle="end" className="handle right"/>}<span className="bar-tooltip">{shortDate(shown.start)} → {shortDate(shown.end)} · {duration(shown)} 天</span></div>;
}
function ScheduleForm({task,onSave,busy,readOnly}){
 const [form,setForm]=useState(()=>({start:task.start,end:task.end,status:task.status,progress:task.progress}));
 const days=duration(form),disabled=readOnly||busy;
 return <section className="panel schedule"><h3>调整排期</h3><form onSubmit={e=>{e.preventDefault();onSave('task.save',{...task,...form});}}>
  <span className="schedule-name"><span>任务</span><strong title={task.name}>{task.name}</strong></span>
  <label>开始日期<input aria-label="排期开始日期" type="date" required min="1900-01-01" max="2199-12-31" value={form.start} disabled={disabled} onChange={e=>{const start=e.target.value;setForm(f=>({...f,start,...(start&&Number.isFinite(days)?{end:addDays(start,Math.max(0,days-1))}:{})}));}}/></label>
  <label>结束日期<input aria-label="排期结束日期" type="date" required min={form.start} max="2199-12-31" value={form.end} disabled={disabled} onChange={e=>setForm(f=>({...f,end:e.target.value}))}/></label>
  <label>工期<input aria-label="排期工期" type="number" required min="1" max="100000" value={Number.isFinite(days)?days:''} disabled={disabled} onChange={e=>{const n=Number(e.target.value);if(n>=1&&form.start)setForm(f=>({...f,end:addDays(f.start,n-1)}));}}/><span>天</span></label>
  <div className="schedule-status"><span>状态</span><ChoiceInput label="排期状态" value={form.status} options={statuses} disabled={disabled} onChange={status=>setForm(f=>normalizeProgress(f,'status',status))}/></div>
  {!readOnly&&<Button primary disabled={busy}>保存调整</Button>}
 </form><p className="muted small">排期和状态将同步到任务表，并保留变更记录。工期包含开始日和结束日。</p></section>;
}
export default function Gantt({tasks,selected,onSelect,onSave,onEdit,onNew,busy,readOnly}){
 const [axisStart,setAxisStart]=useState(()=>{const starts=tasks.map(t=>t.start).sort();return starts[0]||addDays(today(),-1);}),[mode,setMode]=useState('日');
 const days=mode==='日'?31:mode==='周'?91:182,dayWidth=mode==='日'?64:mode==='周'?28:12;
 const safeStart=validDate(axisStart)?axisStart:today();const dates=Array.from({length:days},(_,i)=>addDays(safeStart,i));
 const todayOffset=diffDays(safeStart,today()),task=tasks.find(t=>t.id===selected),outside=tasks.filter(t=>t.end<safeStart||t.start>dates.at(-1)).length;
 return <><section className="gantt-frame"><div className="toolbar"><label className="inline-label">视图开始日期<input aria-label="视图开始日期" type="date" min="1900-01-01" max="2199-06-01" value={axisStart} onChange={e=>setAxisStart(e.target.value)}/></label><div className="segmented">{['日','周','月'].map(m=><button key={m} className={mode===m?'active':''} onClick={()=>setMode(m)}>{m}</button>)}</div><Button onClick={()=>setAxisStart(addDays(today(),-1))}>今天</Button><span className="spacer"/>{!readOnly&&<Button icon="plus" primary onClick={onNew}>新建任务</Button>}</div>
 <div className="gantt-scroll"><div className="gantt-canvas" style={{'--timeline-width':days*dayWidth+'px'}}><div className="gantt-header"><div className="gantt-fixed"><span>任务名称</span><span>负责人</span><span>工期</span></div><div className="timeline-head" style={{width:days*dayWidth}}>{dates.map((d,i)=><div key={d} aria-current={d===today()?'date':undefined} aria-label={d} className={`day-head ${[0,6].includes(new Date(d+'T00:00:00Z').getUTCDay())?'weekend':''} ${d===today()?'current-date':''}`} style={{width:dayWidth}}>{mode==='日'?<><span>{shortDate(d)}</span><small>周{'日一二三四五六'[new Date(d+'T00:00:00Z').getUTCDay()]}</small></>:mode==='周'?<span>{i%7===0?shortDate(d):''}</span>:<span>{d.endsWith('-01')||i===0?d.slice(0,7):''}</span>}</div>)}</div></div>
 <div className="gantt-body">{tasks.map(t=><div className={`gantt-row ${selected===t.id?'selected':''}`} key={t.id}><div className="gantt-fixed" onClick={()=>onSelect(t.id)}><button className="text-button" title={t.name} onClick={()=>onSelect(t.id)}>{t.name}</button><span title={t.owner}>{t.owner||'—'}</span><span>{duration(t)}天</span></div><div className="timeline-row" style={{width:days*dayWidth,backgroundSize:`${dayWidth}px 100%`}}>{dates.map((d,i)=>[0,6].includes(new Date(d+'T00:00:00Z').getUTCDay())?<span className="weekend-band" key={d} style={{left:i*dayWidth,width:dayWidth}}/>:null)}<TaskBar task={t} axisStart={safeStart} days={days} dayWidth={dayWidth} selected={selected===t.id} onSelect={onSelect} onSave={onSave} onEdit={onEdit} readOnly={readOnly} busy={busy}/></div></div>)}</div></div>{!tasks.length&&<Empty/>}</div></section>
 <div className="legend">{statuses.map((status,i)=><span key={status}><i className={['gray','teal','green','amber','delayed'][i]}/>{status}</span>)}<span className="spacer"/><small>{safeStart} — {dates.at(-1)}{outside?` · ${outside} 项任务在视图之外`:''}</small></div>
 {task&&<ScheduleForm key={task.id+task.start+task.end+task.status+task.progress} task={task} onSave={onSave} busy={busy} readOnly={readOnly}/>}</>;
}
