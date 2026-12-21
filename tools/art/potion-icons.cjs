// Run from the project root with Codixel installed.
const fs = require('node:fs')
const path = require('node:path')
const P = require(process.env.CODIXEL_CORE || path.join(require('node:os').homedir(), '.codex/skills/codixel/core/pixel.js'))
const dir = 'public/art/icons/potions'
fs.mkdirSync(dir,{recursive:true})
const white=[255,252,227], gold=[246,172,49], brass=[150,75,38], glass=[176,219,245], edge=[85,93,149]
const shapes = {
  healing_draught: [352,[2,2,3,2,2,3,5,6,6,6,6,5,4,3]],
  mana_tonic: [211,[2,2,3,2,2,2,3,4,4,5,6,6,6,5]],
  strong_draught: [12,[2,2,3,2,3,5,6,6,6,6,6,6,6,5]],
  elixir: [272,[2,2,3,2,2,3,4,5,6,5,4,3,2,3]],
  essence: [166,[2,2,3,2,2,2,3,4,4,4,4,3,2,1]],
  sweet_cake: [330,[]],
}
const icons=Object.entries(shapes).map(([id,[hue,widths]])=>{
  const b=new P.Buf(14,14), r=(x,y,w,h,c)=>b.rect(x,y,x+w,y+h,c)
  const tone=P.hueRamp(6,{hue,sat:.86,light:[.19,.84],shift:15})
  widths.forEach((w,y)=>{
    for(let x=7-w;x<7+w;x++){
      const d=x-7+w
      const surface = y===7 && x<9 || y===6 && x>=9
      let c=y<7?[60,55,93]:tone[x<5?3:x<9?2:1]
      if(surface)c=tone[4]
      if(d===0)c=glass
      if(d===2*w-1||y===13)c=edge
      if(y<2)c=x<7?gold:brass
      if(y===2)c=x<8?white:edge
      b.pset(x,y,c)
    }
    if(y>=6 && y<=9)b.pset(8-w,y,white)
  })
  if(id==='healing_draught'||id==='strong_draught'){
    r(5,9,5,1,white);r(7,7,1,5,white)
    if(id==='strong_draught'){r(3,4,8,2,brass);r(3,4,8,1,gold);r(2,12,10,1,gold)}
  }
  if(id==='mana_tonic'){r(7,8,2,2,white);r(5,11,1,1,glass);r(10,11,1,1,white)}
  if(id==='elixir'||id==='essence'){
    r(4,4,6,1,gold);r(6,7,2,4,white);r(5,8,4,1,white)
    r(10,2,3,1,gold);r(11,1,1,3,white)
    if(id==='elixir')r(4,13,6,1,gold)
  }
  if(id==='sweet_cake'){
    r(1,7,12,6,brass);r(1,8,11,4,gold);r(1,9,11,2,tone[3]);r(1,9,9,1,white)
    for(let y=0;y<5;y++)r(1,7-y,12-y*2,1,white)
    r(3,2,4,3,tone[2]);r(4,1,2,2,tone[3]);r(4,2,1,1,white);r(6,0,2,2,[88,188,98])
    r(2,7,2,2,white);r(7,7,1,2,white)
  }
  const icon=P.outline(b,[29,20,48])
  P.save(icon,dir+'/'+id+'.png')
  const tile=new P.Buf(20,20)
  tile.rect(0,0,20,20,[23,19,33]);tile.sprite(icon,2,2)
  return {buf:tile,label:id,scale:6}
})
P.save(P.sheet([...icons,...icons.map(i=>({buf:i.buf,scale:1}))],{cols:3,gap:6}),'art/previews/potions.png')
