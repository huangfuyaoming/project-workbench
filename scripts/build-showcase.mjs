import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

const docs=new URL('../docs/',import.meta.url);
const source=await fs.readFile(new URL('showcase.html',docs),'utf8');
const target=new URL('project-overview.html',docs);
const images=new Set(source.match(/screenshots\/(?:tasks|notes|gantt)-(?:classic|phantom|warhammer)\.png/g));
assert.equal(images.size,9,'需要三种风格各三个页面的截图');
const embedded=new Map();
for(const name of images){
 const bytes=await fs.readFile(new URL(name,docs));
 embedded.set(name,'data:image/png;base64,'+bytes.toString('base64'));
}
const output=source.replace(/screenshots\/[a-z-]+\.png/g,name=>embedded.get(name));
await fs.writeFile(target,output);
console.log('Generated docs/project-overview.html with 9 embedded screenshots');

if(process.argv.includes('--check')){
 const {chromium}=await import('playwright');
 const browser=await chromium.launch({headless:true});
 try{
  for(const [width,height] of [[1440,900],[390,844]]){
   const page=await browser.newPage({viewport:{width,height},offline:true});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto(target.href);
   const tabs=page.locator('.tools button');
   const cards=page.locator('.picture');
   for(let i=0;i<3;i++){
    await tabs.nth(i).click();
    const layout=await page.evaluate(async()=>{
     const shots=[...document.querySelectorAll('.picture img')];
     await Promise.all(shots.map(img=>img.decode()));
     return {width:document.documentElement.scrollWidth,distinct:new Set(shots.map(img=>img.src)).size,
      visible:shots.filter(img=>img.getBoundingClientRect().bottom<=innerHeight).length};
    });
    assert.ok(layout.width<=width,'介绍页出现横向溢出');
    assert.equal(layout.distinct,3);
    if(width>=1000)assert.equal(layout.visible,3,'桌面首屏应展示三张截图');
    await cards.first().click();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#large').getAttribute('alt'),await cards.nth(1).locator('img').getAttribute('alt'));
    await page.locator('dialog .items button').last().click();
    assert.equal(await page.evaluate(()=>document.querySelector('#large').src===document.querySelectorAll('.picture img')[2].src),true);
    await page.locator('#close').click();
   }
   assert.deepEqual(errors,[]);
   console.log('Offline gallery OK at '+width+'x'+height);
   await page.close();
  }
 }finally{await browser.close();}
}
