const nodeTypes=new Set(['doc','paragraph','text','hardBreak','bulletList','orderedList','listItem','heading','blockquote','codeBlock','horizontalRule','table','tableRow','tableCell','tableHeader']);
const markTypes=new Set(['bold','italic','strike','underline','code','textStyle']);
export function validateNote(content){
 if(!content||content.type!=='doc'||JSON.stringify(content).length>250000)throw Error('情况说明格式无效或内容超过 25 万字符');
 let count=0;
 function visit(node,depth=0){
  if(!node||depth>30||++count>15000||!nodeTypes.has(node.type))throw Error('情况说明含有不支持的内容');
  if(node.text!==undefined&&(node.type!=='text'||typeof node.text!=='string'))throw Error('情况说明文本无效');
  if(node.attrs){
   if(typeof node.attrs!=='object'||Array.isArray(node.attrs))throw Error('内容属性无效');
   for(const [key,value] of Object.entries(node.attrs)){
    if(!['level','start','language','colspan','rowspan','colwidth','textAlign','align'].includes(key))throw Error('不支持的内容属性');
    if(value===null)continue;
    if(['level','start','colspan','rowspan'].includes(key)&&(!Number.isInteger(value)||value<1||value>10000))throw Error('段落或表格格式无效');
    if(key==='colwidth'&&(!Array.isArray(value)||value.length>100||value.some(n=>!Number.isInteger(n)||n<0||n>10000)))throw Error('表格宽度无效');
    if(key==='language'&&(typeof value!=='string'||value.length>50))throw Error('代码语言无效');
    if(['textAlign','align'].includes(key)&&!['left','right','center','justify'].includes(value))throw Error('对齐格式无效');
   }
  }
  if(node.marks){if(!Array.isArray(node.marks))throw Error('文字格式无效');for(const mark of node.marks){if(!markTypes.has(mark.type))throw Error('不支持的文字格式');if(mark.attrs){if(mark.type!=='textStyle'||Object.keys(mark.attrs).some(k=>k!=='color'))throw Error('文字属性无效');const c=mark.attrs.color;if(c!==null&&c!==undefined&&(typeof c!=='string'||!/^#[0-9a-f]{3,8}$|^[a-z]{1,20}$|^(?:rgb|hsl)a?\([\d.,%\s+-]+\)$/i.test(c)))throw Error('字体颜色无效');}}}
  if(node.content){if(!Array.isArray(node.content))throw Error('说明段落无效');for(const child of node.content)visit(child,depth+1);}
 }
 visit(content);return content;
}
