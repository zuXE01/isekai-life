// Static panoramas for the training cards. Run from the project root with Codixel installed.
const path = require('node:path')
const fs = require('node:fs')
const P = require(process.env.CODIXEL_CORE || path.join(require('node:os').homedir(), '.codex/skills/codixel/core/pixel.js'))
const out = 'public/art/schools'
fs.mkdirSync(out,{recursive:true})
const rgb = hex => hex.match(/../g).map(v=>parseInt(v,16))
const themes = {
  flame: '692e65 ffa256 9d4252 da3424 d15c27',
  tide: '2864ae fce5bc 567ab0 1d71d0 197989',
  gale: '1995ba fff1ad 499f94 16b693 60a84c',
  stone: '6d739b ffd996 846076 934336 ab8139',
  radiance: 'ac74ab ffe5a2 c97d7b f2a52b d76b74',
  umbral: '121336 9660c2 403279 804ada 484398',
  tempest_school: '2a326d d8bbc7 545084 4254ac 314888',
  still_water_school: 'e37989 ffe6af a76588 1a8797 d9527b',
  serpent_school: '12515e e2efa5 458479 279265 7ab145',
}
function scene(id,seed) {
  const [sky,haze,hill,paint,leaves] = themes[id].split(' ').map(rgb)
  const b = new P.Buf(240,80), random=P.rng(seed*391+71)
  const int=n=>Math.floor(random()*n)
  const rect=(x,y,w,h,c)=>b.rect(x,y,x+w,y+h,c)
  const ink=rgb('211a37'), sun=rgb('fff4ce'), gold=rgb('ffb348')
  const mix=P.mix, dark=mix(ink,hill,.22), shadow=mix(hill,ink,.4)
  const night=id==='umbral', wet=['tide','still_water_school'].includes(id)
  const lit=night?rgb('ac98dc'):mix(sun,haze,.32)
  const roof=[mix(ink,paint,.24),mix(ink,paint,.58),paint,mix(paint,sun,.38)]
  const wall=[dark,shadow,mix(shadow,lit,.48),lit,sun]
  const palette=c=>[dark,mix(dark,c,.4),mix(dark,c,.72),c,mix(c,haze,.48)]
  const disc=(x,y,r,c)=>{
    for(let j=-r;j<=r;j++){
      const w=Math.floor(Math.sqrt(r*r-j*j))
      rect(x-w,y+j,w*2+1,1,c)
    }
  }
  for(let y=0;y<80;y++) rect(0,y,240,1,mix(sky,haze,Math.floor(y/3)/14))
  if(night) for(let i=0;i<94;i++) b.pset(int(240),int(38),lit)
  const sx=91+int(23)
  disc(sx,19,night?11:9,sun)
  if(night) disc(sx+5,16,9,mix(sky,haze,.32))
  for(let i=0;i<14;i++){
    const x=int(240),y=4+int(25),c=mix(haze,sky,night?.65:.25)
    for(let j=0;j<5;j++) disc(x+int(20),y,1+int(4),c)
    rect(x-6,y+2,32,1,c)
  }
  for(let layer=0;layer<3;layer++){
    let h=29+layer*10
    for(let x=0;x<240;){
      const width=12+int(24), next=20+layer*11+int(17)
      for(let i=0;i<width;i++){
        const y=Math.round(h+(next-h)*i/width+Math.sin((x+i)*.53)+random())
        const c=mix(haze,hill,.36+layer*.27)
        rect(x+i,y,1,80-y,next>h?c:mix(c,haze,.17))
        if(!layer && y<26) rect(x+i,y,1,Math.floor((26-y)*.6)+int(2),mix(haze,sun,.35))
      }
      h=next;x+=width
    }
  }
  const pine=(x,y,h,hazeAmount)=>P.conifer(b,{x,base:y,h,rx:h*.22,cols:palette(leaves),bark:wall,seed:int(9999),haze:hazeAmount,hazeCol:hill})
  for(let x=0;x<240;x+=3+int(6)) pine(x,59,10+int(16),.65)
  for(let i=0;i<6;i++){
    const x=55+int(69), y=9+int(17)
    rect(x,y,2,1,shadow);rect(x+2,y+1,1,1,shadow);rect(x+3,y,2,1,shadow)
  }
  const ground=palette(mix(leaves,hill,.35))
  P.surface(b,{y0:56,height:P.rockHeight({sx:13,sy:5,seed}),cols:ground,moss:ground,gain:.95,ambient:.58,relief:1.1})
  function hall(x,y,w,base) {
    rect(x-w,y,2*w+1,base-y,dark)
    rect(x-w+1,y+2,2*w-1,base-y-3,wall[2])
    rect(x-w+1,y+3,Math.ceil(w*1.3),base-y-5,wall[3])
    for(let j=y+4;j<base-4;j+=7) for(let i=x-w+2;i<x+w-1;i+=4){
      rect(i,j,2,4,dark);rect(i,j,1,3,night||int(3)?gold:roof[2]);rect(i,j,1,1,sun)
    }
    for(let j=y+9;j<base-2;j+=7) rect(x-w,j,2*w+1,1,shadow)
    rect(x-w,base-2,w*2,1,wall[1])
  }
  function cap(x,y,w,h,shape){
    for(let j=0;j<h;j++){
      const t=(j+1)/h
      const k=Math.round(w*(shape==='dome'?Math.sqrt(2*t-t*t):shape==='tile'?.28+.72*t*t:t))
      rect(x-k,y+j,k*2+1,1,roof[0])
      rect(x-k,y+j,k+1,1,roof[j%4===3?1:2])
      rect(x+1,y+j,Math.ceil(k*.45),1,roof[1])
      rect(x-k,y+j,1,1,roof[3])
      if(k>4) rect(x-Math.floor(k*.55),y+j,1,1,roof[3])
    }
    rect(x-w,y+h,2*w+1,2,ink);rect(x-w,y+h,w+1,1,gold)
    if(shape==='tile'){
      rect(x-w,y+h-2,2,2,gold);rect(x+w-1,y+h-2,2,2,gold);rect(x-w*.28,y,w*.56,1,lit)
    }else rect(x,y-3,1,4,gold)
  }
  function tower(x,y,w,base,shape){
    const height=shape==='dome'?w+1:w*2
    hall(x,y+height,w,base)
    if(id==='stone'){
      for(let i=x-w;i<=x+w;i+=3) rect(i,y+height-2,2,3,lit)
      rect(x-w,y+height+1,2*w+1,1,shadow)
    } else cap(x,y,w+2,height,shape)
    if(id==='gale'||id==='stone'){
      const top=id==='stone'?y+height-10:y-5
      rect(x,top,1,9,dark);rect(x+1,top,7,3,paint);rect(x+7,top+1,3,3,roof[2])
    }
  }
  function gate(x,y){
    rect(x-5,y+2,11,58-y,dark);rect(x-3,y,7,4,dark)
    rect(x-3,y+3,7,57-y,roof[1]);rect(x-2,y+1,5,2,gold)
    rect(x,y+3,1,57-y,ink);rect(x-2,55,1,1,gold);rect(x+2,55,1,1,gold)
  }
  if(id.endsWith('_school')){
    function dojo(x,levels,w,base){
      for(let i=levels-1;i>=0;i--){
        const top=base-12-i*12,k=w-i*4
        hall(x,top,k,top+12)
        for(let q=x-k;q<=x+k;q+=5) rect(q,top,2,12,dark)
        cap(x,top-8,k+6,8,'tile')
      }
    }
    dojo(128,1,13,59);dojo(196,2,12,58)
    dojo(161,id==='tempest_school'?4:id==='serpent_school'?3:2,22,61)
    for(const x of [145,152,170,177]){
      rect(x,51,1,5,dark);rect(x-1,53,3,4,paint);rect(x,54,1,2,sun)
    }
  } else {
    const style=['tide','radiance'].includes(id)?'dome':'spire'
    tower(137,17+int(9),6,58,style);tower(184,15+int(10),6,58,style)
    tower(161,7,10,59,style)
    hall(161,41,42,61)
    for(const x of [120,201]) tower(x,26+int(8),5,61,style)
    for(const x of [145,177]) tower(x,23+int(8),5,61,style)
    hall(161,43,11,61);cap(161,31,14,12,style)
    disc(161,38,3,gold);disc(161,38,2,sun);rect(161,36,1,5,paint)
  }
  gate(161,48)
  for(let i=0;i<4;i++) rect(152-i,60+i,19+2*i,1,i%2?shadow:lit)
  for(const x of [94,103,112,206,215,222]) pine(x,64,14+int(15),.05)
  if(wet){
    P.reflect(b,{y0:64,y1:80,t:0,T:48,cols:[paint,shadow],keep:.76,squash:2})
    for(let i=0;i<80;i++) rect(int(240),65+int(15),2+int(6),1,mix(haze,paint,.42))
  }else{
    for(let j=0;j<16;j++){
      const x=161-Math.round(j*j*.15)
      rect(x-11-j,64+j,22+j*2,1,mix(wall[2],lit,.24+random()*.25))
      rect(x-11-j+int(22+j*2),64+j,3,1,wall[2])
    }
  }
  for(const x of [2,32,235]) P.branchTree(b,{x,base:84,trunk:22,width:5,depth:4,spread:.65,decay:.72,up:.18,clumpR:[4,8],cols:palette(leaves),bark:wall.slice(0,3),seed:int(9999)})
  for(const x of [8,32,56,77,219,233]) pine(x,87,22+int(15),0)
  if(id==='flame'||night) for(let i=0;i<64;i++) b.pset(int(240),24+int(55),night?lit:gold)
  return b
}
const items=require('../../src/content/schools.json').map(({id,name},i)=>{
  const buf=scene(id,i)
  P.save(buf,out+'/'+id+'.png')
  return {buf,label:name}
})
P.save(P.sheet(items,{cols:3,scale:2,gap:6}),'art/previews/school-landscapes.png')
