import {BUILTIN_THEMES,DEFAULT_THEME_ID,FALLBACK_THEME_ID} from './registry.js';
import {COLOR_KEYS,MAX_CUSTOM_THEMES,contrast,parseTemplate,validateTemplate} from './schema.js';

export const APPEARANCE_KEY='workbench-appearance-v1';
const builtinIds=BUILTIN_THEMES.map(theme=>theme.id),listeners=new Set(),animations=new Set();
let initialized=false,snapshot={themeId:DEFAULT_THEME_ID,customThemes:[],warning:''};
export const subscribe=listener=>{listeners.add(listener);return()=>listeners.delete(listener);};
export const getSnapshot=()=>snapshot;
export function getThemes(){return [...BUILTIN_THEMES,...snapshot.customThemes.map(theme=>({...theme,custom:true,rootClass:theme.base==='phantom'?'phantom':'',chromeColor:theme.colors.accent,preview:theme.colors}))];}
export function getActiveTheme(){return getThemes().find(theme=>theme.id===snapshot.themeId)||BUILTIN_THEMES.find(theme=>theme.id===FALLBACK_THEME_ID);}

function readPreference(){
 let raw;
 try{raw=localStorage.getItem(APPEARANCE_KEY);}catch{return {themeId:DEFAULT_THEME_ID,customThemes:[],warning:'无法读取风格偏好；本次仍可切换风格。'};}
 if(!raw)return {themeId:DEFAULT_THEME_ID,customThemes:[],warning:''};
 try{
  const value=JSON.parse(raw);if(value.schemaVersion!==1||!Array.isArray(value.customThemes))throw Error();
  const customThemes=[],seen=new Set(builtinIds);let skipped=value.customThemes.length>MAX_CUSTOM_THEMES;
  for(const entry of value.customThemes.slice(0,MAX_CUSTOM_THEMES)){
   try{const theme=validateTemplate(entry,builtinIds);if(seen.has(theme.id))throw Error();seen.add(theme.id);customThemes.push(theme);}catch{skipped=true;}
  }
  const themeId=seen.has(value.themeId)?value.themeId:FALLBACK_THEME_ID;
  return {themeId,customThemes,warning:skipped||themeId!==value.themeId?'部分风格不可用，已使用可用样式；工作内容不受影响。':''};
 }catch{return {themeId:FALLBACK_THEME_ID,customThemes:[],warning:'风格设置无法读取，已恢复原版样式；工作内容不受影响。'};}
}

function applyAppearance(){
 const root=document.documentElement,theme=getActiveTheme();
 // Touch only owned class names, data attributes and presentation tokens.
 for(const className of new Set(BUILTIN_THEMES.map(item=>item.rootClass).filter(Boolean)))root.classList.toggle(className,className===theme.rootClass);
 root.classList.toggle('theme-custom',!!theme.custom);
 root.dataset.theme=theme.id;root.dataset.themeBase=theme.base;root.dataset.themeMotion=theme.motion;
 for(const key of COLOR_KEYS){const property='--theme-'+key.replace(/[A-Z]/g,letter=>'-'+letter.toLowerCase());if(theme.custom)root.style.setProperty(property,theme.colors[key]);else root.style.removeProperty(property);}
 if(theme.custom)root.style.setProperty('--theme-on-accent',contrast(theme.colors.accent,'#ffffff')>=4.5?'#ffffff':'#111114');
 else root.style.removeProperty('--theme-on-accent');
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme.chromeColor);
 const color=theme.chromeColor.slice(1);
 document.querySelector('link[rel="icon"]')?.setAttribute('href',`data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E${[[3,3],[18,3],[3,18],[18,18]].map(([x,y])=>`%3Crect x='${x}' y='${y}' width='11' height='11' rx='${theme.base==='phantom'?0:2}' fill='%23${color}'/%3E`).join('')}%3C/svg%3E`);
 for(const animation of animations)animation.cancel();animations.clear();
}
function publish(next,persist=true){
 snapshot=next;
 if(persist){try{localStorage.setItem(APPEARANCE_KEY,JSON.stringify({schemaVersion:1,themeId:next.themeId,customThemes:next.customThemes}));snapshot={...next,warning:''};}catch{snapshot={...next,warning:'风格已在本次生效，但暂时无法记住选择；请允许本机存储后重试。'};}}
 applyAppearance();for(const listener of listeners)listener();
}
export function initializeAppearance(){
 if(initialized)return;initialized=true;snapshot=readPreference();applyAppearance();
 window.addEventListener('storage',event=>{if(event.key===APPEARANCE_KEY||event.key===null)publish(readPreference(),false);});
}
export function setTheme(id){
 if(!getThemes().some(theme=>theme.id===id))throw Error('该风格已不存在，请重新选择。');
 publish({...snapshot,themeId:id});
}
export function importTheme(text){
 const theme=parseTemplate(text,builtinIds),existing=snapshot.customThemes.some(item=>item.id===theme.id);
 if(!existing&&snapshot.customThemes.length>=MAX_CUSTOM_THEMES)throw Error('最多可保留 20 个自定义风格，请先移除不需要的风格。');
 const customThemes=existing?snapshot.customThemes.map(item=>item.id===theme.id?theme:item):[...snapshot.customThemes,theme];
 publish({themeId:theme.id,customThemes,warning:''});return theme;
}
export function removeTheme(id){
 if(!snapshot.customThemes.some(theme=>theme.id===id))return;
 publish({...snapshot,themeId:snapshot.themeId===id?FALLBACK_THEME_ID:snapshot.themeId,customThemes:snapshot.customThemes.filter(theme=>theme.id!==id)});
}
export function animatePageEntry(element){
 const motion=getActiveTheme().motion;
 if(!element||motion==='none'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const animation=element.animate([{opacity:motion==='snappy' ? .2 : .7,transform:motion==='snappy'?'translateX(16px)':'translateY(4px)'},{opacity:1,transform:'none'}],{duration:motion==='snappy'?230:160,easing:'cubic-bezier(.16,1,.3,1)'});
 animations.add(animation);animation.finished.catch(()=>{}).finally(()=>animations.delete(animation));return animation;
}
