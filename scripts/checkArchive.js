const fs=require('fs')
module.exports=function checkArchive(file,manifest='manifest.local.json',pack='payload/rmc.pak'){
 const expected=fs.readFileSync(manifest)
 const entries=JSON.parse(expected)
 if(!entries.some(e=>e.path.startsWith('mods/')&&e.path.endsWith('.jar')))throw Error('Danh mục không có JAR')
 const buf=fs.readFileSync(file)
 const header=JSON.parse(buf.subarray(16,16+buf.readUInt32LE(12)))
 const e=header.files['manifest.local.json']
 if(!e?.size||e.size!==expected.length)throw Error('Thiếu hoặc sai kích thước danh mục nhúng')
 const start=8+buf.readUInt32LE(4)+Number(e.offset)
 if(!buf.subarray(start,start+e.size).equals(expected))throw Error('Danh mục nhúng khác bản gốc')
 let offset=0
 for(const item of entries){
  if(item.offset!==offset)throw Error('Sai vị trí dữ liệu')
  offset+=item.length
 }
 if(offset!==fs.statSync(pack).size)throw Error('Sai kích thước kho modpack')
 return entries.length
}
