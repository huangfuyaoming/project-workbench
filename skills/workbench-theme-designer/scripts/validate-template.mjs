import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const [input,explicitRoot]=process.argv.slice(2);
if(!input)throw Error('用法：node validate-template.mjs <模板.json> [仓库目录]');
function findRoot(start){
 let dir=path.resolve(start);
 while(true){
  if(fs.existsSync(path.join(dir,'src/themes/schema.js'))&&fs.existsSync(path.join(dir,'src/themes/registry.js')))return dir;
  const parent=path.dirname(dir);if(parent===dir)return null;dir=parent;
 }
}
const root=explicitRoot?path.resolve(explicitRoot):findRoot(process.cwd())||findRoot(path.dirname(fileURLToPath(import.meta.url)));
if(!root)throw Error('未找到项目仓库，请传入仓库目录作为第二个参数。');
const {parseTemplate}=await import(pathToFileURL(path.join(root,'src/themes/schema.js')).href);
const {BUILTIN_THEMES}=await import(pathToFileURL(path.join(root,'src/themes/registry.js')).href);
const value=parseTemplate(fs.readFileSync(path.resolve(input),'utf8'),BUILTIN_THEMES.map(theme=>theme.id));
console.log('有效模板：'+value.name+' ('+value.id+')');
