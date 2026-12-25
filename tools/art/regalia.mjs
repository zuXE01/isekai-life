// node --import tsx tools/art/regalia.mjs
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { regalia } from '../../src/content/regalia.ts'
const P = createRequire(import.meta.url)(process.env.CODIXEL_CORE || join(homedir(),'.codex/skills/codixel/core/pixel.js'))
const gold=[255,193,62], bronze=[151,78,39], ivory=[255,248,199], ink=[28,18,41]
const seen = new Set()
function draw(item,index) {
  const n=index%260, world=n>=250, i=n%25, form=i%5, style=Math.floor(i/5)
  const tier=Math.floor(n/25)
  const hue=world?[38,245,190,8,210,160,55,345,105,275][i]:[205,141,186,228,274,350,37,170,304,211][tier]+(style-2)*9
  const p=P.hueRamp(7,{hue,sat:world?.92:.53+tier*.04,light:[.14,.93],shift:22})
  const b=new P.Buf(14,14)
  const dot=(x,y,c)=>b.pset(x,y,c)
  const line=(...args)=>b.line(...args)
  const rect=(x,y,w,h,c)=>b.rect(x,y,x+w,y+h,c)
  const metal=tier>=5?gold:p[5]
  function gem(x,y,r){
    for(let a=-r;a<=r;a++) for(let d=-r;d<=r;d++){
      if(Math.abs(a)+Math.abs(d)<=r) dot(x+a,y+d,p[a+d<0?5:a+d===0?4:2])
    }
    dot(x,y-1,ivory)
  }
  function hoop(x,y,r){
    for(let a=0;a<6.29;a+=.05){
      const dx=Math.round(r*Math.cos(a)),dy=Math.round(r*Math.sin(a))
      dot(x+dx,y+dy,dx+dy<0?ivory:bronze)
      if(dy>0)dot(x+dx,y+dy+1,gold)
    }
  }
  if(item.slot==='armor'){
    for(let x=0;x<14;x++){
      const k=Math.min(x,13-x)
      const top=k>=5?4:k<3?3-k:1
      const bottom=[k<3?6:12,k<3?9:13,14-k%2,k<3?0:12,k<3?7:13][form]
      for(let y=top;y<bottom;y++){
        const seam=[y===8+k%2,(x+y)%3===0,x===4||x===9,y===6,k===3||y===7][form]
        dot(x,y,y===top?6===tier?gold:p[6]:seam?p[1]:p[k<2?2:x<6?4:x<9?3:2])
      }
    }
    if(form!==2){rect(3,10,8,2,p[0]);rect(6,10,2,2,metal)}
    if(form!==3){line(0,4,3,3,metal);line(10,3,13,4,metal)}
    for(let x=0;x<2;x++){
      const side=x?13:0, direction=x?-1:1
      const stitch=(u,v,y,z,c)=>line(side+direction*u,v,side+direction*y,z,c)
      if(style===0)stitch(3,4,6,7,metal)
      if(style===1)stitch(4,2,4,9,metal)
      if(style===2)stitch(3,7,6,5,metal)
      if(style===3)stitch(3,8,6,8,metal)
      if(style===4)stitch(4,9,6,4,metal)
      if(world){
        const tip=[0,2,0,1,0,3,1,0,2,0][i]
        stitch(0,tip,3,5,gold)
        stitch(1,tip,3,4,ivory)
        for(let j=0;j<=i%4;j++)stitch(0,5+j*2,3,4+j*2,p[5])
        if(i===2||i===6||i===8)stitch(0,10,4,6,ivory)
        if(i>=5)stitch(3,13,6,10,gold)
      }
    }
    if(tier>=5)gem(6,6,world?3:1)
    if(world){line(5,6,7,6,gold);dot(6,5,ivory);dot(6,7,bronze)}
  }else{
    if(form===0){hoop(6,7,5);gem(6,3,3)}
    if(form===1){line(1,0,6,6,ivory);line(12,0,7,6,gold);gem(6,9,4)}
    if(form===2){line(1,12,12,1,ivory);hoop(6,6,5);gem(6,6,4)}
    if(form===3){
      for(const x of [1,6,11]){
        line(x,x===6?1:4,x,10,bronze);gem(x,x===6?3:5,x===6?3:1)
      }
      rect(1,9,11,3,p[2]);line(1,9,11,9,gold);line(2,11,10,11,ivory)
    }
    if(form===4){hoop(6,3,3);gem(6,10,3);line(5,7,7,7,gold)}
    const y=[3,9,6,9,10][form]
    if(style===0)dot(6,y,gold)
    if(style===1)line(4,y,8,y,gold)
    if(style===2)line(6,y-2,6,y+2,ivory)
    if(style===3){line(4,y-1,6,y+1,ivory);line(6,y+1,8,y-1,gold)}
    if(style===4)gem(6,y,2)
    if(world){
      switch(i){
        case 0: line(6,5,6,8,ivory);line(6,8,9,6,gold);break
        case 1: gem(6,7,3);line(5,8,5,10,ivory);break
        case 2: line(2,6,10,6,gold);gem(6,6,2);line(6,5,6,7,ink);break
        case 3: line(1,4,4,7,gold);line(11,4,8,7,gold);gem(6,9,2);break
        case 4: for(const d of [-1,1])line(6-4*d,6,6+4*d,12,p[5]);line(0,9,12,9,ivory);break
        case 5: hoop(6,7,3);gem(10,5,2);dot(10,5,ink);break
        case 6: hoop(6,4,3);rect(5,7,3,7,gold);rect(8,11,3,2,ivory);break
        case 7: for(const x of [2,10]){gem(x,4,3);gem(x,10,2)}line(6,3,6,10,gold);break
        case 8: for(let x=0;x<=12;x+=2)line(x,1+Math.abs(6-x),x,9,gold);gem(6,8,3);break
        case 9: for(let x=1;x<13;x+=3)line(x,2,x-1,7,p[4]);gem(6,9,4);gem(6,9,2);break
      }
    }
  }
  const icon=P.selout(b,p[2],ink)
  const key=Buffer.from(P.png(icon)).toString('base64')
  if(seen.has(key)) throw Error(item.id)
  seen.add(key)
  P.save(icon,'public/art/icons/equipment/'+item.id+'.png')
  return icon
}
const icons=regalia.map(draw)
P.save(P.sheet(icons.filter((_,i)=>i%260>=250),{cols:10,scale:6,gap:8}),'art/previews/world-regalia.png')
for(const [i,slot] of ['armor','accessory'].entries()){
  P.save(P.sheet(icons.slice(i*260,i*260+250),{cols:25,scale:2,gap:4}),'art/previews/'+slot+'.png')
}
console.log(seen.size,'distinct icons')
