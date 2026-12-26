// Run from the project root with Codixel installed.
const fs = require('node:fs')
const path = require('node:path')
const P = require(process.env.CODIXEL_CORE || path.join(require('node:os').homedir(), '.codex/skills/codixel/core/pixel.js'))
const dir = 'public/art/icons/materials'
fs.mkdirSync(dir,{recursive:true})
const ramp=(hue,sat,light,shift=30)=>P.hueRamp(6,{hue,sat,light,shift})
const W=[255,252,227], G=[246,172,49], B=[150,75,38]
// 0-5 = the material's own ramp, dark to light
const icons={
iron_ore:{cols:ramp(255,.14,[.2,.74]),x:{r:B,o:[222,116,52],y:[255,186,92]},art:`
..............
.....5544.....
...45554433...
..4554443332..
.455yo433322..
.44yoor333221.
4544orr33yo221
44433r333oor21
3433333222rr11
33yo3322222111
.3oor22222yr10
..2rr222111r0.
...111111100..
..............`},
steel_ingot:{cols:ramp(218,.32,[.2,.88]),x:{W},art:`
..............
..............
..............
....55555555..
...5555555543.
..WWWWWWWW432.
..444444443321
.W444444443321
.4422222244321
W4433333344321
43333333333321
2222222222221.
..............
..............`},
silversteel_shard:{cols:ramp(180,.36,[.2,.9]),x:{W},art:`
..........W5..
.........W54..
........W5442.
.......W54432.
......W554321.
.....W5544321.
....W5544321..
...W55443321..
..W55444321.5.
..554443321W42
..4544332.5431
...343321.4321
....2321...21.
.....11.......`},
starmetal_fragment:{cols:ramp(268,.6,[.17,.8]),x:{W,g:G,h:[255,220,120]},art:`
........5.....
...W5..554....
..W554555443..
..5554g444332.
.W554ghg433321
.554ghWhg33321
W54gWWWWWg3221
5444ghWhg3221.
44333ghg322211
.33333g32g2211
.3322322222110
..22222221111.
.....22111....
.......11.....`},
dragonbone_piece:{cols:ramp(42,.45,[.26,.92]),x:{W,d:[112,62,58]},art:`
.........55...
........5544..
........54432.
.....W..544555
....W5.5444443
....5455443332
.....5544322..
....55443.....
...5544321....
..55443322....
554443321.....
4dd433210.....
.3dd3210......
..3.21........`},
aetherite_crystal:{cols:ramp(176,.85,[.2,.84],45),x:{W,p:[226,140,232]},art:`
......W5......
.....W543.....
....W55432....
....W55432....
....W55432....
.W5.W55432.W..
W543W55432W43.
W4321554325432
W4321554315432
543215p4315p32
54321554315432
.4321554315321
..32155431532.
...214432121..`}}
const names=Object.keys(icons),out={}
for(const id of names){const {cols,x,art}=icons[id],rows=art.trim().split('\n').map(r=>r.replace(' ','2')),b=new P.Buf(14,14)
 if(rows.length!==14||rows.some(r=>r.length!==14))console.log('SIZE',id,rows.length,rows.map(r=>r.length).join())
 rows.forEach((r,y)=>[...r].forEach((k,i)=>{if(k!=='.')b.pset(i,y,x[k]??cols[+k])}))
 out[id]=P.outline(b,[29,20,48])
 const e=P.edgeCheck(b),cc=P.colorCount(b);console.log(id,'nubs',e.nubs.length,'strips',e.strips.length,'holes',e.holes.length,'colours',cc.length,'top',(cc[0].share*100|0)+'%')}

const tile=b=>{const t=new P.Buf(20,20);t.rect(0,0,20,20,[23,19,33]);t.sprite(b,2,2);return t}
for(const id of names)P.save(out[id],dir+'/'+id+'.png')
P.save(P.sheet([...names.map(id=>({buf:tile(out[id]),label:id.replace('_',' '),scale:10})),...names.map(id=>({buf:tile(out[id]),label:'GAME',scale:2}))],{cols:3,gap:6}),'art/previews/ingredients.png')
