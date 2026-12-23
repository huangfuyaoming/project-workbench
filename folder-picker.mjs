import {execFile} from 'node:child_process';

let pending=null;
export function chooseDataDirectory(currentDirectory){
 if(process.platform!=='win32')return Promise.resolve({error:'此系统请直接输入完整的文件夹路径。'});
 if(pending)return Promise.resolve({error:'文件夹选择窗口已打开，请先完成选择。'});
 // Paths are passed through the environment, never interpolated into shell code.
 const script=`$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$picker = New-Object System.Windows.Forms.FolderBrowserDialog
$picker.Description = '选择新的数据目录（请使用空文件夹）'
$picker.SelectedPath = $env:WORKBENCH_PICKER_DIRECTORY
$picker.ShowNewFolderButton = $true
$owner = New-Object System.Windows.Forms.Form
$owner.ShowInTaskbar = $false
$owner.FormBorderStyle = [System.Windows.Forms.FormBorderStyle]::FixedToolWindow
$owner.StartPosition = [System.Windows.Forms.FormStartPosition]::Manual
$owner.Size = New-Object System.Drawing.Size(1, 1)
$area = [System.Windows.Forms.Screen]::FromPoint([System.Windows.Forms.Cursor]::Position).WorkingArea
$owner.Location = New-Object System.Drawing.Point(($area.Left + [int]($area.Width / 2)), ($area.Top + [int]($area.Height / 2)))
$owner.Opacity = 0
$owner.TopMost = $true
try {
 # The service has no browser HWND. An invisible topmost owner keeps its native
 # dialog above the browser and is disposed as soon as selection ends.
 $owner.Show()
 $owner.Activate()
 if ($picker.ShowDialog($owner) -eq [System.Windows.Forms.DialogResult]::OK) {
  [Console]::Write((@{directory=$picker.SelectedPath;canceled=$false} | ConvertTo-Json -Compress))
 } else { [Console]::Write('{"canceled":true}') }
} finally { $picker.Dispose(); $owner.Close(); $owner.Dispose() }`;
 pending=new Promise(resolve=>{
  execFile('powershell.exe',['-NoProfile','-STA','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{windowsHide:true,encoding:'utf8',timeout:300000,maxBuffer:65536,env:{...process.env,WORKBENCH_PICKER_DIRECTORY:currentDirectory}},(error,stdout)=>{
   if(error)return resolve({error:'未完成文件夹选择，可重试或直接输入完整路径。'});
   try{resolve(JSON.parse(stdout.replace(/^\uFEFF/,'')));}catch{resolve({error:'无法读取所选目录，请直接输入完整路径。'});}
  });
 }).finally(()=>{pending=null;});
 return pending;
}
