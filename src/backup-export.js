import {currentNoteState} from './note-data.js';

// Invoke the picker directly from the click, before any asynchronous work, so
// browsers retain the user gesture required for choosing a save location.
export async function exportBackup(state,name,sourceName=null) {
 if(window.desktopWorkbench?.exportBackup)return window.desktopWorkbench.exportBackup(name,sourceName);
 if(typeof window.showSaveFilePicker!=='function')throw Error('当前浏览器无法选择保存位置，请使用桌面版，或用 Edge / Chrome 打开本机网页版。');
 let handle;
 try{
  handle=await window.showSaveFilePicker({id:'workbench-backup',suggestedName:name,startIn:'documents',excludeAcceptAllOption:true,types:[{description:'项目工作台备份',accept:{'application/json':['.json']}}]});
 }catch(error){if(error.name==='AbortError')return {canceled:true};throw error;}
 const content=typeof state==='function'?await state():state;
 const writable=await handle.createWritable();
 try{await writable.write(JSON.stringify(currentNoteState(content),null,2));await writable.close();}
 catch(error){await writable.abort().catch(()=>{});throw error;}
 return {canceled:false,fileName:handle.name};
}
