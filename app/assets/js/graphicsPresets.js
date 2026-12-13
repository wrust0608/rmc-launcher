const fs=require('fs'),path=require('path'),os=require('os')
const {safe}=require('./pack')
const ids=['ultra','balanced','light']
function memory(id,ram=os.totalmem()/2**30){
 const target=[10,8,6][ids.indexOf(id)]
 return ram<12?Math.max(1,Math.min(target-1,Math.floor(ram*.55))):target
}
function recommend(controllers){
 const dedicated=controllers.some(c=>/nvidia|radeon (rx|pro)|intel.*arc a\d/i.test(c.vendor+' '+c.model))
 return dedicated?'balanced':'light'
}
function applyPreset(root,id,ram){
 const i=ids.indexOf(id)
 if(i<0)throw Error('Mức đồ hoạ không hợp lệ')
 const pick=(...v)=>v[i],on=i!==2
 function merge(name,values,sep=':'){
  const file=safe(root,name)
  const lines=fs.readFileSync(file,'utf8').split(/\r?\n/)
  const seen=new Set()
  const result=lines.map(line=>{
   const pos=line.indexOf(sep),key=line.slice(0,pos).trim()
   if(pos<0||!Object.hasOwn(values,key))return line
   seen.add(key)
   return line.slice(0,pos+1)+values[key]
  })
  for(const [key,v] of Object.entries(values))if(!seen.has(key))result.push(key+sep+v)
  fs.writeFileSync(file,result.join('\n'))
 }
 function json(name,fn){
  const file=safe(root,'config/'+name)
  if(!fs.existsSync(file))return
  const doc=JSON.parse(fs.readFileSync(file,'utf8'))
  fn(doc)
  fs.writeFileSync(file,JSON.stringify(doc,null,2))
 }
 const pack='file/RMC-VietHoa.zip'
 const prev=fs.readFileSync(safe(root,'options.txt'),'utf8').match(/^resourcePacks:(.*)$/m)
 const packs=JSON.parse(prev?.[1]||'[]').filter(x=>x!==pack&&x!=='file/IMF-VietHoa.zip')
 if(fs.existsSync(safe(root,'resourcepacks/RMC-VietHoa.zip')))packs.push(pack)
 merge('options.txt',{lang:'vi_vn',resourcePacks:JSON.stringify(packs),renderDistance:pick(16,10,8),simulationDistance:pick(10,8,6),graphicsMode:+on,ao:true,biomeBlendRadius:2-i,particles:i,entityDistanceScaling:pick(1,.85,.75),maxFps:pick(260,144,60),enableVsync:false,mipmapLevels:on?4:2,renderClouds:JSON.stringify(pick('true','fast','false'))})
 const high='ComplementaryReimagined_r5.8.1 + EuphoriaPatches_1.9.3'
 merge('config/oculus.properties',{enableShaders:on,maxShadowRenderDistance:pick(12,6,0),shaderPack:i===0?high:'photon_v1.3b'},'=')
 if(!i){
  const profile=fs.readFileSync(safe(root,'shaderpacks/'+high+'/shaders/shaders.properties'),'utf8').match(/^\s*profile\.HIGH\s*=\s*(.+)$/m)[1]
  merge('shaderpacks/'+high+'.txt',Object.fromEntries(profile.trim().split(/\s+/).map(x=>x.split('='))),'=')
 }
 json('voxy-config.json',doc=>Object.assign(doc,{enabled:on,enable_rendering:on,ingest_enabled:on,section_render_distance:pick(16,8,8),service_threads:pick(4,2,1)}))
 merge('config/DistantHorizons.toml',{rendererMode:'"DISABLED"',enableDistantGeneration:false},'=')
 json('betterclouds-v1.json',doc=>doc.enabled=on)
 for(const name of ['embeddium','rubidium','sodium'])json(name+'-options.json',doc=>{
  const quality=on?'FANCY':'FAST'
  Object.assign(doc.quality??={},{weather_quality:i?'FAST':'FANCY',leaves_quality:quality})
 })
 return '-Xmx'+memory(id,ram)+'G'
}
module.exports={applyPreset,memory,recommend,ids}
