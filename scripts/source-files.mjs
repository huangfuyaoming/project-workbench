import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
export const sourceRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const roots=['.github','.gitignore','.gitattributes','AGENTS.md','README.md','package.json','pnpm-lock.yaml','pnpm-workspace.yaml','index.html','vite.config.js','launch.mjs','启动网页端.cmd','server.mjs','server-validation.mjs','data-location.mjs','folder-picker.mjs','project-backups.mjs','src','tests','docs','scripts','skills'];
const desktop=['package.json','pnpm-lock.yaml','pnpm-workspace.yaml','electron-builder.json','main.cjs','preload.cjs','prepare.mjs','after-pack.cjs','setup-build-tools.mjs','README.md','assets'];
const excluded=new Set(['node_modules','.git','data','runtime','tools','app','dist','preview-dist','releases','发行版','source-backups','.cache','__pycache__']);
function ignored(name){return excluded.has(name)||/^\.env(?:\.|$)/i.test(name)||/\.(?:sqlite(?:-.*)?|db|log|zip|exe|pem|key|pyc)$/i.test(name)||['data-location.json','server.pid','SOURCE_MANIFEST.json'].includes(name);}
export async function sourceFiles(root=sourceRoot){
 const files=[];
 async function visit(relative){
  const name=path.basename(relative);if(ignored(name))return;
  const full=path.join(root,relative),stat=await fs.lstat(full);
  if(stat.isSymbolicLink())throw Error('源码中不允许链接：'+relative);
  if(stat.isDirectory()){
   for(const entry of (await fs.readdir(full)).sort())await visit(relative+'/'+entry);
  }else if(stat.isFile())files.push(relative.replaceAll('\\','/'));
 }
 for(const entry of [...roots,...desktop.map(name=>'desktop/'+name)])await visit(entry);
 return files.sort();
}
