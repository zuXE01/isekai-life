// Body types. Every one takes a few options, so each creature can look like itself.
const E=require('./engine.cjs'),{L,eye,dot,line,box,put,halo,teeth,tube,limb,spline,R,dim,mix,BONE,STEEL,GOLD,FIRE,INK,WOOD,WHITE,W,H,GY,rnd,hash,vn,cl}=E
const flip=(ps,c=90)=>ps.map(q=>q.p?{...q,p:q.p.map(([x,y])=>[2*c-x,y])}:q.length<6?[2*c-q[0],...q.slice(1)]:[2*c-q[0],q[1],2*c-q[2],...q.slice(3)])
const both=(ps,o,c=90)=>{L(ps,o);L(flip(ps,c),o)}
const mix7=(a,b)=>a.map((c,i)=>mix(c,b[i],.35))
const spikes=(x,y,a,l,w,o)=>L([[x,y,x+Math.cos(a)*l,y+Math.sin(a)*l,w,.4]],{line:1,...o})
const horn=(pts,ra,o)=>L(tube(pts,ra,.5,14),{r:BONE,...o})
const antler=(x,y,s,k,r)=>{const t=[];const br=(x,y,a,l,w,d)=>{const X=x+Math.cos(a)*l*s,Y=y+Math.sin(a)*l;t.push([x,y,X,Y,w,Math.max(.8,w*.7)]);if(d>0){br(X,Y,a+.5,l*.72,w*.7,d-1);br(X,Y,a-.42,l*.8,w*.7,d-1)}};br(x,y,-1.05,17*k,2.4*k**.5,3);L(t,{r:r||BONE,e:.3})}
// Four legs, side on, facing left
function quad(o={}){
  const {len=80,leg=54,b=23,neck=[-20,-26],hd=17,sn=19,ear='point',tail='brush',t='fur',r=R(25,.3),x=99,gy=GY,ec=[255,214,90],head=t==='rock'?'rock':t,thin=4.4}=o,r2=o.r2||r
  const sx=x-len/2+4,hx=x+len/2-6,by=gy-leg-b*.7,fr=dim(r,.55),far=o.far??11,hoof=o.hoof
  const legs=(R0,dx,dy,l2)=>{for(const [X,K] of [[sx+2+dx,-1],[hx+dx,1]]){const kx=X+(K<0?-5-l2*4:8),ky=gy-leg*.48,fx=X+(K<0?-2-l2*12:3+l2*6);L([[X,by+b*.4,kx,ky,b*(K<0?.42:.66),thin+1.5],[kx,ky,fx,gy-5+dy,thin+1,thin*.8],hoof?[fx-2,gy-2+dy,thin+1.5,4.5]:[fx-3,gy-2+dy,thin+4,4.5]],{r:R0,t,e:t==='fur'?1.4:undefined});if(!hoof&&o.claw!==0)for(let q=0;q<3;q++)line(fx-7+q*4,gy+dy,fx-9+q*4,gy+2+dy,BONE[5])}}
  if(tail==='brush')L(tube([[hx+6,by-4],[hx+24,by-8],[hx+35,by+10],[hx+31,by+34]],6,o.tw||8,16),{r,t})
  if(tail==='rat')L(tube([[hx+6,by],[hx+28,by+20],[hx+22,by+50],[hx+44,by+46]],4,1,24),{r:o.tr||R(350,.35)})
  if(tail==='cat')L(tube([[hx+4,by-4],[hx+30,by-6],[hx+28,by-42],[hx+42,by-54]],5,4,20),{r,t,e:1})
  if(tail==='stub')L([[hx+8,by-9,7,8]],{r:o.r2||r,t})
  if(tail==='horse')L(tube([[hx+6,by-8],[hx+26,by-6],[hx+30,by+30],[hx+22,by+58]],6,9,18),{r:o.mr||r2,t:'fur'})
  if(tail==='club')L([...tube([[hx+4,by],[hx+26,by+8],[hx+40,by-8]],9,5,12),[hx+42,by-10,10,9,4]],{r,t})
  if(tail==='snake'){L(tube([[hx+4,by-4],[hx+30,by-8],[hx+24,by-40],[hx+4,by-54]],6,5,24),{r:o.tr,t:'scale'});L([[hx,by-56,10,7,4]],{r:o.tr,t:'scale'});eye(hx-3,by-58,4,ec)}
  if(tail==='nine')for(let i=8;i>=0;i--){const a=-2.6+i*.31;L(tube([[hx,by],[hx+Math.cos(a)*36,by-6+Math.sin(a)*40],[hx-10+Math.cos(a)*76,by-20+Math.sin(a)*82]],5,9,14),{r,t:'fur'});L([[hx-10+Math.cos(a)*76,by-20+Math.sin(a)*82,8,9]],{r:BONE,t:'fur'})}
  legs(fr,far,-4,.9)
  if(o.wing)fan(hx-24,by-10,1,o.wing)
  L([[sx,by+2,b*1.12,b*1.22,3],[sx,by,hx,by-3+(o.slope||0),b*.98,b*.74,2],[hx+1,by+1+(o.slope||0),b*.92,b*.98,3],...(o.hump?[[sx+o.hump,by-b*.8,b*.9,b*.8,2]]:[])],{r,t,g:o.g,sz:o.sz})
  if(o.belly)L([[sx+4,by+b*.62,hx-8,by+b*.55,b*.45,b*.3,8]],{r:r2,t,line:0})
  if(o.stripe)for(let i=0;i<8;i++){const X=sx+4+i*len/9;for(let q=0;q<b*1.1;q++)for(let u=0;u<2.6*(1-q/b/1.1);u++)put(X+u+Math.sin(q/5)*2,by-b*.92+q,r[1])}
  if(o.spots)for(let i=0;i<20;i++){const X=sx+rnd()*len,Y=by-b*.7+rnd()*b*1.2;L([[X,Y,2+rnd()*2,2,9]],{r:o.spots,line:0})}
  if(o.quill)for(let i=0;i<26;i++){const X=sx-6+i*(len+8)/26;spikes(X,by-b*.6-Math.sin(i/26*3)*5,-1.25+i*.035,o.quill+hash(i,1)*8,2,{r:o.qr||BONE})}
  legs(r,0,0,o.step??.2)
  const nx=sx+neck[0],ny=by+neck[1]
  if(o.mane)L([[sx+2,by-6,b*1.15,b*1.25,3],[nx+7,ny+4,hd*o.mane,hd*o.mane*1.1,4]],{r:o.mr||r2,t:o.mt||'fur',e:3.4})
  L([[sx+2,by-3,nx+4,ny+2,b*.8,hd*.82,4]],{r,t})
  if(o.crest)for(let i=0;i<10;i++){const u=i/9,X=nx+8+(sx-nx)*u,Y=ny-hd*.7+(by-ny-8)*u*.8;L([[X,Y,X+11,Y-8+u*7,5,1.5]],{r:o.mr||r2,t:o.mt||'fur'})}
  const ea=(dx,R1)=>{const X=nx+4+dx,Y=ny-hd*.7
    if(ear==='point')L([{p:[[X-4,Y+3],[X+1,Y-hd*.95],[X+7,Y+4]],d:4}],{r:R1,t:'fur',e:1})
    if(ear==='fox')L([{p:[[X-6,Y+4],[X+3,Y-hd*2],[X+13,Y+5]],d:4}],{r:R1,t:'skin',e:.5}),L([{p:[[X-1,Y+2],[X+3,Y-hd*1.4],[X+8,Y+3]],d:2,z:4}],{r:R(350,.35),line:0,e:.3})
    if(ear==='round')L([[X+2,Y-2,5.5,5.5]],{r:R1,t:'fur',e:1})
    if(ear==='long')L([[X,Y+2,X+8,Y-30,3.5,5]],{r:R1,t:'fur',e:1})
    if(ear==='flop')L([[X+6,Y+3,X+10,Y+18,4,5]],{r:R1,t:'fur',e:1})}
  ea(6,fr)
  if(o.antler)antler(nx+8,ny-hd*.8,1,o.antler,o.ar)
  const bx=nx-hd*.5-sn,byy=ny+(o.drop??6)
  L([[nx-2,byy+4,bx+4,byy+(o.jaw||6)+3,hd*.45,hd*.28]],{r:o.mouth||[...R(355,.5,.08,.4)],line:1})
  if(o.fang!==0)teeth(bx+1,nx-hd*.4,byy+5,o.fang||4,4)
  L([[nx,ny,hd*1.08,hd,4],[nx-3,ny+2,bx+3,byy,hd*.72,o.st||hd*.42,4]],{r,t:head,g:o.g,sz:7})
  if(o.beak)L([{p:[[nx-hd*.7,ny-4],[bx-4,byy+2],[bx+3,byy+10],[nx-hd*.5,ny+8]],d:5}],{r:GOLD})
  else dot(bx,byy-1,o.nose||2,[18,10,22])
  if(o.tusk)horn([[bx+6,byy+5],[bx-1,byy+2],[bx+1,byy-9]],2.6)
  if(o.ram)horn([[nx+3,ny-hd*.6],[nx+17,ny-hd*.7],[nx+16,ny+10],[nx+3,ny+8],[nx+6,ny-2]],4.6)
  if(o.uni)horn([[nx-5,ny-hd*.8],[nx-13,ny-hd*.8-32]],2.6,{r:o.ur||GOLD})
  if(o.horn2)for(const k of [0,1])horn([[nx+k*6,ny-hd*.8],[nx-6+k*8,ny-hd-12],[nx+4+k*9,ny-hd-23]],3,{r:o.hr||BONE})
  ea(0,r)
  if(o.whisk)for(const k of [-1,0,1])line(bx+3,byy+1,bx-9,byy+k*4+1,BONE[5])
  eye(nx-hd*.42,ny-2,o.ew||6,ec,.35)
  if(o.fire)for(let i=0;i<16;i++){const X=nx+4+i*(hx-nx)/15,Y=(i<4?ny-hd:by-b)+3;L([[X,Y,X+8,Y-12-hash(i,3)*14,6,1]],{r:FIRE,t:'flame',s:1,e:2})}
  return{nx,ny,sx,hx,by,bx,byy}
}
// A feathered wing, opening to one side (k = -1 left, 1 right)
function fan(x,y,k,o={}){const {n=11,l=66,r=R(30,.4),r2=o.r||r,a0=-1.3,a1=1.1,t='feather',arm=32,w=8.4}=o
  for(let i=n-1;i>=0;i--){const u=i/(n-1),a=a0+(a1-a0)*u,bx=x+k*arm*(1-u*.75),by=y-arm*.8*(1-u*.85),q=l*(1-.38*u*u);const X=bx+k*Math.cos(a)*q,Y=by+Math.sin(a)*q;L([[bx,by,X,Y,w,w*.82,n-i]],{r:i%2?mix7(r,r2):r,t:t==='feather'?'cloth':t,e:.5});for(let v=.25;v<.95;v+=.02)put(bx+(X-bx)*v,by+(Y-by)*v,(i%2?r2:r)[2])}
  for(let i=6;i>=0;i--){const u=i/6,a=a0*.8+(a1-a0*.8)*u,bx=x+k*arm*(1-u*.7),by=y-arm*.8*(1-u*.8);L([[bx,by,bx+k*Math.cos(a)*l*.42,by+Math.sin(a)*l*.42,w*.95,w*.8,14]],{r:r2,t:t==='feather'?'cloth':t,e:.5})}
  L([[x,y,x+k*arm,y-arm*.85,w*1.7,w*1.15,9],[x+k*arm,y-arm*.85,x+k*arm*1.25,y-arm*1.15,w*1.1,w*.7,9]],{r,t,e:1})}
function bird(o={}){const {r=R(25,.4),r2=R(40,.5),b=20,y=128,hd=13,wing={},ec=[255,214,90],beak=12,t='feather'}=o
  const w={r,r2,...wing};if(o.wing!==0){fan(80,y-12,-1,w);fan(100,y-12,1,w)}
  for(let i=0;i<7;i++){const a=1.57+(i-3)*.17,l=o.tl||46;L([[90,y+b,90+Math.cos(a)*l*1.1,y+b+Math.sin(a)*l,4,o.tw||6]],{r:i%2?r2:r,t,e:.6})}
  L([[90,y,b,b*1.35,3],[90,y+b*.7,b*.8,b,3]],{r,t});L([[90,y+4,b*.62,b*1.05,12]],{r:r2,t,line:0})
  both([[80,y+b*1.2,76,y+b*1.2+22,4,3]],{r:o.lr||GOLD});for(const k of [-1,1])for(const q of [-1,0,1])L([[90+k*14,y+b*1.2+21,90+k*14+q*7,y+b*1.2+31,2.6,1]],{r:o.lr||GOLD,e:0})
  const hy=y-b*1.55
  L([[90,y-b*.7,90,hy,b*.72,hd*.85,5]],{r:o.nr||r,t})
  if(o.crest)for(let i=0;i<5;i++)L([[90,hy-hd*.4,90+(i-2)*8,hy-hd-o.crest+Math.abs(i-2)*4,3.4,1.4]],{r:o.cr||r2,t:o.ct||'feather',e:.5})
  if(o.ears)both([{p:[[82,hy-7],[77,hy-hd-10],[89,hy-10]],d:4}],{r,t:'fur',e:1})
  if(o.horn)antler(94,hy-9,1,o.horn),antler(86,hy-9,-1,o.horn)
  L([[90,hy,hd*1.05,hd,6]],{r:o.hr||r,t:o.face?'skin':t})
  if(o.face){L([[90,hy+2,hd*.8,hd*.85,10]],{r:o.face,line:0});line(86,hy+8,94,hy+8,[60,20,40])}
  else L([{p:[[83,hy+1],[90,hy-3],[97,hy+1],[91,hy+beak],[89,hy+beak]],d:5,z:10}],{r:o.br||GOLD,e:0})
  eye(83,hy-2,6,ec,.4);eye(97,hy-2,6,ec,-.4);return{hy,y}}
function bat(o={}){const {r=R(300,.25),m=dim(r,.75),y=118,b=17,hd=14,ec=[255,120,80],sp=78}=o
  for(const k of [-1,1]){if(o.moth){const X=q=>90+k*q;L([{p:[[4,2],[24,6],[50,22],[46,54],[26,62],[12,34]].map(([a,c])=>[X(a),y+c]),d:9}],{r:dim(m,.85),t:'cloth',e:1.4});L([{p:[[4,-6],[26,-40],[62,-62],[84,-52],[80,-18],[60,6],[28,14]].map(([a,c])=>[X(a),y+c]),d:9,z:4}],{r:m,t:'cloth',e:1.4});for(const [a,c,q] of [[56,-28,10],[34,34,7]]){L([[X(a),y+c,q,q,30]],{r:BONE,line:0,e:0});L([[X(a),y+c,q*.6,q*.6,40]],{r:INK,line:0,e:0});dot(X(a),y+c,1,ec)}for(let i=0;i<5;i++)line(X(10),y-6,X(66-i*7),y-50+i*14,m[1]);continue}const X=q=>90+k*q,p=[[8,-8],[30,-44],[sp,-52],[sp+4,-8],[sp-14,-14],[sp-22,16],[44,4],[34,34],[20,14]];L([{p:p.map(([a,c])=>[X(a),y+c]),d:8}],{r:m,t:o.mt||'skin',e:1.4});for(const [a,c] of [[sp,-52],[sp+4,-8],[sp-22,16],[34,34]])L([[X(30),y-44,X(a),y+c,2.6,1]],{r,e:.4});L([[X(8),y-8,X(30),y-44,5,3.5]],{r,t:'fur',e:1})}
  if(o.moth){both([[90,y-20,62,y-46,1.8,.8]],{r:r});for(let i=0;i<6;i++)for(const k of [-1,1])line(90-k*(8+i*4),y-25-i*4,90-k*(14+i*4),y-24-i*4,r[5])}
  L([[90,y+4,b,b*1.5,4]],{r,t:'fur'});both([[82,y+26,78,y+40,3.5,2]],{r})
  const hy=y-b*1.35;if(!o.moth)both([{p:[[84,hy-6],[70,hy-34],[90,hy-12]],d:5}],{r,t:'fur',e:1})
  L([[90,hy,hd*1.1,hd,6]],{r,t:'fur'})
  if(o.moth){both([[82,hy,6,7,12]],{r:o.er||R(10,.7,.1,.7),t:'slime',s:1})}else{L([[90,hy+5,6,4.5,14]],{r:R(350,.3),line:0});dot(88,hy+4,1,INK[0]);dot(92,hy+4,1,INK[0]);teeth(84,96,hy+10,5,2);eye(82,hy-2,7,ec,.4);eye(98,hy-2,7,ec,-.4)}
  return{hy,y}}
// A long body along a curve, tail first, head last
function wyrm(o={}){const {pts=[[158,196],[120,204],[44,196],[40,160],[110,150],[134,118],[96,88],[70,66]],ra=6,rb=17,r=R(110,.45),r2=R(60,.4,.2,.85),t='scale',hd=17,ec=[255,214,90],seg=9}=o
  const s=spline(pts,54),q=[];for(let i=1;i<s.length;i++){const u=i/s.length;q.push([...s[i-1],...s[i],ra+(rb-ra)*Math.min(1,u*1.5),ra+(rb-ra)*Math.min(1,(u+.02)*1.5)])}
  if(o.wing){const p=s[38];if(o.wing==='bat'){for(const k of [-1,1]){const X=a=>p[0]+k*a;L([{p:[[4,0],[26,-46],[70,-64],[66,-20],[50,-24],[44,6],[26,-6]].map(([a,c])=>[X(a),p[1]+c]),d:7}],{r:o.wr||dim(r,.8),e:1});for(const [a,c] of [[70,-64],[66,-20],[44,6]])L([[X(26),p[1]-46,X(a),p[1]+c,2.4,1]],{r,e:.3})}}else{fan(p[0],p[1],-1,o.wing);fan(p[0],p[1],1,o.wing)}}
  for(let i=0;i<q.length;i+=seg){const part=q.slice(i,i+seg+3);if(o.fin&&i>4)for(const c of part.filter((_,j)=>j%3===1))L([{p:[[c[0]-5,c[1]-c[4]*.6],[c[0]+(o.fk||4),c[1]-c[4]-o.fin],[c[0]+7,c[1]-c[4]*.6]],d:3}],{r:o.fr||r2,e:.4});L(part,{r,t,g:o.g,e:o.e??.6,line:1,sz:o.sz});if(o.belly!==0&&t!=='fur')L(part.map(c=>[c[0]-c[4]*.35,c[1]+c[4]*.3,c[2]-c[5]*.35,c[3]+c[5]*.3,c[4]*.45,c[5]*.45,14]),{r:r2,t:'skin',line:0,e:.4});if(o.ring)for(const c of part.filter((_,j)=>j%2))L([[c[0]-c[4]*.8,c[1]-2,c[0]+c[4]*.8,c[1]+2,1.3,1.3,20]],{r:dim(r,.6),line:0,e:0})}
  if(o.legs)for(const i of [18,40]){const p=s[i];L([...limb(p[0],p[1]+4,p[0]-18,p[1]+34,18,20,1,6,4.5,4)],{r,t});for(let k=0;k<3;k++)L([[p[0]-18,p[1]+34,p[0]-27+k*6,p[1]+42,2.4,.8]],{r:BONE,e:0})}
  const [hx,hy]=s[s.length-1];head(hx,hy,{hd,r,r2,t:t==='scale'?'scale':t,ec,...o});return{hx,hy,s}}
function head(x,y,o){const {hd,r,r2,ec,t}=o
  if(o.hood)L([{p:[[x,y-hd],[x-hd*1.9,y+6],[x-hd*1.2,y+hd*2.6],[x+hd*1.2,y+hd*2.6],[x+hd*1.9,y+6]],d:9}],{r,t,e:1}),L([[x,y+hd*1.5,hd*.8,hd*1.2,12]],{r:r2,line:0})
  if(o.worm){L([[x,y,hd*1.25,hd*1.2,6]],{r,t});L([[x-3,y+1,hd*.92,hd*.9,12]],{r:R(355,.55,.06,.4),line:1});for(let i=0;i<16;i++){const a=i*.393;L([[x-3+Math.cos(a)*hd*.88,y+1+Math.sin(a)*hd*.86,x-3+Math.cos(a)*hd*.42,y+1+Math.sin(a)*hd*.4,2.7,.4]],{r:BONE,e:0})}halo(x-3,y+1,9,ec,.6);return}
  if(o.frill)for(let i=0;i<9;i++){const a=-2.5+i*.6;L([[x+8,y,x+8+Math.cos(a)*hd*2.1,y+Math.sin(a)*hd*1.7,5,1.5]],{r:o.fr||r2,e:.4})}
  if(o.horns)for(const k of [0,1])horn([[x+6+k*5,y-hd*.5],[x+16+k*7,y-hd*1.2],[x+20+k*10,y-hd*1.2-o.horns]],4,{r:o.hr||BONE})
  L([[x+4,y+6,x-hd*1.2,y+hd*.95,hd*.55,hd*.34,2]],{r,t});L([[x-2,y+5,x-hd*1.25,y+hd*.62,hd*.42,hd*.2,8]],{r:R(355,.6,.08,.5),line:0})
  if(o.fangs!==0){teeth(x-hd*1.45,x-hd*.1,y+hd*.22,7,4);teeth(x-hd*1.2,x-hd*.2,y+hd*.92,4,4,BONE[4],1)}
  L([[x,y,hd*1.05,hd*.9,6],[x-3,y,x-hd*1.35,y+1,hd*.72,hd*.42,6]],{r,t,g:o.g,sz:8});dot(x-hd*1.55,y-2,1,INK[0])
  if(o.crown)crown(x+2,y-hd*.8,hd*1.1,o.crown)
  if(o.whisk)for(const k of [-1,1])L(tube([[x-hd*1.4,y+3],[x-hd*2.2,y+8+k*9],[x-hd*2.9,y+k*20]],1.7,.6,12),{r:r2,e:0})
  if(o.crest)for(let i=0;i<5;i++)L([[x+2+i*3,y-hd*.6,x+6+i*7,y-hd-o.crest+i*5,3.4,1]],{r:o.cr||r2,t:o.ct||'skin',e:.6,s:o.ct?2:1})
  eye(x-hd*.3,y-hd*.22,8,ec,.4)}
const crown=(x,y,w,r=GOLD,n=5,h=9)=>{L([{p:[[x-w,y+4],[x-w*1.12,y-h],...Array.from({length:n-1},(_,i)=>{const u=(i+1)/n;return[[x-w*1.05+2.1*w*(u-.5/n),y-1],[x-w*1.05+2.1*w*u,y-h*(1.1+Math.sin(u*3.14)*.3)]]}).flat(),[x+w*.95,y-1],[x+w*1.12,y-h],[x+w,y+4]],d:3,z:14}],{r,t:'metal',e:0});for(let i=0;i<3;i++)dot(x-w*.6+i*w*.6,y+1,1,[230,70,90])}
// Beetles, crabs, spiders, mantises: seen from the front
function bug(o={}){const {r=R(30,.5),r2=dim(r,.7),b=34,h=26,y=146,t='chitin',ec=[255,90,70],legs=3,ll=48,ey=2}=o,lr=o.lr||r2
  if(o.wing)for(const k of [-1,1])for(const i of [0,1])L([{p:[[90+k*6,y-h*.6],[90+k*(40+i*6),y-h-46+i*34],[90+k*(66-i*4),y-h-26+i*38],[90+k*18,y-h*.2]],d:5}],{r:o.wr||R(190,.3,.3,.9),e:.6,a:.75})
  if(o.tail)L(tube([[116,y],[158,y-10],[154,y-70],[112,y-78],[104,y-58]],10,5,12),{r,t}),horn([[104,y-60],[96,y-52],[98,y-42]],4,{r:o.sr||FIRE})
  for(let i=legs-1;i>=0;i--)for(const k of [-1,1]){const a=90+k*(b*.6),A=y+4+i*3,X=90+k*(b*.7+ll-i*ll*.26),Y=GY-2+(i?-i*3+4:0);L(limb(a,A,X,Y,ll*.86,ll*1.3,-k*(o.kn??1),o.lw||4.4,3.2,1.2),{r:lr,t:o.lt||t,e:o.hair?2:.4})}
  if(o.ab)L([[90,y-h*1.1,o.ab,o.ab*.95,1]],{r:o.ar||r,t:o.at||t,g:o.g});if(o.mark)o.mark(90,y-h*1.1)
  L([[90,y,b,h,4]],{r,t,g:o.g,sz:o.sz})
  if(o.seam){for(let i=0;i<h*1.7;i++)put(90,y-h+2+i,r[0]);if(o.sp)for(const k of [-1,1])for(let i=0;i<3;i++)dot(90+k*(9+i*7),y-h*.45+i*7,2,o.sp)}
  if(o.shell)o.shell(y)
  if(o.claw)for(const k of [-1,1]){const q=o.claw,x=90+k*(b+q*.85),Y=y-h*.5-q*.5;L(limb(90+k*b*.8,y,x,Y+q*.7,24,24,-k,6,6,6),{r,t});L([[x,Y,q*.72,q*.8,6]],{r,t});for(const s of [-1,1])L([[x+s*q*.35,Y-q*.35,x+s*q*.32-s*(o.pin||0),Y-q*1.5,q*.36,1.2,6]],{r,t});}
  if(o.scythe)for(const k of [-1,1]){const x=90+k*(b+22),Y=y-52;L(limb(90+k*b*.6,y-4,x,Y,34,34,k,6,5,5),{r,t});L([{p:[[x+k*4,Y-3],[x-k*2,Y+4],[x-k*14,Y+40],[x-k*4,Y+18],[x+k*7,Y+4]],d:3}],{r:o.sr||BONE,e:0})}
  const hy=y+(o.hy??h*.35),hw=o.hw||15;if(o.neck){L([[90,y,90,hy,8,7,8]],{r,t})}
  L(o.tri?[{p:[[90-hw,hy-8],[90+hw,hy-8],[90,hy+15]],d:8,z:12}]:[[90,hy,hw,hw*.8,12]],{r:o.hr||r,t});
  if(o.horn)horn([[90,hy-6],[90+2,hy-24],[84,hy-o.horn]],5,{r,t})
  if(o.ant)both([[84,hy-8,64,hy-34,1.6,.8]],{r:r2,e:0})
  both(tube([[84,hy+hw*.6],[76,hy+hw*1.1],[86,hy+hw*1.5]],3.4,.8,8),{r:o.jr||BONE,e:0})
  if(ey===8)for(const [a,c,q] of [[4,0,3],[10,-3,2.4],[5,-7,2],[12,2,1.6]])for(const k of [-1,1]){halo(90+k*a,hy+c,5,ec,.4);dot(90+k*a,hy+c,q|0,ec);put(90+k*a-1,hy+c-1,WHITE)}
  else if(ey==='stalk')for(const k of [-1,1]){L([[90+k*7,hy-4,90+k*10,hy-20,2,2.6]],{r});eye(90+k*10,hy-21,6,ec,-k*.3)}
  else{eye(90-hw*.5,hy-2,7,ec,.35);eye(90+hw*.5,hy-2,7,ec,-.35)}return{hy,y}}
// Slimes, toads, slugs, jellies, mushrooms
function blob(o={}){const {r=R(120,.5),b=48,h=44,t='slime',ec=[255,240,170],kind}=o,y=GY-h+4
  if(kind==='jelly'){const Y=92;for(let i=0;i<9;i++){const x=54+i*9;L(tube([[x,Y+10],[x+Math.sin(i)*12,Y+44],[x-Math.sin(i*2)*12,Y+76],[x+Math.cos(i)*14,Y+100+hash(i,1)*12]],4,1,18),{r:i%2?r:o.r2||r,t:'slime',a:.8,e:.5})}L([[90,Y,b,h*.9,4],[90,Y+14,b*.9,12,4]],{r,t:'slime',a:.88});for(let i=0;i<9;i++)dot(52+i*9.5,Y+20,2,r[6]);eye(76,Y+3,8,ec,.2);eye(104,Y+3,8,ec,-.2);halo(90,Y-8,22,ec,.25);return}
  if(kind==='toad'){both([[52,GY-18,22,20],[40,GY-3,30,GY-1,6,4]],{r,t:'skin'});L([[90,y,b,h,4],[90,y+h*.45,b*1.08,h*.6,4]],{r,t:'skin'});if(o.wart)for(let i=0;i<24;i++)L([[90+(hash(i,1)-.5)*b*1.7,y-h*.6+hash(i,2)*h*1.2,2+hash(i,3)*3,2+hash(i,3)*3,16]],{r:o.wart,line:0,e:0});both([[62,y-h*.72,14,13,8]],{r,t:'skin'});L([[90,y+h*.5,b*.74,h*.42,18]],{r:o.r2||R(50,.35,.2,.85),line:0});for(let i=-34;i<=34;i++)for(let q=0;q<2;q++)put(90+i,y+3-Math.cos(i/22)*7+q+Math.abs(i)*.14,INK[0]);both([[64,GY-22,54,GY-4,8,6,12]],{r});for(const k of [-1,1])for(let q=0;q<3;q++)L([[90+k*36,GY-4,90+k*(28+q*9),GY+3,3,2,12]],{r,e:0});eye(62,y-h*.75,11,ec,.1,5);eye(118,y-h*.75,11,ec,-.1,5);if(o.lamp){L(tube([[90,y-h+4],[94,y-h-24],[74,y-h-34]],2.4,1.6,10),{r});halo(72,y-h-32,26,ec,.7);dot(72,y-h-32,5,ec);dot(71,y-h-33,2,WHITE)}return}
  if(kind==='slug'){L([...tube([[164,GY-2],[130,GY-16],[88,GY-20],[60,GY-42],[52,GY-76]],8,19,16)],{r,t:'slime',a:.96});L(tube([[166,GY],[120,GY-2],[70,GY-3],[48,GY-22]],3,6,12),{r:o.r2||dim(r,.7),line:0});both([[44,GY-88,36,GY-110,3.4,3]],{r},52);const Y=GY-112;eye(35,Y,8,ec,.2,4);eye(69,Y,8,ec,-.2,4);if(o.mouth){L([[50,GY-70,11,11,20]],{r:R(355,.6,.06,.5)});for(let i=0;i<9;i++){const a=i*.7;L([[50+Math.cos(a)*10,GY-70+Math.sin(a)*10,50+Math.cos(a)*4,GY-70+Math.sin(a)*4,2.2,.4]],{r:BONE,e:0})}}else for(let i=-7;i<7;i++)put(50+i,GY-68+Math.cos(i/4)*-2,INK[0]);if(o.sp)for(let i=0;i<12;i++)L([[70+i*7,GY-44+i*1.6+(i%3)*5,3.4,3,20]],{r:o.sp,line:0});return}
  if(kind==='shroom'){L([[90,GY-6,90,GY-62,o.st||21,16]],{r:o.sr||BONE,t:'skin'});if(o.gill!==0)L([[90,GY-70,b*.94,12,4]],{r:dim(o.sr||BONE,.7),t:'cloth'});L([{p:[[90-b*1.1,GY-68],[90-b*.8,GY-100],[90-b*.2,GY-70-h*1.25],[90+b*.3,GY-70-h*1.2],[90+b*.85,GY-98],[90+b*1.1,GY-68],[90,GY-76]],d:24}],{r,t:'skin',e:2});for(let i=0;i<11;i++)L([[90+(hash(i,1)-.5)*b*1.6,GY-78-hash(i,2)*h*.8,3+hash(i,3)*5,2+hash(i,3)*4,30]],{r:o.sp||BONE,line:0});eye(80,GY-46,8,ec,.35);eye(100,GY-46,8,ec,-.35);for(let i=-8;i<8;i++)put(90+i,GY-32-Math.cos(i/5)*3,INK[0]);both([[72,GY-34,50,GY-20,4,3]],{r:o.sr||BONE});return}
  L([[90,y,b,h,4],[90,y+h*.55,b*1.18,h*.52,4],...(o.top?[[90,y-h*.6,90+6,y-h*1.35,b*.5,4,2]]:[])],{r,t,a:o.a||.94,e:1.6})
  if(o.inside)o.inside(y);for(let i=0;i<9;i++){const x=60+hash(i,1)*60,Y=y-h*.3+hash(i,2)*h,q=1+hash(i,3)*2|0;dot(x,Y,q,r[6])}
  eye(73,y-2,11,ec,.2,6);eye(107,y-2,11,ec,-.2,6);if(o.mouth!==0)for(let i=-13;i<=13;i++)for(let q=0;q<3+5*(1-(i/13)**2);q++)put(90+i,y+14+q,q<1?r[0]:INK[0])}
// Wisps, wraiths, ghosts, djinn
function spirit(o={}){const {r=R(200,.4,.2,.95),t='ghost',ec=[255,255,220],y=78,b=30,arms='claw'}=o
  if(o.wisp){halo(90,112,70,r[5],.35);L([[90,120,30,30],[90,104,82,58,24,3],[96,96,108,66,14,2],[80,100,64,76,12,2]],{r,t:'flame',s:2,e:3});eye(79,120,9,ec,.25,5);eye(101,120,9,ec,-.25,5);for(let i=0;i<6;i++){const a=i*1.05,x=90+Math.cos(a)*58,Y=118+Math.sin(a)*42;halo(x,Y,8,r[5],.5);dot(x,Y,2,r[6])}return}
  const f=o.fade||150
  if(o.wings)for(const k of [-1,1])fan(90+k*12,y+36,k,o.wings)
  if(o.hair)L([[90,y,20,24],[78,y+4,52,y+60,14,3],[102,y+4,130,y+56,14,3],[90,y+8,96,y+76,16,4]],{r:o.hair,t:t==='flame'?'flame':'ghost',fade:170,s:2,e:3})
  L([{p:[[90-b*.4,y+12],[90-b*1.05,y+30],[90-b*1.1,y+80],[90-b*1.5,y+134],[90-b*.5,y+116],[90,y+142],[90+b*.6,y+118],[90+b*1.4,y+136],[90+b*1.1,y+80],[90+b*1.05,y+30],[90+b*.4,y+12]],d:16}],{r,t,fade:f,s:2,e:3})
  if(o.torso)L([[90,y+34,b*.95,18,8],[90,y+56,b*.62,18,8]],{r:o.torso,t:o.tt||'skin',s:1,g:o.g})
  const ar=o.torso||r,at=o.torso?(o.tt||'skin'):t
  if(arms)for(const k of [-1,1]){const up=arms==='up'||(arms==='one'&&k>0),hx=90+k*(up?56:46),hy=up?y-14:y+66;L(limb(90+k*b*.9,y+30,hx,hy,34,34,up?-k:k,9,7,5),{r:ar,t:at,fade:220,s:o.torso?1:2});for(let q=-1;q<3;q++)L([[hx,hy,hx+k*(3+q*5),hy+(up?-13:15)+q*1.5,3,.8]],{r:o.torso?ar:BONE,t:'skin',e:.3})}
  if(o.hood)L([[90,y+2,20,23,6],[90,y-14,96,y-32,14,3,4]],{r:o.hood,t:'cloth'}),L([[90,y+6,12,15,22]],{r:INK,line:0})
  else L([[90,y,15,18,8]],{r:o.skull?BONE:ar,t:o.torso?at:'skin',s:1})
  if(o.skull){dot(84,y-1,4,INK[0]);dot(96,y-1,4,INK[0]);dot(90,y+6,1,INK[0]);teeth(83,97,y+11,4,5);}
  if(o.mouth)L([[90,y+11,5,o.mouth,24]],{r:INK,line:0})
  if(o.horns)both([[80,y-10,68,y-34,4.5,.6]],{r:o.hr||BONE});if(o.crown)crown(90,y-15,14,o.crown===1?GOLD:o.crown)
  if(o.fire)L([[90,y-12,14,10],[82,y-14,74,y-40,8,1],[92,y-14,94,y-50,9,1],[98,y-12,110,y-36,8,1]],{r:FIRE,t:'flame',s:2,e:3})
  eye(84,y-1,7,ec,.3);eye(96,y-1,7,ec,-.3);return{y}}
// Golems, ogres, trolls, giants
function brute(o={}){const {r=R(260,.12),t='rock',b=1,y=70,ec=[255,214,90],arms='down',sz=11,hd=19,belly=0,lt=t}=o,B=38*b,sy=y+34,hipY=y+96
  const lr=o.lr||dim(r,.85);if(o.back)o.back(y)
  both([[72,hipY-4,66,hipY+22,16*b**.5,13],[66,hipY+20,64,GY-8,13,13],[62,GY-4,18,9,4]],{r:lr,t:lt,sz})
  L([[90,sy+6,B,24,4],[90,sy+34,B*.82+belly,30+belly*.4,4],[90,hipY-6,B*.7+belly*.7,16,4]],{r,t,g:o.g,gr:o.gr,sz})
  if(o.gut)L([[90,sy+42,B*.5+belly*.6,24,24]],{r:o.gut,t:t==='fur'?'fur':'skin',line:0})
  if(o.cloth)L([{p:[[60,hipY-14],[120,hipY-14],[116,hipY+24],[104,hipY+16],[92,hipY+30],[78,hipY+18],[64,hipY+26]],d:7,z:26}],{r:o.cloth,t:'cloth'})
  const hy=y+(o.sink??6)
  if(o.ears)both([{p:[[74,hy-2],[46,hy-14],[72,hy+10]],d:5}],{r,t:t==='rock'?'skin':t})
  if(o.hair)L([[90,hy-2,hd*1.35,hd*1.3],[72,hy,64,sy+20,12,4],[108,hy,116,sy+20,12,4]],{r:o.hair,t:o.ht||'fur'})
  L([[90,hy,hd,hd*1.05,16],[90,hy+hd*.7,hd*.86,hd*.55,18],[76,hy-5,88,hy-1,4,4.5,24],[104,hy-5,92,hy-1,4,4.5,24]],{r:o.hr||r,t:o.htx||t,sz:8,g:o.hg})
  if(o.horns)both(tube([[78,hy-hd*.8],[62,hy-hd*1.1],[58,hy-hd*1.1-o.horns]],5,.8,10),{r:o.hc||BONE})
  if(o.beard)L([[90,hy+hd*.8,hd*.8,8,34],[90,hy+hd,90,hy+hd+o.beard,hd*.7,3,34]],{r:o.br||BONE,t:o.bt||'fur'})
  else if(o.maw!==0){for(let i=-11;i<=11;i++)for(let q=0;q<(o.maw||5);q++)put(90+i,hy+hd*.62+q-Math.abs(i)*.12,o.mc?o.mc[Math.min(6,2+q)]:INK[0]);teeth(80,100,hy+hd*.62,3,5);if(o.tusk){horn([[81,hy+hd*.9],[79,hy+hd*.35]],2.6);horn([[99,hy+hd*.9],[101,hy+hd*.35]],2.6)}}
  eye(82,hy+2,8,ec,.35);eye(98,hy+2,8,ec,-.35);if(o.crown)crown(90,hy-hd*.85,hd*.95,o.crown===1?GOLD:o.crown)
  if(o.over)o.over(y,hy)
  const A=(k,up)=>{const x0=90+k*B*.94,hx=90+k*(B+(up?14:20)),hY=up?y-22:hipY+24;if(o.prop&&k===(o.pk||-1))o.prop(hx,hY)
    L([[x0,sy,19*b,18,8],...limb(x0,sy+2,hx,hY,40,42,up?-k:k,16*b**.5,13,14,10)],{r,t,sz,g:o.ag});L([[hx,hY,15,14,14]],{r,t:t==='rock'?t:'skin',sz:8,g:o.ag});for(let q=-1;q<2;q++)line(hx+q*6-1,hY-10,hx+q*6-1,hY-1,r[0])}
  A(-1,arms==='both'||arms==='left');A(1,arms==='both'||arms==='right');return{y,sy,hy,hipY}}
module.exports={...E,flip,both,spikes,horn,antler,quad,fan,bird,bat,wyrm,head,crown,bug,blob,spirit,brute}
