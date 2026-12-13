require('./icon')
const fs=require('fs'),path=require('path'),ob=require('javascript-obfuscator')
const out=path.resolve('stage')
if(fs.existsSync(out)&&fs.lstatSync(out).isSymbolicLink())throw Error('Thư mục không hợp lệ')
fs.rmSync(out,{recursive:true,force:true})
fs.cpSync('app','stage/app',{recursive:true})
for(const f of ['index.js','preload.js',...fs.readdirSync('app',{recursive:true}).filter(n=>n.endsWith('.js')).map(n=>path.join('app',n))]){
 const source=fs.readFileSync(f,'utf8')
 fs.writeFileSync(path.join(out,f),ob.obfuscate(source,{compact:true,renameGlobals:false,stringArray:true,ignoreImports:true,target:f==='app/renderer.js'?'browser':'node'}).getObfuscatedCode())
}
if(fs.statSync('payload/rmc.pak').size>1850000000)throw Error('Kho đã lớn, cần chuyển sang bộ cài kèm dữ liệu riêng.')
