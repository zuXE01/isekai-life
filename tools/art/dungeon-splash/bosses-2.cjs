const L=require('./lib.cjs'),{W,H,cl,sm,hash,vn,fbm,E,C,G,path,curve,cell,pick}=L
const gold=[[58,34,42],[112,68,46],[176,118,54],[228,176,82],[252,226,146],[255,250,216]]
exports.cloudstep_abbey=()=>{const c=L(17),{put,each}=c
  const sky=[[13,15,38],[22,28,62],[36,48,90],[60,78,122],[102,124,156],[162,176,190],[234,226,210]],stone=[[24,28,54],[42,50,82],[68,80,112],[104,118,144],[148,160,176],[198,204,206]],robe=[[34,40,74],[60,70,108],[96,110,144],[142,156,178],[192,200,206],[236,234,222]],ink=[12,13,32]
  each((x,y)=>pick(sky,.1+.5*sm(20,232,y)+.36*Math.exp(-(Math.hypot((x-90)/62,(y-72)/62)**2))+(fbm(x/30,y/16,3)-.5)*.16,x,y))
  for(let i=0;i<70;i++)put(c.rnd()*W,c.rnd()*130,sky[4+(c.rnd()>.6)])
  // sea of cloud, seen through the broken nave
  for(let k=0;k<3;k++)each((x,y)=>{const t=150+k*20-fbm(x/20+k*7,k,60)*30;if(y<t)return null;const n=fbm(x/12+k*5,y/8,61+k);return pick(sky,.5+k*.07+.34*Math.exp(-(y-t)/7)+(n-.5)*.4,x,y)})
  // a star drops for every forgotten line
  for(const [x,y,l] of [[34,44,46],[150,30,56],[56,18,30],[128,92,36],[24,120,34],[166,128,40],[118,14,26]]){for(let i=l;i>0;i--){const t=i/l;put(x+i*.5,y-i,t<.25?gold[4]:t<.5?gold[3]:t<.78?gold[2]:sky[3]);if(t<.35)put(x+i*.5+1,y-i,gold[3])}for(const [a,b,k] of [[0,0,5],[1,0,4],[-1,0,4],[0,1,4],[0,-1,4],[2,0,3],[-2,0,3],[0,2,3],[0,-2,3]])put(x+a,y+b,gold[k])}
  const blocks=(x,y)=>((y+400)%13<1||((x+(Math.floor((y+400)/13)%2)*7+400)%14<1)?-3:0)+fbm(x/3,y/3,8,2)*1.6
  const st={ramp:stone,warp:1.2,tex:blocks,edge:{dark:stone[0],lit:stone[5],rim:gold[2]}}
  c.solid([G([[-4,40],[20,46],[18,216],[-4,216]],0,10,12),G([[184,58],[161,52],[163,216],[184,216]],0,10,12),G([[-4,30],[27,38],[24,50],[-4,50]],3,8,6),G([[184,44],[154,40],[157,55],[184,56]],3,8,6),...path([[12,44],[24,18],[50,-6]],10,9,2),...path([[170,48],[160,24],[150,12]],10,7,2),...path([[9,216],[9,198]],16,12,4),...path([[172,216],[172,198]],16,12,4)],st)
  const bell=(x,y,s,a)=>{c.line(x,y-26*s,x,y-8*s,stone[1]);c.solid([G([[x-3*s,y-9*s],[x+3*s,y-9*s],[x+6*s+a,y+3*s],[x+10*s+a,y+9*s],[x-10*s+a,y+9*s],[x-6*s+a,y+3*s]],0,8*s,8*s)],{ramp:gold.slice(0,5),warp:0,edge:{dark:gold[0],lit:gold[4],rim:gold[2]}});put(x+a,y+10*s,gold[1]);put(x+a,y+11*s,gold[2])}
  bell(37,64,1,0);bell(146,66,1,3)
  // broken halo
  each((x,y)=>{const u=x-90,v=y-74,d=Math.hypot(u,v),a=Math.atan2(v,u);if(Math.abs(a-.55)<.16||Math.abs(a+2.4)<.09||Math.abs(a+.9)<.05)return null;if(d>37&&d<41)return gold[d<38.2?5:d<40?4:2];const k=((a/6.283*24+48)%1),r=Math.abs(k-.5)*2,l=43+((Math.round(a/6.283*24+.5)+48)%2?13:7);return d>42&&d<l&&r<.34*(1-(d-42)/(l-41))?gold[3]:null})
  const lamp={x:90,y:124,r:18,ramp:[robe[3],robe[4],robe[5],gold[5]],amt:1.1,cut:.3},fold=(x,y)=>Math.abs(fbm((x-90)/(5+Math.max(0,y-100)*.035),y/60,80,3)-.5)*14
  c.solid([G([[90,82],[72,94],[62,130],[50,184],[58,204],[70,196],[80,212],[92,198],[104,210],[112,196],[124,202],[130,182],[118,130],[108,94]],0,18,26),E(70,104,13,12,6),E(110,104,13,12,6)],{ramp:robe,tex:fold,edge:{dark:robe[0],lit:robe[5],rim:gold[3]},glows:[lamp],shade:(x,y)=>1-.35*sm(150,214,y)})
  c.solid([C(66,108,80,138,11,8,14),C(114,108,100,138,11,8,14),C(80,138,84,150,9,5,12),C(100,138,96,150,9,5,12)],{ramp:robe,tex:fold,edge:{dark:robe[0],lit:robe[5],rim:gold[3]},glows:[lamp]})
  c.solid([C(87,134,89,114,4,2.2,30),C(93,134,91,114,4,2.2,30)],{ramp:gold.slice(1),warp:0,edge:{dark:gold[1],lit:gold[5]}})
  c.solid([E(90,76,19,23,12),C(90,60,93,50,12,3,8)],{ramp:robe,tex:(x,y)=>Math.abs(fbm(Math.atan2(y-80,x-90)*3,1,90,2)-.5)*7,edge:{dark:robe[0],lit:robe[5],rim:gold[4]}})
  each((x,y)=>{const d=Math.hypot((x-90)/11,(y-80)/15);if(d>1)return null;const u=Math.abs(x-90),v=Math.abs(y-79);return u<1&&v<8||v<1&&u<6?gold[5]:u+v<4?gold[4]:Math.hypot(u,v)<6.5&&(x+y)%2?gold[2]:hash(x,y,3)>.97?sky[5]:d>.88?robe[0]:[14,14,40]})
  // the floor, with a great many holes in it
  each((x,y)=>{const t=205+Math.abs(x-90)*.03;if(y<t)return null;const p=(y-t+6)/14,u=(x-90)/(p*13+4),r=Math.floor(Math.log2(p+.2)*2.4),k=Math.floor(u+r*.5+50);if(hash(k,r,4)<.3&&y<229)return pick(sky,.62+(y-205)/90,x,y);const fu=(u+r*.5+50)%1,fr=(Math.log2(p+.2)*2.4+20)%1;return y<t+1?stone[5]:fu<.07||fr<.12?stone[1]:stone[hash(k,r,7)>.5?3:2]})
  const f=x=>230-13*sm(34,0,x)-13*sm(146,180,x)+fbm(x/6,7,95)*3;c.floor(f,ink,stone[2]);c.halo(94,215,15,12,[gold[3],gold[2],stone[3]],(x,y)=>y<f(x));c.man(88,f(88)+1,ink)
  c.sparks(40,[gold[4],gold[3],sky[5]],20,205);return c.b}
exports.vault_of_sundials=()=>{const c=L(19),{put,each}=c
  const sand=[[28,15,26],[52,28,34],[88,48,38],[134,82,48],[182,126,64],[222,176,94],[250,226,156]],stone=[[34,20,30],[62,36,40],[98,62,50],[142,98,64],[188,142,86],[226,188,124]],teal=[[14,42,54],[22,78,84],[42,126,118],[104,186,158]],ink=[17,9,20]
  each((x,y)=>{const u=Math.abs(x-90),w=26+(y-46)*.36;return pick(sand,.22+.62*Math.exp(-Math.hypot((x-90)/52,(y-44)/50))+(y>44&&u<w?.3*(1-u/w*.6):0)+(fbm(x/26,y/20,3)-.5)*.16,x,y)})
  // sealed tomb doors
  const bl=(x,y)=>((y+400)%16<1||((x+(Math.floor((y+400)/16)%2)*9+400)%18<1)?-3:0)+fbm(x/3,y/3,8,2)*1.5
  for(const s of [-1,1]){const X=u=>90+s*u;c.solid([G([[X(48),54],[X(94),44],[X(94),222],[X(48),210]],0,3,3)],{ramp:stone,warp:.6,tex:bl,shade:(x,y)=>.62+.25*Math.exp(-(y-50)/60)});c.solid([G([[X(56),108],[X(84),102],[X(86),216],[X(56),208]],0,5,3)],{ramp:stone,warp:.5,shade:()=>.48,edge:{dark:sand[0],lit:stone[3]}});c.line(X(70),106,X(70),212,sand[0]);each((x,y)=>{const d=Math.hypot((x-X(70))/7,(y-150)/8);return d<1?d>.7?gold[2]:d>.4?teal[1]:gold[3]:null})
    c.solid([C(X(49),40,X(49),216,8,9,6),G([[X(36),30],[X(62),30],[X(59),44],[X(39),44]],8,6,5),G([[X(37),204],[X(61),204],[X(64),222],[X(34),222]],8,6,5)],{ramp:stone,warp:.5,tex:(x,y)=>Math.abs((x*.45+40)%2-1)*2-((y%40<2)?2:0),edge:{dark:sand[0],lit:stone[5],rim:stone[3]},shade:(x,y)=>1-.3*sm(120,220,y)})}
  // the sunstone that never blinks
  each((x,y)=>{const u=x-90,v=y-36,d=Math.hypot(u,v),a=Math.atan2(v,u),k=Math.abs(((a/6.283*20+40)%1)-.5)*2;if(d<21){const f=Math.floor((a+3.15)/6.284*9),q=d<11?.86+.1*((f*5)%3)/3:.58+.3*(((f*7)%9)/9);return d>19.4?gold[1]:d<5.5?[255,252,230]:d>10.4&&d<11.6?gold[3]:pick(gold.slice(1),q+(-u-v)/90,x,y)}if(d<25)return d<22?gold[0]:gold[u+v<0?4:2];return d<25+14*(1-k)+((Math.round(a/6.283*20)%2)?5:0)&&k<.62?gold[u+v<4?3:2]:null})
  // noon has nowhere to throw a shadow, so it throws them everywhere
  const g=x=>206+fbm(x/16,2,90)*5;for(let x=0;x<W;x++)for(let y=g(x)|0;y<H;y++){const u=x-90;let v=.78-Math.abs(u)/120+(fbm(x/8,y/3,130)-.5)*.2;const a=Math.atan2(y-198,u);if([.32,.7,1.12,2.02,2.44,2.82].some((q,i)=>Math.abs(a-q)<.045+.012*(i%2)))v=.16;put(x,y,y<g(x)+1?sand[6]:pick(sand,v,x,y))}
  const dress=[[44,20,34],[84,38,42],[138,72,46],[196,126,64],[234,186,104],[254,236,176]],skin=[[44,20,30],[80,40,38],[124,68,48],[168,104,62],[208,150,88]]
  // cloak hanging from her spread arms
  c.solid([G([[76,100],[52,110],[32,92],[26,96],[34,150],[44,206],[66,212],[90,206],[114,212],[136,206],[146,150],[154,96],[148,92],[128,110],[104,100]],0,8,16)],{ramp:[teal[0],teal[1],teal[2],teal[3]],tex:(x,y)=>Math.abs((Math.atan2(x-90,y-60)*13+40)%2-1)*5,edge:{dark:[10,26,40],lit:teal[3],rim:gold[2]},shade:(x,y)=>.86-.25*sm(140,212,y)})
  c.solid([G([[90,94],[77,100],[74,122],[78,140],[66,216],[114,216],[102,140],[106,122],[103,100]],0,16,16)],{ramp:dress,warp:1,tex:(x,y)=>y>140?Math.abs(((x-90)/(2.6+(y-140)*.035)+40)%2-1)*4:0,edge:{dark:dress[0],lit:dress[5],rim:gold[3]},paint:(x,y)=>{if(y<137&&y>103){const u=Math.abs(x-90),k=(u*.8+y)%7;return k<1.2?gold[u<9?3:2]:k<2.2?teal[0]:u>12?teal[0]:teal[x<88?2:1]}if(y>136&&y<143)return y===137||y===142?gold[4]:teal[(x%5<2)?3:1];if(Math.abs(x-90)<4&&y>143)return y%9<1?gold[4]:Math.abs(x-90)>2.6?gold[3]:teal[1]}})
  c.solid([...path([[76,104],[54,114],[34,96],[27,80]],6,3.4,14),...path([[104,104],[126,114],[146,96],[153,80]],6,3.4,14),...[-1,1].flatMap(s=>[0,1,2].flatMap(i=>path([[90+s*63,80],[90+s*(60+i*4),72],[90+s*(58+i*6),65]],1.5,.9,14)))],{ramp:skin,warp:0,edge:{dark:skin[0],lit:skin[4],rim:gold[2]},paint:(x,y)=>{const u=Math.abs(x-90);return(u>31&&u<35)||(u>56&&u<59&&y>84)||(u>22&&u<24)?gold[y%2?4:3]:null}})
  c.solid([C(90,102,90,88,5,5,14),E(90,80,11,14,16),E(90,82,2.4,5,28)],{ramp:skin,warp:0,edge:{dark:skin[0],lit:skin[4]}})
  each((x,y)=>{const d=Math.hypot((x-90)/19,(y-98)/11);return d<1&&y>95&&Math.hypot((x-90)/7,(y-93)/5)>1?d>.86?gold[4]:d>.7?teal[(x+y)%3?1:3]:d>.56?gold[3]:teal[2]:null})
  // crown: a sundial's fan
  c.solid([G([[78,78],[66,58],[72,60],[74,48],[81,56],[86,42],[90,54],[94,42],[99,56],[106,48],[108,60],[114,58],[102,78],[98,70],[82,70]],14,6,5)],{ramp:gold,warp:0,edge:{dark:gold[1],lit:gold[5],rim:gold[3]}});for(const [x,y] of [[90,65],[80,66],[100,66]])for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(Math.abs(a)+Math.abs(b)<2)put(x+a,y+b,a+b<0?teal[3]:teal[1])
  for(const s of [-1,1]){for(let i=2;i<8;i++){put(90+s*i,79-(i>5?1:0),i<7?[255,250,216]:gold[3]);put(90+s*i,78-(i>5?1:0),skin[0])}}for(let i=-2;i<3;i++)put(90+i,88,skin[0])
  // sundials, each certain of a different hour
  for(const [x,y,s,k] of [[20,222,1,1],[158,221,1.1,-1],[46,214,.6,-1],[134,213,.6,1]]){c.solid([E(x,y,13*s,4.4*s,2),C(x,y+3*s,x,y+12*s,5*s,7*s,0)],{ramp:stone,warp:0,edge:{dark:sand[0],lit:stone[5]}});c.fill([[x-5*s*k,y],[x+6*s*k,y+1],[x+6*s*k,y-12*s]],(X)=>gold[X<x?3:2])}
  const f=x=>230-7*sm(26,0,x)-7*sm(154,180,x)+fbm(x/6,7,95)*3;c.floor(f,ink,sand[3]);c.man(88,f(88)+1,ink);c.sparks(60,[sand[4],sand[5],sand[6]],50,205);return c.b}
exports.the_sinking_court=()=>{const c=L(23),{put,each}=c
  const sky=[[8,14,20],[13,26,32],[22,42,43],[36,62,56],[60,88,72],[96,120,92],[150,164,126]],stone=[[18,28,34],[32,46,50],[52,68,66],[80,94,84],[114,124,104]],cloth=[[10,12,24],[18,24,38],[30,40,54],[48,62,72],[76,92,94]],paper=[[62,56,58],[112,100,82],[164,150,112],[206,194,148],[238,230,192]],blue=[[24,74,104],[54,136,164],[128,206,216],[228,250,246]],ink=[6,9,16],red=[[70,18,34],[128,30,42],[186,58,54]]
  each((x,y)=>pick(sky,.82-Math.hypot((x-96)/110,(y-86)/125)*.72+(fbm(x/40,y/9,3)-.5)*.26,x,y))
  // the courthouse, going down on one side
  const A=-.09,rx=(x,y)=>(x-90)*Math.cos(A)-(y-150)*Math.sin(A)+90,ry=(x,y)=>(x-90)*Math.sin(A)+(y-150)*Math.cos(A)+150
  each((x,y)=>{const X=rx(x,y),Y=ry(x,y),fog=.35+.3*fbm(x/20,y/9,7);if(Y>30&&Y<64&&Math.abs(X-90)<(Y-26)*2.6)return Y>58||Math.abs(X-90)>(Y-26)*2.6-5?stone[3]:Math.hypot(X-90,Y-50)<6?sky[1]:stone[2];if(Y>=64&&Y<76&&Math.abs(X-90)<98)return Y<66?stone[4]:Y>73?stone[1]:stone[2];if(Y>=76&&Y<196){const p=(X+7)%28;if(p<15&&X>-6&&X<188)return Y<81?stone[3]:pick(stone,.75-p/17-(Y-80)/300+(p%4<1?-.14:0)+(fbm(x/4,y/5,9)-.5)*.25,x,y);return pick([sky[0],sky[1],sky[2]],fog,x,y)}return null})
  each((x,y)=>{const m=fbm(x/26,y/7,31);return m>.6?sky[3]:null},0,100,W,190)
  const wx=y=>Math.sin(y*.16)*1.2
  // black water
  const wl=196;for(let y=wl;y<H;y++)for(let x=0;x<W;x++){const s=c.b.get(Math.max(0,Math.min(W-1,x+Math.round(Math.sin(y*1.7)*2))),2*wl-y-1),n=fbm(x/16,y/1.6,33);put(x,y,n>.62?sky[4]:n>.54?sky[2]:n<.4?sky[0]:sky[1])}
  const fold=(x,y)=>Math.abs(fbm((x-92)/(6+(y-90)*.05),y/46,80,3)-.5)*14,lamp={x:36,y:86,r:46,ramp:blue.slice(0,3),amt:.95,cut:.34}
  // pages of the verdict trailing off the back
  const ribbon=(pts,w,k)=>{const q=curve(pts,14);for(let i=0;i<q.length-1;i++){const [x0,y0]=q[i],[x1,y1]=q[i+1],L0=Math.hypot(x1-x0,y1-y0)||1,nx=-(y1-y0)/L0,ny=(x1-x0)/L0,turn=cl(.62+nx*-.35+ny*.25);for(let t=0;t<=L0;t+=.4)for(let u=-w;u<=w;u+=.4){const x=x0+(x1-x0)*t/L0+nx*u,y=y0+(y1-y0)*t/L0+ny*u,e=Math.abs(u)>w-.9,ln=i%4===2&&Math.abs(u)<w-2.4&&hash(i,Math.floor(u/3),k)>.2;put(x,y,e?paper[u<0?4:1]:ln?paper[1]:paper[Math.floor(turn*4.2)])}}}
  ribbon([[70,120],[44,132],[30,158],[44,182],[30,206]],6,1);ribbon([[116,104],[146,92],[164,112],[156,140],[170,164]],5,2)
  c.solid([G([[92,70],[72,82],[56,104],[52,150],[38,206],[54,200],[66,210],[80,202],[94,212],[108,202],[124,210],[136,200],[148,206],[132,150],[130,104],[112,82]],0,20,30),E(66,104,16,14,8),E(118,104,16,14,8)],{ramp:cloth,warp:4,tex:fold,edge:{dark:cloth[0],lit:cloth[4],rim:blue[1]},glows:[lamp]})
  c.solid([E(92,70,20,25,10),C(92,52,96,40,13,4,6)],{ramp:cloth,tex:(x,y)=>Math.abs(fbm(Math.atan2(y-76,x-92)*3,2,90,2)-.5)*9,edge:{dark:cloth[0],lit:cloth[4],rim:blue[1]},glows:[lamp]})
  // its face is the sheet it was written on
  c.fill([[82,60],[102,59],[104,92],[98,95],[94,91],[88,96],[81,92]],(x,y)=>x<83||y<61?paper[4]:x>101?paper[1]:y>66&&y<90&&Math.abs(y%4)<1&&hash(x>>2,y,4)>.25&&x>84&&x<100?paper[1]:paper[x<92?3:2])
  for(const s of [-1,1])each((x,y)=>{const d=Math.hypot((x-92-s*5)/3.4,(y-73)/3);return d<.36?blue[2]:d<1.05+hash(x,y,2)*.35?ink:null})
  each((x,y)=>{const d=Math.hypot(x-92,y-114)+(hash(Math.floor(Math.atan2(y-114,x-92)*3),1)-.5)*2;return d<8?d>6.2?red[0]:Math.hypot(x-92,y-114)<3.6?red[(x+y)%3?1:0]:red[x+y<205?2:1]:null})
  const arm=(p)=>c.solid(p,{ramp:cloth,tex:fold,edge:{dark:cloth[0],lit:cloth[4],rim:blue[1]},glows:[lamp]});arm(path([[64,102],[44,110],[32,88],[35,62]],11,6,14));arm(path([[120,102],[142,116],[144,138],[132,150]],11,6,14))
  const bone=[[40,48,56],[84,94,92],[136,144,124],[190,194,160]];c.solid([...[0,1,2].flatMap(i=>path([[31+i*3,60],[31+i*3.4,54],[35+i,50]],1.8,1.2,22)),...[0,1,2,3].flatMap(i=>path([[133-i*.5,146+i*3.4],[127,148+i*3.6],[122,152+i*3.8]],1.9,1.1,24))],{ramp:bone,warp:0,edge:{dark:bone[0],lit:bone[3]}})
  // rusted scales that will not balance
  const rust=[[42,26,32],[88,52,44],[142,88,58],[196,144,88]];c.line(36,40,36,54,rust[2],2);c.line(12,34,60,48,rust[3],1);c.line(12,35,60,49,rust[1],2);each((x,y)=>Math.hypot(x-36,y-38)<3.4?rust[x+y<74?3:1]:null);for(const [x,y,l] of [[13,36,28],[59,49,30]]){c.line(x,y,x-9,y+l,rust[1]);c.line(x,y,x+9,y+l,rust[2]);each((X,Y)=>{const d=Math.hypot((X-x)/11,(Y-y-l)/6);return Y>=y+l&&d<1?rust[Y<y+l+1?3:X<x?2:1]:null},x-12,y+l-1,x+12,y+l+8)}
  ribbon([[130,158],[122,172],[132,186],[120,200],[128,214],[112,224]],5,3)
  // marsh lights and reeds
  for(const [x,y,r] of [[22,170,4],[160,184,3.5],[150,64,3],[74,186,2.6],[104,28,2.6],[10,128,3]])each((X,Y)=>{const d=Math.hypot(X-x,(Y-y)*(Y<y?.7:1.1));return d<r*.45?blue[3]:d<r?blue[2]:d<r*1.6?blue[1]:d<r*2.4&&(X+Y)%2?blue[0]:null})
  const f=x=>229-6*sm(40,0,x)-7*sm(140,180,x)+fbm(x/6,7,95)*4;c.floor(f,ink,sky[3]);for(let i=0;i<46;i++){const x=i%2?c.rnd()*48:132+c.rnd()*48,l=22+c.rnd()*44,b=(c.rnd()-.5)*16,y=f(x)+3;c.stroke([[x,y],[x+b*.3,y-l*.6],[x+b,y-l]],i%3?ink:sky[1]);if(i%3===0)for(let k=0;k<8;k++){put(x+b*.9,y-l+k,[58,42,40]);put(x+b*.9+1,y-l+k,ink)}}
  c.halo(94,214,14,11,[[150,132,84],[84,96,72],sky[3]],(x,y)=>y<f(x));c.man(88,f(88)+1,ink);c.sparks(40,[blue[1],blue[2],sky[5]],20,200);return c.b}
exports.whalebone_harbor=()=>{const c=L(29),{put,each}=c
  const sky=[[9,13,24],[17,27,42],[28,45,62],[46,70,85],[76,103,112],[120,146,144],[182,196,182]],bone=[[26,28,42],[52,54,66],[90,90,92],[136,132,118],[182,176,150],[226,220,192]],sea=[[8,18,30],[13,38,50],[24,68,76],[52,112,108],[122,176,156]],green=[[20,72,62],[46,136,88],[132,218,120],[234,255,194]],ink=[7,9,18],gum=[[30,16,32],[56,26,44],[88,42,56],[122,64,70]]
  each((x,y)=>{const r=Math.sin((x*.9+y*2.3)/9)>.93&&hash(Math.floor((x*.9+y*2.3)/9),y>>4)>.4;return r?sky[4]:pick(sky,.72-Math.abs(x-90)/260-y/420+(fbm(x/30,y/13,3)-.5)*.5,x,y)})
  const T=(x,y)=>Math.hypot((x-90)/58,(y-150)/(y<150?64:66))+(fbm(x/14,y/14,5)-.5)*.1
  // the throat: rib after rib, going down
  each((x,y)=>{const u=(x-90)/58,v=(y-150)/64,d=Math.hypot(u,v)*1.02;if(d>1.12)return null;const cx=x-90,cy=y-(150+22*(1-d)),q=Math.hypot(cx/58,cy/64),k=Math.log(q+.05)*3.1,r=((k%1)+1)%1;if(q<.13)return ink;return r<.24?pick(bone,.12+q*.62-(cx+cy)/420,x,y):pick(gum,q*.95-.12+(fbm(x/6,y/6,12)-.5)*.35-(r>.85?.2:0),x,y)})
  // the tide going out, and down
  each((x,y)=>{const t=166+Math.abs(x-90)*.32;if(y<t||T(x,y)>1.12)return null;const u=(x-90)/(y-150),w=fbm(u*3+4,y/4,14),s=Math.abs(((Math.atan2(x-90,y-150)*5+Math.log(y-148)*2.4+40)%1)-.5)*2;return pick(sea,.18+(y-166)/110+(w-.5)*.5+(s<.24?.34:0),x,y)})
  // a ship that trusted the harbour
  const sh=(x,y)=>{const a=.2,u=x-104,v=y-168;return[104+u*Math.cos(a)-v*Math.sin(a),168+u*Math.sin(a)+v*Math.cos(a)]},S=(p,k)=>c.fill(p.map(q=>sh(...q)),k),black=[[14,12,24],[32,30,46],[70,74,90]]
  for(const [x,h,w] of [[94,44,8],[108,54,10],[121,36,6]]){const top=168-h;c.line(...sh(x,164),...sh(x,top-4),bone[2]);for(const [a0,a1,k] of [[top,top+h*.38,.8],[top+h*.44,top+h*.84,1]]){const p=[[x-w*k,a0],[x+w*k,a0],[x+w*k+2,a1],[x+w*.4,a1-3],[x-1,a1+2],[x-w*.5,a1-3],[x-w*k-1,a1]];S(p,(X,Y)=>X<sh(x-w*.35,a0)[0]?black[1]:black[0]);c.line(...sh(x-w*k,a0),...sh(x+w*k,a0),bone[3]);c.line(...sh(x-w*k,a0),...sh(x-w*k-1,a1),black[2])}}
  S([[82,160],[88,164],[124,164],[134,157],[127,175],[90,175]],(x,y)=>y>sh(x,173)[1]+(x-104)*.2?[30,20,32]:(Math.round(y-(x-104)*.2)%4===0?[58,40,46]:[92,66,58]));c.line(...sh(82,160),...sh(134,157),bone[3]);c.line(...sh(134,157),...sh(146,148),bone[2])
  each((x,y)=>{const Y=175+(x-104)*.2,n=Math.sin(x*.7)*1.2;return y>Y+n-1&&y<Y+n+1?sea[4]:y>=Y+n+1&&y<Y+n+4?sea[1]:null},84,164,128,190)
  // skull
  const barn=(x,y)=>fbm(x/3,y/3,90,2)*1.5+fbm(x/12,y/12,96,2)*7-(Math.abs(fbm(x/26,y/20,95,3)-.5)<.011?3.5:0)
  const mouth=(x,y)=>T(x,y)<1,eyeAt=(x,y)=>Math.abs(x-90)>24?Math.hypot((Math.abs(x-90)-49)/12.5,(y-62-(Math.abs(x-90)-49)*.28)/9.5):9
  const O={ramp:bone,warp:3,warpScale:10,tex:barn,cut:mouth,edge:{dark:bone[0],lit:bone[5],rim:sky[5]},shade:(x,y)=>(1-.32*sm(150,236,y))*(T(x,y)<1.12?.72:1)}
  c.solid([E(90,58,58,44,8),E(42,64,32,30,6),E(138,64,32,30,6),C(90,20,90,92,16,22,22),C(26,72,18,170,22,17,4),C(154,72,162,170,22,17,4),...path([[17,164],[26,212],[62,234],[90,238]],18,20,6),...path([[163,164],[154,212],[118,234],[90,238]],18,20,6),...path([[34,42],[8,20],[-8,-8]],11,5,0),...path([[146,42],[172,20],[188,-8]],11,5,0)],O)
  for(const s of [-1,1]){each((x,y)=>{if((x-90)*s<20)return null;const d=eyeAt(x,y);return d<1.16?d<1?ink:bone[1]:null});each((x,y)=>{const d=Math.hypot(x-90-s*48,(y-63)*(y<63?.8:1.05));return d<2.2?green[3]:d<4.4?green[2]:d<6.2?green[1]:d<8?green[0]:null})}
  each((x,y)=>{for(const s of [-1,1]){const d=Math.hypot((x-90-s*6)/3,(y-78-(x-90-s*6)*s*.6)/7);if(d<1)return ink}return null})
  const teeth=[];for(let i=0;i<13;i++){const a=3.36+i*.234,x=90+Math.cos(a)*61,y=150+Math.sin(a)*67,l=17+hash(i,2)*11+(i===3||i===9?10:0);teeth.push(C(x,y,x-Math.cos(a)*l*.32,y+l,5.4,.7,12))}for(let i=0;i<9;i++){const a=.42+i*.287,x=90+Math.cos(a)*61,y=150+Math.sin(a)*68,l=13+hash(i,6)*9;teeth.push(C(x,y+3,x-Math.cos(a)*l*.4,y-l,5.4,.8,12))}
  c.solid(teeth,{ramp:bone,warp:.8,melt:.8,tex:(x,y)=>fbm(x/2,y/9,40,2)*2,edge:{dark:bone[0],lit:bone[5]}})
  // what is left of the pier
  const wood=[[20,16,28],[44,32,40],[78,56,54],[116,86,70]];c.fill([[-2,212],[70,216],[70,221],[-2,219]],(x,y)=>y<213+(x/18)+1?wood[3]:x%9<1?wood[0]:wood[1]);for(const x of [8,30,52,66])c.fill([[x,214],[x+4,214],[x+4,240],[x,240]],X=>X<x+1?wood[2]:wood[0])
  c.line(16,186,16,214,wood[1],2);c.line(16,186,24,186,wood[2]);each((x,y)=>{const d=Math.hypot(x-24,y-192);return d<2?green[3]:d<3.6?green[2]:d<6?green[1]:d<9&&(x+y)%2?green[0]:null})
  c.halo(56,206,15,12,[[186,146,76],[112,100,64],[52,72,64]],(x,y)=>y<215&&T(x,y)<1.3);c.man(52,216,ink);c.floor(x=>236-3*fbm(x/8,3,9)+(x<76?0:-2),ink)
  c.sparks(50,[sky[5],green[2],sky[6]],10,150);return c.b}
exports.endless_stair=()=>{const c=L(31),{put,each}=c
  const sky=[[5,6,16],[9,12,28],[14,21,44],[23,36,64],[42,62,92],[86,112,136],[172,196,196]],stone=[[16,17,34],[30,33,54],[50,54,76],[78,82,102],[116,118,130],[160,158,158],[208,202,186]],ink=[4,4,12],candle=[[70,40,44],[128,78,50],[196,132,64],[246,196,104],[255,244,196]]
  const CX=92,FY=214
  each((x,y)=>{const d=Math.hypot((x-CX)/70,(y-FY)/92);return pick(sky,.06+.92*Math.exp(-d*2.4)+(fbm(x/28,y/28,3)-.5)*.13,x,y)});for(let i=0;i<60;i++)put(c.rnd()*W,c.rnd()*200,sky[3+(c.rnd()>.7)])
  // under the cellar: brick, footings, then nothing
  const cut=x=>34+fbm(x/9,2,70)*17-14*sm(20,80,x)+22*sm(112,134,x)+4*Math.sin(x/9);each((x,y)=>{if(y>cut(x))return null;const r=Math.floor(y/7),u=(x+(r%2)*7)%14;return y>cut(x)-1.4?stone[2]:y%7<1||u<1?ink:pick([stone[0],stone[1],stone[2]],.35+hash(Math.floor((x+(r%2)*7)/14),r,5)*.5-y/110,x,y)})
  const root=[[18,14,26],[40,29,38],[70,50,50],[104,78,66]];c.solid([...path([[18,20],[24,50],[14,72],[20,98]],5,1,0),...path([[24,46],[36,64],[34,82]],3,.8,0),...path([[60,14],[56,38],[64,54]],3.4,.9,0),...path([[96,8],[100,28],[94,40]],2.6,.8,0)],{ramp:root,edge:{dark:root[0],lit:root[3]}})
  // one stair in slow loops, swept clean, from a far thread of light up to the cellar door
  const N=132,SW=.245,step=i=>{const t=i/(N-1),k=Math.pow(t,1.45),R=1.5+76*k,a=.5+(N-1-i)*SW;return{t,k,R,a,cy:FY-142*Math.pow(t,1.12)}}
  for(let i=0;i<N;i++){const s=step(i),sq=.34,w=.5,h=2+7*s.k,rise=1+4.2*s.k,p=(r,da,dy=0)=>[CX+Math.cos(s.a+da)*r,s.cy+Math.sin(s.a+da)*r*sq+dy],l=-SW/2-.01,r=SW/2+.012
    const A=p(s.R,l),B=p(s.R,r),D=p(s.R*w,r),F=p(s.R*w,l),dn=(q,d)=>[q[0],q[1]+d],low=Math.exp(-s.t*5.5),R=low>.4?sky:stone,near=q=>cl(1.05-Math.hypot((q[0]-150)/66,(q[1]-76)/42)),side=.12+.2*s.k+.16*Math.cos(s.a+2.4)+low*.4,top=.42+.24*s.k+.1*Math.cos(s.a+2.4)+low*.3+(i%2)*.05
    const lit=(v,x,y)=>{const g=near([x,y]);return s.t>.8&&g>.18?pick([stone[1],stone[2],candle[1],candle[2],candle[3],candle[4]],v*.5+g*.62,x,y):pick(R,v,x,y)}
    for(const q of [[F,D,dn(D,h),dn(F,h)],[A,B,dn(B,h),dn(A,h)]])if(Math.sin(s.a)*(q[0]===A?1:-1)>-.2)c.fill(q,(x,y)=>lit(side,x,y))
    c.fill([B,D,dn(D,h+rise),dn(B,h+rise)],(x,y)=>lit(side*.8,x,y));c.fill([A,B,D,F],(x,y)=>lit(top,x,y))
    if(s.k>.012){const g=s.t>.8&&near(B)>.35;c.line(...B,...D,g?candle[3]:R[Math.min(R.length-1,5)]);if(s.k>.05)c.line(...A,...F,ink)}}
  each((x,y)=>{const d=Math.hypot((x-CX)/9,(y-FY)/5);return d<.4?[240,250,240]:d<.75?sky[6]:d<1.1?sky[5]:null})
  // the first landing: a shut door behind, a candle, and a broom somebody still uses
  c.solid([G([[128,20],[180,16],[180,92],[128,90]],0,5,4)],{ramp:stone,warp:.6,tex:(x,y)=>((y%9<1||((x+(Math.floor(y/9)%2)*6)%12<1))?-3:0),edge:{dark:ink,lit:stone[4]},shade:()=>.72,glows:[{x:143,y:78,r:26,ramp:candle,amt:1.25,cut:.2,front:.9}]})
  each((x,y)=>{const u=(x-159)/11,d=y<52?Math.hypot(u,(y-52)/16):Math.abs(u);return y>34&&y<91&&d<1?d>.84?stone[1]:pick([ink,candle[0],candle[1],candle[2]],.95-Math.hypot((x-163)/16,(y-86)/34),x,y):null})
  c.fill([[118,90],[180,88],[180,102],[122,101],[116,94]],(x,y)=>y<95-(x-118)*.02?pick([stone[2],candle[1],candle[2],candle[3]],1.15-Math.hypot((x-143)/34,(y-90)/12),x,y):stone[y<96?4:1]);c.line(117,94,180,93,candle[2])
  c.line(133,58,137,84,[150,104,62],1);c.line(134,58,138,84,[92,60,48],1);c.fill([[134,82],[141,81],[144,92],[134,93]],(x)=>[candle[2],candle[1],candle[3]][x%3]);c.line(134,83,141,82,[92,40,44])
  c.fill([[145,84],[148,84],[148,91],[145,91]],x=>x<146?candle[4]:candle[3]);put(146,83,ink);for(const [x,y,k] of [[146,82,4],[146,81,4],[146,80,3],[147,82,3],[146,79,2],[145,82,3]])put(x,y,candle[k]);c.man(163,93,[12,10,22],1);put(170,80,candle[2])
  each((x,y)=>{const d=Math.hypot(x-146,y-81);return d>4.6&&d<6.2&&(x+y)%2?candle[2]:null})
  c.sparks(26,[sky[5],sky[4],sky[3]],100,235,.98);return c.b}
