const lang=require('toml').parse(require('fs').readFileSync(require('path').join(__dirname,'../lang/vi_VN.toml'),'utf8'))
exports.queryJS=key=>key.split('.').reduce((o,k)=>o?.[k],lang.js)||'Không thể đăng nhập.'
