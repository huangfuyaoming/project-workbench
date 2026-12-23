import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {sourceFiles,sourceRoot} from './source-files.mjs';
const root=path.resolve(process.argv[2]||sourceRoot);
const manifest=JSON.parse(await fs.readFile(path.join(root,'SOURCE_MANIFEST.json'),'utf8'));
if(manifest.schemaVersion!==1||manifest.sourceOnly!==true||!Array.isArray(manifest.files))throw Error('无效源码清单');
const expected=new Set();
for(const entry of manifest.files){
 if(typeof entry.path!=='string'||!/^[^:]+$/.test(entry.path)||entry.path.includes('\\')||entry.path.startsWith('/')||entry.path.split('/').some(p=>!p||p==='.'||p==='..')||expected.has(entry.path))throw Error('无效文件路径');
 expected.add(entry.path);
 const file=await fs.readFile(path.join(root,entry.path));
 if(file.length!==entry.bytes||createHash('sha256').update(file).digest('hex')!==entry.sha256)throw Error('文件校验失败：'+entry.path);
}
const actual=await sourceFiles(root);
if(actual.length!==expected.size||actual.some(name=>!expected.has(name)))throw Error('源码文件集合已变化');
console.log('Verified '+expected.size+' source files.');
