import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const desktop=path.dirname(fileURLToPath(import.meta.url));
const NODE_VERSION='24.19.0',RCEDIT_VERSION='5.0.2';
const NODE_SHA256='3602f2bb1a10f2cbab4c36886218a33c1ab3db87290e73b033c46c77147d0237';
const RCEDIT_SHA512='760cacc5a797678b272e93e39fc695b47bd90c2c7e69172f65b696060975a6853a38fbacb4cbce923f5af59a80490ea2e58e6ccc9d772d2be09443b0ae6814c4';
const args=process.argv.slice(2),options={};
for(let i=0;i<args.length;i+=2){
 if(!['--node-dir','--rcedit-tgz'].includes(args[i])||!args[i+1])throw Error('参数：--node-dir <离线 Node 目录> --rcedit-tgz <离线 rcedit.tgz>');
 options[args[i]]=path.resolve(args[i+1]);
}
const hash=(data,algorithm)=>createHash(algorithm).update(data).digest('hex');
async function download(url){
 const response=await fetch(url,{signal:AbortSignal.timeout(180000)});
 if(!response.ok)throw Error('下载失败 '+response.status+': '+url);
 return Buffer.from(await response.arrayBuffer());
}
let node,license;
if(options['--node-dir']){
 node=await fs.readFile(path.join(options['--node-dir'],'node.exe'));
 license=await fs.readFile(path.join(options['--node-dir'],'LICENSE'));
 console.log('使用用户指定的离线 Node 运行库；请确保来源为官方 Node '+NODE_VERSION+' Windows x64。');
}else{
 const base='https://nodejs.org/dist/v'+NODE_VERSION+'/';
 const sums=(await download(base+'SHASUMS256.txt')).toString('utf8');
 async function verified(name){
  const expected=sums.split(/\r?\n/).map(line=>line.trim().split(/\s+/)).find(parts=>parts[1]===name)?.[0];
  if(!expected)throw Error('官方校验清单中缺少 '+name);
  const data=await download(base+name);
  if(hash(data,'sha256')!==expected)throw Error('Node 文件校验失败：'+name);
  return data;
 }
 node=await verified('win-x64/node.exe');
 // Keep the matching release license in source control; no runtime executable is archived.
 license=await fs.readFile(path.join(desktop,'assets','node-LICENSE.txt'));
}
if(node[0]!==0x4d||node[1]!==0x5a||license.length<1000)throw Error('无效运行库或许可证');
if(hash(node,'sha256')!==NODE_SHA256)throw Error('Node 与已验证的 24.19.0 Windows x64 运行库不一致');
const archive=options['--rcedit-tgz']?await fs.readFile(options['--rcedit-tgz']):await download('https://registry.npmjs.org/rcedit/-/rcedit-'+RCEDIT_VERSION+'.tgz');
if(hash(archive,'sha512')!==RCEDIT_SHA512)throw Error('rcedit SHA512 校验失败');
const tar=gunzipSync(archive),wanted=new Map([['package/bin/rcedit-x64.exe',null],['package/LICENSE',null]]);
// Extract two known regular files; ignore all archive-provided paths and links.
for(let offset=0;offset+512<=tar.length;){
 const header=tar.subarray(offset,offset+512);
 if(header.every(byte=>byte===0))break;
 const name=header.subarray(0,100).toString().split('\0')[0];
 const size=parseInt(header.subarray(124,136).toString().replace(/\0/g,'').trim()||'0',8);
 if(!Number.isSafeInteger(size)||size<0||offset+512+size>tar.length)throw Error('无效 TAR 文件');
 if(wanted.has(name)){
  if(![0,48].includes(header[156]))throw Error('构建工具不是普通文件');
  wanted.set(name,tar.subarray(offset+512,offset+512+size));
 }
 offset+=512+Math.ceil(size/512)*512;
}
if([...wanted.values()].some(value=>!value))throw Error('构建工具不完整');
const outputs=[['runtime/node.exe',node],['runtime/LICENSE',license],...Array.from(wanted,([name,data])=>['tools/rcedit/'+name,data])];
for(const [relative,data]of outputs){
 const target=path.join(desktop,relative);
 await fs.mkdir(path.dirname(target),{recursive:true});
 await fs.writeFile(target,data);
}
console.log('Windows x64 构建工具准备完成（仅构建时使用，不含用户数据）。');
