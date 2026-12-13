const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto')
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const digest=b=>crypto.createHash('sha1').update(b).digest('hex')
function checked(bytes,hash,size){
 return (size===undefined||bytes.length===size)&&digest(bytes)===hash
}
async function read(file,hash,size){
 try{
  const s=await fs.lstat(file)
  if(!s.isFile()||(size!==undefined&&size!==s.size))return
  const bytes=await fs.readFile(file)
  if(checked(bytes,hash,size))return bytes
 }catch(e){if(e.code!=='ENOENT')throw e}
}
async function save(file,bytes){
 await fs.mkdir(path.dirname(file),{recursive:true})
 const tmp=file+'.'+crypto.randomUUID()+'.part'
 try{
  await fs.writeFile(tmp,bytes,{flag:'wx'})
  await fs.rename(tmp,file)
 }finally{await fs.unlink(tmp).catch(()=>{})}
}
async function request(url,options,attempt){
 if(process.versions.electron&&attempt%2===0)return require('electron').net.fetch(url,options)
 return fetch(url,options)
}
async function installAssets(version,status,opt={}){
 const target=path.join(version.minecraftDirectory,'assets')
 const caches=[...(opt.caches||[])]
 if(process.resourcesPath){
  const hint=path.join(process.resourcesPath,'local-assets.txt')
  const cache=await fs.readFile(hint,'utf16le').catch(()=>'')
  if(/^[a-z]:[\\/]/i.test(cache.trim()))caches.push(cache.trim())
 }
 if(process.env.APPDATA)caches.push(path.join(process.env.APPDATA,'.minecraft','assets'))
 const counts={existing:0,local:0,network:0}
 async function ensure(rel,hash,size,url){
  if(!/^[0-9a-f]{40}$/.test(hash)||!/^https:\/\/(resources\.download\.minecraft\.net|piston-(data|meta)\.mojang\.com|launchermeta\.mojang\.com|launcher\.mojang\.com)\//.test(url))throw Error('Nguồn tài nguyên không hợp lệ')
  const file=path.join(target,rel)
  const old=await read(file,hash,size)
  if(old){counts.existing++;return old}
  for(const cache of caches){
   const bytes=await read(path.join(cache,rel),hash,size).catch(()=>null)
   if(bytes){await save(file,bytes);counts.local++;return bytes}
  }
  let bytes
  for(let attempt=0;attempt<4;attempt++){
   try{
    const r=await (opt.request||request)(url,{signal:AbortSignal.timeout(45000),redirect:'error'},attempt)
    if(!r.ok){await r.body?.cancel();throw Object.assign(Error('HTTP '+r.status),{code:'HTTP_'+r.status})}
    bytes=Buffer.from(await r.arrayBuffer())
    if(!checked(bytes,hash,size))throw Object.assign(Error('Sai SHA-1'),{code:'ASSET_HASH'})
    break
   }catch(e){
    if(attempt===3||e.code==='HTTP_404'){
     const code=e.cause?.code||e.code||e.name
     throw Object.assign(Error(new URL(url).hostname+' '+rel+' '+code),{code,host:new URL(url).hostname})
    }
    await (opt.wait||wait)(750*2**attempt)
   }
  }
  await save(file,bytes)
  counts.network++
  return bytes
 }
 const index=version.assetIndex
 const id=version.assets||index.id
 if(!/^[0-9A-Za-z_-]+$/.test(id))throw Error('Chỉ mục không hợp lệ')
 status('Đang kiểm tra danh mục Minecraft',33)
 const raw=await ensure('indexes/'+id+'.json',index.sha1,index.size,index.url)
 const objects=[...new Map(Object.values(JSON.parse(raw).objects).map(x=>[x.hash,x])).values()]
 let cursor=0,done=0,failure
 async function worker(){
  while(cursor<objects.length&&!failure){
   const {hash,size}=objects[cursor++]
   const key=hash.slice(0,2)+'/'+hash
   try{
    await ensure('objects/'+key,hash,size,'https://resources.download.minecraft.net/'+key)
    done++
    if(done===1||done%20===0||done===objects.length)status('Tài nguyên Minecraft · '+done+' / '+objects.length,33+Math.floor(10*done/objects.length))
   }catch(e){failure??=e}
  }
 }
 await Promise.all(Array.from({length:4},worker))
 if(failure)throw failure
 const log=version.logging?.client?.file
 if(log){
  if(!/^[\w.-]+\.xml$/.test(log.id))throw Error('Tên cấu hình không hợp lệ')
  status('Đang kiểm tra cấu hình nhật ký Minecraft',44)
  await ensure('log_configs/'+log.id,log.sha1,log.size,log.url)
 }
 return counts
}
module.exports={installAssets}
