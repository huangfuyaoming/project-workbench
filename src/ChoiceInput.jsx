import React,{useEffect,useId,useRef,useState} from 'react';

const Chevron=()=> <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>;
const optionValue=option=>typeof option==='string'?option:option.value;
const optionLabel=option=>typeof option==='string'?option:option.label;

// Forms and filters share one keyboard-accessible menu; editable categories accept typing.
export default function ChoiceInput({label,value,onChange,options,editable=false,placeholder='',disabled=false}){
 const [open,setOpen]=useState(false),[active,setActive]=useState(0),[up,setUp]=useState(false);
 const id=useId(),control=useRef(null),menu=useRef(null);
 useEffect(()=>{if(open)menu.current?.children[active]?.scrollIntoView({block:'nearest'});},[open,active]);
 function show(){
  if(disabled||!options.length)return;
  const rect=control.current.getBoundingClientRect(),height=Math.min(220,options.length*36+10);
  setUp(innerHeight-rect.bottom<height&&rect.top>innerHeight-rect.bottom);
  setActive(Math.max(0,options.findIndex(option=>optionValue(option)===value)));setOpen(true);control.current.focus();
 }
 function choose(option){if(option===undefined)return;onChange(optionValue(option));setOpen(false);control.current.focus();}
 function keyDown(e){
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();if(!open)show();else if(options.length)setActive(i=>(i+(e.key==='ArrowDown'?1:-1)+options.length)%options.length);
  }else if(open&&['Home','End'].includes(e.key)){e.preventDefault();setActive(e.key==='Home'?0:options.length-1);}
  else if(e.key==='Enter'&&open){e.preventDefault();choose(options[active]);}
  else if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();setOpen(false);}
  else if(e.key==='Tab')setOpen(false);
 }
 const props={ref:control,role:'combobox','aria-label':label,'aria-expanded':open,'aria-haspopup':'listbox','aria-controls':id,'aria-activedescendant':open?`${id}-${active}`:undefined,disabled,onKeyDown:keyDown,className:'choice-control'};
 const selectedOption=options.find(option=>optionValue(option)===value);
 return <div className={`choice-input ${up?'opens-up':''} ${disabled?'is-disabled':''}`} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}}>
  <div className="choice-shell">{editable?<><input {...props} aria-autocomplete="list" value={value} maxLength={100} placeholder={placeholder} onChange={e=>onChange(e.target.value)}/><button className="choice-toggle" type="button" disabled={disabled} aria-label="选择预设分类" onClick={()=>open?setOpen(false):show()}><Chevron/></button></>:<button {...props} type="button" onClick={()=>open?setOpen(false):show()}><span>{selectedOption!==undefined?optionLabel(selectedOption):value||placeholder}</span><span className="choice-chevron"><Chevron/></span></button>}</div>
  {open&&!disabled&&<div ref={menu} id={id} role="listbox" aria-label={`${label}选项`} className="choice-menu">{options.map((option,i)=><button key={optionValue(option)} id={`${id}-${i}`} type="button" role="option" tabIndex={-1} aria-selected={value===optionValue(option)} className={active===i?'is-active':''} onMouseDown={e=>e.preventDefault()} onMouseMove={()=>setActive(i)} onClick={()=>choose(option)}>{optionLabel(option)}</button>)}</div>}
 </div>;
}
