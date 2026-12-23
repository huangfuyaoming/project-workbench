import React,{useEffect,useRef,useState} from 'react';
import {useEditor,EditorContent} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {TableKit} from '@tiptap/extension-table';
import {TextStyle,Color} from '@tiptap/extension-text-style';
import {Button} from './ui.jsx';
import ColorPalette from './ColorPalette.jsx';

const emptyDoc={type:'doc',content:[{type:'paragraph'}]};
const extensions=[StarterKit.configure({link:false}),TableKit.configure({table:{resizable:true}}),TextStyle,Color];
export default function Notes({project,notes,onSave,readOnly,registerSave}){
 const latest=notes.findLast(n=>n.projectId===project.id);const storageKey='workbench-note-draft-'+project.id;
 const [draft]=useState(()=>{try{return JSON.parse(localStorage.getItem(storageKey));}catch{return null;}});
 const recoverable=draft&&draft.baseId===(latest?.id||'')&&!readOnly;
 const saved=useRef(JSON.stringify(latest?.content||emptyDoc)),versionId=useRef(latest?.id||''),timer=useRef(null),inFlight=useRef(null),saveFn=useRef(onSave),flushRef=useRef(null);
 saveFn.current=onSave;
 const [status,setStatus]=useState(recoverable?'已恢复未保存草稿':''),[dirty,setDirty]=useState(!!recoverable),[saving,setSaving]=useState(false),[selectionTick,setSelectionTick]=useState(0),[rows,setRows]=useState(3),[cols,setCols]=useState(3);
 const editor=useEditor({extensions,content:recoverable?draft.content:latest?.content||emptyDoc,editable:!readOnly,editorProps:{attributes:{'aria-label':'情况说明编辑器',role:'textbox','aria-multiline':'true'}},onSelectionUpdate:()=>setSelectionTick(x=>x+1),onUpdate:({editor})=>{
  const content=editor.getJSON();const changed=JSON.stringify(content)!==saved.current;setDirty(changed);setSelectionTick(x=>x+1);setStatus(changed?'未保存':'已保存');
  try{if(changed)localStorage.setItem(storageKey,JSON.stringify({baseId:versionId.current,content}));else localStorage.removeItem(storageKey);}catch{setStatus('草稿暂存不可用，请点击保存说明');}
  clearTimeout(timer.current);if(changed)timer.current=setTimeout(()=>flushRef.current?.(),1200);
 }},[project.id]);
 useEffect(()=>{if(latest)versionId.current=latest.id;},[latest?.id]);
 async function flush(){
  clearTimeout(timer.current);if(!editor||readOnly)return true;
  if(inFlight.current){const ok=await inFlight.current;if(!ok)return false;return flush();}
  const content=editor.getJSON(),snapshot=JSON.stringify(content);if(snapshot===saved.current)return true;
  setSaving(true);setStatus('正在保存…');
  const work=(async()=>{const ok=await saveFn.current('note.save',{projectId:project.id,content});if(ok){saved.current=snapshot;const unchanged=JSON.stringify(editor.getJSON())===snapshot;setDirty(!unchanged);setStatus(unchanged?'已保存':'有新的修改待保存');try{if(unchanged)localStorage.removeItem(storageKey);else localStorage.setItem(storageKey,JSON.stringify({baseId:versionId.current,content:editor.getJSON()}));}catch{}}else setStatus('保存失败，内容仍保留在编辑器中');return ok;})();
  inFlight.current=work;try{return await work;}finally{inFlight.current=null;setSaving(false);}
 }
 flushRef.current=flush;
 useEffect(()=>{registerSave(()=>flushRef.current?.());return()=>{registerSave(null);clearTimeout(timer.current);};},[registerSave]);
 useEffect(()=>{const before=e=>{if(editor&&!readOnly&&JSON.stringify(editor.getJSON())!==saved.current){e.preventDefault();e.returnValue='';}};window.addEventListener('beforeunload',before);return()=>window.removeEventListener('beforeunload',before);},[editor,readOnly]);
 useEffect(()=>{if(recoverable)timer.current=setTimeout(()=>flushRef.current?.(),1200);return()=>clearTimeout(timer.current);},[]);
 useEffect(()=>{if(editor)editor.setEditable(!readOnly);},[editor,readOnly]);
 if(!editor)return <p>正在打开编辑器…</p>;
 const toolsDisabled=readOnly;
 function run(command){editor.chain().focus()[command]().run();setSelectionTick(x=>x+1);}
 return <section className="notes-panel"><div className="notes-heading"><h3>情况说明</h3><span className="spacer"/><span className="muted small" role="status">{status|| (latest?'已保存':'')}</span>{!readOnly&&<Button primary disabled={saving||!dirty} onClick={flush}>保存说明</Button>}</div>
 <div className="editor-toolbar" role="toolbar" aria-label="文字格式"><button disabled={toolsDisabled} className={editor.isActive('bold')?'active':''} aria-label="加粗" aria-pressed={editor.isActive('bold')} title="加粗 Ctrl+B" onMouseDown={e=>e.preventDefault()} onClick={()=>run('toggleBold')}><strong>B</strong></button><span className="editor-divider"/><ColorPalette editor={editor} disabled={toolsDisabled}/><span className="editor-divider"/><label>行<input type="number" aria-label="表格行数" min="1" max="20" value={rows} onChange={e=>setRows(e.target.value)} disabled={toolsDisabled}/></label><label>列<input type="number" aria-label="表格列数" min="1" max="10" value={cols} onChange={e=>setCols(e.target.value)} disabled={toolsDisabled}/></label><button disabled={toolsDisabled||!Number.isInteger(+rows)||+rows<1||+rows>20||!Number.isInteger(+cols)||+cols<1||+cols>10} onMouseDown={e=>e.preventDefault()} onClick={()=>editor.chain().focus().insertTable({rows:+rows,cols:+cols,withHeaderRow:true}).run()}>插入表格</button></div>
 {editor.isActive('table')&&!toolsDisabled&&<div className="table-tools"><span>表格操作</span>{[['addRowAfter','添加行'],['addColumnAfter','添加列'],['deleteRow','删除行'],['deleteColumn','删除列'],['deleteTable','删除表格']].map(([cmd,label])=><button key={cmd} onMouseDown={e=>e.preventDefault()} onClick={()=>run(cmd)}>{label}</button>)}</div>}
 <div className="note-frame"><EditorContent editor={editor} className="note-content"/><span className="note-frame-ornaments" aria-hidden="true" hidden>{['nw','ne','se','sw'].map(corner=><i key={corner} className={`frame-corner frame-${corner}`}/>)}{['top','right','bottom','left'].map(side=><i key={side} className={`frame-crest frame-${side}`}/>)}</span></div>
 
 {draft&&!recoverable&&!readOnly&&<details className="draft-recovery"><summary>有一份未保存草稿</summary><p className="muted small">可先查看当前内容，再决定是否载入草稿。</p><Button onClick={async()=>{if(!await flush())return;editor.commands.setContent(draft.content);setDirty(true);}}>载入草稿</Button></details>}
 </section>;
}
