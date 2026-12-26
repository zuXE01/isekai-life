const L=require('./lib.cjs'),{W,H,cl,sm,hash,vn,fbm,E,C,G,path,cell,pick}=L
const amber=[[96,54,34],[158,92,40],[220,146,62],[250,204,112],[255,240,190]]
exports.drowned_archive=()=>{const c=L(3),{put,each}=c
  const sea=[[8,13,28],[11,25,44],[15,41,61],[22,61,79],[38,90,100],[76,130,126],[142,182,158]],ink=[6,9,20]
  each((x,y)=>{const ray=Math.sin((x-90)/(9+y*.09)+1.2)*.5+.5;return pick(sea,.72-Math.hypot((x-90)/150,(y-66)/190)*.62+Math.exp(-y/55)*.22*ray+(fbm(x/30,y/22,3)-.5)*.2,x,y)})
  const cols=[[44,32,50],[82,46,48],[30,60,72],[98,78,58],[52,46,76],[36,74,66]]
  const shelves=(edge,row,sc,fog)=>each((x,y)=>{const s=x<90?1:-1,u=x<90?x:W-1-x;if(u>edge(y))return null;if(u>edge(y)-3)return sea[fog?3:1];const r=Math.floor((y+u*.16*sc)/row),v=(y+u*.16*sc)%row;if(v<3)return sea[fog?2:v<1?2:0]
    const k=Math.floor(u/3.4+hash(r,1,s+4)*9),h=row*(.16+.24*hash(k,r,s+2));if(v<h||hash(k,r,s+9)<.1)return fog?sea[1]:ink;const q=cols[Math.floor(hash(k,r,s+5)*6)],lit=(u/3.4+hash(r,1,s+4)*9)%1<.34;return fog?sea[lit?3:2]:L.P.mix(q,ink,cl(.12+Math.abs(y-120)/200+(lit?-.12:.18)))})
  shelves(y=>62-Math.abs(y-110)*.05,19,.6,1);shelves(y=>38-Math.abs(y-110)*.09,27,1,0)
  const skin=[[14,24,44],[25,46,68],[44,78,94],[78,118,122],[122,160,150],[176,204,182]],robe=[[9,15,32],[15,28,50],[23,46,70],[36,68,88],[58,96,106]],hair=[[8,12,28],[13,24,44],[20,42,62],[34,66,82]]
  // hair drifting in the water
  const strands=[];for(let i=0;i<19;i++){const a=-2.95+i*.153,l=52+hash(i,2)*30,X=90+Math.cos(a)*15,Y=78+Math.sin(a)*18;strands.push(...path([[X,Y],[90+Math.cos(a)*l*.55+Math.sin(i*2)*5,84+Math.sin(a)*l*.6],[90+Math.cos(a+.12)*l*.85,82+Math.sin(a)*l*.95-6],[90+Math.cos(a-.08)*l*1.1,76+Math.sin(a)*l*1.12-8]],6,1.2,hash(i,3)*4))}
  c.solid(strands,{ramp:hair,tex:(x,y)=>Math.abs(fbm(Math.atan2(y-84,x-90)*9,Math.hypot(x-90,y-84)/26,70,3)-.5)*9,edge:{dark:hair[0],lit:hair[3]}})
  const fold=(x,y)=>Math.abs(fbm((x-90)/(7+(y-120)*.05),y/60,80,3)-.5)*13,lamp={x:90,y:206,r:30,ramp:amber,fall:.9,amt:1,front:.02,cut:.3}
  c.solid([G([[90,112],[62,122],[40,140],[20,240],[160,240],[140,140],[118,122]],0,18,30),E(50,146,20,20,6),E(130,146,20,20,6)],{ramp:robe,tex:fold,edge:{dark:robe[0],lit:robe[4],rim:robe[3]},glows:[{...lamp,amt:.9}]})
  c.solid([C(90,124,90,100,9,8,6),E(90,84,18,24,12),E(90,98,12,12,14),E(90,90,4,8,29)],{ramp:skin,warp:0,edge:{dark:skin[0],lit:skin[4]},shade:(x,y)=>y>106?.62:1})
  // the look of someone starving
  for(const s of [-1,1]){each((x,y)=>{const d=Math.hypot((x-90-s*8)/5.6,(y-85-s*(x-90-s*8)*.12)/4.8);return d<.36?[255,244,196]:d<.62?amber[3]:d<1?skin[0]:null},70,75,111,96);c.line(90+s*4,79,90+s*14,77-0,skin[1])}
  each((x,y)=>Math.hypot((x-90)/4.6,(y-101.5)/2.4)<1?(y<101?ink:skin[0]):null,80,96,100,108);c.line(87,105,92,105,skin[3])
  c.solid([...path([[84,64],[72,72],[69,92],[72,116]],6,2,24),...path([[96,64],[108,72],[111,92],[107,122]],6,2,24),E(90,66,17,8,20)],{ramp:hair,tex:(x,y)=>Math.abs(fbm(x/3,y/30,90,2)-.5)*8,edge:{dark:hair[0],lit:hair[3]}})
  // sleeves, thin hands and the open book
  c.solid([C(46,146,34,188,17,15,4),C(34,188,56,204,14,9,12),C(134,146,146,188,17,15,4),C(146,188,124,204,14,9,12)],{ramp:robe,tex:fold,edge:{dark:robe[0],lit:robe[4],rim:robe[3]},glows:[lamp]})
  c.fill([[90,204],[72,196],[44,198],[34,219],[62,217],[90,226],[118,217],[146,219],[136,198],[108,196]],(x,y)=>{const u=Math.abs(x-90),v=(y-200)-u*-.02;return u<1.5?amber[1]:v>14-u*.05+Math.max(0,8-u*.35)?amber[1]:(Math.round(y+u*.12)%4===0&&u>8&&u<44&&y>202&&hash(x>>3,y,6)>.18)?amber[2]:pick([amber[3],amber[4],[255,250,222]],1.15-u/60,x,y)})
  for(const s of [-1,1])c.solid([...[0,1,2,3].flatMap(i=>path([[90+s*(52-i*3),207-i*2],[90+s*(44-i*4),203-i*1.5],[90+s*(37-i*3.5),207-i*1.2]],2.2,1.1,10+i))],{ramp:skin,warp:0,edge:{dark:skin[1]}})
  for(let i=0;i<15;i++){const x=16+c.rnd()*148,y=14+c.rnd()*150,w=4+c.rnd()*4,a=c.rnd()*2-1;if(Math.hypot(x-90,y-90)<42)continue;c.fill([[x,y],[x+w,y+a*3],[x+w-a*2,y+5+a*2],[x-a*2,y+5]],sea[5+(c.rnd()>.6)])}
  const f=x=>228+fbm(x/9,1,60)*4-5*sm(40,0,x)-5*sm(140,180,x);c.halo(94,222,20,12,[amber[3],amber[2],amber[1]],(x,y)=>y>216&&y<f(x));c.floor(f,ink,sea[2]);c.man(88,f(88)+2,ink)
  c.sparks(60,[sea[4],sea[5],sea[6]],4,200);return L.P.quantize(c.b,40).buf}
exports.cinderdeep=()=>{const c=L(5),{put,each}=c
  const sky=[[14,10,24],[26,15,34],[46,21,42],[76,28,46],[120,40,46],[172,62,44],[222,100,48]],rock=[[15,11,25],[26,19,37],[40,30,51],[58,45,65],[82,66,82],[112,94,104]],lava=[[150,34,30],[214,66,28],[246,124,34],[255,190,70],[255,240,170]],warm=[[62,20,36],[100,29,36],[146,46,36],[194,75,38],[232,120,48]],ink=[10,7,18]
  each((x,y)=>pick(sky,.86-Math.hypot((x-92)/120,(y-128)/150)*.85+(fbm(x/26,y/20,3)-.5)*.22,x,y))
  // rings of older and older forges cut into the shaft
  each((x,y)=>{const q=(x-90)/90,Y=y-q*q*20+10,row=34,r=Math.floor(Y/row),v=((Y%row)+row)%row,u=(Math.asin(cl(q*.98,-1,1))*62+r*7)%17,w=(u+17)%17,near=Math.hypot((x-92)/74,(y-122)/88);if(near<.62)return null;if(v<3)return sky[v<1?3:1];if(v<6)return sky[0];const arch=Math.hypot((w-8.5)/5,Math.max(0,15-v)/7)<1&&v>9;if(arch)return hash(Math.floor((Math.asin(cl(q*.98,-1,1))*62+r*7)/17),r)>.45?pick([warm[0],warm[1],warm[2],warm[3]],(v-9)/26,x,y):sky[0];return fbm(x/5,y/4,20)>.55?sky[2]:sky[1]})
  const iron=[[20,16,28],[48,38,52],[104,84,92]]
  for(const a of [[62,92,-6,30],[126,88,188,26],[54,150,-6,186],[130,150,188,190],[72,176,18,246],[112,176,164,246]])c.chain(...a,iron,4)
  const heat=(x,y)=>1-Math.hypot((x-92)/50,(y-126)/62)
  const cr=(x,y)=>cell(x+(fbm(x/9,y/9,60)-.5)*9,y+(fbm(x/9,y/9,70)-.5)*9,Math.hypot(x-92,y-126)<34?9:13)
  c.solid([E(70,108,35,38,6),E(116,104,34,35,4),E(92,132,45,44,10),C(92,142,102,186,32,9,6),...path([[80,92],[78,54],[98,36],[120,50],[122,90]],13,11,-2),...path([[62,86],[54,58],[40,44]],9,8,-4),...path([[130,84],[142,62],[154,54]],8,7,-4)],{ramp:rock,warp:4,
    tex:(x,y)=>Math.min(3,cr(x,y).e*.9)+fbm(x/4,y/4,90,2)*2,edge:{dark:rock[0],lit:rock[4],rim:warm[3]},shade:(x,y)=>1-.3*sm(140,190,y),
    glows:[{x:92,y:236,r:60,ramp:warm,amt:1.2,cut:.24},{x:92,y:126,r:22,ramp:warm,amt:1.3,cut:.3}],
    paint:(x,y)=>{const e=cr(x,y).e,h=heat(x,y)+(fbm(x/13,y/13,120,2)-.5)*.7;if(e<1.1+h*1.8&&h>.05)return lava[Math.min(4,Math.floor(cl(h*1.1+(1.5-e)*.2)*4.6))]}})
  // it has watched you come down fifty floors
  each((x,y)=>{const u=(x-92)/27,lid=1-u*u;if(lid<0)return null;const t=126-15*Math.pow(lid,.8)-u*2,b=126+12*Math.pow(lid,.9)-u*2;if(y<t-3||y>b+3)return null;if(y<t||y>b)return rock[y<t?4:0];if(y<t+2)return lava[0];const d=Math.hypot((x-92)/12.5,(y-125)/13),p=Math.abs(x-92)<2.9*Math.sqrt(cl(1-((y-125)/11)**2));return p?ink:d<1?lava[d<.4?4:d<.7?3:d<.9?2:1]:pick([warm[0],warm[1],warm[2]],1-Math.abs(u),x,y)},60,104,124,146)
  const g=x=>212+fbm(x/8,2,90)*6;for(let x=0;x<W;x++)for(let y=g(x)|0;y<H;y++){const n=fbm(x/12,y/3,130);put(x,y,y<g(x)+1?lava[4]:lava[n<.4?1:n<.55?2:3])}
  const f=x=>228-16*sm(46,0,x)-17*sm(132,180,x)-4*Math.exp(-(((x-90)/20)**2))+fbm(x/6,7,95)*4;c.floor(f,ink,warm[1]);c.man(88,f(88)+1,ink)
  c.sparks(90,[lava[1],lava[2],lava[3]],10,215);return c.b}
exports.the_hanging_orchard=()=>{const c=L(8),{put,each}=c
  const sky=[[15,11,28],[28,17,45],[46,27,64],[72,40,82],[110,60,96],[158,90,104],[212,138,112]],leaf=[[15,20,34],[24,38,44],[38,60,50],[62,86,54],[98,116,62]],bark=[[20,14,28],[36,24,38],[58,38,48],[86,58,58],[120,86,72]],ink=[11,8,20]
  each((x,y)=>pick(sky,.93-Math.hypot((x-90)/115,(y-140)/135)*.8+(fbm(x/36,y/14,3)-.5)*.2,x,y))
  // rows of trees growing from the ceiling
  const fruit=[],tree=(x,l,s,far)=>{const n=[...path([[x+3,-8],[x-2,l*.4],[x+1,l*.8]],6*s,3.6*s)],tip=[];for(let i=0;i<6;i++){const a=.35+i*.49,X=x+Math.cos(a)*24*s,Y=l*.72+Math.sin(a)*20*s;n.push(...path([[x,l*(.45+.05*i)],[(x+X)/2,Y-6],[X,Y]],2.6*s,1.2*s));tip.push([X,Y])}
    const R=far?[sky[1],sky[2],sky[3]]:bark;c.solid(n,{ramp:R,tex:(X,y)=>Math.abs(fbm(X/2.5,y/16,70,2)-.5)*5,edge:{dark:R[0],lit:far?null:bark[4]}})
    c.solid(tip.flatMap(([X,Y],i)=>[E(X,Y,11*s,8*s,i%3),E(X+6*s,Y+5*s,7*s,6*s,3)]),{ramp:far?[sky[1],sky[2],sky[3],sky[4]]:leaf,warp:5,warpScale:3,melt:1,tex:(X,Y)=>hash(X>>1,Y>>1,5)*3.4,edge:{dark:far?sky[1]:leaf[0]}})
    tip.forEach(([X,Y],i)=>{fruit.push([X+(hash(i,x)-.5)*9,Y+7*s+hash(x,i)*7,far])})}
  tree(48,40,.75,1);tree(132,42,.75,1);tree(90,34,.7,1);tree(16,58,1.12,0);tree(166,60,1.12,0)
  for(const [x,y,far] of fruit){c.line(x,y-6,x,y-3,leaf[1]);each((X,Y)=>{const d=Math.hypot(X-x,(Y-y)*(Y<y?.72:1.05));return d<(far?2:3.3)?amber[far?2:d<1.3&&X<=x?4:X<x+1?3:2]:!far&&d<5.2&&(X+Y)%2?amber[0]:null},x-6,y-8,x+7,y+7)}
  // small graves, each with its own sapling
  const g=x=>206+fbm(x/14,2,90)*7+6*Math.sin(x/19);for(let x=0;x<W;x++)for(let y=g(x)|0;y<H;y++)put(x,y,y<g(x)+1.2?sky[4]:pick([bark[0],bark[1],sky[2]],.9-(y-g(x))/26+(fbm(x/5,y/3,40)-.5)*.6,x,y))
  for(const x of [12,29,150,167]){const y=g(x);each((X,Y)=>Math.hypot((X-x)/8,(Y-y-1)/5)<1&&Y<y+2?pick(bark,.75-(X-x)/18-(Y-y)*.06,X,Y):null,x-9,y-6,x+9,y+3);c.stroke([[x,y-3],[x+1,y-9],[x-1,y-15]],bark[3]);for(const [a,b] of [[-3,-13],[2,-15],[3,-10],[-2,-17],[0,-18]]){put(x+a,y+b,leaf[4]);put(x+a+1,y+b,leaf[3])}}
  const coat=[[17,13,29],[31,22,42],[50,34,54],[76,50,66],[108,72,78]],straw=[[42,26,38],[84,54,46],[134,92,56],[184,138,74],[226,190,112]],lamp={x:84,y:226,r:26,ramp:amber,amt:.9,cut:.36}
  // shovel, long arms, coat
  c.line(38,84,42,214,bark[4],1);c.line(39,84,43,214,bark[2],2);c.fill([[35,196],[50,195],[51,212],[43,222],[35,213]],(x)=>x<41?[150,146,158]:[84,78,100]);c.line(33,84,45,83,bark[4],2)
  const fold=(x,y)=>Math.abs(fbm((x-90)/(6+(y-90)*.03),y/50,80,3)-.5)*13
  c.solid([G([[90,86],[66,96],[54,118],[52,160],[42,214],[60,208],[74,218],[90,210],[108,219],[122,208],[140,213],[128,160],[126,118],[114,96]],0,20,30),E(66,108,16,14,8),E(114,108,16,14,8)],{ramp:coat,tex:fold,edge:{dark:coat[0],lit:coat[4],rim:sky[5]},glows:[lamp]})
  c.solid([...path([[64,108],[46,124],[34,146],[40,160]],11,6,12),...path([[116,108],[136,124],[146,148],[134,168]],11,6,12)],{ramp:coat,tex:fold,edge:{dark:coat[0],lit:coat[4],rim:sky[5]},glows:[lamp]})
  c.solid([E(41,163,6,6,16),...[0,1,2].flatMap(i=>path([[37,160+i*4],[42,159+i*4],[46,162+i*4]],2,1.5,24)),E(131,172,6,7,16),...[0,1,2,3].flatMap(i=>path([[128+i*3,175],[122+i*5,186],[123+i*6,196-Math.abs(i-1)*2]],2,1,20))],{ramp:bark,warp:0,edge:{dark:bark[0],lit:bark[4]},glows:[lamp]})
  // a beard of roots, the hat, the eyes
  c.solid([E(90,92,15,15,4),...[...Array(11)].flatMap((_,i)=>path([[80+i*2,98],[76+i*2.8+Math.sin(i*3)*3,116],[79+i*2.2,130+hash(i,4)*10],[75+i*3,142+hash(i,8)*20]],3,.9,12+hash(i,1)*5))],{ramp:bark,warp:1,edge:{dark:bark[0],lit:bark[3]},glows:[{...lamp,r:60}]})
  c.solid([G([[42,88],[60,79],[90,76],[122,79],[140,88],[116,94],[90,96],[64,94]],0,7,8),E(91,74,21,17,4)],{ramp:straw,tex:(x,y)=>Math.abs(((x-90)/(3+Math.abs(y-60)*.05)+y*.4)%2-1)*1.6+(y%3?0:1.2),edge:{dark:straw[0],lit:straw[4],rim:straw[2]}})
  each((x,y)=>y>93-Math.abs(x-90)*.06&&y<103&&Math.abs(x-90)<14?ink:null,74,90,108,104);c.line(72,84,110,84,[92,40,52],3)
  for(const s of [-1,1]){c.fill([[90+s*4,97],[90+s*10,95],[90+s*10,99],[90+s*5,100]],amber[4]);put(90+s*11,96,amber[2])}
  // one hole is still empty
  const f=x=>229-9*sm(36,0,x)-8*sm(146,180,x)+fbm(x/6,7,95)*4;c.floor(f,ink,bark[1]);each((x,y)=>{const d=Math.hypot((x-112)/22,(y-221)/6);return d<.82?[4,3,9]:d<1?bark[y<221?1:3]:null})
  c.halo(77,218,19,14,[amber[3],amber[2],amber[1]],(x,y)=>y>200);c.floor(x=>Math.abs(x-112)<23?H:f(x),ink);c.man(74,f(74)+1,ink)
  c.sparks(50,[amber[1],amber[2],amber[3]],60,215);return c.b}
exports.foundry_of_masks=()=>{const c=L(13),{put,each}=c
  const sky=[[13,10,20],[26,15,28],[46,21,32],[76,29,34],[118,43,36],[172,70,42],[228,126,58]],steel=[[17,15,28],[33,30,46],[56,52,68],[88,84,98],[130,126,134],[180,176,174],[228,222,206]],iron=[[15,12,24],[27,22,36],[43,35,49],[65,52,64],[94,76,82]],copper=[[44,18,30],[88,34,36],[140,62,44],[196,104,60],[238,164,98]],warm=[[62,20,34],[106,30,34],[158,52,36],[212,92,42],[250,160,76]],ink=[10,7,17]
  each((x,y)=>pick(sky,.05+.8*sm(20,232,y)*(1-Math.abs(x-90)/190)+(fbm(x/24,y/30,3)-.5)*.3,x,y))
  each((x,y)=>(y%12===0||((x+(Math.floor(y/12)%2)*9)%18===0))&&Math.abs(x-90)>36&&fbm(x/14,y/14,9)>.42?sky[1]:null)
  // his masks, one for every guest
  const face=(x,y,s,R,k)=>{c.solid([E(x,y,10*s,13*s,4),E(x,y+5*s,7*s,9*s,5),E(x,y+1*s,2*s,5*s,14*s)],{ramp:R,warp:0,edge:{dark:R[0],lit:R[R.length-2]},glows:[{x:x,y:y+60,r:44,ramp:warm,amt:1,cut:.3}]});const m=(a,b)=>{put(x+a*s,y+b*s,ink)}
    for(const d of [-1,1])for(let i=2;i<7;i+=.5){const u=(i-4.5)/2.5,h=k%3===0?-Math.abs(u)*-1.6-1:k%3===1?u*1.4*(k%2?1:-1):0;for(let j=0;j<(k%3===2?2.6:1.8);j+=.5)m(d*i,-2+h+j)}
    for(let i=-5;i<=5;i+=.5){const u=i/5,h=[-u*u*3,u*u*3,0,-Math.abs(Math.sin(i*2))*1.5][k%4];for(let j=0;j<(k%4===2?1:2);j+=.5)m(i,7.5+h+j)}}
  let k=0;for(const x of [15,40,140,165])for(let r=0;r<6;r++){const y=20+r*35+(x===40||x===140?17:0);if((x===40||x===140)&&r>2)continue;put(x,y-15,iron[4]);c.line(x,y-22,x,y-13,iron[3]);face(x,y,1,hash(x,r)>.72?copper:steel.slice(0,5),k++)}
  const lamp={x:90,y:250,r:75,ramp:warm,amt:1.25,cut:.24,fall:.7},fold=(x,y)=>Math.abs(((x-90)/(5+(y-90)*.045)+40)%2-1)*4.5
  c.solid([G([[90,34],[62,50],[46,96],[134,96],[118,50]],-6,8,8)],{ramp:iron,tex:(x,y)=>Math.abs((Math.atan2(y-96,x-90)*9+40)%2-1)*3,edge:{dark:iron[0],lit:iron[4],rim:warm[2]}})
  c.solid([G([[90,86],[62,94],[46,130],[28,240],[152,240],[134,130],[118,94]],0,22,34)],{ramp:iron,tex:fold,edge:{dark:iron[0],lit:iron[4],rim:warm[3]},glows:[lamp]})
  c.solid([E(54,106,23,18,12),E(126,106,23,18,12),E(50,122,17,11,8),E(130,122,17,11,8),G([[72,92],[108,92],[100,150],[90,164],[80,150]],16,7,8)],{ramp:steel.slice(0,6),warp:0,melt:1.4,tex:(x,y)=>(Math.abs(x-90)<18&&y>92&&(y-92)%12<2?-3:0),edge:{dark:steel[0],lit:steel[5],rim:warm[3]},glows:[lamp]})
  for(const [x,y] of [[40,98],[52,94],[64,98],[116,98],[128,94],[140,98]]){put(x,y,steel[6]);put(x+1,y+1,steel[0])}
  // no face: a smooth blank, polished enough to show you yourself
  c.solid([C(90,96,90,80,10,10,8),E(90,64,19,27,16)],{ramp:steel,warp:0,front:.55,edge:{dark:steel[0],lit:steel[6],rim:warm[4]}});each((x,y)=>{const u=(x-90)/15,v=y-(82-u*u*9);return Math.abs(u)<.82&&v>=0&&v<1.4?steel[u<0?4:2]:null},74,60,106,86)
  c.solid([G([[68,50],[70,16],[77,34],[82,6],[88,30],[90,-2],[92,30],[98,6],[103,34],[110,16],[112,50],[90,45]],4,5,4)],{ramp:copper,warp:0,edge:{dark:copper[0],lit:copper[4],rim:copper[3]}});for(const x of [76,90,104]){put(x,43,[255,226,160]);put(x+1,43,copper[1])}
  const lim=(p)=>c.solid(p,{ramp:iron,warp:0,tex:(x,y)=>((x+y)%9<2?-1.5:0),edge:{dark:iron[0],lit:iron[4],rim:warm[2]},glows:[lamp]})
  lim([...path([[132,120],[146,142],[134,164],[118,166]],11,7,16)]);lim([...path([[48,120],[34,144],[42,170],[56,178]],11,7,16)]);face(108,160,1.35,copper,8)
  c.solid([0,1,2,3].flatMap(i=>path([[125,157+i*4],[119,155+i*4.4],[114,157+i*4.6]],2.4,1.8,22)),{ramp:steel.slice(0,5),warp:0,edge:{dark:steel[0]}});c.solid([0,1,2,3].flatMap(i=>path([[54+i*2,180],[58+i*4,188-i],[58+i*4.6,196-i*2]],2.4,1.4,22)),{ramp:steel.slice(0,5),warp:0,edge:{dark:steel[0]},glows:[lamp]})
  const g=x=>214+fbm(x/10,2,90)*4;for(let x=0;x<W;x++)for(let y=g(x)|0;y<H;y++)put(x,y,pick([warm[1],warm[2],warm[3],warm[4],[255,226,160]],1-Math.abs(x-90)/85-(y-214)/50+(fbm(x/9,y/3,130)-.5)*.5,x,y))
  const f=x=>229-15*sm(44,0,x)-16*sm(136,180,x)+fbm(x/6,7,95)*3;c.floor(f,ink,warm[0]);c.man(88,f(88)+1,ink);c.sparks(70,[warm[2],warm[3],warm[4]],40,215);return c.b}
