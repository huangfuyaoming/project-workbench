import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTemplate,validateTemplate,contrast,MAX_TEMPLATE_BYTES} from '../src/themes/schema.js';
import {BUILTIN_THEMES,DEFAULT_THEME_ID,FALLBACK_THEME_ID,EXAMPLE_TEMPLATE} from '../src/themes/registry.js';

test('built-in themes and the downloadable template have valid identities',()=>{
 const ids=BUILTIN_THEMES.map(t=>t.id);
 assert.equal(new Set(ids).size,ids.length);
 assert.ok(ids.includes(DEFAULT_THEME_ID));assert.ok(ids.includes(FALLBACK_THEME_ID));
 assert.deepEqual(parseTemplate('\uFEFF'+JSON.stringify(EXAMPLE_TEMPLATE)),EXAMPLE_TEMPLATE);
 for(const base of ['classic','phantom'])for(const motion of ['none','gentle','snappy'])assert.equal(validateTemplate({...EXAMPLE_TEMPLATE,base,motion}).base,base);
 assert.equal(contrast('#000000','#ffffff'),21);
});
test('import rejects scripts, CSS, unsupported schema and invalid identifiers',()=>{
 for(const change of [{css:'body{display:none}'},{script:'alert(1)'},{schemaVersion:2},{id:'classic'},{id:'../outside'},{base:'unknown'},{motion:'flash'},{name:''},{description:'x'.repeat(101)}])assert.throws(()=>validateTemplate({...EXAMPLE_TEMPLATE,...change}));
 assert.throws(()=>parseTemplate('{bad json'));
 assert.throws(()=>parseTemplate('null'));
 assert.throws(()=>parseTemplate(' '.repeat(MAX_TEMPLATE_BYTES+1)));
 assert.throws(()=>parseTemplate('中'.repeat(MAX_TEMPLATE_BYTES/3+1)));
 assert.throws(()=>validateTemplate({...EXAMPLE_TEMPLATE,colors:{...EXAMPLE_TEMPLATE.colors,css:'url(http://example.com)'}}));
});
test('import requires complete, readable colors and normalizes text',()=>{
 for(const colors of [{...EXAMPLE_TEMPLATE.colors,accent:'red'},{...EXAMPLE_TEMPLATE.colors,accent:'#ffffff'},{...EXAMPLE_TEMPLATE.colors,text:'#ffffff'},{...EXAMPLE_TEMPLATE.colors,muted:'#eeeeee'},{...EXAMPLE_TEMPLATE.colors,background:'#223247'},{...EXAMPLE_TEMPLATE.colors,sidebarText:'#e3ebf3'}])assert.throws(()=>validateTemplate({...EXAMPLE_TEMPLATE,colors}));
 const missing={...EXAMPLE_TEMPLATE.colors};delete missing.border;
 assert.throws(()=>validateTemplate({...EXAMPLE_TEMPLATE,colors:missing}));
 const clean=validateTemplate({...EXAMPLE_TEMPLATE,name:'  雾蓝  ',description:'  可读配色  ',colors:{...EXAMPLE_TEMPLATE.colors,accent:'#285E88'}});
 assert.equal(clean.name,'雾蓝');assert.equal(clean.description,'可读配色');assert.equal(clean.colors.accent,'#285e88');
});
