// People: small heads, strong clothes, one clear prop, light from the scene
const X=require('./rigs.cjs'),{L,eye,dot,line,box,put,halo,teeth,tube,limb,R,dim,mix,mark,BONE,STEEL,GOLD,FIRE,INK,WOOD,WHITE,GY,vn,hash,crown,horn,fan,P}=X
const SK=[R(20,.5,.26,.95),R(23,.5,.22,.88),R(22,.48,.17,.74),R(20,.45,.12,.56),R(18,.42,.09,.44)]
const HAIR={black:R(250,.2,.05,.32),brown:R(22,.45,.08,.46),red:R(12,.65,.12,.58),blond:R(42,.55,.2,.82),grey:R(230,.08,.2,.78),white:R(220,.1,.36,.97),blue:R(215,.5,.12,.7),green:R(130,.4,.1,.6),teal:R(180,.5,.12,.72),violet:R(275,.4,.1,.66)}
const stick=(x,y,a,l,w,r,t='wood',b=0)=>L([[x-Math.cos(a)*b,y-Math.sin(a)*b,x+Math.cos(a)*l,y+Math.sin(a)*l,w,w]],{r,t,e:0})
const at=(x,y,a,d,s=0)=>[x+Math.cos(a)*d-Math.sin(a)*s,y+Math.sin(a)*d+Math.cos(a)*s]
const blade=(x,y,a,l,w,r=STEEL,tip=.2)=>{const p=[at(x,y,a,0,-w),at(x,y,a,l*(1-tip),-w),at(x,y,a,l,0),at(x,y,a,l*(1-tip),w),at(x,y,a,0,w)];L([{p,d:w}],{r,t:'metal',e:0})}
const U=-Math.PI/2
// Props are drawn at a hand (x,y); a is the angle, -PI/2 is straight up
const PROP={
 sword:(x,y,a=U-.25,o={})=>{stick(x,y,a,6,2.2,WOOD,'wood',9);const g=at(x,y,a,7);L([[...at(...g,a,0,-9),...at(...g,a,0,9),2,2]],{r:o.g||GOLD,t:'metal',e:0});blade(...g,a,o.l||58,o.w||3.6,o.r||STEEL)},
 greatsword:(x,y,a,o={})=>PROP.sword(x,y,a,{l:86,w:7,...o}),
 dagger:(x,y,a,o={})=>PROP.sword(x,y,a,{l:26,w:2.8,...o}),
 axe:(x,y,a=U-.15,o={})=>{stick(x,y,a,o.l||52,2.3,WOOD,'wood',26);const s=o.k||-1;for(const k of o.dbl?[-1,1]:[s])L([{p:[at(x,y,a,(o.l||52)-20,k*2),at(x,y,a,(o.l||52)-30,k*24),at(x,y,a,(o.l||52)-6,k*27),at(x,y,a,(o.l||52)+8,k*20),at(x,y,a,(o.l||52)-3,k*2)],d:7}],{r:o.r||STEEL,t:'metal',e:0})},
 hammer:(x,y,a=U-.15,o={})=>{stick(x,y,a,50,2.6,WOOD,'wood',28);const q=o.q||13;L([[...at(x,y,a,52,-q),...at(x,y,a,52,q),q*.72,q*.72]],{r:o.r||STEEL,t:o.t||'metal',e:.4,g:o.gl})},
 spear:(x,y,a=U-.06,o={})=>{stick(x,y,a,72,1.9,WOOD,'wood',62);blade(...at(x,y,a,70),a,24,4.6,o.r||STEEL,.7);L([[...at(x,y,a,68),4,4]],{r:o.g||R(355,.6),t:'fur',e:1})},
 staff:(x,y,a=U,o={})=>{stick(x,y,a,60,2.3,o.wr||WOOD,'wood',66);const p=at(x,y,a,66);if(o.orb!==0){halo(...p,22,(o.r||FIRE)[5],.55);L([[...p,o.q||7,o.q||7]],{r:o.r||FIRE,t:'slime',e:0})}},
 crook:(x,y,a=U,o={})=>{stick(x,y,a,48,2.4,WOOD,'wood',66);const p=at(x,y,a,48);L(tube([p,[p[0]-2,p[1]-16],[p[0]-14,p[1]-20],[p[0]-19,p[1]-9],[p[0]-12,p[1]-3]],2.4,1.8,14),{r:WOOD,t:'wood',e:0})},
 wand:(x,y,a=U-.4,o={})=>{stick(x,y,a,24,1.5,o.wr||WOOD,'wood',5);const p=at(x,y,a,26);halo(...p,20,(o.r||FIRE)[5],.7);dot(p[0],p[1],2,WHITE)},
 bow:(x,y,a=0,o={})=>{L(tube([[x+14,y-52],[x-4,y-36],[x-9,y-12],[x-6,y],[x-9,y+12],[x-4,y+36],[x+14,y+52]],1.6,2.4,24),{r:o.r||WOOD,t:'wood',e:0});line(x+14,y-52,x+14,y+52,BONE[4]);if(o.arrow!==0){line(x-22,y,x+30,y,BONE[5]);blade(x-20,y,Math.PI,9,3)}},
 crossbow:(x,y,a=Math.PI+.25)=>{stick(x,y,a,30,3.4,WOOD,'wood',18);const p=at(x,y,a,24);L(tube([at(...p,a,-9,-26),p,at(...p,a,-9,26)],2,2,12),{r:STEEL,t:'metal',e:0});line(...at(...p,a,-9,-26),...at(...p,a,-9,26),BONE[5]);blade(...at(x,y,a,14),a,26,1.6)},
 scythe:(x,y,a,o={})=>{const K=o.k||(x>90?1:-1);a=a??U-.1*K;stick(x,y,a,66,2.3,WOOD,'wood',60);const p=at(x,y,a,64);L([{p:[[3,-3],[-18,-13],[-42,-5],[-59,17],[-37,7],[-15,4],[3,6]].map(([u,w])=>[p[0]-K*u,p[1]+w]),d:4}],{r:o.r||STEEL,t:'metal',e:0})},
 whip:(x,y,a,o={})=>{stick(x,y,U-.3,10,2.6,WOOD,'wood',4);L(tube([[x-3,y-10],[x-24,y-50],[x+10,y-92],[x+64,y-76],[x+92,y-40],[x+70,y-20]],2,.7,50),{r:o.r||R(20,.5),e:0})},
 book:(x,y,a,o={})=>{const r=o.r||R(355,.5);L([{p:[[x-17,y-9],[x,y-4],[x,y+12],[x-17,y+7]],d:3},{p:[[x+17,y-9],[x,y-4],[x,y+12],[x+17,y+7]],d:3}],{r,e:0});L([{p:[[x-15,y-12],[x,y-7],[x,y+8],[x-15,y+3]],d:4}],{r:BONE,e:0});L([{p:[[x+15,y-12],[x,y-7],[x,y+8],[x+15,y+3]],d:4}],{r:BONE,e:0});for(let i=0;i<4;i++){line(x-13,y-8+i*3,x-3,y-5+i*3,BONE[2]);line(x+3,y-5+i*3,x+13,y-8+i*3,BONE[2])}if(o.glow){halo(x,y-10,30,o.glow,.5)}},
 tome:(x,y,a,o={})=>{L([{p:[[x-11,y-15],[x+9,y-15],[x+9,y+12],[x-11,y+12]],d:4}],{r:o.r||R(215,.5),e:0});box(x+8,y-13,3,24,BONE[4],1);box(x-7,y-10,12,1,GOLD[4]);box(x-7,y+7,12,1,GOLD[4]);dot(x-1,y-2,2,GOLD[4])},
 lantern:(x,y,a,o={})=>{const c=o.c||FIRE[5];line(x,y,x,y+8,STEEL[3]);halo(x,y+19,34,c,.6);box(x-6,y+8,13,3,STEEL[2],1);box(x-5,y+11,11,15,c,1);box(x-2,y+14,5,9,WHITE,1);line(x-6,y+11,x-6,y+26,STEEL[2]);line(x+6,y+11,x+6,y+26,STEEL[2]);line(x,y+11,x,y+13,STEEL[2]);box(x-7,y+26,15,3,STEEL[2],1)},
 candle:(x,y)=>{box(x-2,y-14,5,14,BONE[5],1);halo(x,y-20,26,FIRE[5],.6);L([[x,y-18,x,y-26,3,.6]],{r:FIRE,t:'flame',e:0})},
 orb:(x,y,a,o={})=>{const r=o.r||FIRE;halo(x,y-16,34,r[5],.6);L([[x,y-16,o.q||11,o.q||11]],{r,t:o.t||'flame',e:o.t?0:1.6})},
 key:(x,y,a,o={})=>{const r=o.r||GOLD;for(let i=0;i<6.3;i+=.12)for(const q of [6,7,8])put(x+Math.cos(i)*q,y-34+Math.sin(i)*q,r[q===6?5:4]);L([[x,y-26,x,y+2,2,2]],{r,t:'metal',e:0});box(x+2,y-3,7,3,r[4],1);box(x+2,y-9,5,3,r[4],1);halo(x,y-24,28,r[5],.4)},
 scales:(x,y,a,o={})=>{line(x,y-30,x,y,GOLD[4]);line(x-22,y-26,x+22,y-30,GOLD[5]);for(const k of [-1,1]){const Y=y-28-k*2;line(x+k*22,Y,x+k*22-8,Y+20,GOLD[3]);line(x+k*22,Y,x+k*22+8,Y+20,GOLD[3]);L([[x+k*22,Y+21,10,4]],{r:GOLD,t:'metal',e:0})}},
 letter:(x,y)=>{L([{p:[[x-12,y-16],[x+12,y-16],[x+12,y],[x-12,y]],d:2}],{r:BONE,e:0});line(x-12,y-16,x,y-7,BONE[2]);line(x+12,y-16,x,y-7,BONE[2]);dot(x,y-7,2,[200,40,50])},
 scroll:(x,y,a,o={})=>{L([{p:[[x-10,y-8],[x+11,y-8],[x+12,y+34],[x-9,y+36]],d:3}],{r:BONE,t:'cloth',e:.4});for(let i=0;i<9;i++)line(x-7,y-3+i*4,x+4+hash(i,1)*5,y-3+i*4,o.c||BONE[1]);L([[x-12,y-9,x+13,y-9,3,3]],{r:BONE,e:0})},
 lute:(x,y)=>{L([[x+8,y+6,15,18]],{r:R(24,.55,.15,.72),t:'wood',e:0});dot(x+6,y+4,4,INK[0]);stick(x,y-6,U-.7,48,2.4,WOOD);for(const q of [-1,1])line(x+8+q,y+16,x-34+q,y-44,BONE[5])},
 bell:(x,y,a,o={})=>{const q=o.q||1,r=o.r||GOLD;stick(x,y,U*-1,6,1.6,WOOD);L([{p:[[x-6*q,y+6],[x+6*q,y+6],[x+9*q,y+20*q],[x+15*q,y+29*q],[x-15*q,y+29*q],[x-9*q,y+20*q]],d:10*q}],{r,t:'metal',e:0});dot(x,y+31*q|0,3*q|0,r[2])},
 shears:(x,y)=>{for(const k of [-1,1]){blade(x,y-8,U+k*.2,44,4.6);L(tube([[x,y-6],[x+k*11,y+4],[x+k*9,y+18],[x+k*2,y+12]],2,2,10),{r:R(355,.55),e:0})}dot(x,y-10,2,GOLD[4])},
 shield:(x,y,a,o={})=>{L([{p:[[x-20,y-24],[x,y-29],[x+20,y-24],[x+18,y+6],[x,y+26],[x-18,y+6]],d:9}],{r:o.r||STEEL,t:'metal',e:0});L([{p:[[x-13,y-18],[x,y-22],[x+13,y-18],[x+11,y+3],[x,y+17],[x-11,y+3]],d:5,z:6}],{r:o.r2||R(355,.5),e:0});if(o.crack)for(let i=0;i<24;i++)put(x-5+Math.sin(i*1.7)*2+i*.3,y-20+i*1.5,INK[0]);if(o.over)o.over(x,y)},
 quill:(x,y)=>{const S=[[0,0],[3,-9],[8,-19],[15,-28],[24,-34]].map(([a,b])=>[x+a,y+b]);L(tube(S.slice(1),1.4,5.4,16),{r:R(40,.12,.45,.99),e:.4});for(let i=0;i<7;i++){const a=x+6+i*2.6,b=y-14-i*3;line(a,b,a+5,b-1,BONE[2]);line(a,b,a-1,b-5,BONE[2])}line(x-4,y+7,x,y,INK[1]);for(let i=1;i<5;i++)line(...S[i-1],...S[i],BONE[1])},
 loaf:(x,y)=>{L([[x-9,y-6,x+9,y-7,8,8]],{r:R(28,.6,.18,.78),e:.6});for(const k of [-7,0,7])line(x+k-2,y-10,x+k+3,y-4,BONE[5]);for(let i=0;i<3;i++)halo(x-8+i*8,y-26-i*4,5,WHITE,.2)},
 needle:(x,y,a=U-.3)=>{blade(x,y,a,54,1.7);const p=at(x,y,a,50);L(tube([p,[p[0]+20,p[1]-6],[p[0]+36,p[1]+24],[x+30,y+10]],.9,.9,24),{r:R(355,.8,.4,.8),e:0})},
 spoon:(x,y,a=U-.4)=>{stick(x,y,a,26,1.5,STEEL,'metal',6);L([[...at(x,y,a,31),5,6]],{r:STEEL,t:'metal',e:0})},
 hook:(x,y)=>{L(tube([[x,y-2],[x,y-14],[x-12,y-20],[x-17,y-9],[x-9,y-4]],2.6,.9,14),{r:STEEL,t:'metal',e:0})},
 fish:(x,y)=>{L([[x,y+18,7,17]],{r:R(200,.3,.2,.9),t:'scale',e:0});L([{p:[[x-8,y+44],[x,y+30],[x+8,y+44]],d:3}],{r:R(200,.3,.2,.8),e:0})},
 rod:(x,y)=>{L([[x,y,x-52,y-76,2,.7]],{r:WOOD,e:0});for(let i=0;i<86;i++)put(x-52+Math.sin(i/30)*4,y-76+i,BONE[5])},
 cards:(x,y)=>{for(let i=0;i<5;i++){const a=U-.7+i*.35;L([{p:[at(x,y,a,4,-5),at(x,y,a,24,-5),at(x,y,a,24,5),at(x,y,a,4,5)],d:2}],{r:BONE,e:0});dot(...at(x,y,a,15),1,i%2?[200,40,50]:INK[0])}},
 clock:(x,y,a,o={})=>{const q=o.q||13;L([[x,y-14,q,q]],{r:GOLD,t:'metal',e:0});L([[x,y-14,q-3,q-3,8]],{r:BONE,line:0,e:0});line(x,y-14,x,y-14-q*.6,INK[0]);line(x,y-14,x+q*.45,y-12,INK[0])},
 rope:(x,y)=>{L(tube([[x,y-120],[x+3,y-60],[x,y],[x-10,y+34],[x+8,y+44],[x+14,y+30]],2.4,2.4,40),{r:R(36,.4,.2,.75),t:'cloth',e:.4})},
 hoe:(x,y)=>{stick(x,y,U,58,2.1,WOOD,'wood',62);L([{p:[[x-22,y-60],[x+3,y-62],[x+3,y-54],[x-18,y-50]],d:3}],{r:STEEL,t:'metal',e:0})},
 net:(x,y)=>{stick(x,y,U-.25,46,1.8,WOOD,'wood',30);const [a,b]=at(x,y,U-.25,56);for(let i=0;i<6.3;i+=.05)put(a+Math.cos(i)*13,b+Math.sin(i)*11,WOOD[5]);for(let j=0;j<26;j++)for(let i=-12;i<13;i++)if(Math.abs(i)<13-j*.42&&((i+j)%4===0||(i-j+80)%4===0))put(a+i+j*.4,b+j,BONE[5],.7)},
 gavel:(x,y)=>{stick(x,y,U-.2,34,2.2,BONE,'skin',5);const p=at(x,y,U-.2,36);L([[p[0]-13,p[1]+2,p[0]+13,p[1]-2,8,8]],{r:BONE,e:.5})},
 basket:(x,y,a,o={})=>{L(tube([[x-13,y+18],[x-10,y+2],[x,y-1],[x+10,y+2],[x+13,y+18]],1.6,1.6,16),{r:WOOD,e:0});if(o.fill)o.fill(x,y+14);L([{p:[[x-16,y+16],[x+16,y+16],[x+12,y+34],[x-12,y+34]],d:7}],{r:R(34,.5,.15,.7),t:'scale',e:0})},
 umbrella:(x,y)=>{stick(x,y,U,50,1.4,STEEL);L([{p:[[x-34,y-40],[x-20,y-60],[x,y-67],[x+20,y-60],[x+34,y-40],[x+17,y-45],[x,y-40],[x-17,y-45]],d:10}],{r:INK.map((_,i)=>mix([14,10,24],[90,80,120],i/6)),t:'cloth',e:0})},
 mask:(x,y,a,o={})=>{L([[x,y-14,11,14]],{r:o.r||BONE,e:0});dot(x-4,y-16,2,INK[0]);dot(x+4,y-16,2,INK[0]);for(let i=-5;i<6;i++)put(x+i,y-6-Math.abs(i)*.4,INK[0])},
 coins:(x,y)=>{for(let i=0;i<7;i++)L([[x-10+hash(i,1)*22,y-4-hash(i,2)*26,3.4,3.4]],{r:GOLD,t:'metal',e:0})},
 none:()=>{}}
function person(o={}){const h=(o.h||150)*1.13,cx=o.x??90,gy=o.gy??GY+4,s=h/150,sk=typeof o.skin==='number'?SK[o.skin]:o.skin||SK[1],hr=Array.isArray(o.hair)?o.hair:HAIR[o.hair||'brown']
  const c=o.c||R(220,.4),c2=o.c2||dim(c,.62),b=(o.b||1)*s,v=(x,y)=>[cx+x*s,gy-h+y*s],pt=a=>a.map(([x,y])=>v(x*(o.b||1),y)),hy=gy-h+16*s,hd=11.8*s,wear=o.wear||'robe',f=o.fem
  const sh=20*b,sy=gy-h+36*s,ex=o.tex||'cloth'
  if(o.back)o.back(cx,sy,s)
  if(o.halo){halo(cx,hy,40*s|0,o.halo,.4);for(let a=0;a<6.3;a+=.03)for(const q of [19,20])put(cx+Math.cos(a)*q*s,hy-2+Math.sin(a)*q*s,o.halo)}
  if(o.wings)for(const k of [-1,1])fan(cx+k*10*s,sy+8*s,k,o.wings)
  if(o.cape)L([{p:pt([[-17,29],[17,29],[27,70],[35,126],[22,133],[8,126],[-6,135],[-22,126],[-36,131],[-28,72]]),d:9}],{r:o.cape,t:'cloth',e:1.4})
  // hair behind
  if(o.long)L([[cx,hy,hd*1.2,hd*1.15],[cx-8*s,hy+4*s,cx-11*s,hy+o.long*s,8*s,4*s],[cx+8*s,hy+4*s,cx+11*s,hy+o.long*s,8*s,4*s]],{r:hr,t:o.htex||'cloth',e:1})
  const boot=o.boot||R(20,.35,.06,.4)
  // legs
  if(wear!=='robe'&&wear!=='dress'){const w=wear==='armor'?8.4:7.2,lr=wear==='armor'?(o.m||STEEL):o.pants||c2;L([[...v(-7,82),...v(-11,112),w*b,w*.8*b],[...v(-11,112),...v(-13,140),w*.8*b,w*.7*b]],{r:lr,t:wear==='armor'?'metal':ex,e:.5});L([[...v(7,82),...v(11,112),w*b,w*.8*b],[...v(11,112),...v(12,140),w*.8*b,w*.7*b]],{r:lr,t:wear==='armor'?'metal':ex,e:.5})
    L([[...v(-12,126),...v(-13,143),6.6*b,6*b],[...v(-13,145),...v(-19,147),5*b,4*b]],{r:wear==='armor'?lr:boot,t:wear==='armor'?'metal':'skin',e:.2});L([[...v(12,126),...v(12,143),6.6*b,6*b],[...v(12,145),...v(18,147),5*b,4*b]],{r:wear==='armor'?lr:boot,t:wear==='armor'?'metal':'skin',e:.2})}
  // bodies
  if(wear==='robe')L([{p:pt([[-9,27],[9,27],[19,34],[18,62],[21,100],[29,146],[13,150],[0,146],[-14,150],[-29,146],[-21,100],[-18,62],[-19,34]]),d:13}],{r:c,t:ex,e:1})
  else if(wear==='dress')L([{p:pt([[-8,28],[8,28],[16,34],[12,58],[24,92],[38,146],[18,150],[0,146],[-18,150],[-38,146],[-24,92],[-12,58],[-16,34]]),d:12}],{r:c,t:ex,e:1})
  else if(wear==='armor'){L([[...v(0,48),18*b,20*s,4],[...v(0,70),14*b,14*s,2]],{r:o.m||STEEL,t:'metal',e:0,g:o.g});L([{p:pt([[-15,76],[15,76],[19,98],[7,92],[0,102],[-7,92],[-19,98]]),d:6}],{r:c,t:ex});line(...v(0,38),...v(0,64),(o.m||STEEL)[1])}
  else{L([{p:pt([[-10,28],[10,28],[20,35],[17,62],[16,84],[-16,84],[-17,62],[-20,35]]),d:12}],{r:c,t:ex,e:.7});if(wear==='coat')L([{p:pt([[-17,74],[-3,78],[-9,126],[-27,130]]),d:7},{p:pt([[17,74],[3,78],[9,126],[27,130]]),d:7}],{r:c,t:ex,e:1})}
  if(o.vest)L([{p:pt([[-6,30],[6,30],[5,o.vest>1?o.vest:80],[-5,o.vest>1?o.vest:80]]),d:5}],{r:c2,t:ex,e:.3})
  if(o.apron)L([{p:pt([[-9,44],[9,44],[14,72],[17,118],[-17,118],[-14,72]]),d:5}],{r:o.apron,t:'cloth',e:.5})
  if(o.belt!==0)L([[...v(-14,73),...v(14,73),2.6*s,2.6*s,14]],{r:o.belt||R(24,.45,.08,.5),e:0}),dot(...v(0,73),1,GOLD[5])
  if(o.trim)L([[...v(-10,30),...v(0,44),2*s,2*s,14],[...v(10,30),...v(0,44),2*s,2*s,14],[...v(0,44),...v(0,wear==='robe'?142:80),2*s,2*s,14]],{r:o.trim,e:0})
  if(o.fur)L([[...v(-12,33),...v(12,33),7*s,7*s,12],[...v(-16,34),...v(-8,58),6*s,4*s,12],[...v(16,34),...v(8,58),6*s,4*s,12]],{r:o.fur,t:'fur',e:2})
  if(o.torso)o.torso(v,s)
  // arms: hands given in body units
  const lh=o.lh||[-28,88],rh=o.rh||[28,88],ar=wear==='armor'?(o.m||STEEL):o.sleeve||c,al=wear==='armor'?'metal':ex
  const arm=(hnd,k,pr,a,po)=>{const [x,y]=v(...hnd),[ax,ay]=v(k*17*(o.b||1),37);if(pr&&PROP[pr])PROP[pr](x,y,a,po);const ln=Math.max(17*s,Math.min(29*s,Math.hypot(x-ax,y-ay)*.57)),qa=limb(ax,ay,x,y,ln,ln,1,6.8*b,(wear==='robe'?7.2:5.8)*b,(wear==='robe'?7:4.6)*b,6),qb=limb(ax,ay,x,y,ln,ln,-1,6.8*b,(wear==='robe'?7.2:5.8)*b,(wear==='robe'?7:4.6)*b,6),sc=q=>1.5*q[0][3]+.9*k*q[0][2],q=sc(qa)>sc(qb)?qa:qb;;L(q,{r:ar,t:al,e:.5});if(wear==='armor')L([[ax+k*2,ay-1,10*b,9*b,14]],{r:o.m||STEEL,t:'metal',e:0});L([[x,y,4.6*s,4.8*s,16]],{r:o.glove||sk,e:0})}
  const head=()=>{
    L([[cx,hy+6*s,cx,sy-2*s,5*s,6*s]],{r:dim(sk,.9),e:0})
    if(o.collar)L([[...v(-9,31),...v(9,31),5*s,5*s,8]],{r:o.collar,t:'cloth',e:.6})
    if(o.head){o.head(cx,hy,hd,v,s);return}
    L([[cx,hy,hd*.86,hd,6],[cx,hy+hd*.45,hd*.62,hd*.62,6]],{r:sk,e:0});L([[cx-hd*.9,hy+1,2,3],[cx+hd*.9,hy+1,2,3]],{r:sk,e:0})
    const Y=Math.round(hy+hd*.1),X=Math.round(cx-1),g=Math.max(3,Math.round(hd*.4)),dk=sk[0]
    // brows, eyes, nose, mouth
    if(o.eyes==='shut'||o.eyes==='sad'){for(const k of [-1,1])for(let i=-2;i<2;i++)put(X+k*g+i+1,Y+(i===-2||i===1?0:1),dk)}
    else if(o.eyes==='glow'){eye(X-g+1,Y,5,o.ec||FIRE[5],.25,2);eye(X+g+1,Y,5,o.ec||FIRE[5],-.25,2)}
    else for(const k of [-1,1]){const q=X+k*g;for(let i=0;i<3;i++){put(q+i,Y-1,dk);put(q+i,Y,WHITE)}put(q+1,Y,o.iris||[50,40,70]);put(q+1,Y+1,o.iris||[50,40,70])}
    if(o.eyes!=='glow')for(const k of [-1,1])for(let i=0;i<4;i++)put(X+k*g+i-(k<0?1:0),Y-4+(o.mad?(k<0?i>1:i<2)?1:0:0),(o.beard||hr)[1])
    put(X+1,Y+3,sk[2]);put(X+2,Y+3,sk[2]);put(X+2,Y+2,sk[3])
    const my=Math.round(hy+hd*.66);for(let i=-2;i<=3;i++)put(X+i,my+(o.smile&&(i===-2||i===3)?-1:o.eyes==='sad'&&(i===-2||i===3)?1:0),f?R(355,.5,.2,.6)[3]:dk)
    if(o.old)for(const k of [-1,1]){put(X+k*(g+1)+1,Y+3,sk[2]);put(X+k*(g+1)+1,Y+5,sk[2]);line(X-2,Y-7,X+4,Y-7,sk[2])}
    if(o.blush)for(const k of [-1,1])dot(X+k*g+1+k,Y+4,1,mix(sk[4],[230,90,90],.4))
    if(o.scar)line(X+g,Y-5,X+g+3,Y+6,sk[2])
    if(o.beard){const B=o.beard;L([[cx,hy+hd*.85,hd*.8,hd*.4,16],[cx,hy+hd*.8,cx,hy+hd*.9+(o.bl||12)*s,hd*.7,o.bw||3,16]],{r:B,t:'fur',e:1.2});for(let i=-2;i<=2;i++)put(X+1+i,my+1,INK[0])}
    if(o.stache)L([[cx-1,hy+hd*.5,cx-8*s,hy+hd*.72,2.4,1,20],[cx+1,hy+hd*.5,cx+8*s,hy+hd*.72,2.4,1,20]],{r:o.stache,e:0})
    if(o.blind)L([[cx-hd*.9,Y,cx+hd*.9,Y,3,3,22]],{r:o.blind,t:'cloth',e:0})
    if(o.glass)for(const k of [-1,1]){for(let a=0;a<6.3;a+=.25)put(X+1+k*g+Math.cos(a)*3.4,Y+Math.sin(a)*3,o.glass)}
    if(o.half)L([[cx,Y+hd*.62,hd*.72,hd*.5,22]],{r:o.half,t:'cloth',e:0})
    // hair in front
    if(o.bald!==1&&!o.hood){const F=o.fringe??0;L([{p:[[cx-hd*1.1,hy+2*s],[cx-hd*1.1,hy-hd*.7],[cx-hd*.4,hy-hd*1.32],[cx+hd*.5,hy-hd*1.3],[cx+hd*1.12,hy-hd*.6],[cx+hd*1.08,hy+2*s],[cx+hd*.76,hy-hd*.3],[cx+hd*.2,hy-hd*(.62-F)],[cx-hd*.3,hy-hd*(.42-F)],[cx-hd*.78,hy-hd*.2]],d:6,z:16}],{r:hr,t:o.htex||'cloth',e:.8});if(o.bun)L([[cx+(o.bun>1?0:hd*.5),hy-hd*1.35,hd*.55,hd*.5,20]],{r:hr,t:'cloth',e:.5});if(o.spiky)for(let i=0;i<7;i++)L([[cx-hd+i*hd*.33,hy-hd*.8,cx-hd*1.5+i*hd*.5,hy-hd*1.7+Math.abs(i-3)*3,3.2,.6,18]],{r:hr,e:0});if(o.braid)L(tube([[cx+hd*.8,hy+4],[cx+hd*1.3,hy+22*s],[cx+hd*.9,hy+48*s]],3.6,2.4,12),{r:hr,t:'scale',e:.5})}
    if(o.pointy)for(const k of [-1,1])L([{p:[[cx+k*hd*.8,hy-2],[cx+k*hd*1.7,hy-8*s],[cx+k*hd*.8,hy+4]],d:3,z:18}],{r:sk,e:0})
    hat(o.hat,o.hc||c2,o)}
  const hat=(t,r,o)=>{const y=hy-hd*.55
    if(o.hood){L([{p:[[cx-hd*1.5,sy+2],[cx-hd*1.45,hy-hd*.3],[cx-hd*.7,hy-hd*1.5],[cx+hd*.4,hy-hd*1.6],[cx+hd*1.4,hy-hd*.4],[cx+hd*1.5,sy+2],[cx+hd*.72,hy+hd*1.05],[cx+hd*.84,hy-hd*.2],[cx+hd*.2,hy-hd*.8],[cx-hd*.3,hy-hd*.78],[cx-hd*.84,hy-hd*.2],[cx-hd*.72,hy+hd*1.05]],d:7,z:18}],{r:o.hood,t:'cloth',e:.6})}
    if(t==='wide'||t==='witch'||t==='top'||t==='straw'){L([[cx-hd*2,y-1,cx+hd*2,y-1,2.6,2.6,24],[cx,y-1,hd*1.9,4.4*s,22]],{r,t:t==='straw'?'scale':'cloth',e:.4});if(t==='witch')L([[cx,y-4,cx+4*s,y-22*s,hd*.95,hd*.45,24],[cx+4*s,y-22*s,cx+13*s,y-32*s,hd*.45,1,24]],{r,t:'cloth',e:.4});else L([[cx,y-(t==='top'?13:6)*s,hd*.92,(t==='top'?15:9)*s,24],...(t==='top'?[[cx-hd*.5,y-21*s,cx+hd*.5,y-21*s,6*s,6*s,24]]:[])],{r,t:t==='straw'?'scale':'cloth',e:.2});L([[cx-hd*.85,y-4*s,cx+hd*.85,y-4*s,1.8,1.8,36]],{r:o.band||R(355,.6),e:0})}
    if(t==='crown')crown(cx,y-3,hd*.95,r.length&&o.hc?r:GOLD,5,9*s);if(t==='half'){L([{p:[[cx-hd,y+2],[cx-hd*1.1,y-9],[cx-hd*.6,y-3],[cx-hd*.4,y-12],[cx,y-3],[cx+2,y+2]],d:3,z:26}],{r:GOLD,t:'metal',e:0})}
    if(t==='cap')L([[cx,y-3,hd*1.05,hd*.62,24],[cx-hd*.5,y+2,cx-hd*1.6,y+3,2.6,2,24]],{r,t:'cloth',e:.3})
    if(t==='beret'||t==='bonnet')L([[cx+2,y-4,hd*1.3,hd*.6,24]],{r,t:'cloth',e:.5})
    if(t==='kerchief')L([[cx,y-1,hd*1.12,hd*.75,24],[cx+hd*.8,y+4,cx+hd*1.6,y+14,3,2,20]],{r,t:'cloth',e:.3})
    if(t==='mitre')L([{p:[[cx-hd,y+3],[cx-hd*1.1,y-14*s],[cx,y-32*s],[cx+hd*1.1,y-14*s],[cx+hd,y+3]],d:7,z:24}],{r,t:'cloth',e:0}),L([[cx,y-24*s,cx,y,1.6,1.6,34],[cx-6*s,y-12*s,cx+6*s,y-12*s,1.6,1.6,34]],{r:GOLD,e:0})
    if(t==='helm'){L([[cx,hy-2,hd*1.12,hd*1.12,24],[cx,hy+hd*.5,hd*.95,hd*.7,24]],{r,t:'metal',e:0});box(cx-hd*.72|0,hy-1|0,hd*1.45|0,3,INK[0],1);for(let i=0;i<8;i++)put(cx,hy+3+i,INK[0]);if(o.ec){eye(cx-4,hy,4,o.ec,.2,2);eye(cx+4,hy,4,o.ec,-.2,2)}if(o.plume)L(tube([[cx,hy-hd],[cx+9*s,hy-hd*2.3],[cx+25*s,hy-hd*1.4],[cx+30*s,hy+8]],4.4,3,14),{r:o.plume,t:'fur',e:1.6})}
    if(t==='night')L([[cx,y-2,hd*1.05,hd*.55,24],[cx,y-8*s,cx+13*s,y-18*s,hd*.7,3,24],[cx+13*s,y-18*s,cx+22*s,y-4*s,3,2,24]],{r,t:'cloth',e:.2}),L([[cx+23*s,y,4,4,28]],{r:BONE,t:'fur',e:.5})
    if(t==='veil')L([{p:[[cx-hd*1.2,hy-hd*1.1],[cx,hy-hd*1.4],[cx+hd*1.2,hy-hd*1.1],[cx+hd*1.9,hy+34*s],[cx,hy+27*s],[cx-hd*1.9,hy+34*s]],d:8,z:24}],{r,t:'cloth',a:.62,e:.5})
    if(t==='turban')L([[cx,y-5*s,hd*1.35,hd*.85,24],[cx-hd,y,cx+hd*.8,y-9*s,4,4,28]],{r,t:'cloth',e:.4}),dot(cx,y-5,2,o.gem||[230,60,80])
    if(t==='horn')for(const k of [-1,1])L(tube([[cx+k*hd*.6,hy-hd*.7],[cx+k*hd*1.4,hy-hd*1.3],[cx+k*hd*1.5,hy-hd*2.4]],4,.7,10).map(q=>[...q.slice(0,6),26]),{r:o.hc||BONE,e:0})
    if(t==='leaf'||t==='flower')for(let i=0;i<9;i++)L([[cx-hd*1.05+i*hd*.26,y-1-Math.sin(i/8*3.14)*5,4*s,3.4*s,28]],{r:t==='flower'&&i%2?R(345,.6,.3,.9):R(115,.5,.12,.62),t:'leaf',e:.6})
    if(o.top)o.top(cx,hy,hd,s)}
  head()
  if(o.mid)o.mid(v,s)
  arm(rh,1,o.rp,o.ra,o.ro||{});arm(lh,-1,o.lp,o.la,o.lo||{})
  if(o.after)o.after(v,s,cx,hy,hd)
  return{v,s,cx,hy,hd,sy}}
module.exports={...X,person,PROP,SK,HAIR,blade,stick,U}
