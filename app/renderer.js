const $=id=>document.getElementById(id)
let current
function message({message,progress}){
 $('msg').textContent=message
 $('bar').value=progress
}
rmc.onStatus(message)
async function run(cmd,value){
 $('play').disabled=true
 const s=await rmc.call(cmd,value)
 if(!s)return
 current=s
 const active=s.accounts.find(a=>a.uuid===s.selected)
 $('name').textContent=active?.displayName||'Đăng nhập'
 $('avatar').textContent=active?.displayName[0].toUpperCase()||'＋'
 $('list').replaceChildren(...s.accounts.map(a=>new Option(a.displayName+' · '+(a.type==='offline'?'Ngoại tuyến':'Microsoft'),a.uuid,false,a.uuid===s.selected)))
 $('list').disabled=$('logout').disabled=!active
 $('local').hidden=!s.offline
 for(const b of document.querySelectorAll('[data-id]')){
  b.setAttribute('aria-pressed',b.dataset.id===s.preset)
  b.disabled=s.busy
 }
 $('play').disabled=s.busy
 $('note').textContent=s.low?'RAM dưới 12 GB. Đã giảm bộ nhớ trò chơi còn '+s.heap+' GB.':''
 $('error').textContent=s.error||''
 if(s.error)message({message:s.error,progress:0})
 else if(['offline','microsoft','select'].includes(cmd)){$('modal').close();message({message:'Sẵn sàng',progress:0})}
}
function show(account){
 $('accounts').hidden=!account
 $('info').hidden=account
 $('error').textContent=''
 $('modal').showModal()
}
$('user').onclick=()=>show(true)
$('about').onclick=()=>show(false)
$('dismiss').onclick=()=>$('modal').close()
$('local').onsubmit=e=>{e.preventDefault();run('offline',$('nick').value.trim())}
$('list').onchange=e=>run('select',e.target.value)
$('ms').onclick=()=>run('microsoft')
$('logout').onclick=()=>run('logout')
$('update').onclick=()=>rmc.releases().catch(()=>$('update').textContent='Chỉ có trong bản cài đặt')
for(const id of ['min','close'])$(id).onclick=()=>rmc.call(id)
for(const b of document.querySelectorAll('[data-id]'))b.onclick=()=>run('preset',b.dataset.id)
$('play').onclick=()=>{
 if(!current?.accounts.some(a=>a.uuid===current.selected))return show(true)
 message({message:'Đang chuẩn bị',progress:1})
 run('play')
}
async function ping(){$('ping').textContent='RMC　·　'+await rmc.call('ping')}
run('state')
ping()
setInterval(ping,30000)
