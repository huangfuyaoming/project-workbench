import React,{useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {DesktopCloseButton} from '../DesktopWindow.jsx';
import {EXAMPLE_TEMPLATE} from './registry.js';
import {MAX_TEMPLATE_BYTES} from './schema.js';
import {getActiveTheme,getSnapshot,getThemes,importTheme,removeTheme,setTheme,subscribe} from './store.js';

const OPEN_EVENT='workbench:open-appearance';
function ThemeIcon(){return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18h1.2a2.1 2.1 0 0 0 1.8-3.2l-.3-.6a1.5 1.5 0 0 1 1.3-2.2h1a4 4 0 0 0 4-4A9 9 0 0 0 12 3Z"/><circle cx="7.5" cy="10" r="1"/><circle cx="10.5" cy="6.7" r="1"/><circle cx="15" cy="7.5" r="1"/></svg>;}
export function ThemeButton({compact=false}){
 useSyncExternalStore(subscribe,getSnapshot);
 const theme=getActiveTheme();
 return <button className={`theme-trigger ${compact?'is-compact':''}`} type="button" aria-label="界面风格" aria-haspopup="dialog" title={`界面风格：${theme.name}`} onMouseDown={event=>event.preventDefault()} onClick={()=>window.dispatchEvent(new Event(OPEN_EVENT))}><ThemeIcon/><span>界面风格</span>{!compact&&<small>{theme.name}</small>}</button>;
}
function Preview({theme}){
 const c=theme.preview;
 return <span className={`theme-preview ${theme.base==='phantom'?'is-angular':''} ${theme.id==='warhammer'?'is-warhammer':''}`} aria-hidden="true" style={{'--preview-bg':c.background,'--preview-surface':c.surface,'--preview-sidebar':c.sidebar,'--preview-accent':c.accent}}><i className="preview-sidebar"/><span className="preview-workspace"><i className="preview-heading"/><span className="preview-page"><i/><i/><i/></span></span></span>;
}
function downloadExample(){
 const url=URL.createObjectURL(new Blob([JSON.stringify(EXAMPLE_TEMPLATE,null,2)],{type:'application/json'}));
 const link=document.createElement('a');link.href=url;link.download='风格模板_雾蓝.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export default function ThemeSettings(){
 const state=useSyncExternalStore(subscribe,getSnapshot),dialog=useRef(null),previousFocus=useRef(null),selection=useRef(null),inputSelection=useRef(null),input=useRef(null);
 const [message,setMessage]=useState(''),[error,setError]=useState('');
 useEffect(()=>{
  function open(){
   if(dialog.current.open)return;previousFocus.current=document.activeElement;
   const focused=previousFocus.current;
   inputSelection.current=typeof focused?.selectionStart==='number'?{start:focused.selectionStart,end:focused.selectionEnd,direction:focused.selectionDirection}:null;
   const selected=window.getSelection();const anchor=selected?.anchorNode;
   selection.current=selected?.rangeCount&&(anchor?.parentElement?.closest('[contenteditable="true"]'))?selected.getRangeAt(0).cloneRange():null;
   setMessage('');setError('');dialog.current.showModal();
   dialog.current.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  }
  window.addEventListener(OPEN_EVENT,open);return()=>window.removeEventListener(OPEN_EVENT,open);
 },[]);
 function close(){
  dialog.current.close();
  if(previousFocus.current?.isConnected)previousFocus.current.focus({preventScroll:true});
  if(inputSelection.current&&previousFocus.current?.isConnected){const {start,end,direction}=inputSelection.current;previousFocus.current.setSelectionRange(start,end,direction);}
  const range=selection.current;if(range?.commonAncestorContainer.isConnected){const selected=window.getSelection();selected.removeAllRanges();selected.addRange(range);}
 }
 async function chooseFile(file){
  if(!file)return;setError('');setMessage('');
  try{if(file.size>MAX_TEMPLATE_BYTES)throw Error('风格文件不能超过 20KB。');const theme=importTheme(await file.text());setMessage(`已添加并使用“${theme.name}”。`);}catch(cause){setError(cause.message);}
 }
 return <dialog ref={dialog} className="modal theme-dialog" aria-label="界面风格" onCancel={event=>{event.preventDefault();close();}}>
  <DesktopCloseButton inDialog/>
  <div className="modal-head"><h2>界面风格</h2><button type="button" className="icon-button" aria-label="关闭风格设置" onClick={close}>×</button></div>
  <p className="theme-intro">选择后立即生效，下次打开继续使用。</p>
  <div className="theme-grid">{getThemes().map(theme=><div className={`theme-card ${state.themeId===theme.id?'is-selected':''}`} key={theme.id}>
   <button type="button" className="theme-option" aria-label={`使用${theme.name}风格`} aria-pressed={state.themeId===theme.id} onClick={()=>{setTheme(theme.id);setError('');setMessage('');}}>
    <Preview theme={theme}/><span className="theme-option-title"><strong>{theme.name}</strong>{state.themeId===theme.id&&<span className="theme-current">使用中</span>}</span><span className="theme-description">{theme.description}</span>
   </button>{theme.custom&&<button className="theme-remove" type="button" aria-label={`移除${theme.name}风格`} onClick={()=>{removeTheme(theme.id);setMessage(`已移除“${theme.name}”。`);setError('');}}>移除</button>}
  </div>)}</div>
  <section className="theme-extension"><h3>风格模板</h3><p>导入更多配色，或下载示例修改后再添加。</p><div className="theme-template-actions"><button type="button" className="button primary" onClick={()=>input.current.click()}>导入风格文件</button><button type="button" className="button" onClick={downloadExample}>下载示例模板</button><input ref={input} type="file" hidden accept=".json,application/json" aria-label="选择风格模板" onChange={event=>{chooseFile(event.target.files?.[0]);event.target.value='';}}/></div></section>
  {message&&<p className="theme-feedback" role="status">{message}</p>}{state.warning&&<p className="theme-feedback" role="status">{state.warning}</p>}{error&&<p className="inline-error" role="alert">{error}</p>}
  <footer><button type="button" className="button" onClick={close}>完成</button></footer>
 </dialog>;
}
