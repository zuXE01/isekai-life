// Original 32px school buildings. Run with node tools/art/school-icons.cjs.
const path = require('node:path')
const fs = require('node:fs')
const P = require(process.env.CODIXEL_CORE || path.join(require('node:os').homedir(), '.codex/skills/codixel/core/pixel.js'))
const out = 'public/art/icons/schools'
fs.mkdirSync(out, { recursive: true })
const schools = require('../../src/content/schools.json')
const hues = { flame: 8, tide: 211, gale: 161, stone: 31, radiance: 44, umbral: 268,
  tempest_school: 226, still_water_school: 181, serpent_school: 113 }
const icons = schools.map(({id,name}) => {
  const b = new P.Buf(30,30)
  const r = (x,y,w,h,c) => b.rect(x,y,x+w,y+h,c)
  const ink=[35,24,48], timber=[95,54,53], gold=[255,183,61], lit=[255,244,164]
  const roof = P.hueRamp(6,{hue:hues[id],sat:.75,light:[.17,.78],shift:18})
  const wall = P.hueRamp(6,{hue:id==='umbral'?244:33,sat:id==='umbral'?.26:.44,light:id==='umbral'?[.17,.62]:[.19,.88],shift:15})
  function hall(x,y,w,h){
    r(x,y,w,h,ink); r(x+1,y+1,w-2,h-2,wall[4])
    r(x+w-4,y+1,3,h-2,wall[2]); r(x+1,y+1,w-2,2,wall[1])
    r(x+1,y+3,1,h-4,wall[5]); r(x,y+h-2,w,1,wall[1])
    for(let i=4;i<h-2;i+=4) r(x+w-3,i+y,2,1,wall[3])
  }
  function window(x,y){
    r(x-1,y,3,5,ink); r(x,y-1,1,1,ink); r(x,y,1,3,gold); r(x,y,1,2,lit)
  }
  function door(x,y){
    r(x-3,y+2,7,6,ink); r(x-2,y+1,5,1,ink); r(x-1,y,3,1,ink)
    r(x-2,y+3,5,5,timber); r(x-1,y+2,3,1,gold); r(x,y+3,1,5,ink)
    r(x-1,y+5,1,1,gold); r(x-4,y+8,9,1,wall[4]); r(x-5,y+9,11,1,wall[2])
  }
  function cap(x,y,w,h,shape='spire'){
    for(let j=0;j<h;j++){
      const f=(j+1)/h
      const half=Math.max(1,Math.round(w*(shape==='dome'?Math.sqrt(1-(1-f)**2):shape==='tile'?(.3+.7*f*f):f)))
      r(x-half,y+j,2*half+1,1,roof[1])
      r(x-half,y+j,half+1,1,roof[3]); r(x-half,y+j,1,1,roof[5])
      if(j%3===2 && half>2) r(x-half+1,y+j,half,1,roof[2])
      if(half>2) r(x+1,y+j,1,1,roof[2])
    }
    r(x-w,y+h,2*w+1,1,ink)
    if(shape==='tile'){
      for(const d of [-1,1]) {r(x+w*d,y+h-2,1,2,gold);r(x+(w-1)*d,y+h-1,1,1,gold)}
      r(x-Math.floor(.3*w),y,Math.floor(.3*w)*2+1,1,gold)
    }else r(x,y-2,1,3,gold)
  }
  function tower(x,y,base,shape='spire'){
    hall(x-3,y+6,7,base-y-5); window(x,y+10); cap(x,y,4,7,shape)
  }
  function flag(x,y){
    r(x,y,1,6,wall[5]);r(x+1,y,5,3,roof[4]);r(x+5,y+1,2,2,roof[2]);r(x+1,y,3,1,lit)
  }
  function water(){
    for (let i=0;i<3;i++){
      r(2+i,27+i,26-i*2,1,roof[2])
      for(let x=3+i*2;x<25;x+=8) r(x,27+i,4,1,roof[5])
    }
  }
  r(2,27,26,2,wall[1]);r(3,27,24,1,wall[4])
  if(id.endsWith('_school')){
    const levels=id==='tempest_school'?3:id==='serpent_school'?2:1
    if(id==='still_water_school'){
      r(15,5,1,10,gold);r(12,8,7,2,lit);r(13,7,5,4,gold);r(14,8,3,2,lit)
    }
    if(id==='serpent_school') flag(15,0)
    for(let i=levels-1;i>=0;i--){
      const y=17-i*7, w=11-i*3
      hall(15-w,y,w*2+1,11)
      for(let x=15-w+1;x<15+w;x+=4) r(x,y+2,1,8,timber)
      cap(15,y-5,w+3,6,'tile')
      if(i) r(14,y+2,3,2,gold)
    }
    for(const x of [7,22]) {r(x,20,2,5,roof[1]);r(x,21,2,2,lit)}
    door(15,20)
    if(id==='still_water_school') water()
  } else {
    if(id==='stone'){
      for(const x of [2,20,11]){
        const y=x===11?5:11
        hall(x,y,8,28-y); window(x+3,y+5)
        for(let j=0;j<3;j++) r(x+j*3,y-2,2,3,wall[4])
        r(x,y+1,8,1,roof[1])
      }
    }else{
      const dome=['radiance','tide'].includes(id)
      tower(15,3,26,dome?'dome':'spire')
      if(id==='gale') flag(15,0)
      if(id==='umbral'){r(6,2,1,1,lit);r(5,3,1,3,lit);r(6,5,1,1,lit);r(7,6,3,1,gold);r(10,5,1,1,lit)}
      if(id==='flame'){
        for(const x of [5,24]) {hall(x-2,11,5,17);r(x-2,10,5,2,timber);r(x-1,6,3,4,roof[3]);r(x,4,1,6,gold);r(x,8,1,2,lit)}
      } else {
        tower(5,id==='gale'?6:10,27,dome?'dome':'spire')
        tower(24,id==='umbral'?6:10,27,dome?'dome':'spire')
      }
    }
    hall(6,17,19,11);cap(15,13,11,6,id==='radiance'?'dome':'spire')
    r(14,16,3,2,gold);r(15,15,1,4,lit)
    window(9,22);window(21,22);door(15,20)
    if(id==='tide') water()
  }
  const icon=P.outline(b,ink)
  P.save(icon,out+'/'+id+'.png')
  const tile=new P.Buf(36,36)
  tile.rect(0,0,36,36,[24,21,35]);tile.sprite(icon,2,2)
  return {buf:tile,label:name,scale:4}
})
P.save(P.sheet([...icons,...icons.map(i=>({buf:i.buf,scale:1}))],{cols:3,gap:6}), 'art/previews/schools.png')
