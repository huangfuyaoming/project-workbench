export const TEMPLATE_VERSION=1;
export const MAX_TEMPLATE_BYTES=20*1024;
export const MAX_CUSTOM_THEMES=20;
export const COLOR_KEYS=['accent','background','surface','text','muted','border','sidebar','sidebarText'];
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const exactKeys=(value,allowed)=>Object.keys(value).every(key=>allowed.includes(key));

function luminance(hex){
 const channels=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
 return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;
}
export function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}

// Imported templates contain data only. Never accept arbitrary CSS, markup or scripts.
export function validateTemplate(value,reservedIds=['classic','phantom']){
 if(!object(value)||!exactKeys(value,['schemaVersion','id','name','description','base','motion','colors']))throw Error('风格文件包含不支持的字段，请使用下载的示例模板。');
 if(value.schemaVersion!==TEMPLATE_VERSION)throw Error('暂不支持该风格文件版本。');
 if(typeof value.id!=='string'||!/^custom-[a-z0-9][a-z0-9-]{0,31}$/.test(value.id)||reservedIds.includes(value.id))throw Error('风格标识须以 custom- 开头，后面使用小写字母、数字或短横线。');
 if(typeof value.name!=='string'||!value.name.trim()||value.name.trim().length>24)throw Error('风格名称须为 1～24 个字符。');
 if(typeof value.description!=='string'||value.description.length>100)throw Error('风格说明须为不超过 100 个字符的文字。');
 if(!['classic','phantom'].includes(value.base))throw Error('基础样式请选择 classic 或 phantom。');
 if(!['none','gentle','snappy'].includes(value.motion))throw Error('动效请选择 none、gentle 或 snappy。');
 if(!object(value.colors)||!exactKeys(value.colors,COLOR_KEYS)||COLOR_KEYS.some(key=>!/^#[0-9a-f]{6}$/i.test(value.colors[key]||'')))throw Error('请完整填写 8 项颜色，每项使用 # 开头的六位色号。');
 const c=Object.fromEntries(COLOR_KEYS.map(key=>[key,value.colors[key].toLowerCase()]));
 for(const [foreground,background,label] of [['text','surface','正文'],['text','background','页面标题'],['muted','surface','辅助文字'],['sidebarText','sidebar','侧栏文字'],['accent','surface','强调色文字']]){
  if(contrast(c[foreground],c[background])<4.5)throw Error(`${label}与背景的对比度不足，请使用更容易辨认的颜色。`);
 }
 return {schemaVersion:TEMPLATE_VERSION,id:value.id,name:value.name.trim(),description:value.description.trim(),base:value.base,motion:value.motion,colors:c};
}

export function parseTemplate(text,reservedIds){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_TEMPLATE_BYTES)throw Error('风格文件不能超过 20KB。');
 let parsed;try{parsed=JSON.parse(text.replace(/^\uFEFF/,''));}catch{throw Error('无法读取风格文件，请选择有效的 JSON 模板。');}
 return validateTemplate(parsed,reservedIds);
}
