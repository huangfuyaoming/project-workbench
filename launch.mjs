import {spawn} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const port=Number(process.env.PORT||4318);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('PORT 必须是 1～65535 的整数。');
const url='http://127.0.0.1:'+port;
async function ready(){
 try{
  const response=await fetch(url+'/api/info',{signal:AbortSignal.timeout(1000)});
  const info=await response.json();
  return typeof info.appRoot==='string'&&path.resolve(info.appRoot)===root;
 }catch{return false;}
}
if(!await ready()){
 if(!fs.existsSync(path.join(root,'dist','index.html')))throw Error('请先在源码根目录执行 pnpm install --frozen-lockfile 和 pnpm build。');
 const stdout=fs.openSync(path.join(root,'server.log'),'a');
 const stderr=fs.openSync(path.join(root,'server-error.log'),'a');
 const server=spawn(process.execPath,['server.mjs'],{cwd:root,detached:true,windowsHide:true,stdio:['ignore',stdout,stderr]});
 server.on('error',error=>console.error('启动失败：',error.message));
 server.unref();
 if(server.pid)fs.writeFileSync(path.join(root,'server.pid'),String(server.pid));
 fs.closeSync(stdout);fs.closeSync(stderr);
 let started=false;
 for(let i=0;i<30;i++){
  if(await ready()){started=true;break;}
  await new Promise(resolve=>setTimeout(resolve,200));
 }
 if(!started)throw Error('启动失败：请检查端口 '+port+' 是否被其他副本占用，并查看 server-error.log。可通过 PORT 环境变量换端口。');
}
console.log('Ready: '+url);
if(!process.argv.includes('--no-browser')){
 const command=process.platform==='win32'?'rundll32.exe':process.platform==='darwin'?'open':'xdg-open';
 const args=process.platform==='win32'?['url.dll,FileProtocolHandler',url]:[url];
 const browser=spawn(command,args,{detached:true,windowsHide:true,stdio:'ignore'});
 browser.on('error',()=>console.log('请在浏览器打开上面的地址。'));browser.unref();
}
