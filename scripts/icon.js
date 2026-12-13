const {PNG}=require('pngjs'),fs=require('fs')
const png=new PNG({width:256,height:256})
for(let y=0;y<256;y++)for(let x=0;x<256;x++){
 const dx=Math.abs(x-128),dy=Math.abs(y-128)
 const ring=dx+dy<109&&dx+dy>86
 const blade=dx<13&&y>62+dx*1.6&&y<151||dx<45&&y>=148&&y<160||dx<7&&y>=160&&y<189
 png.data.set(blade?[255,239,209,255]:ring?[255,78+Math.floor(y/4),40,255]:[25,18,26,dx+dy<195?255:0],(y*256+x)*4)
}
fs.writeFileSync('app/assets/images/rmc/icon.png',PNG.sync.write(png))
