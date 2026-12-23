import test from 'node:test';
import assert from 'node:assert/strict';
import {exportBackup} from '../src/backup-export.js';
const state={schemaVersion:2,projects:[{id:'p',name:'项目'}],history:[],notes:[{id:'old',projectId:'p',content:'旧说明'},{id:'new',projectId:'p',content:'当前说明'}]};

test('用户先选保存位置，再写入完整备份并关闭文件；只包含当前说明',async()=>{
 const calls=[];let written;
 globalThis.window={showSaveFilePicker:async options=>{calls.push('pick');assert.equal(options.suggestedName,'备份.json');return {name:'自选位置.json',createWritable:async()=>({write:async value=>{written=JSON.parse(value);calls.push('write');},close:async()=>calls.push('close')})};}};
 try{const result=await exportBackup(async()=>{calls.push('read');return state;},'备份.json');assert.deepEqual(calls,['pick','read','write','close']);assert.deepEqual(written.notes,[state.notes[1]]);assert.equal(result.fileName,'自选位置.json');assert.equal(result.canceled,false);}finally{delete globalThis.window;}
});
test('取消保存位置选择不读取或写入内容；写入失败会中止文件流',async()=>{
 globalThis.window={showSaveFilePicker:async()=>{throw new DOMException('canceled','AbortError');}};
 try{
  assert.deepEqual(await exportBackup(()=>{throw Error('不应读取');},'备份.json'),{canceled:true});
  let aborted=false;
  window.showSaveFilePicker=async()=>({createWritable:async()=>({write:async()=>{throw Error('磁盘已满');},abort:async()=>{aborted=true;}})});
  await assert.rejects(exportBackup(state,'备份.json'),/磁盘已满/);assert.equal(aborted,true);
 }finally{delete globalThis.window;}
});
test('桌面版使用独立保存对话框；不支持选择路径的浏览器给出明确提示',async()=>{
 globalThis.window={desktopWorkbench:{exportBackup:async(name,sourceName)=>({name,sourceName,canceled:true})},showSaveFilePicker:()=>{throw Error('不应调用浏览器选择器');}};
 try{assert.deepEqual(await exportBackup(state,'备份.json','旧备份.json'),{name:'备份.json',sourceName:'旧备份.json',canceled:true});window={};await assert.rejects(exportBackup(state,'备份.json'),/当前浏览器无法选择保存位置/);}finally{delete globalThis.window;}
});
