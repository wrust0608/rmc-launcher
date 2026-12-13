// RMC fork of HeliosLauncher — Daniel D. Scalzi (MIT)
const {app,BrowserWindow,ipcMain,Menu}=require('electron')
const path=require('path'),os=require('os'),crypto=require('crypto')
const base=path.join(process.env.APPDATA,'.rmclauncher')
app.setPath('userData',base)
const C=require('./app/assets/js/configmanager'),auth=require('./app/assets/js/authmanager')
const gfx=require('./app/assets/js/graphicsPresets'),runtime=require('./app/assets/js/runtime')
const {ALLOW_OFFLINE,AZURE_CLIENT_ID}=require('./rmc.json')
let win,busy=false
let phase='Chuẩn bị'
const status=(message,progress)=>{
 if(progress>0&&!message.includes('phiên bản mới'))phase=message
 win.webContents.send('status',{message,progress})
}
function launchError(err){
 const cause=err?.cause||err?.errors?.[0]||err
 const raw=String(cause?.code||err?.code||cause?.name||'ERROR')
 const code=/^[A-Za-z0-9_]{1,45}$/.test(raw)?raw:'ERROR'
 const detail=String(cause?.message||'').split('\n')[0].replace(/https?:[^ ]+/g,'[URL]').replace(/Bearer .*/ig,'[ẩn]').slice(0,180)
 const row={time:new Date().toISOString(),phase,code,detail:phase==='Đang mở Minecraft'?'':detail}
 try{require('fs').appendFileSync(path.join(base,'launcher.log'),JSON.stringify(row)+'\n')}catch{}
 return 'Lỗi ở bước “'+phase+'” '+(err.host||'')+' ('+code+'). Xem %APPDATA%\\.rmclauncher\\launcher.log'
}
const REDIRECT='https://login.microsoftonline.com/common/oauth2/nativeclient'
function microsoft(){
 if(!AZURE_CLIENT_ID)throw Error('RMC chưa cấu hình mã ứng dụng Microsoft.')
 const state=crypto.randomUUID()
 return new Promise((resolve,reject)=>{
  const popup=new BrowserWindow({parent:win,modal:true,width:540,height:650,title:'Đăng nhập Microsoft',webPreferences:{partition:'rmc-'+state,devTools:false,sandbox:true,nodeIntegration:false}})
  popup.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  const redirect=(ev,url)=>{
   const u=new URL(url)
   if(u.origin+u.pathname!==REDIRECT)return
   ev.preventDefault()
   if(u.searchParams.get('state')===state&&u.searchParams.has('code'))resolve(u.searchParams.get('code'))
   else reject(Error('Xác thực Microsoft thất bại.'))
   popup.close()
  }
  popup.webContents.on('will-redirect',redirect)
  popup.webContents.on('will-navigate',redirect)
  popup.once('closed',()=>reject(Error('Đã đóng đăng nhập Microsoft.')))
  popup.loadURL('https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize?'+new URLSearchParams({prompt:'select_account',client_id:AZURE_CLIENT_ID,response_type:'code',scope:'XboxLive.signin offline_access',redirect_uri:REDIRECT,state})).catch(()=>reject(Error('Không kết nối được Microsoft.')))
 })
}
function state(){
 return {accounts:Object.values(C.getAuthAccounts()).filter(a=>ALLOW_OFFLINE||a.type==='microsoft').map(({uuid,displayName,type})=>({uuid,displayName,type})),selected:C.getSelectedAccount()?.uuid,preset:C.preset(),offline:ALLOW_OFFLINE,low:os.totalmem()<12*2**30,heap:gfx.memory(C.preset()),busy}
}
async function start(){
 phase='Xác minh tài khoản'
 const account=C.getSelectedAccount()
 if(!account||(!ALLOW_OFFLINE&&account.type!=='microsoft'))throw Error('Hãy chọn tài khoản.')
 const root=require('./app/assets/js/pack').safe(base,'instances/rmc')
 if(account.type==='microsoft'&&!await auth.validateSelected())throw Error('Vui lòng đăng nhập lại Microsoft.')
 const env=await runtime.prepare(base,status)
 status('Đang kiểm tra dữ liệu',50)
 await new Promise((resolve,reject)=>{
  const pak=path.join(app.isPackaged?process.resourcesPath:path.join(__dirname,'payload'),'rmc.pak')
  const w=new (require('worker_threads').Worker)(path.join(__dirname,'app/assets/js/verify.js'),{workerData:{root,pak}})
  w.on('message',n=>status('Đang kiểm tra dữ liệu',50+Math.floor(n*46)))
  w.once('error',reject)
  w.once('exit',code=>code?reject(Error('Không xác minh được dữ liệu.')):resolve())
 })
 await runtime.play(base,root,C.getSelectedAccount(),C.preset(),status,env)
}
if(!app.requestSingleInstanceLock())app.quit()
else app.whenReady().then(async()=>{
 Menu.setApplicationMenu(null)
 C.load()
 if(!C.preset())C.choose(gfx.recommend((await require('systeminformation').graphics().catch(()=>({controllers:[]}))).controllers))
 win=new BrowserWindow({width:1280,height:720,useContentSize:true,resizable:false,maximizable:false,fullscreenable:false,frame:false,backgroundColor:'#100f15',icon:path.join(__dirname,'app/assets/images/rmc/icon.png'),webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,sandbox:true,nodeIntegration:false,devTools:!app.isPackaged}})
 win.on('close',e=>{if(busy){e.preventDefault();win.minimize()}})
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',e=>e.preventDefault())
 ipcMain.handle('rmc',async(e,cmd,value)=>{
  if(e.senderFrame!==win.webContents.mainFrame)return
  if(cmd==='min')return win.minimize()
  if(cmd==='close')return win.close()
  if(cmd==='ping'){
   try{
    const {status:ping}=require('minecraft-server-util')
    const s=await ping('rmc.localto.net',2534,{timeout:4000,enableSRV:false})
    return s.players.online+' / '+s.players.max+' người   ·   '+s.roundTripLatency+' ms'
   }catch{return 'Chưa kết nối được máy chủ'}
  }
  if(busy||cmd==='state')return state()
  busy=true
  let error
  try{
   if(cmd==='offline'&&ALLOW_OFFLINE)C.offline(value)
   if(cmd==='microsoft')await auth.addMicrosoftAccount(await microsoft())
   if(cmd==='select'&&Object.hasOwn(C.getAuthAccounts(),value)){C.setSelectedAccount(value);C.save()}
   if(cmd==='logout'){C.removeAuthAccount(C.getSelectedAccount()?.uuid);C.save()}
   if(cmd==='preset'&&gfx.ids.includes(value))C.choose(value)
   if(cmd==='play')await start()
  }catch(err){
   error=err.desc||(/^(RMC |Tên phải|Hãy chọn|Vui lòng|Đã đóng|Không kết nối được Microsoft)/.test(err.message)?err.message:cmd==='play'?launchError(err):'Không thể cập nhật tài khoản.')
  }finally{busy=false}
  return {...state(),error}
 })
 await win.loadFile('app/index.html')
 if(app.isPackaged){
  const {autoUpdater}=require('electron-updater')
  autoUpdater.autoDownload=false
  autoUpdater.on('update-available',()=>status('Có phiên bản mới trong mục Giới thiệu.',0))
  autoUpdater.checkForUpdates().catch(()=>{})
  ipcMain.handle('releases',()=>require('electron').shell.openExternal('https://github.com/wrust0608/rmc-launcher/releases'))
 }
})
app.on('window-all-closed',()=>app.quit())
