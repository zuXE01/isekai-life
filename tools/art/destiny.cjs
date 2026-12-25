const P=require(require('path').join(require('os').homedir(),'.codex/skills/codixel/core/pixel.js'))
const props=require('../../src/content/properties.json'),biz=require('../../src/content/businesses.json')
const out={}
const ink=[30,24,50],gold=[255,203,88],white=[255,241,200]
function house(b,x,y,w,h,r,i){
 const wall=[223,168,108],shade=[127,74,68]
 b.rect(x-2,y-h-2,x+w+2,y+2,ink); b.rect(x,y-h,x+w,y,wall)
 b.rect(x+w-10,y-h,x+w,y,shade)
 b.rect(x+w-12,y-h-16,x+w-6,y-h,ink);b.rect(x+w-11,y-h-15,x+w-7,y-h,shade)
 for(let j=0;j<14;j++){
  const a=x-5+j,z=x+w+5-j
  b.rect(a-2,y-h-j,z+2,y-h-j+1,ink)
  b.rect(a,y-h-j,z,y-h-j+1,j%4===0?r.map(v=>v+35):r)
 }
 b.rect(x+5,y-14,x+14,y,ink);b.rect(x+6,y-13,x+13,y,shade);b.pset(x+11,y-7,gold)
 for(let j=x+17;j<x+w-6;j+=9){b.rect(j,y-13,j+7,y-4,ink);b.rect(j+1,y-12,j+6,y-5,gold);b.rect(j+3,y-12,j+4,y-5,shade)}
 for(let j=x-2;j<x+w+1;j+=5)b.rect(j,y-h+1,j+5,y-h+6,(j-x+2)%10?white:r)
 b.line(x-10,y-h+1,x+2,y-h+1,ink);b.rect(x-11,y-h+2,x-2,y-h+11,ink)
 b.rect(x-10,y-h+3,x-3,y-h+10,r)
 b.line(x-9,y-h+8,x-5,y-h+4,gold)
}
for(const [i,o] of [...props,...biz].entries()){
 const key=o.kingdom||['verdane','ashmoor','verdane','mistral_coast','thornwick','highvale','thornwick','sunreach'][i-12]
 const b=P.load('public/art/world/travel/'+key+'.png')
 const r=[[148,46,52],[52,85,120],[44,113,96],[110,59,105],[176,85,48]][i%5]
 const x=35+i*13%97
 if(i<12&&i%2 || i===15)house(b,x+39,69,34,29,r,i)
 house(b,x,75,38+i%4*4,19+i%3*3,r,i)
 const cx=x+56
 if(i===13||i===15||i===17){b.rect(cx,58,cx+7,77,ink);b.rect(cx+1,59,cx+6,76,r);b.poly([[cx-4,60],[cx+4,53],[cx+11,60]],gold);b.rect(cx+2,64,cx+5,70,gold)}
 if([0,2,4,6,8,10,12,14,16,18].includes(i))for(let j=0;j<3;j++){let t=cx+j*6;b.rect(t,70,t+5,76,ink);b.rect(t+1,71,t+4,75,[158,82,51]);b.rect(t,72,t+5,73,gold);b.line(t+2,70,t+2,65,darkGreen());b.rect(t,66,t+4,69,i%4?white:gold)}
 function darkGreen(){return [34,93,58]}
 if(i===19)for(let z=0;z<4;z++)b.poly([[cx+10,50],[cx+z*6-2,75],[cx+z*6+4,75]],z%2?r:white)
 out[o.id]=b
}
const families=['beast','wing','wyrm','bug','spirit','giant','slime','bird']
for(const [n,key] of families.entries())for(let k=0;k<6;k++){
 const b=P.load('public/art/portraits/'+(n===6?'slime_m':n===0?'wolfkin_m':'goblin_m')+'.png')
 const r=[[72,152,95],[196,72,56],[93,151,206],[203,137,63],[151,94,179],[43,165,174]][k],d=r.map(v=>v>>1),l=r.map(v=>Math.min(v+55,255))
 if(n!==6){
 for(const side of [0,1]){
  const X=x=>side?23-x:x,poly=(a,c)=>b.poly(a.map(([x,y])=>[X(x),y]),c)
  if(n===1||n===3)poly([[0,3],[8,7],[10,20],[2,14]],d)
  if(n!==4&&n!==3)poly([[n===5?6:1,1],[11,9],[4,13]],l)
  poly([[3,10],[7,5],[12,4],[12,22],[7,20],[4,16]],d)
  poly([[4,10],[8,6],[12,5],[12,13],[8,14]],r)
  if(n===4)poly([[4,8],[12,1],[12,17],[6,15]],l)
  if(n===2||n===5)poly([[4,1],[10,7],[7,9]],gold)
  poly([[4,9],[11,12],[9,15],[6,14]],ink)
  b.line(X(6),11,X(9),13,gold);b.pset(X(8),12,white)
  if(n===3){b.pset(X(7),9,gold);b.pset(X(9),10,gold);b.line(X(2),18,X(10),15,ink)}
  if(n===0||n===2)poly([[7,15],[12,13],[12,19],[8,18]],l)
  if(n===7)poly([[7,15],[12,12],[12,21]],gold)
  else {b.line(X(8),17,X(11),17,ink);b.line(X(8),17,X(8),n===5?14:19,white)}
 }
 }else {const a=new Uint8Array(b.px.buffer);for(let i=0;i<a.length;i+=4)if(a[i+1]>100 && a[i]<175){const h=a[i+1]>180?40:0;for(let j=0;j<3;j++)a[i+j]=Math.min(255,r[j]+h)}}
 out[key+k]=b
}
const sheets=Object.values(out)
const preview=new P.Buf(960,736)
preview.sprite(P.sheet(sheets.slice(0,20),{cols:4,gap:0}),0,0)
preview.sprite(P.sheet(sheets.slice(20).map(b=>b.scaled(3)),{cols:12,gap:0}),0,410)
P.save(preview,'art/previews/holdings-foes.png')
const fs=require('fs')
fs.mkdirSync('public/art/destiny',{recursive:true})
for(const [id,b] of Object.entries(out))P.save(b,'public/art/destiny/'+id+'.png')
