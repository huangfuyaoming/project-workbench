import React,{useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import './color-palette.css';

const themes=[
 ['白色',['#ffffff','#f2f2f2','#d9d9d9','#bfbfbf','#a6a6a6','#7f7f7f']],
 ['黑色',['#000000','#808080','#595959','#404040','#262626','#0d0d0d']],
 ['浅灰',['#e7e6e6','#f7f7f7','#d0cece','#aeaaaa','#757171','#3b3838']],
 ['深蓝',['#44546a','#d6dce4','#adb9ca','#8497b0','#323f4f','#222a35']],
 ['蓝色',['#4472c4','#d9e2f3','#b4c6e7','#8ea9db','#305496','#203864']],
 ['橙色',['#ed7d31','#fbe5d6','#f8cbad','#f4b183','#c55a11','#843c0c']],
 ['黄色',['#ffc000','#fff2cc','#ffe699','#ffd966','#bf9000','#806000']],
 ['绿色',['#70ad47','#e2efd9','#c5e0b3','#a9d18e','#548235','#385723']],
 ['青色',['#20b8ae','#d6f1ee','#ade3dc','#82d5ca','#15877f','#0e5b55']],
 ['红色',['#f0445a','#fcd9df','#f9b3bf','#f68d9f','#c0273d','#801a29']]
];
const standard=[['深红','#c00000'],['红色','#ff0000'],['橙色','#ffc000'],['黄色','#ffff00'],['浅绿','#92d050'],['绿色','#00b050'],['浅蓝','#00b0f0'],['蓝色','#0070c0'],['深蓝','#002060'],['紫色','#7030a0']];
function normalizeHex(value){let hex=value.trim().replace(/^#/,'');if(/^[\da-f]{3}$/i.test(hex))hex=hex.split('').map(char=>char+char).join('');return /^[\da-f]{6}$/i.test(hex)?'#'+hex.toLowerCase():null;}

export default function ColorPalette({editor,disabled}){
 const [open,setOpen]=useState(false),[error,setError]=useState(''),[picking,setPicking]=useState(false),[position,setPosition]=useState({left:0,top:0,maxHeight:500});
 const trigger=useRef(null),panel=useRef(null),selection=useRef(null),pickerAbort=useRef(null);
 const id=useId(),activeColor=editor.getAttributes('textStyle').color||'';
 const canPick=typeof window.EyeDropper==='function';
 const close=()=>{pickerAbort.current?.abort();setOpen(false);setError('');};
 useEffect(()=>()=>pickerAbort.current?.abort(),[]);
 useEffect(()=>{if(disabled)close();},[disabled]);
 useLayoutEffect(()=>{
  if(!open)return;
  function place(){
   const rect=trigger.current.getBoundingClientRect(),width=Math.min(278,window.innerWidth-20),height=panel.current?.scrollHeight||370;
   const below=window.innerHeight-rect.bottom-14,above=rect.top-14;
   const top=below>=Math.min(height,320)||below>=above?rect.bottom+6:Math.max(10,rect.top-Math.min(height,above)-6);
   setPosition({left:Math.max(10,Math.min(rect.left,window.innerWidth-width-10)),top,width,maxHeight:Math.max(120,window.innerHeight-top-10)});
  }
  function outside(event){if(!panel.current?.contains(event.target)&&!trigger.current?.contains(event.target)&&!pickerAbort.current)close();}
  function keyboard(event){if(event.key==='Escape'&&!pickerAbort.current){event.preventDefault();close();trigger.current?.focus();}}
  place();document.addEventListener('pointerdown',outside);document.addEventListener('keydown',keyboard);window.addEventListener('resize',place);window.addEventListener('scroll',place,true);
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',keyboard);window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);};
 },[open]);
 function toggle(){if(open){close();return;}selection.current={from:editor.state.selection.from,to:editor.state.selection.to};setError('');setOpen(true);}
 function apply(color){
  if(editor.isDestroyed||disabled)return;
  const range=selection.current,max=editor.state.doc.content.size;
  let chain=editor.chain().focus();
  if(range)chain=chain.setTextSelection({from:Math.min(range.from,max),to:Math.min(range.to,max)});
  if(color)chain.setColor(color).run();else chain.unsetColor().run();
  close();
 }
 async function eyedrop(){
  if(!canPick||picking)return;
  const controller=new AbortController();pickerAbort.current=controller;setPicking(true);setError('');
  try{const result=await new window.EyeDropper().open({signal:controller.signal});if(!controller.signal.aborted)apply(result.sRGBHex);}
  catch(cause){if(cause.name!=='AbortError'&&!controller.signal.aborted)setError('取色未完成，请重试或选择色块。');}
  finally{if(pickerAbort.current===controller)pickerAbort.current=null;setPicking(false);}
 }
 function swatch(color,label){return <button key={color+label} type="button" className="palette-swatch" style={{backgroundColor:color}} aria-label={label+' '+color.toUpperCase()} title={label+' '+color.toUpperCase()} aria-pressed={normalizeHex(activeColor)===color} disabled={picking} onMouseDown={event=>event.preventDefault()} onClick={()=>apply(color)}/>;}
 return <><button ref={trigger} type="button" className="font-color-trigger" disabled={disabled} aria-label="字体颜色" aria-haspopup="dialog" aria-expanded={open} aria-controls={open?id:undefined} onMouseDown={event=>event.preventDefault()} onClick={toggle}>字体颜色</button>
 {open&&createPortal(<div ref={panel} id={id} role="dialog" aria-label="字体颜色面板" className="font-color-palette" style={position}>
  <button type="button" className="palette-auto" disabled={picking} onMouseDown={event=>event.preventDefault()} onClick={()=>apply(null)}><i/><span>自动</span>{!activeColor&&<span className="palette-selected-mark">✓</span>}</button>
  <div className="palette-heading">主题颜色</div>
  <div className="palette-grid" role="group" aria-label="主题颜色">{themes.map(([name,colors])=>swatch(colors[0],'主题色 '+name))}</div>
  <div className="palette-shades" role="group" aria-label="主题颜色深浅">{themes.map(([name,colors])=><div className="palette-shade-column" key={name}>{colors.slice(1).map((color,index)=>swatch(color,name+' 色阶 '+(index+1)))}</div>)}</div>
  <div className="palette-heading">标准色</div><div className="palette-grid" role="group" aria-label="标准色">{standard.map(([name,color])=>swatch(color,'标准色 '+name))}</div>
  <div className="palette-divider"/>
  <button type="button" className="palette-eyedropper" disabled={!canPick||picking} onMouseDown={event=>event.preventDefault()} onClick={eyedrop}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m14 5 5 5M4 16l-1 5 5-1L20 8a2.8 2.8 0 0 0-4-4L4 16Z"/><path d="m7 13 4 4"/></svg>{picking?'点击屏幕取色，Esc 取消':'取色器'}</button>
  {!canPick&&<p className="palette-hint">此环境暂不支持屏幕取色，可选择色块。</p>}
  {error&&<p className="palette-error" role="alert">{error}</p>}
 </div>,document.body)}</>;
}
