export const statuses = ['未开始', '进行中', '已完成', '阻塞', '延期'];
export const dayMs = 86400000;
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
export function validDate(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s+'T00:00:00Z')) && new Date(s+'T00:00:00Z').toISOString().slice(0,10) === s && s >= '1900-01-01' && s <= '2199-12-31'; }
export const addDays = (s, n) => new Date(Date.parse(s+'T00:00:00Z') + n*dayMs).toISOString().slice(0,10);
export const diffDays = (a,b) => Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/dayMs);
export const duration = t => diffDays(t.start,t.end)+1;
export const shortDate = s => s?.slice(5) || '—';
export function upgradeState(s) {
  if(s.schemaVersion===2)return s;
  if(s.schemaVersion!==1)throw Error('不支持的数据版本');
  return {...s,schemaVersion:2,projects:s.projects.map(p=>({...p,parentId:null})),notes:[],settings:{projectsLabel:'我的项目'}};
}
export const projectReadOnly=(projects,p)=>!!p&&(p.archived||!!projects.find(x=>x.id===p.parentId)?.archived);
export const noteText=node=>node?.type==='text'?node.text||'':(node?.content||[]).map(noteText).join(['doc','table','tableRow'].includes(node?.type)?'\n':'');
export function validateTask(t) {
  if (!t || typeof t.name !== 'string' || !t.name.trim() || t.name.length>500) throw Error('请输入任务名称（最多 500 字）');
  if (!validDate(t.start)||!validDate(t.end)||t.end<t.start) throw Error('请输入有效日期，结束日期不能早于开始日期');
  if (!statuses.includes(t.status)|| !Number.isInteger(t.progress)||t.progress<0||t.progress>100) throw Error('请选择有效状态，进度须为 0–100 的整数');
  if ((t.status==='已完成' && t.progress!==100)||(t.status==='未开始' && t.progress!==0)||(t.progress===100 && t.status!=='已完成')) throw Error('状态与进度不一致');
  for(const field of ['owner','category','detail']) if (typeof t[field]!=='string'||t[field].length>10000) throw Error('任务内容格式不正确或过长');
}
export function normalizeProgress(t, field, value) {
  const next={...t,[field]:value};
  if(field==='status'){ if(value==='已完成') next.progress=100; else if(value==='未开始') next.progress=0; else if(next.progress===100) next.progress=99; }
  if(field==='progress'){if(value===100) next.status='已完成'; else if(next.status==='已完成') next.status=value===0?'未开始':'进行中'; else if(value>0&&next.status==='未开始') next.status='进行中'; }
  return next;
}
export function seedState() {
  const d=addDays(today(),-1);
  const rows=[['统一会议时间','前端、后端','dy、ffj',0,1,'已完成',100],['参会人头像显示','前端','dy',1,3,'进行中',60],['转录区域锁定','前端','dy',2,4,'未开始',0],['会议静音管理','前端、后端','dy、ffj',2,7,'进行中',30],['算法性能优化','算法','wwj',0,8,'进行中',45],['声纹匹配调试','算法','wwj',1,6,'阻塞',20]];
  return { schemaVersion:1, revision:0, projects:[{id:'demo-meeting',name:'会议纪要补项',description:'演示项目 · 参考 Excel 字段，可自由修改',demo:true,archived:false},{id:'demo-document',name:'文档解析补项',description:'演示项目 · 试试多项目并行管理',demo:true,archived:false}], tasks: rows.map((r,i)=>({id:'task-'+i,projectId:'demo-meeting',name:r[0],category:r[1],owner:r[2],start:addDays(d,r[3]),end:addDays(d,r[4]),status:r[5],progress:r[6],detail:i===4?'说话人区分、ASR 转录速度、切片与解析效果。此任务为演示数据。':'参考原表任务名称制作的演示任务，可双击编辑。',deleted:false})).concat([{id:'doc-1',projectId:'demo-document',name:'文档解析结果检查',category:'后端',owner:'ffj',start:d,end:addDays(d,4),status:'进行中',progress:25,detail:'演示任务：检查文档解析输出。',deleted:false}]), records:[{id:'record-demo',taskId:'task-4',date:today(),owner:'wwj',done:'完成一轮转录速度测试（演示）',blocker:'长音频耗时偏高',next:'优化切片策略并回归验证',progress:45,previousProgress:30,status:'进行中',createdAt:new Date().toISOString(),synced:true}], history:[] };
}
