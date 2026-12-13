const {build}=require('../app/assets/js/pack'),fs=require('fs')
const src='work/pack-src', dir='config/fancymenu/customization/'
const read=name=>fs.readFileSync(src+'/'+dir+name+'.txt','utf8')
const title=read(123)
function block(action){
 const found=title.split('customization {').find(x=>x.includes('action = '+action+'\r')||x.includes('action = '+action+'\n'))
 if(!found)throw Error(action)
 return 'customization {'+found.split('}')[0]+'}\n'
}
const credit=block('custom_layout_element:fancymenu_customization_item_text').replace(/source = .*/,'source = Việt hoá bởi RMC – rmc.localto.net').replace(/width = .*/,'width = 290').replace(/  y = .*/,'  y = -15')
let menu=title.split('customization {').slice(0,3).join('customization {')
for(const id of ['mc_titlescreen_singleplayer_button','mc_titlescreen_multiplayer_button','mc_titlescreen_realms_button','forge_titlescreen_mods_button']){
 menu+='customization {\n  identifier = %id=button_compatibility_id:'+id+'%\n  action = hidebutton\n}\n\n'
}
menu+=block('addbutton').replace(/  background(normal|hovered) = .*\n/g,'').replace(/orientation = .*/,'orientation = mid-centered').replace(/buttonaction = .*/,'buttonaction = joinserver;rmc.localto.net:2534%btnaction_splitter_fm%').replace(/  label = .*/,'  label = Vào RMC').replace(/  hoverlabel = .*/,'  hoverlabel = Vào RMC').replace(/  x = .*/,'  x = -100').replace(/  y = .*/,'  y = -7').replace(/width = .*/,'width = 200').replace(/height = .*/,'height = 20')
const overlay={[dir+'123.txt']:Buffer.from(menu+'\n'+credit),[dir+'4445.txt']:Buffer.from(read(4445)+'\n'+credit)}
for(const id of [12,456])overlay[dir+id+'.txt']=Buffer.from(read(id).replace('is_enabled = true','is_enabled = false'))
const original=require('./localize')(src,overlay)
const out=process.env.RMC_OUTPUT
const pak=out?out+'/rmc.pak':'payload/rmc.pak'
fs.mkdirSync(out||'payload',{recursive:true})
const list=build(src,pak,overlay)
for(const e of list)if(original[e.path])e.upgradeFrom=original[e.path]
fs.writeFileSync(out?out+'/manifest.local.json':'manifest.local.json',JSON.stringify(list))
console.log(list.length,fs.statSync(pak).size)
