const P=require(require('path').join(require('os').homedir(),'.codex/skills/codixel/core/pixel.js'))
const {face,stylePixels}=require('../../src/engine/appearance.ts')
const samples=require('fs').readdirSync('public/art/portraits').map((f,i)=>{
 const b=P.load('public/art/portraits/'+f)
 stylePixels(new Uint8ClampedArray(b.px.buffer),face('NPC'+i),f.split('_')[0],i===3?70:20)
 return b.scaled(5)
})
P.save(P.sheet(samples,{cols:7}),'art/previews/looks.png')
