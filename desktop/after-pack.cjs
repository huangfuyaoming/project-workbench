const path=require('node:path');
const {spawnSync}=require('node:child_process');
// Native resource editing avoids loading several complete copies of Electron into memory.
module.exports=async function afterPack(context){
 if(context.electronPlatformName!=='win32')return;
 const executable=path.join(context.appOutDir,`${context.packager.appInfo.productFilename}.exe`);
 const editor=path.join(__dirname,'tools','rcedit','package','bin','rcedit-x64.exe');
 const version=context.packager.appInfo.version;
 const result=spawnSync(editor,[executable,'--set-icon',path.join(__dirname,'assets','icon.ico'),'--set-version-string','FileDescription','项目工作台','--set-version-string','ProductName','项目工作台','--set-version-string','CompanyName','项目工作台','--set-version-string','InternalName','ProjectWorkbench','--set-version-string','OriginalFilename','ProjectWorkbench.exe','--set-version-string','LegalCopyright','项目工作台','--set-file-version',version,'--set-product-version',version],{windowsHide:true,stdio:'inherit'});
 if(result.error)throw result.error;
 if(result.status!==0)throw Error('Windows 图标与版本信息写入失败');
};
