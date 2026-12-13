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
function repair(root,pak,list,onProgress=()=>{}){
 const expected=new Set(list.map(e=>e.path.toLowerCase()))
 if(!list.some(e=>e.path.startsWith('mods/')&&e.path.endsWith('.jar')))throw Error('Danh mục trống')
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
   const mutable=/^(options\.txt$|config\/(?!fancymenu\/customization\/)|defaultconfigs\/|shaderpacks\/[^/]+\.txt$)/.test(e.path)
   if(fs.existsSync(dest)&&(mutable||fs.statSync(dest).size===e.size&&hash(fs.readFileSync(dest))===e.sha1))continue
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
  for(const name of walk(root,'mods/'))if(!expected.has(name.toLowerCase())){
   fs.unlinkSync(safe(root,name))
   stats.removed++
  }
  return stats
 }finally{fs.closeSync(fd)}
}
function guard(root,report){
 let child,tainted=false
 function stop(){
  if(tainted)return
  tainted=true
  watcher.close()
  child?.kill()
  report('Đã dừng trò chơi vì thư mục mod thay đổi hoặc mất giám sát.')
 }
 const watcher=fs.watch(safe(root,'mods'),{recursive:true},stop)
 watcher.on('error',stop)
 return {bind(proc){child=proc;if(tainted)proc.kill();proc.once('close',()=>watcher.close())},close:()=>watcher.close(),changed:()=>tainted}
}
module.exports={build,repair,guard,hash,safe}
