import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {build} from 'esbuild';
const desktop=path.dirname(fileURLToPath(import.meta.url)),root=path.dirname(desktop),appDir=path.join(desktop,'app');
const version=JSON.parse(fs.readFileSync(path.join(desktop,'package.json'),'utf8')).version;
// The staging directory is assembled from an explicit allowlist. Never copy web user data.
fs.mkdirSync(path.join(appDir,'backend'),{recursive:true});fs.mkdirSync(path.join(appDir,'assets'),{recursive:true});
const vite=spawnSync(process.execPath,['--max-old-space-size=192',path.join(root,'node_modules','vite','bin','vite.js'),'build','--outDir',path.join(appDir,'web'),'--emptyOutDir','--minify','false','--target','esnext'],{cwd:root,stdio:'inherit',windowsHide:true});
if(vite.status!==0)throw Error('网页构建失败');
await build({entryPoints:[path.join(root,'server.mjs')],outfile:path.join(appDir,'backend','server.mjs'),bundle:true,platform:'node',format:'esm',target:'node24',define:{'process.env.PROJECT_EMPTY_WORKSPACE':'"1"'},treeShaking:true,minifySyntax:true});
for(const file of ['main.cjs','preload.cjs'])fs.copyFileSync(path.join(desktop,file),path.join(appDir,file));
fs.copyFileSync(path.join(desktop,'assets','icon.png'),path.join(appDir,'assets','icon.png'));
fs.writeFileSync(path.join(appDir,'package.json'),JSON.stringify({name:'project-workbench',productName:'项目工作台',version,description:'离线项目管理工具',author:'项目工作台',license:'UNLICENSED',main:'main.cjs'},null,2));
const licenses=[];
function collect(dir){for(const item of fs.readdirSync(dir,{withFileTypes:true})){if(item.isSymbolicLink())continue;const file=path.join(dir,item.name);if(item.isDirectory())collect(file);else if(/^(LICENSE|LICENCE|COPYING)(\.|$)/i.test(item.name)&&fs.statSync(file).size<150000)licenses.push(`\n===== ${path.relative(path.join(root,'node_modules'),file)} =====\n${fs.readFileSync(file,'utf8')}`);}}
collect(path.join(root,'node_modules','.pnpm'));fs.writeFileSync(path.join(appDir,'THIRD-PARTY-NOTICES.txt'),licenses.join('\n'));
if(!fs.existsSync(path.join(desktop,'runtime','node.exe'))||!fs.existsSync(path.join(desktop,'runtime','LICENSE')))throw Error('缺少随包运行环境或许可证');
console.log('Desktop staging ready: '+appDir);
