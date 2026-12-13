const path=require('path')
const {flipFuses,FuseVersion,FuseV1Options:O}=require('@electron/fuses')
module.exports=async ctx=>{
 await flipFuses(path.join(ctx.appOutDir,ctx.packager.appInfo.productFilename+'.exe'),{
  version:FuseVersion.V1,[O.RunAsNode]:false,[O.EnableNodeCliInspectArguments]:false,
  [O.EnableNodeOptionsEnvironmentVariable]:false,[O.OnlyLoadAppFromAsar]:true
 })
}
