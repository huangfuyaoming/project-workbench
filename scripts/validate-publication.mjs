import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {sourceFiles,sourceRoot} from './source-files.mjs';
const includeScreenshots=process.argv.includes('--with-screenshots');
const files=await sourceFiles();
const forbidden=/(?:^|\/)(?:node_modules|data|browser|runtime|tools|releases|发行版)(?:\/|$)|(?:^|\/)data-location\.json$|\.(?:sqlite(?:-.*)?|db|log|exe|zip|pem|key)$/i;
for(const file of files)if(forbidden.test(file))throw Error('禁止发布运行数据：'+file);
const missing=[];
for(const relative of files.filter(f=>f.endsWith('.md'))){
 const content=await fs.readFile(path.join(sourceRoot,relative),'utf8');
 for(const match of content.matchAll(/!?\[[^\]\n]*\]\(([^)\n]+)\)/g)){
  let href=match[1].split(' "')[0];if(/^(?:https?:|mailto:|#)/.test(href))continue;href=decodeURIComponent(href.split('#')[0]);
  if(!includeScreenshots&&href.includes('screenshots/'))continue;
  if(href.includes('<')||href.includes('>'))continue;
  try{await fs.access(path.resolve(path.dirname(path.join(sourceRoot,relative)),href));}catch{missing.push(relative+' → '+href);}
 }
}
if(missing.length)throw Error('失效本地链接：\n'+missing.join('\n'));
if(includeScreenshots){const report=JSON.parse(await fs.readFile(path.join(sourceRoot,'docs/screenshots/capture-report.json'),'utf8'));if(report.result!=='passed'||report.screenshots.length!==11)throw Error('截图验证报告不完整');await fs.access(path.join(sourceRoot,'docs/user-manual.html'));}
console.log('Publication files: '+files.length+'; local links and excluded-data checks passed.');
