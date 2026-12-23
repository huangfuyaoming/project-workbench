import React,{useState} from 'react';
import {Button,Modal} from './ui.jsx';
import './data-directory.css';

export default function DataDirectory({info,setInfo,onSave,busy,disabled,saveError}){
 const [open,setOpen]=useState(false),[directory,setDirectory]=useState(''),[choosing,setChoosing]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 async function browse(){
  setChoosing(true);setError('');
  try{
   const result=window.desktopWorkbench?.chooseDataDirectory
    ?await window.desktopWorkbench.chooseDataDirectory()
    :await fetch('/api/storage/choose',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(async response=>{const result=await response.json();if(!response.ok)throw Error(result.error||'无法选择目录');return result;});
   if(result.error)throw Error(result.error);
   if(!result.canceled&&result.directory)setDirectory(result.directory);
  }catch(cause){setError(cause.message||'无法选择文件夹，请输入完整路径。');}
  finally{setChoosing(false);}
 }
 async function move(event){
  event.preventDefault();setError('');setMessage('');
  if(!await onSave('storage.move',{directory:directory.trim()}))return;
  let result;
  try{const response=await fetch('/api/info');if(!response.ok)throw Error();result=await response.json();setInfo(result);}
  catch{setInfo(previous=>({...previous,dataDir:directory.trim()}));}
  setOpen(false);setMessage(result?.storageWarning||'数据已迁移，后续保存及重新打开软件均使用新目录。');
 }
 const locked=busy||choosing;
 return <>
  <div className="data-directory"><p className="muted small">数据目录：<span>{info?.dataDir||'正在读取…'}</span></p><Button disabled={disabled||busy||!info} onClick={()=>{setDirectory('');setError('');setOpen(true);}}>更改数据目录</Button></div>
  {message&&<p role="status" className="backup-export-result">{message}</p>}
  {open&&<Modal title="更改数据目录" className="data-directory-modal" onClose={()=>{if(!locked)setOpen(false);}}>
   <form onSubmit={move}>
    <p className="muted small directory-current">当前目录：{info?.dataDir}</p>
    <label htmlFor="new-data-directory">新数据目录</label>
    <div className="directory-input-row"><input id="new-data-directory" value={directory} onChange={event=>setDirectory(event.target.value)} placeholder="例如 D:\项目工作台数据" required disabled={locked} autoComplete="off"/>{(info?.canChooseDirectory||window.desktopWorkbench?.chooseDataDirectory)&&<Button type="button" disabled={locked} onClick={browse}>{choosing?'选择窗口已打开…':'选择文件夹'}</Button>}</div>
    <p className="muted small">请选择空文件夹，也可输入尚未创建的文件夹路径。确认后将迁移全部项目、任务、情况说明、历史记录及原目录内已有的备份文件。</p>
    <p className="muted small">后续数据保存到新目录；原目录中的数据文件会在校验完成后移除。取消操作不会改动数据。</p>
    {(error||saveError)&&<p className="inline-error" role="alert">{error||saveError}</p>}
    <footer><Button type="button" disabled={locked} onClick={()=>setOpen(false)}>取消</Button><Button primary type="submit" disabled={locked||!directory.trim()}>{busy?'正在迁移…':'迁移并使用'}</Button></footer>
   </form>
  </Modal>}
 </>;
}
