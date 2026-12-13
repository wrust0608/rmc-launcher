const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('rmc',{
 call:(cmd,value)=>ipcRenderer.invoke('rmc',cmd,value),
 onStatus:fn=>ipcRenderer.on('status',(_,s)=>fn(s)),
 releases:()=>ipcRenderer.invoke('releases')
})
