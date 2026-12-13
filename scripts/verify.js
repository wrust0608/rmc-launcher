const fs=require('fs'),assert=require('node:assert/strict'),path=require('path')
function keys(name){
 let section=''
 return fs.readFileSync('app/assets/lang/'+name+'.toml','utf8').split(/\r?\n/).flatMap(l=>{
  if(l.startsWith('['))section=l
  return /^\w+\s*=/.test(l)?[section+l.split('=')[0].trim()]:[]
 })
}
const vi=keys('vi_VN')
assert.deepEqual(vi,keys('en_US'))
assert.equal(vi.length,266)
const root=fs.mkdtempSync('work/server-')
const server=require('../rmc.json').server
require('../app/assets/js/runtime').serverFile(root)
const dat=fs.readFileSync(path.join(root,'servers.dat'))
assert.equal(dat.toString('hex'),'0a0000090007736572766572730a000000010800046e616d650003524d4308000269700014'+Buffer.from(server).toString('hex')+'0000')
const html=fs.readFileSync('app/index.html','utf8')
assert.equal((html.match(/data-id=/g)||[]).length,3)
assert(!/mods|openFolder|openPath|news|serverSelect/i.test(html))
const Module=require('module'),orig=Module._load
Module._load=function(name,...args){
 if(name==='electron')return {app:{getPath:()=>root},safeStorage:{encryptString:s=>Buffer.from(s),decryptString:b=>b.toString()}}
 return orig.call(this,name,...args)
}
const C=require('../app/assets/js/configmanager')
Module._load=orig
assert.throws(()=>C.offline('!'))
C.offline('Steve')
const id=C.getSelectedAccount().uuid
assert.equal(id,'5627dd98e6be3c21b8a8e92344183641')
C.addMicrosoftAuthAccount('test','mock','Alex',0,'mock','mock',0)
C.choose('balanced')
C.load()
assert.equal(C.preset(),'balanced')
assert.equal(C.getSelectedAccount().displayName,'Alex')
C.setSelectedAccount(id)
assert.equal(C.getSelectedAccount().displayName,'Steve')
C.removeAuthAccount(id)
assert.equal(C.getSelectedAccount().displayName,'Alex')
console.log('266 khoá, NBT, giao diện tĩnh, chuyển và xoá tài khoản giả lập đạt')
