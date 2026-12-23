import fs from 'node:fs';
import path from 'node:path';
import {removeProjectData} from './src/project-data.js';

export function listBackups(dataDir){
 const dir=path.join(dataDir,'backups');
 return fs.existsSync(dir)?fs.readdirSync(dir).filter(name=>name.endsWith('.json')).sort().reverse():[];
}

// No backups are created. Existing application-owned snapshots lose the deleted branch too.
export function purgeProjectBackups(dataDir,ids){
 const dir=path.resolve(dataDir,'backups');
 if(!fs.existsSync(dir))return;
 const plans=fs.readdirSync(dir).filter(name=>/\.json(?:\.tmp)?(?:\.purging)*$/.test(name)).map(name=>{
  const file=path.resolve(dir,name);
  if(path.dirname(file)!==dir||fs.lstatSync(file).isSymbolicLink())throw Error('旧备份路径无效，项目尚未删除');
  let state;
  try{state=JSON.parse(fs.readFileSync(file,'utf8'));if(![1,2].includes(state.schemaVersion)||!['projects','tasks','records','history'].every(key=>Array.isArray(state[key])))throw Error();}
  catch{throw Error(`无法读取旧备份“${name}”，项目尚未删除，请检查该文件后重试`);}
  const next=removeProjectData(state,ids);
  return {file,content:JSON.stringify(next,null,2),changed:JSON.stringify(next)!==JSON.stringify(state)};
 }).filter(plan=>plan.changed);
 for(const {file,content} of plans){
  const temporary=file+'.purging';
  try{fs.writeFileSync(temporary,content,{flag:'w'});fs.renameSync(temporary,file);}
  catch{if(fs.existsSync(temporary))fs.unlinkSync(temporary);throw Error('旧备份清理未完成，项目尚未删除，请重试');}
 }
}
