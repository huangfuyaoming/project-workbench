import React, {useEffect, useRef} from 'react';
import {statuses} from './model.js';
import {DesktopCloseButton} from './DesktopWindow.jsx';
import {ThemeButton} from './themes/ThemeSettings.jsx';
export function Icon({name='folder',size=20}){
 const paths={folder:<path d="M3 7V5a1 1 0 0 1 1-1h5l2 3h9a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7Z"/>,grid:<><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,plus:<path d="M12 5v14M5 12h14"/>,search:<><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></>,download:<><path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/></>,clock:<><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></>,database:<><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/></>,edit:<><path d="m14 4 6 6M4 20l5-1L21 7a2 2 0 0 0-6-4L3 15l-1 6Z"/></>,close:<path d="m6 6 12 12M6 18 18 6"/>,check:<path d="m4 12 5 5L20 6"/>,trash:<><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></>,arrow:<path d="M4 12h16m-6-6 6 6-6 6"/>,info:<><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v1"/></>};
 return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]||paths.folder}</svg>;
}
export function Button({children,icon,primary=false,className='',...props}){return <button className={`button ${primary?'primary':''} ${className}`} {...props}>{icon&&<Icon name={icon} size={18}/>} {children}</button>;}
export function Status({status}){return <span className={'status s'+statuses.indexOf(status)}><i/>{status}</span>;}
export function Progress({value}){return <span className="progress"><span className="track"><i style={{width:value+'%'}}/></span><span>{value}%</span></span>;}
export function Empty({children='暂时没有任务，点击“新建任务”开始。'}){return <div className="empty"><Icon name="folder" size={30}/><p>{children}</p></div>;}
export function Modal({title,children,onClose,className=''}){
 const ref=useRef(null);
 useEffect(()=>{const el=ref.current;el.showModal(); const focus=el.querySelector('input,textarea,select');focus?.focus();return()=>el.close();},[]);
 return <dialog ref={ref} aria-label={title} className={`modal ${className}`} onCancel={e=>{e.preventDefault();onClose();}}><DesktopCloseButton inDialog/><div className="modal-head"><h2>{title}</h2><div className="modal-head-actions"><ThemeButton compact/><button type="button" className="icon-button" aria-label="关闭" onClick={onClose}><Icon name="close"/></button></div></div>{children}</dialog>;
}
export function download(name,text,type='application/json'){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function exportCSV(tasks){const rows=[['任务名称','分类','负责人','开始日期','结束日期','状态','进度','问题详述'],...tasks.map(t=>[t.name,t.category,t.owner,t.start,t.end,t.status,t.progress+'%',t.detail])];const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');download('任务排期.csv','\ufeff'+csv,'text/csv;charset=utf-8');}
