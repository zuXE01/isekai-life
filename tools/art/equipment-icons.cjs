// Run with Node and Codixel from the project root.
const fs = require('node:fs')
const path = require('node:path')
const P = require(process.env.CODIXEL_CORE || path.join(require('node:os').homedir(), '.codex/skills/codixel/core/pixel.js'))
const dir = 'public/art/icons/equipment'
fs.mkdirSync(dir,{recursive:true})
const hues = {
  quilted_jack:39, reed_cuirass:56, ranger_coat:141, bronze_brigandine:9,
  travelers_leather:25, ringmail_vest:208, scale_hauberk:181, sentinel_plate:231,
  harbor_vest:186, dusk_mantle:274,
  copper_band:24, dew_pendant:193, clover_pin:127, rose_brooch:340,
  garnet_ring:357, captains_pin:219, foxfire_charm:26, deepwell_orb:268,
  violet_pendant:276, amber_pin:38,
}
const items=Object.entries(hues).map(([id,hue],i)=>{
  const b=new P.Buf(14,14), r=(x,y,w,h,c)=>b.rect(x,y,x+w,y+h,c)
  const p=P.hueRamp(6,{hue,sat:i<10?.54:.84,light:[.18,.86],shift:18})
  const gold=[250,180,52], shade=[144,70,28], light=[255,244,181], white=[255,255,255]
  if(i<10){
    for(let x=0;x<14;x++){
      const k=Math.min(x,13-x),start=k<2?3-k:k<5?1:4
      const end=k<3?(i===2?10:7):13
      for(let y=start;y<end;y++){
        const pattern=[(x+y)%4===0||(x-y)%4===0,x%2===0,y===5,y%3===1&&x%3===1,
          x===5||x===8,(x+y)%2===0,(x+(y%4))%4===0&&y%2===1,y===7||y===5][i]
        b.pset(x,y,p[y===start?5:pattern?2:x<6?4:x<9?3:1])
      }
    }
    r(3,10,8,2,p[0]);r(6,10,2,2,gold);r(6,10,1,1,light)
    if(i>=3){r(0,3,4,1,gold);r(10,3,4,1,shade)}
    if(i===7){r(6,5,2,4,gold);r(5,6,4,1,light)}
    if(i===8){r(3,6,8,1,p[5]);r(3,8,8,1,p[5])}
    if(i===9){b.line(3,3,7,8,p[1]);b.line(7,8,10,3,p[1]);r(6,7,2,2,gold)}
  } else {
    const gem=(cx,cy,size)=>{
      for(let y=-size;y<=size;y++)for(let x=-size;x<=size;x++)
        if(x*x+y*y<=size*size+1)b.pset(cx+x,cy+y,p[x+y< -size/2?5:x+y<1?3:x+y<size?2:1])
      b.pset(cx-1,cy-1,white)
    }
    if(id.endsWith('ring')||id.endsWith('band')){
      for(let y=0;y<14;y++)for(let x=0;x<14;x++){
        const d=Math.hypot(x-6.5,y-7.5)
        if(d>3&&d<5.7)b.pset(x,y,id==='copper_band'?p[x+y<11?5:x+y<16?3:1]:x+y<11?light:x+y<16?gold:shade)
      }
      if(id==='garnet_ring')gem(7,3,3)
    }else if(id==='clover_pin'||id==='rose_brooch'){
      b.line(7,7,4,13,gold)
      for(const [x,y] of [[4,3],[9,3],[4,8],[9,8]])gem(x,y,2)
      gem(7,6,id==='rose_brooch'?3:1);r(6,5,2,2,gold)
    }else if(id==='amber_pin'){
      b.line(2,12,11,3,light);gem(7,6,5);r(6,5,2,4,shade);r(5,6,4,1,gold)
    }else if(id==='captains_pin'){
      r(3,0,8,6,p[3]);r(5,0,2,5,p[5]);r(3,5,8,6,gold);r(5,4,4,9,gold);gem(7,8,2)
    }else if(id==='deepwell_orb'){
      gem(6,6,5);r(3,11,8,1,gold);r(5,12,4,1,shade);r(3,13,8,1,light)
    }else{
      b.line(0,0,6,6,light);b.line(13,0,7,6,gold)
      gem(7,9,4);r(6,4,3,2,gold)
      if(id==='foxfire_charm'){r(3,5,2,4,p[4]);r(10,5,2,4,p[3]);r(5,9,5,1,p[0]);r(7,10,1,2,light)}
    }
  }
  const icon=P.selout(b,p[2],[28,18,41])
  P.save(icon,dir+'/'+id+'.png')
  return {buf:icon,label:id,scale:6}
})
P.save(P.sheet(items,{cols:4,gap:8}),'art/previews/equipment.png')
