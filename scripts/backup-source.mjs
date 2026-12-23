// Manual source snapshot only. It never opens the app database or data-directory configuration.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {crc32,deflateRawSync} from 'node:zlib';
import {sourceFiles,sourceRoot} from './source-files.mjs';
const sha=data=>createHash('sha256').update(data).digest('hex');
const date=new Date().toISOString().replace(/[:.]/g,'-');
const output=path.resolve(process.argv[2]||path.join(sourceRoot,'source-backups','project-workbench-source-'+date+'.zip'));
if(path.extname(output).toLowerCase()!=='.zip')throw Error('输出文件须为 .zip');
const entries=[],manifest={schemaVersion:1,sourceOnly:true,createdAt:new Date().toISOString(),files:[]};
for(const name of await sourceFiles()){
 const data=await fs.readFile(path.join(sourceRoot,name));
 manifest.files.push({path:name,bytes:data.length,sha256:sha(data)});
 entries.push({name:'project-workbench/'+name,data});
}
entries.push({name:'project-workbench/SOURCE_MANIFEST.json',data:Buffer.from(JSON.stringify(manifest,null,2)+'\n')});
// ZIP32 with UTF-8 paths and no absolute entries; no external archiver dependency.
if(entries.length>=65535)throw Error('源码文件数超出 ZIP32 限制');
const locals=[],central=[];let offset=0;
for(const entry of entries){
 const name=Buffer.from(entry.name),compressed=deflateRawSync(entry.data);
 const checksum=crc32(entry.data),local=Buffer.alloc(30),header=Buffer.alloc(46);
 local.writeUInt32LE(0x04034b50);local.writeUInt16LE(20,4);local.writeUInt16LE(0x800,6);local.writeUInt16LE(8,8);
 local.writeUInt16LE(33,12);local.writeUInt32LE(checksum,14);local.writeUInt32LE(compressed.length,18);local.writeUInt32LE(entry.data.length,22);local.writeUInt16LE(name.length,26);
 header.writeUInt32LE(0x02014b50);header.writeUInt16LE(20,4);header.writeUInt16LE(20,6);header.writeUInt16LE(0x800,8);header.writeUInt16LE(8,10);header.writeUInt16LE(33,14);
 header.writeUInt32LE(checksum,16);header.writeUInt32LE(compressed.length,20);header.writeUInt32LE(entry.data.length,24);header.writeUInt16LE(name.length,28);header.writeUInt32LE(offset,42);
 locals.push(local,name,compressed);central.push(header,name);offset+=local.length+name.length+compressed.length;
 if(offset>=0xffffffff)throw Error('源码体积超出 ZIP32 限制');
}
const directory=Buffer.concat(central),end=Buffer.alloc(22);
end.writeUInt32LE(0x06054b50);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);
const archive=Buffer.concat([...locals,directory,end]);
await fs.mkdir(path.dirname(output),{recursive:true});
await fs.writeFile(output,archive,{flag:'wx'});
await fs.writeFile(output+'.sha256',sha(archive)+'  '+path.basename(output)+'\n',{flag:'wx'});
console.log('Source files: '+manifest.files.length+'; ZIP bytes: '+archive.length);
console.log(output);
