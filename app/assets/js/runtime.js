const fs=require('fs'),p=require('path'),crypto=require('crypto')
const {server}=require('../../../rmc.json')
const mc='1.20.1',forge='47.4.6'
async function json(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(30000)})
 if(!r.ok)throw Object.assign(Error('Không tải được dữ liệu'),{code:'HTTP_'+r.status})
 return r.json()
}
async function javaPackage(){
 try{
  const [asset]=await json('https://api.adoptium.net/v3/assets/latest/17/hotspot?architecture=x64&image_type=jre&os=windows&vendor=eclipse')
  const pkg=asset.binary.package
  if(pkg.link.startsWith('https://github.com/adoptium/temurin17-binaries/')&&/^[a-f0-9]{64}$/i.test(pkg.checksum))return pkg
 }catch{}
 const release=await json('https://api.github.com/repos/adoptium/temurin17-binaries/releases/latest')
 const zip=release.assets.find(a=>/^OpenJDK17U-jre_x64_windows_hotspot_.*[.]zip$/.test(a.name))
 if(!zip)throw Object.assign(Error('Không tìm thấy Temurin'),{code:'JAVA_PACKAGE'})
 const link=zip.browser_download_url
 let checksum=zip.digest?.replace(/^sha256:/,'')
 if(!checksum){
  const url=release.assets.find(a=>a.name===zip.name+'.sha256.txt')?.browser_download_url
  if(!url?.startsWith('https://github.com/adoptium/temurin17-binaries/'))throw Error('Thiếu mã kiểm tra')
  const response=await fetch(url,{signal:AbortSignal.timeout(30000)})
  if(!response.ok)throw Object.assign(Error('Không tải được mã kiểm tra'),{code:'HTTP_'+response.status})
  checksum=(await response.text()).trim().slice(0,64)
 }
 if(!/^[a-f0-9]{64}$/i.test(checksum))throw Error('Mã kiểm tra Java không hợp lệ')
 return {link,checksum}
}
async function temurin(dir,status){
 const base=p.join(dir,'java17'),file=p.join(base,'bin','java.exe')
 if(fs.existsSync(file))return file
 status('Đang tìm bản Temurin 17',6)
 const pkg=await javaPackage()
 if(!pkg.link.startsWith('https://github.com/adoptium/temurin17-binaries/'))throw Error('Nguồn Java không hợp lệ')
 status('Đang tải Temurin 17',8)
 const r=await fetch(pkg.link,{signal:AbortSignal.timeout(300000)})
 if(!r.ok)throw Object.assign(Error('Lỗi tải Java'),{code:'HTTP_'+r.status})
 status('Đang xác minh Java 17',10)
 const bytes=Buffer.from(await r.arrayBuffer())
 if(!r.ok||crypto.createHash('sha256').update(bytes).digest('hex')!==pkg.checksum)throw Object.assign(Error('Java tải về bị lỗi'),{code:'JAVA_SHA256'})
 status('Đang giải nén Java 17',12)
 const temp=fs.mkdtempSync(p.join(dir,'temurin-'))
 new (require('adm-zip'))(bytes).extractAllTo(temp)
 const home=p.join(temp,fs.readdirSync(temp)[0])
 if(!fs.existsSync(p.join(home,'bin','java.exe')))throw Error('Không tìm thấy Java')
 fs.renameSync(home,base)
 return file
}
async function prepare(base,status){
 const {installVersion,installForge,installLibraries}=require('@xmcl/installer')
 const {Version}=require('@xmcl/core')
 const dir=p.join(base,'common')
 fs.mkdirSync(dir,{recursive:true})
 status('Đang chuẩn bị Java 17',5)
 const java=await temurin(base,status)
 const marker=p.join(dir,mc+'-'+forge+'.ready')
 if(!fs.existsSync(marker)){
  status('Đang tải Minecraft 1.20.1',15)
  const meta=await json('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json')
  status('Đang cài Minecraft 1.20.1',18)
  const vanilla=await installVersion(meta.versions.find(v=>v.id===mc),dir)
  status('Đang tải thư viện và tài nguyên',25)
  await installLibraries(vanilla)
  status('Đang tải tài nguyên Minecraft',33)
  await require('./assets').installAssets(vanilla,status)
  status('Đang cài Forge 47.4.6',45)
  const id=await installForge({mcversion:mc,version:forge},dir,{java,mavenHost:'https://maven.minecraftforge.net/'})
  status('Đang kiểm tra thư viện Forge',48)
  await installLibraries(await Version.parse(dir,id))
  fs.writeFileSync(marker,id)
 }
 return {javaPath:java,resourcePath:dir,version:fs.readFileSync(marker,'utf8')}
}
function serverFile(root){
 const str=s=>{const b=Buffer.from(s);return Buffer.concat([Buffer.from([b.length>>8,b.length&255]),b])}
 const data=Buffer.concat([Buffer.from([10,0,0,9]),str('servers'),Buffer.from([10,0,0,0,1,8]),str('name'),str('RMC'),Buffer.from([8]),str('ip'),str(server),Buffer.from([0,0])])
 const dest=require('./pack').safe(root,'servers.dat')
 fs.writeFileSync(dest,data)
}
async function play(base,root,account,preset,status,runtime){
 const {guard,safe}=require('./pack')
 const {applyPreset}=require('./graphicsPresets')
 const {launch}=require('@xmcl/core')
 status('Đang cấu hình máy chủ',97)
 safe(base,'instances/rmc')
 serverFile(root)
 require('child_process').execFileSync('attrib.exe',['+H',root],{windowsHide:true})
 status('Đang áp dụng đồ hoạ',98)
 const heap=applyPreset(root,preset)
 const watch=guard(root,msg=>status(msg,0),event=>{
  try{fs.appendFileSync(p.join(base,'launcher.log'),JSON.stringify({time:new Date().toISOString(),phase:'Giám sát mod',...event})+'\n')}catch{}
 })
 try{
  status('Đang mở Minecraft',99)
  const child=await launch({...runtime,gamePath:root,gameProfile:{name:account.displayName,id:account.uuid},accessToken:account.accessToken,userType:account.type==='offline'?'legacy':'msa',quickPlayMultiplayer:server,extraJVMArgs:[heap,'-XX:+UseG1GC',...(preset==='light'?['-XX:+UseStringDeduplication']:[])],extraExecOption:{windowsHide:true,stdio:'ignore'}})
  watch.bind(child)
  if(!watch.changed())status('Minecraft đang chạy',100)
  await new Promise((resolve,reject)=>{
   child.once('error',reject)
   child.once('close',code=>{if(!watch.changed())status(code?'Trò chơi đóng bất thường. Hãy kiểm tra nhật ký Minecraft.':'Sẵn sàng',0);resolve()})
  })
 }finally{watch.close()}
}
module.exports={prepare,play,serverFile}
