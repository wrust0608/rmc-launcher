const fs=require('node:fs'),p=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto')
const hash=b=>crypto.createHash('sha1').update(b).digest('hex')
function safe(root,name){
 let file=root
 for(const part of ['',...name.split('/')]){
  if(part && /[:\\]|[. ]$/.test(part))throw Error('Đường dẫn không hợp lệ')
  file=p.join(file,part)
  const st=fs.lstatSync(file,{throwIfNoEntry:false})
  if(st?.isSymbolicLink()||st?.isFile()&&st.nlink>1)throw Error('Phát hiện liên kết không an toàn')
 }
 return file
}
function walk(root,dir=''){
 return fs.readdirSync(p.join(root,dir),{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en')).flatMap(e=>{
  const name=dir+e.name
  safe(root,name)
  return e.isDirectory()?walk(root,name+'/'):[name]
 })
}
function build(root,pak,overlay={}){
 const entries=[], fd=fs.openSync(pak+'.tmp','w')
 let offset=0
 try{
  for(const name of new Set([...walk(root),...Object.keys(overlay)])){
   const data=overlay[name]??fs.readFileSync(safe(root,name))
   const compressed=z.deflateRawSync(data,{level:1})
   const block=compressed.length<data.length?compressed:data
   entries.push({path:name,size:data.length,sha1:hash(data),offset,length:block.length,compressed:block!==data})
   if(fs.writeSync(fd,block)!==block.length)throw Error('Không đủ dung lượng')
   offset+=block.length
  }
 }finally{fs.closeSync(fd)}
 fs.renameSync(pak+'.tmp',pak)
 return entries
}
function repair(root,pak,list,onProgress=()=>{},supplement=false){
 if(supplement&&(!list.length||list.some(e=>! /^(hotai|resources|global_packs|minemenu)\//.test(e.path))))throw Error('Invalid supplemental paths')
 const expected=new Set(list.map(e=>e.path.toLowerCase()))
 if(!supplement&&!list.some(e=>e.path.startsWith('mods/')&&e.path.endsWith('.jar')))throw Error('Danh mục trống')
 const mods=safe(root,'mods')
 fs.mkdirSync(mods,{recursive:true})
 const fd=fs.openSync(pak,'r')
 try{
  const stats={restored:0,removed:0}
  // Validate all managed directories before deleting unknown files.
  for(const item of list)safe(root,item.path)
  let i=0
  for(const e of list){
   if(++i%25===0)onProgress(i/list.length)
   const dest=safe(root,e.path)
   const mutable=/^(options\.txt$|minemenu\/|config\/(?!fancymenu\/customization\/)|defaultconfigs\/|shaderpacks\/[^/]+\.txt$)/.test(e.path)
   if(fs.existsSync(dest)){
    if(mutable&&!e.upgradeFrom)continue
    const current=hash(fs.readFileSync(dest))
    if(current===e.sha1||(mutable&&current!==e.upgradeFrom))continue
   }
   const block=Buffer.alloc(e.length)
   if(fs.readSync(fd,block,0,e.length,e.offset)!==block.length)throw Error('Kho dữ liệu bị thiếu')
   const data=e.compressed?z.inflateRawSync(block,{maxOutputLength:e.size}):block
   if(data.length!==e.size||hash(data)!==e.sha1)throw Error('Kho dữ liệu không khớp')
   fs.mkdirSync(p.dirname(dest),{recursive:true})
   const tmp=dest+'.'+crypto.randomUUID()
   fs.writeFileSync(tmp,data,{flag:'wx'})
   fs.renameSync(tmp,dest)
   stats.restored++
  }
  if(!supplement)for(const name of walk(root,'mods/'))if(!expected.has(name.toLowerCase())){
   fs.unlinkSync(safe(root,name))
   stats.removed++
  }
  return stats
 }finally{fs.closeSync(fd)}
}
function guard(root,report,audit=()=>{}){
 const nested={"bclib-3.0.14$wunderlib-1.1.5.jar":"da68cfe19a19a5b375cf37feed79971430c7d317","chatanimation-1.0.3$mixinextras-fabric-0.2.0-beta.9.jar":"205e8146e48698f27ffe867bec8e645096e93457","chatpatches-201.5.5$MixinExtras-0.1.1.jar":"6d6daa6f065ed6379908c35b9413a3930efc082e","enchantments-plus-fabric-1.2.2+1.20.1$reach-entity-attributes-2.4.0.jar":"75270e00ce750f28cddb28370d8843f9a38eb26f","mcde-1.6.4-1.20$glob-0.9.0.jar":"ca848bfd082e4125bbd766c35416f2ec06e99913","mcde-1.6.4-1.20$jankson-1.2.3.jar":"29f9662418767d518d17a0d5aaf2ab95d6998a84","voxy-0.2.14-alpha$commons-pool2-2.12.0.jar":"2b5abb80d9c3b19d03b042d8ffd16527817db891","voxy-0.2.14-alpha$jedis-5.1.0.jar":"a78d77fdaed6a9fc62d2424acd9f335b31a1bbc3","voxy-0.2.14-alpha$lwjgl-lmdb-3.3.1-natives-linux.jar":"817b66ff9e7f681696c4e28b011ebfd621276e58","voxy-0.2.14-alpha$lwjgl-lmdb-3.3.1-natives-windows.jar":"187e5534498a28b2815f1ff6dab0ee41eeb5f1ca","voxy-0.2.14-alpha$lwjgl-lmdb-3.3.1.jar":"322df2ff1333e36852ee7162abc625425cf6e387","voxy-0.2.14-alpha$lwjgl-zstd-3.3.1-natives-linux.jar":"421efc76e1d9b5f44118ce80af2de3ee187ef1f6","voxy-0.2.14-alpha$lwjgl-zstd-3.3.1-natives-windows.jar":"1cfed963622de9fe2df7bfa6c9288c2b28cfe9c4","voxy-0.2.14-alpha$lwjgl-zstd-3.3.1.jar":"ae664231e50c963210561420a61aa56489f37df6","voxy-0.2.14-alpha$lz4-java-1.8.0.jar":"81719642366b797b24dde01e6994b33497a10830","voxy-0.2.14-alpha$rocksdbjni-10.2.1.jar":"5df256cc0e6b2747226c377ee8bdd8e3a0f25103","voxy-0.2.14-alpha$xz-1.10.jar":"b8fd290968d973cacf4274cc51ebe53375ddae11"}
 const mods=safe(root,'mods')
 const stems=new Set([...fs.readdirSync(mods),...Object.keys(nested)].filter(n=>n.endsWith('.jar')).map(n=>n.slice(0,-4)))
 let child,tainted=false,closed=false,deadline=Date.now()+180000
 const pending=new Map()
 function close(){
  closed=true
  watcher?.close()
  clearInterval(timer);clearTimeout(retry);clearTimeout(queued)
  for(const t of pending.values())clearTimeout(t)
  pending.clear()
 }
 function stop(reason,name=''){
  if(tainted||closed)return
  tainted=true
  close()
  child?.kill()
  audit({reason,name})
  report(reason==='watch'?'Đã dừng game vì mất giám sát thư mục mod.':'Đã dừng game vì phát hiện thay đổi mod ngoài danh mục. Xem launcher.log.')
 }
 function cache(name){
  if(Date.now()>deadline)return false
  if(!name.startsWith('.connector/')&&name!=='.connector')return false
  const file=safe(mods,name)
  const st=fs.lstatSync(file,{throwIfNoEntry:false})
  if(['.connector','.connector/temp','.connector/adapter'].includes(name))return !!st?.isDirectory()
  if(st&&!st.isFile())return false
  const rel=name.slice('.connector/'.length)
  // Java ZipFS writes a temporary archive before replacing a mapped JAR.
  // A rename notification may arrive after the temporary file is gone.
  if(/^(?:adapter\/|temp\/)?zipfstmp[0-9]{1,20}\.tmp$/.test(rel))return true
  const jar=rel.replace(/\.input$/,'')
  if(jar.startsWith('temp/')){
   const key=jar.slice(5)
   if(!Object.hasOwn(nested,key))return false
   if(rel===jar){
    clearTimeout(pending.get(key))
    pending.set(key,setTimeout(()=>{
     pending.delete(key)
     try{
      if(hash(fs.readFileSync(safe(mods,name)))!==nested[key])stop('nested-hash',name)
     }catch{stop('nested-read',name)}
    },750))
   }
   return true
  }
  if(jar==='adapter/adapter_generated_mixins.jar')return true
  const match=/^([^/]+)_mapped_[A-Za-z0-9.+_-]+\.jar$/.exec(jar)
  return !!match&&stems.has(match[1])
 }
 const signature=st=>[st.ino,st.size,st.mtimeMs,st.ctimeMs,st.nlink].join(':')
 const baseline=new Map()
 const folderId=fs.lstatSync(mods).ino
 for(const n of fs.readdirSync(mods)){
  if(n==='.connector')continue
  const st=fs.lstatSync(safe(mods,n))
  if(st.isDirectory()&&!fs.readdirSync(p.join(mods,n)).length){baseline.set(n,'dir:'+st.ino);continue}
  if(!st.isFile())throw Error('Thư mục mod không hợp lệ')
  baseline.set(n,signature(st))
 }
 let previous=new Map(),watcher,timer,retry,queued,logged=false
 function reconcile(){
  if(closed)return
  try{
   if(fs.lstatSync(safe(root,'mods')).ino!==folderId)return stop('folder-replaced')
   const next=new Map(),left=new Set(baseline.keys())
   function visit(dir){
    for(const n of fs.readdirSync(p.join(mods,dir))){
     if(closed)return
     const name=dir+n
     const st=fs.lstatSync(safe(mods,name),{throwIfNoEntry:false})
     if(!st)continue
     const stamp=st.isDirectory()?'dir:'+st.ino:signature(st)
     if(baseline.has(name)){
      if(stamp!==baseline.get(name))return stop('modified',name)
      left.delete(name)
      if(st.isDirectory())visit(name+"/")
     }else{
      if(previous.get(name)!==stamp&&!cache(name))return stop('unexpected',name)
      next.set(name,stamp)
      if(st.isDirectory())visit(name+'/')
     }
    }
   }
   visit('')
   if(left.size)return stop('missing',left.values().next().value)
   for(const name of previous.keys())if(!next.has(name)&&Date.now()>deadline)return stop('removed',name)
   previous=next
  }catch(err){stop('watch','scan-'+(err.code||'unsafe'))}
 }
 function change(event,filename){
  if(closed)return
  const name=String(filename||'').replaceAll('\\','/')
  try{
   if(name.split('/').some(x=>!x||x==='.'||x==='..')){
    if(!logged){audit({reason:'rescan',name});logged=true}
    queued??=setTimeout(()=>{queued=null;reconcile()},30)
    return
   }
   if(cache(name))return
   stop(event,name)
  }catch{stop('invalid-path',name)}
 }
 function arm(){
  if(closed)return
  function recover(err){
   if(closed||retry)return
   watcher?.close()
   audit({reason:'watch-retry',name:err.code||'error'})
   reconcile()
   if(!closed)retry=setTimeout(()=>{retry=null;arm()},1000)
  }
  try{
   watcher=fs.watch(mods,{recursive:true},change)
   watcher.on('error',recover)
  }catch(err){recover(err)}
 }
 timer=setInterval(reconcile,1000)
 arm()
 reconcile()

 return {bind(proc){child=proc;if(tainted)proc.kill();proc.once('close',close)},close,changed:()=>tainted}
}
module.exports={build,repair,guard,hash,safe}
