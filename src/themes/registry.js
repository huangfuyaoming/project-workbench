// Advanced built-in themes are registered here; UI cards are generated automatically.
export const BUILTIN_THEMES=Object.freeze([
 {id:'classic',name:'原版清爽',description:'浅色背景、青绿色控件，简洁清晰。',base:'classic',rootClass:'',motion:'none',chromeColor:'#087f80',preview:{background:'#f1f5f8',surface:'#ffffff',sidebar:'#e4edf1',accent:'#087f80'}},
 {id:'phantom',name:'P5 红黑',description:'红黑白、斜切纸片与短促动效。',base:'phantom',rootClass:'phantom',motion:'snappy',chromeColor:'#e60924',preview:{background:'#e60924',surface:'#ffffff',sidebar:'#111114',accent:'#e60924'}},
 {id:'warhammer',name:'战锤 40K',description:'铸铁、旧金与暗红，哥特档案与米白纸面。',base:'classic',rootClass:'warhammer',motion:'gentle',chromeColor:'#b49a65',preview:{background:'#171b20',surface:'#20252b',sidebar:'#10161a',accent:'#b49a65'}}
]);
export const DEFAULT_THEME_ID='phantom';
export const FALLBACK_THEME_ID='classic';
export const EXAMPLE_TEMPLATE={
 schemaVersion:1,id:'custom-mist-blue',name:'雾蓝',description:'柔和的蓝灰背景与深蓝色控件。',base:'classic',motion:'gentle',
 colors:{accent:'#285e88',background:'#edf2f7',surface:'#ffffff',text:'#223247',muted:'#56667a',border:'#cbd5e1',sidebar:'#e3ebf3',sidebarText:'#294057'}
};
