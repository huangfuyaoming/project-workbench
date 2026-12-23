import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';

const databaseName='workbench.sqlite';
const within=(parent,child)=>{const relative=path.relative(parent,child);return relative!==''&&!relative.startsWith('..'+path.sep)&&relative!=='..'&&!path.isAbsolute(relative);};
function regularDirectory(directory){
 for(let current=directory;;current=path.dirname(current)){
  if(fs.existsSync(current)){const stat=fs.lstatSync(current);if(stat.isSymbolicLink()||!stat.isDirectory())throw Error('请选择普通文件夹，不支持快捷链接或文件路径。');}
  if(path.dirname(current)===current)break;
 }
}
function readLocation(configFile,defaultDirectory){
 if(!fs.existsSync(configFile))return {directory:defaultDirectory,configured:false};
 const value=JSON.parse(fs.readFileSync(configFile,'utf8'));
 if(typeof value.dataDir!=='string'||!path.isAbsolute(value.dataDir))throw Error('数据目录设置无效，请检查 '+configFile);
 return {directory:path.resolve(value.dataDir),configured:true};
}
function openDatabase(file){
 const db=new DatabaseSync(file);
 try{db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA secure_delete=ON');return db;}catch(error){db.close();throw error;}
}
function writeLocation(file,directory){
 const temporary=file+'.'+randomUUID()+'.tmp';
 try{fs.writeFileSync(temporary,JSON.stringify({dataDir:directory},null,2),{encoding:'utf8',flag:'wx',flush:true});fs.renameSync(temporary,file);}
 finally{if(fs.existsSync(temporary))fs.unlinkSync(temporary);}
}

// The location setting stays at a fixed address; it is never part of an imported backup.
export function openStorage({defaultDirectory,configFile}){
 defaultDirectory=path.resolve(defaultDirectory);configFile=path.resolve(configFile);
 const location=readLocation(configFile,defaultDirectory);
 if(location.configured&&!fs.existsSync(path.join(location.directory,databaseName)))throw Error('已设置的数据目录无法读取：'+location.directory+'。请确认磁盘已连接，勿删除或移动数据库。');
 fs.mkdirSync(location.directory,{recursive:true});fs.mkdirSync(path.dirname(configFile),{recursive:true});
 const storage={dataDir:location.directory,db:openDatabase(path.join(location.directory,databaseName)),warning:''};
 if(location.configured){
  try{if(!storage.db.prepare('SELECT body FROM workspace WHERE id=1').get()?.body)throw Error();}
  catch{storage.db.close();throw Error('已设置的数据目录中没有有效的项目数据库：'+location.directory+'。请检查原数据文件。');}
 }
 storage.move=directory=>{
  if(typeof directory!=='string'||!directory.trim()||!path.isAbsolute(directory.trim()))throw Error('请输入完整的数据目录路径，例如 D:\\项目工作台数据。');
  const target=path.resolve(directory.trim()),source=storage.dataDir;
  regularDirectory(target);regularDirectory(source);
  if(path.relative(source,target)==='')throw Error('新目录与当前目录相同，请选择其他文件夹。');
  if(within(source,target)||within(target,source))throw Error('新目录不能是当前数据目录的上级或下级，请另选文件夹。');
  if(within(target,configFile)||target===path.parse(target).root)throw Error('请选择单独的空文件夹作为数据目录。');
  if(fs.existsSync(target)&&fs.readdirSync(target).length)throw Error('目标文件夹不是空文件夹，请新建一个空文件夹；现有文件未改动。');
  const backupRoot=path.join(source,'backups'),backupFiles=[],backupDirectories=[];
  function inspect(directory){
   regularDirectory(directory);backupDirectories.push(path.relative(source,directory));
   for(const item of fs.readdirSync(directory,{withFileTypes:true})){
    const file=path.join(directory,item.name);
    if(item.isSymbolicLink())throw Error('原数据目录中的备份包含链接，无法迁移。');
    if(item.isDirectory())inspect(file);else if(item.isFile())backupFiles.push(path.relative(source,file));else throw Error('原数据目录包含不支持的备份文件。');
   }
  }
  if(fs.existsSync(backupRoot))inspect(backupRoot);
  const madeFiles=[],madeDirectories=[];let nextDb=null;
  try{
   if(!fs.existsSync(target)){fs.mkdirSync(target,{recursive:true});madeDirectories.push(target);}
   const targetDatabase=path.join(target,databaseName);
   // VACUUM INTO yields a complete, consistent database while the old connection remains usable on failure.
   fs.closeSync(fs.openSync(targetDatabase,'wx'));madeFiles.push(targetDatabase);storage.db.prepare('VACUUM main INTO ?').run(targetDatabase);
   for(const relative of backupDirectories){const destination=path.join(target,relative);fs.mkdirSync(destination);madeDirectories.push(destination);}
   for(const relative of backupFiles){const destination=path.join(target,relative);fs.copyFileSync(path.join(source,relative),destination,fs.constants.COPYFILE_EXCL);madeFiles.push(destination);if(!fs.readFileSync(destination).equals(fs.readFileSync(path.join(source,relative))))throw Error('迁移文件校验失败。');}
   nextDb=openDatabase(targetDatabase);
   if(nextDb.prepare('PRAGMA integrity_check').get().integrity_check!=='ok'||nextDb.prepare('SELECT body FROM workspace WHERE id=1').get()?.body!==storage.db.prepare('SELECT body FROM workspace WHERE id=1').get()?.body)throw Error('新目录数据校验失败。');
   nextDb.exec('PRAGMA wal_checkpoint(TRUNCATE)');
   writeLocation(configFile,target);
  }catch(error){
   nextDb?.close();
   // Only remove files created by this attempt, always bounded by the validated target.
   const sidecars=madeFiles.includes(path.join(target,databaseName))?[path.join(target,databaseName+'-wal'),path.join(target,databaseName+'-shm')]:[];
   for(const file of [...madeFiles,...sidecars].reverse())if(within(target,file)&&fs.existsSync(file))try{fs.unlinkSync(file);}catch{}
   for(const directory of madeDirectories.reverse())if(directory===target||within(target,directory))try{fs.rmdirSync(directory);}catch{}
   throw Error('未更改数据目录，原记录仍保留。'+error.message);
  }
  const oldDb=storage.db;storage.db=nextDb;storage.dataDir=target;storage.warning='';
  try{
   oldDb.close();
   for(const relative of [databaseName,databaseName+'-wal',databaseName+'-shm',...backupFiles]){
    const file=path.resolve(source,relative);if(!within(source,file))throw Error('旧文件路径无效');if(fs.existsSync(file))fs.unlinkSync(file);
   }
   for(const relative of backupDirectories.reverse()){const directory=path.resolve(source,relative);if(within(source,directory))fs.rmdirSync(directory);}
   if(!fs.readdirSync(source).length)fs.rmdirSync(source);
  }catch{storage.warning='新目录已启用，旧目录中部分文件未能移除：'+source+'。这些文件不会再更新。';}
  return storage;
 };
 return storage;
}
