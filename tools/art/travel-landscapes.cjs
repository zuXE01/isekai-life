// Run from the repo root. CODIXEL_CORE can point at a custom pixel.js installation.
const path = require('node:path')
const fs = require('node:fs')
const P = require(process.env.CODIXEL_CORE || path.join(require('node:os').homedir(), '.codex/skills/codixel/core/pixel.js'))
const out = 'public/art/world/travel'
fs.mkdirSync(out,{recursive:true})
const colors = s => s.split(' ').map(hex=>hex.match(/../g).map(c=>parseInt(c,16)))
const themes = {
  verdane: '428dce fff3b3 50888b 82ae44 b74132',
  ashmoor: '522650 ff9951 7b3545 863b39 d74725',
  highvale: '558bc2 fff0ce 617eab 306867 326899',
  sunreach: '703978 ffab64 a55168 376763 d34936',
  thornwick: '1c5c72 f8d87e 327065 6aa33c a44428',
  mistral_coast: '288bb5 ffe4bd 50759d 287e81 3864af',
}
function panorama(id,index){
  const [sky,haze,hill,leaf,roof]=colors(themes[id])
  const [ink,light,gold,wood,white]=colors('211a37 fff1bb ffb542 6c3840 fffbe6')
  const b=new P.Buf(240,80), rng=P.rng(737+index*141), n=max=>Math.floor(rng()*max)
  const mix=P.mix, dark=mix(ink,hill,.27), dim=mix(hill,ink,.4), plaster=mix(haze,light,.55)
  const bark=[ink,dark,wood,mix(hill,haze,.6)], cols=[dark,mix(dark,leaf,.46),leaf,mix(leaf,haze,.27),mix(leaf,haze,.58)]
  const [sea,red]=colors('289bb3 ba4034')
  const r=(x,y,w,h,c)=>b.rect(x,y,x+w,y+h,c)
  const line=(x,y,x2,y2,c)=>b.line(x,y,x2,y2,c)
  const disk=(x,y,a,c)=>{
    for(let j=-a;j<=a;j++) {
      const w=Math.floor(Math.sqrt(a*a-j*j))
      r(x-w,y+j,w*2+1,1,c)
    }
  }
  const tree=(x,y,h,shade=0)=>P.conifer(b,{x,base:y,h,rx:h*.23,cols,bark,seed:n(65535),haze:shade,hazeCol:hill})
  const oak=(x,y,h)=>P.branchTree(b,{x,base:y,trunk:h,width:h*.2,depth:4,spread:.65,decay:.73,up:.18,clumpR:[4,8],cols,bark,seed:n(65535)})
  const coast=id==='mistral_coast'||id==='sunreach'
  for(let y=0;y<80;y++)r(0,y,240,1,mix(sky,haze,Math.floor(y/3)/15))
  disk(100,coast?28:18,coast?12:8,light)
  for(let i=0;i<17;i++){
    const x=n(240),y=3+n(26),c=mix(haze,sky,.12+rng()*.4)
    for(let j=0;j<5;j++)disk(x+n(22),y,n(4)+1,c)
    r(x-6,y+2,37,1,c)
  }
  for(let k=0;k<3;k++){
    const col=mix(haze,hill,.45+k*.24)
    let last=32
    for(let x=0;x<240;){
      const width=10+n(26),next=(coast?36:id==='highvale'?6:21)+k*10+n(coast?8:20)
      for(let i=0;i<width;i++){
        const y=Math.floor(last+(next-last)*i/width+rng()*2)
        r(x+i,y,1,80-y,next<last?mix(col,haze,.16):col)
        if(id==='highvale'&&y<21)r(x+i,y,1,(21-y)*.7+n(3),next<last?white:mix(hill,white,.65))
      }
      last=next;x+=width
    }
  }
  if(!coast&&id!=='ashmoor') for(let x=0;x<240;x+=4+n(5)) tree(x,57,12+n(15),.55)
  function house(x,y,w,h,c=roof){
    r(x-w,y-h,w*2,h,dark); r(x-w+1,y-h+1,w*2-2,h-2,plaster)
    r(x+1,y-h+1,w-2,h-2,mix(hill,wood,.55))
    for(let j=0;j<w;j++){
      r(x-j-1,y-h-w+j,j+1,1,c);r(x,y-h-w+j,j+1,1,mix(ink,c,.6))
      b.pset(x-j-1,y-h-w+j,light)
    }
    r(x-w-2,y-h,2*w+4,2,ink)
    for(let i=x-w+2;i<x+w-1;i+=4)for(let j=y-h+3;j<y-2;j+=5){
      r(i,j,2,3,dark); b.pset(i,j,gold)
    }
    r(x-1,y-5,3,5,ink);r(x,y-4,1,3,gold)
  }
  function water(y,c){
    P.reflect(b,{y0:y,y1:80,t:0,T:48,cols:[c,dim],keep:.54,squash:1.6})
    for(let j=0;j<195;j++)r(n(240),y+n(80-y),n(8)+1,1,mix(c,haze,rng()*.75))
  }
  if(id==='verdane'){
    for(let x=0;x<240;x++){
      const y=48+Math.round(4*Math.sin(x/23))
      r(x,y,1,80-y,cols[3]);r(x,y+8,1,80,cols[2])
      if(x%6<4)r(x,y+10,1,30,mix(gold,leaf,.6))
    }
    for(let i=0;i<370;i++) {
      const x=n(240),y=61+n(19)
      r(x,y,1,2,i%2?leaf:gold)
    }
    for(let j=0;j<30;j++)r(146+Math.sin(j/7)*16-j*.7,50+j,4+j,1,mix(haze,gold,.32))
    for(const x of [111,126,186,201])house(x,54+n(5),6+n(3),8)
    for(let j=0;j<32;j++)r(159-j*.14,26+j,10+j*.32,1,plaster)
    house(164,58,7,31)
    for(const d of [-1,1])for(const s of [-1,1]){
      for(let a=0;a<4;a++)line(164+4*d,27+4*s+a,164+17*d,27+17*s+a,wood)
      line(164,28,164+18*d,28+18*s,light)
    }
    disk(164,28,2,ink);b.pset(164,28,gold)
    for(let x=169;x<230;x+=8){r(x,65,2,9,wood);r(x,67,8,2,wood);r(x,67,8,1,light)}
  }
  if(id==='ashmoor'){
    for(let x=65;x<206;x++){
      const y=12+Math.max(0,Math.abs(x-133)-8)*.69+n(2)
      r(x,y,1,60,x<132?hill:dim)
    }
    for(let i=0;i<13;i++)disk(131-i*2,9-i,5+n(5),mix(ink,hill,.45))
    r(124,12,19,2,gold)
    for(const x of [125,131,140])for(let j=0;j<35;j++){
      const a=x+(x-132)*j*.12+Math.sin(j*.57)*2
      r(a,14+j,4,1,roof);r(a,14+j,1,1,gold)
    }
    P.surface(b,{y0:53,height:P.rockHeight({sx:8,sy:4,seed:47}),cols:[ink,dark,wood,hill,roof]})
    for(const x of [146,158,183,197]){
      const y=19+n(14)
      r(x,y,6,58-y,ink);r(x,y,2,58-y,wood);r(x-1,y,8,2,dim)
      for(let i=0;i<12;i++)disk(x+3+i,y-i-3,1+n(3),mix(hill,ink,.6))
    }
    for(const x of [104,122,143,166,189,205]){
      house(x,61,10,12+n(9),dim);r(x-5,52,10,9,ink);r(x-4,54,8,7,roof);r(x-2,56,4,5,gold)
    }
    for(let j=0;j<20;j++){
      const x=173+Math.sin(j/5)*12-j*2
      r(x,60+j,8+j,1,roof);r(x+3,60+j,3+n(9),1,gold)
    }
    for(let i=0;i<125;i++)b.pset(n(240),n(76),gold)
  }
  if(id==='highvale'){
    for(const x of [122,137,160,177,196,208]) house(x,53,7+n(3),x===160?34:14+n(12))
    disk(160,25,4,ink);disk(160,25,3,light);r(160,23,1,3,wood);r(160,25,2,1,wood)
    water(54,sea)
    for(let x=0;x<240;x++){
      const dx=(x-75)%30-15
      r(x,49,1,17-Math.sqrt(Math.max(0,169-dx*dx)),dim)
      r(x,49,1,2,plaster);if(x%5===0)r(x,46,2,4,plaster)
    }
    for(const x of [95,106,207,216])tree(x,68,25+n(10))
  }
  if(id==='thornwick'){
    for(const x of [85,117,164,202])oak(x,70,23+n(8))
    for(const [x,y] of [[119,48],[163,36],[199,51]]){
      house(x,y,9,10);r(x-13,y,27,3,wood);r(x-13,y,27,1,gold)
      for(let j=0;j<15;j++)r(x-4,y+3+j*2,6,1,wood)
    }
    for(let x=119;x<=199;x++){
      const t=x<163?(x-119)/44:(x-163)/36
      const y=(x<163?48-12*t:36+15*t)+Math.sin(t*Math.PI)*8
      r(x,y,1,2,wood);r(x,y-5,1,1,gold);if(x%5===0)r(x,y-4,1,5,wood)
    }
    for(const x of [131,153,182])house(x,72,10,11)
    for(let i=0;i<85;i++)b.pset(n(240),32+n(48),light)
  }
  if(coast){
    r(90,48,150,11,dim)
    r(87,50,153,1,plaster)
    for(let x=98;x<240;x+=10)house(x,49,5+n(3),5+n(9))
    if(id==='sunreach'){
      for(const x of [138,162,190]){
        const w=x===162?13:8
        disk(x,30,w,gold);r(x-w,30,w*2+1,18,plaster);r(x-w,30,w*2+1,2,wood)
        r(x,15-w+12,1,5,light)
        for(let i=x-w+3;i<x+w;i+=5)r(i,34,2,6,wood)
      }
      for(let x=106;x<222;x+=18){
        r(x,47,16,12,dark);r(x+2,51,12,5,gold)
        for(let j=0;j<6;j++)r(x+j*3,44,3,6,j%2?light:roof)
      }
      r(87,57,153,2,wood)
    }else{
      for(let j=0;j<34;j++)r(181-j*.1,17+j,8+j*.2,1,j%14<6?red:light)
      r(179,12,12,7,ink);r(181,13,8,4,gold);r(183,13,4,4,white)
      for(let i=0;i<6;i++)r(185-i,6+i,1+i*2,1,red)
    }
    water(id==='sunreach'?59:51,sea)
    for(const [x,y,h] of [[113,61,13],[158,71,25],[204,58,11]]){
      r(x,y-h,1,h,ink)
      for(let j=0;j<h-4;j++){r(x+2,y-h+j,1+j*.6,1,white);r(x-1-j*.4,y-h+j,1+j*.4,1,plaster)}
      for(let j=0;j<4;j++)r(x-h*.6+j,y+j,h*1.25-j*2,1,j===0?gold:dark)
    }
  }
  if(id!=='ashmoor'){
    oak(12,82,29);oak(233,83,24)
    if(coast) {
      for(let i=0;i<41;i++){
        const h=Math.round((41-i)*.39)+n(3)
        r(i,80-h,1,h,dim);r(239-i,80-h,1,h,dim)
        r(i,80-h,1,2,leaf);r(239-i,80-h,1,2,leaf)
      }
    } else for(const x of [35,53,74,213,228])tree(x,86,15+n(21))
    for(let i=0;i<6;i++){
      const x=68+n(58), y=6+n(18)
      r(x,y,2,1,dim);r(x+2,y+1,1,1,dim);r(x+3,y,2,1,dim)
    }
  }
  return b
}
const items=require('../../src/content/kingdoms.json').map(({id,name},i)=>{
  const buf=panorama(id,i)
  P.save(buf,out+'/'+id+'.png')
  return {buf,label:name}
})
P.save(P.sheet(items,{cols:2,scale:2,gap:6}),'art/previews/travel.png')
