const fs=require('fs'),crypto=require('crypto'),assert=require('node:assert/strict'),Zip=require('adm-zip')
const digest=b=>crypto.createHash('sha256').update(b).digest('hex')
module.exports=function localize(src,overlay){
 const input=fs.readFileSync('work/IMF-4.2.9-VietHoa-Client-Overlay.zip')
 assert.equal(digest(input),'aa810e02fa3b16bf67ac328cb25a085b7ad6dd01028852a7560f6286de9fe7eb','Unexpected client overlay')
 const zip=new Zip(input),original={}
 const rp=zip.readFile('resourcepacks/IMF-VietHoa.zip')
 assert.equal(digest(rp),'9629218a0ddb40d09a1620e85ed74c2ff20e6cd732b2b6b4d462103214c0de76')
 assert(rp.equals(zip.readFile('global_packs/required_resources/IMF-VietHoa.zip')))
 const pack=new Zip(rp)
 assert.equal(JSON.parse(pack.readAsText('pack.mcmeta')).pack.pack_format,15)
 let lang=0
 for(const e of pack.getEntries()){
  if(e.entryName.endsWith('.json'))JSON.parse(e.getData())
  if(e.entryName.endsWith('/lang/vi_vn.json'))lang++
 }
 assert.equal(lang,232)
 overlay['resourcepacks/RMC-VietHoa.zip']=rp
 for(const e of zip.getEntries()){
  const f=e.entryName
  if(e.isDirectory||f==='options.txt'||f.endsWith('/IMF-VietHoa.zip'))continue
  assert(!f.includes('..')&&!/[\\:]/.test(f)&&/^(config\/|hotai\/|global_packs\/required_data\/|minemenu\/)/.test(f),f)
  if(f==='config/fancymenu/customization/123.txt')continue
  let b=e.getData()
  if(f.endsWith('.json'))JSON.parse(b)
  if(/^config\/fancymenu\/customization\/(12|456)\.txt$/.test(f))b=Buffer.from(b.toString().replace('is_enabled = true','is_enabled = false'))
  if(f==='config/fancymenu/customization/resour1.txt')b=Buffer.from(b.toString().replace(/source = .*/,'source = Khởi động lại game sau khi đổi gói tài nguyên.'))
  if(f==='config/fancymenu/customization/net12.txt')b=Buffer.from(b.toString().split('customization {').slice(0,2).join('customization {'))
  if(/^(config\/(class_enhancement\.toml|ftbquests\/)|minemenu\/)/.test(f))original[f]=crypto.createHash('sha1').update(fs.readFileSync(src+'/'+f)).digest('hex')
  overlay[f]=b
 }
 assert(fs.existsSync(src+'/hotai/net/m3tte/tactical_imbuements/TacticalImbuementsMod.badiff')&&fs.existsSync(src+'/resources')&&fs.existsSync(src+'/global_packs/required_data'))
 assert.equal(Object.keys(original).length,50)
 return original
}
