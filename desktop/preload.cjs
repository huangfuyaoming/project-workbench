const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('desktopWorkbench',{
 closeWindow(){ipcRenderer.send('workbench:request-close');},
 chooseDataDirectory(){return ipcRenderer.invoke('workbench:choose-data-directory');},
 exportBackup(name,sourceName=null){return ipcRenderer.invoke('workbench:export-backup',{name,sourceName});},
 onCloseRequested(listener){const handler=(_event,id)=>listener(id);ipcRenderer.on('workbench:before-close',handler);return()=>ipcRenderer.removeListener('workbench:before-close',handler);},
 respondToClose(id,ok){if(typeof id==='string'&&typeof ok==='boolean')ipcRenderer.send('workbench:close-result',{id,ok});}
});
