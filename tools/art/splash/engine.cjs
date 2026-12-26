// Shared drawing engine for the splash art: settings, materials, light, and layered bodies.
const path=require('node:path'),os=require('node:os')
const P=require(process.env.CODIXEL_CORE||path.join(os.homedir(),'.claude/skills/codixel/core/pixel.js'))
const W=180,H=240,GY=206
let sd=1,rs=1,C,sub,acc=[240,120,50],glow=[255,190,90]
const seed=s=>{let n=7;for(const c of s)n=(n*31+c.charCodeAt(0))%99991;sd=n;rs=n}
const rnd=()=>{rs=(rs*16807+11)%2147483647;return rs/2147483647}
const cl=(v,a=0,z=1)=>v<a?a:v>z?z:v,sm=(a,z,v)=>{v=cl((v-a)/(z-a));return v*v*(3-2*v)}
const hash=(x,y,s=0)=>{const n=Math.sin(x*127.1+y*311.7+(s+sd%977)*74.7)*43758.5453;return n-Math.floor(n)}
const vn=(x,y,s=0)=>{const i=Math.floor(x),j=Math.floor(y),u=sm(0,1,x-i),v=sm(0,1,y-j),a=hash(i,j,s),c=hash(i+1,j,s),d=hash(i,j+1,s),e=hash(i+1,j+1,s);return a+(c-a)*u+(d-a)*v+(a-c-d+e)*u*v}
const fbm=(x,y,s=0,o=3)=>{let t=0,a=.5,n=0;for(let i=0;i<o;i++){t+=a*vn(x,y,s+i*9);n+=a;x*=2;y*=2;a*=.5}return t/n}
const rgb=r=>r.map(c=>Array.isArray(c)?c:typeof c==='number'?[c&255,c>>8&255,c>>16&255]:[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)))
const R=(h,s=.4,a=.1,b=.78,sh=26)=>rgb(P.hueRamp(7,{hue:((h%360)+360)%360,sat:s,light:[a,b],shift:sh}))
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),dim=(r,k)=>r.map(c=>mix([10,7,18],c,k))
const FIRE=[[96,24,34],[150,34,30],[214,66,28],[246,124,34],[255,190,70],[255,222,120],[255,244,190]]
const GOLD=[[52,28,34],[98,52,34],[150,86,34],[200,128,42],[238,178,62],[252,216,112],[255,246,196]]
const STEEL=[[22,22,38],[42,46,68],[70,80,106],[108,122,148],[152,168,188],[198,212,222],[242,248,250]]
const BONE=[[44,32,38],[82,62,60],[126,102,86],[172,148,116],[210,190,150],[234,222,188],[252,248,228]]
const INK=Array(7).fill([12,8,20]),WOOD=R(26,.38,.1,.6),WHITE=[255,252,232]
const put=(x,y,c,a=1)=>{x|=0;y|=0;if(x<0||y<0||x>=W||y>=H)return;const i=(y*W+x)*3;for(let k=0;k<3;k++)C[i+k]+=(c[k]-C[i+k])*a}
const pick=(r,v,x,y,s=.14)=>r[P.band(cl(v,0,.999),r.length,x|0,y|0,s)]
const start=()=>{C=new Float32Array(W*H*3);sub=new Uint8Array(W*H)}
const mark=(x,y,v=1)=>{x|=0;y|=0;if(x>=0&&y>=0&&x<W&&y<H)sub[y*W+x]=v}
// One soft body. Prims: ellipse [x,y,rx,ry,z], tube [x1,y1,x2,y2,r1,r2,z], polygon {p:[[x,y]..],d,z}
function L(ps,o={}){
  const {r=STEEL,t='skin',k=3,e=t==='fur'?2.6:t==='rock'?2.6:t==='leaf'?4:.8,a=1,g,sz=11,s:mk=1,line=1,lum=0,ref=1}=o
  let x0=W,y0=H,x1=0,y1=0;const ext=(x,y,m)=>{x0=Math.min(x0,x-m);x1=Math.max(x1,x+m);y0=Math.min(y0,y-m);y1=Math.max(y1,y+m)}
  ps=ps.map(q=>q.p?q:q.length<6?{x:q[0],y:q[1],rx:q[2],ry:q[3],z:q[4]||0}:{ax:q[0],ay:q[1],bx:q[2],by:q[3],ra:q[4],rb:q[5],z:q[6]||0})
  for(const q of ps){if(q.p)q.p.forEach(p=>ext(p[0],p[1],3));else if(q.rx)ext(q.x,q.y,Math.max(q.rx,q.ry)+4);else{ext(q.ax,q.ay,q.ra+4);ext(q.bx,q.by,q.rb+4)}}
  x0=Math.max(-2,x0|0);y0=Math.max(-2,y0|0);x1=Math.min(W+1,x1|0);y1=Math.min(H+1,y1|0)
  const w=x1-x0+1,h=y1-y0+1;if(w<2||h<2)return
  const Z=new Float32Array(w*h).fill(-1e9)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=x0+i,Y=y0+j
    let x=X,y=Y;if(e){x+=(fbm(X/5,Y/5,40,2)-.5)*e*2;y+=(fbm(X/5,Y/5,50,2)-.5)*e*2;if(t==='fur')y+=(vn(X/1.4,Y/9,33)-.5)*4}
    let acc=0,any=0
    for(const q of ps){let z
      if(q.p){let ins=false,d=1e9;for(let m=0,n=q.p.length-1;m<q.p.length;n=m++){const [ax,ay]=q.p[m],[bx,by]=q.p[n];if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)ins=!ins;const vx=bx-ax,vy=by-ay,u=cl(((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy||1));d=Math.min(d,Math.hypot(x-ax-vx*u,y-ay-vy*u))}
        if(!ins)continue;const D=q.d||6,u=1-Math.min(1,d/D);z=(q.z||0)+D*Math.sqrt(1-u*u)}
      else{let d,rr;if(q.rx){d=Math.hypot((x-q.x)/q.rx,(y-q.y)/q.ry);rr=Math.min(q.rx,q.ry)}else{const vx=q.bx-q.ax,vy=q.by-q.ay,u=cl(((x-q.ax)*vx+(y-q.ay)*vy)/(vx*vx+vy*vy||1));rr=q.ra+(q.rb-q.ra)*u;d=Math.hypot(x-q.ax-vx*u,y-q.ay-vy*u)/Math.max(.1,rr)}
        if(d>=1)continue;z=q.z+rr*Math.sqrt(1-d*d)}
      any=1;acc+=Math.exp(z/k)}
    if(any)Z[j*w+i]=k*Math.log(acc)}
  const zz=(i,j,d)=>i<0||j<0||i>=w||j>=h||Z[j*w+i]<-1e8?d:Z[j*w+i]
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const z=Z[j*w+i];if(z<-1e8)continue
    const x=x0+i,y=y0+j;if(x<0||y<0||x>=W||y>=H)continue
    let nx=-(zz(i+1,j,z-4)-zz(i-1,j,z-4))*.42,ny=-(zz(i,j+1,z-4)-zz(i,j-1,z-4))*.42,add=0,mul=1,al=a,crack=0
    if(t==='rock'||t==='ice'||t==='gem'){const S=sz,qx=x+(fbm(x/9,y/9,60)-.5)*8,qy=y+(fbm(x/9,y/9,70)-.5)*8,ci=Math.floor(qx/S),cj=Math.floor(qy/S);let f1=1e9,f2=1e9,u0=0,v0=0
      for(let p=-1;p<2;p++)for(let q=-1;q<2;q++){const u=ci+p,v=cj+q,d=Math.hypot(qx-(u+.15+.7*hash(u,v,1))*S,qy-(v+.15+.7*hash(u,v,2))*S);if(d<f1){f2=f1;f1=d;u0=u;v0=v}else if(d<f2)f2=d}
      const m=t==='rock'?1.1:1.9;nx+=(hash(u0,v0,5)-.5)*m;ny+=(hash(u0,v0,6)-.5)*m;crack=f2-f1;if(crack<1.2)mul=t==='rock'?.6:1.35;if(t!=='rock')add=.12}
    else if(t==='hide')add=(vn(x/1.6,y/5,31)-.5)*.16+(fbm(x/13,y/13,32)-.5)*.2
    else if(t==='fur')add=(vn(x/1.5,y/5.5,31)-.5)*.42+(fbm(x/14,y/14,32)-.5)*.25
    else if(t==='scale'||t==='feather'){const a1=t==='scale'?5:8,b1=t==='scale'?4:7,v=y/b1,row=Math.floor(v),u=x/a1+(row&1)*.5,fx=u-Math.floor(u)-.5,fy=v-row;const d=fy+fx*fx*2.2;add=d>.92?-.24:d<.3?.09:0;if(t==='feather')add+=(vn(x/1.3,y/7,35)-.5)*.16}
    else if(t==='cloth'){nx+=(fbm(x/5,y/46,36)-.5)*2.6;add=(fbm(x/20,y/20,37)-.5)*.12}
    else if(t==='wood'){nx+=(fbm(x/3,y/22,38)-.5)*2.4;if(vn(x/2.1,y/20,39)>.8)mul=.62}
    else if(t==='leaf'){const u=Math.floor(x/3+vn(x/6,y/6,3)*2),v=Math.floor(y/3+vn(x/6,y/6,4)*2);add=(hash(u,v,8)-.5)*.5}
    else if(t==='bark'){nx+=(fbm(x/4,y/16,38)-.5)*3;if(vn(x/2.6,y/13,39)>.74)mul=.55}
    const l=Math.hypot(nx,ny,1);let v=cl((-nx*.55-ny*.6+.46)/l)*.84+.07
    if(t==='metal')v=v<.4?v*.7:v>.74?v*1.22:v*.95
    if(t==='chitin')v=v>.72?.98:v*.88
    if(t==='slime'){v=.3+.34*(1-1/l)+cl((-nx*.4-ny*.6)/l)*.42+(fbm(x/8,y/8,9)-.5)*.16;if(cl((-nx*.62-ny*.7+.36)/l)>.965)v=1}
    if(t==='flame'){v=.95-(1-1/l)*.95+(fbm(x/6,y/9,12)-.5)*.75;}
    if(t==='ghost'){v=.35+cl((-nx*.4-ny*.3+.3)/l)*.6+(fbm(x/7,y/16,13)-.5)*.55;al=a*cl(1.15-sm(o.fade??150,(o.fade??150)+62,y+(fbm(x/7,y/9,14)-.5)*40)*1.2);if(al<.12)continue;al=al<.4?.35:al<.75?.65:al}
    v=(v+add)*mul+lum;if(t!=='flame'&&t!=='ghost')v*=1-.32*sm(GY-60,GY+8,y)
    const edge=line&&(zz(i-1,j,null)===null||zz(i+1,j,null)===null||zz(i,j-1,null)===null||zz(i,j+1,null)===null)
    let c=pick(r,v,x,y)
    if(edge&&t!=='flame'&&t!=='ghost'&&t!=='slime')c=zz(i-1,j,null)===null||zz(i,j-1,null)===null?r[Math.min(r.length-1,3+(y<GY-50?1:0))]:mix(r[0],[8,5,14],.45)
    if(g&&crack<1.1+2.2*g(x,y)&&g(x,y)>.08){const q=cl(g(x,y)*1.2+(1.5-crack)*.2);c=(o.gr||FIRE)[Math.min(6,1+Math.floor(q*5))]}
    put(x,y,c,al);if(mk)mark(x,y,t==='ghost'||t==='flame'?2:1)}
}
const halo=(x,y,r,c,a=.5)=>{for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const d=Math.hypot(i,j)/r;if(d<1){const q=1-d;put(x+i,y+j,c,a*(q>.66?1:q>.33?.55:((i+j)&1)?.32:.14))}}}
// An angry glowing eye: w wide, tilted by s
const eye=(x,y,w=6,c=[255,214,90],s=.3,h=2.6)=>{halo(x,y,w*1.5|0,c,.32);for(let i=-w/2;i<w/2;i++)for(let j=-3;j<4;j++){const v=j-i*s;if(Math.abs(v)<h/2+.3-Math.abs(i)/w){put(x+i,y+j,Math.abs(i)<w*.24&&Math.abs(v)<h/2?WHITE:c);mark(x+i,y+j)}}}
const dot=(x,y,r,c)=>{for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(i*i+j*j<=r*r+.4){put(x+i,y+j,c);mark(x+i,y+j)}}
const line=(ax,ay,bx,by,c,m=1)=>{const n=Math.max(Math.abs(bx-ax),Math.abs(by-ay))|0;for(let i=0;i<=n;i++){const x=Math.round(ax+(bx-ax)*i/(n||1)),y=Math.round(ay+(by-ay)*i/(n||1));put(x,y,c);if(m)mark(x,y)}}
const box=(x,y,w,h,c,m=0)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++){put(x+i,y+j,c);if(m)mark(x+i,y+j)}}
const teeth=(x0,x1,y,h,n,c=BONE[5],up=0)=>{const w=(x1-x0)/n;for(let i=0;i<n;i++)for(let j=0;j<h;j++){const q=w/2*(1-j/h);for(let u=-q;u<q;u++){put(x0+w*(i+.5)+u,y+(up?-j:j),j<h-1?c:BONE[3]);mark(x0+w*(i+.5)+u,y+(up?-j:j))}}}
const spline=(pts,n=40)=>{const o=[];const g=i=>pts[cl(i,0,pts.length-1)];for(let i=0;i<=n;i++){const u=i/n*(pts.length-1),k=Math.min(pts.length-2,u|0),t=u-k,a=g(k-1),b=g(k),c=g(k+1),d=g(k+2);o.push([0,1].map(m=>.5*(2*b[m]+(c[m]-a[m])*t+(2*a[m]-5*b[m]+4*c[m]-d[m])*t*t+(3*b[m]-a[m]-3*c[m]+d[m])*t*t*t)))}return o}
const tube=(pts,ra,rb,n=26,z=0)=>{const s=spline(pts,n);return s.slice(1).map((p,i)=>[s[i][0],s[i][1],p[0],p[1],ra+(rb-ra)*i/n,ra+(rb-ra)*(i+1)/n,z])}
const limb=(ax,ay,bx,by,l1,l2,dir,r1,r2,r3,z=0)=>{let d=Math.hypot(bx-ax,by-ay)||1;d=Math.min(d,l1+l2-.5);const q=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-q*q)),ux=(bx-ax)/d,uy=(by-ay)/d,ex=ax+ux*q-uy*h*dir,ey=ay+uy*q+ux*h*dir;return[[ax,ay,ex,ey,r1,r2,z],[ex,ey,bx,by,r2,r3,z]]}
// ---- settings
const skyR=(h,s=.45,top=.05,low=.42)=>rgb(P.hueRamp(7,{hue:((h%360)+360)%360,sat:s,light:[top,low],shift:34}))
function bg(o){const r=o.sky||skyR(o.h??260,o.s,o.top,o.low),gx=o.gx??90,gy=o.gy??170
  acc=o.acc||r[6];glow=o.glow||acc
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)put(x,y,pick(r,.94-Math.hypot((x-gx)/1.25,y-gy)/(o.sp||175)+(fbm(x/40,y/13,3)-.5)*.2,x,y))
  if(o.stars)for(let i=0;i<o.stars;i++)put(rnd()*W,rnd()*150,r[rnd()>.7?6:4])
  if(o.disc){const [x0,y0,q,c]=o.disc;for(let y=-q;y<=q;y++)for(let x=-q;x<=q;x++){const d=Math.hypot(x,y);if(d<q)put(x0+x,y0+y,mix(c,r[5],d>q-2?.35:fbm(x/9,y/9,5)>.62?.2:0))}}
  for(const m of [].concat(o.mid||[]))MID[m](r,o)
  GND[o.ground||'earth'](r,o)}
const fill=(f,c,top)=>{for(let x=0;x<W;x++){const t=f(x)|0;for(let y=Math.max(0,t);y<H;y++)put(x,y,y<t+1&&top?top:c)}}
const post=(x,w,y0,y1,c,c2)=>{for(let y=y0;y<y1;y++)for(let i=0;i<w;i++)put(x+i,y,i<1&&c2?c2:c)}
const MID={
 peaks:r=>{fill(x=>150-Math.abs(((x+22)%62)-31)*1.5-fbm(x/7,1,5)*14,r[3],r[5]);fill(x=>172-Math.abs(((x+50)%46)-23)*1.1-fbm(x/6,2,5)*10,r[2],r[4])},
 hills:r=>{fill(x=>158-Math.sin(x/24+sd)*12-fbm(x/9,1,5)*8,r[3],r[4]);fill(x=>178-Math.sin(x/17+sd*2)*8,r[2])},
 trunks:r=>{for(let k=0;k<2;k++)for(let i=0;i<9;i++){const x=rnd()*W,w=(k?7:4)+rnd()*5,b=rnd()*8-4;for(let y=0;y<H;y++){const f=w+Math.max(0,y-180)*.16;for(let u=0;u<f;u++)put(x-f/2+u+b*Math.sin(y/50),y,u<1?r[4-k]:r[3-k])}}
   for(let y=0;y<46;y++)for(let x=0;x<W;x++)if(y<16+fbm(x/9,1,7)*34+(hash(x/3|0,y/3|0)-.5)*8)put(x,y,hash(x/3|0,y/3|0,2)>.8?r[2]:r[1])},
 pines:r=>{for(let k=0;k<2;k++)for(let i=0;i<13;i++){const x=i*15+rnd()*9-6,h=54+rnd()*40-k*12,b=188;for(let y=0;y<h;y++){const w=y/h*13*(.65+.35*((y%9)/9));for(let u=-w;u<w;u++)put(x+u,b-h+y,u<-w+1.4?r[4-k]:r[3-k])}}},
 dead:r=>{for(let i=0;i<7;i++){const x=rnd()*W,b=190;const br=(x,y,a,l,w)=>{if(l<5)return;const X=x+Math.cos(a)*l,Y=y+Math.sin(a)*l;for(let q=0;q<w;q++)line(x+q,y,X+q,Y,r[i%2?2:3],0);br(X,Y,a-.35-rnd()*.3,l*.72,w-1<1?1:w-1);br(X,Y,a+.35+rnd()*.3,l*.7,w-1<1?1:w-1)};br(x,b,-1.57+rnd()*.2-.1,30+rnd()*18,4)}},
 dunes:r=>{fill(x=>150+Math.sin(x/30+sd)*14,r[4],r[6]);fill(x=>168+Math.sin(x/22+sd*3)*10+x*.05,r[3],r[5])},
 ruins:r=>{for(let i=0;i<8;i++){const x=i*24+rnd()*8-4,h=50+rnd()*70;post(x,10,190-h,200,r[3],r[5]);post(x-2,14,190-h,194-h,r[4]);if(rnd()>.5)post(x,34,184-h,190-h,r[3],r[4])}},
 columns:r=>{for(let i=0;i<5;i++){const x=i*42-8;post(x,16,0,204,r[2],r[4]);for(let y=0;y<200;y++){put(x+5,y,r[1]);put(x+10,y,r[1])}post(x-3,22,196,206,r[3])}},
 arches:r=>{for(let i=0;i<3;i++){const x=i*62-2;for(let y=20;y<200;y++)for(let u=0;u<56;u++){const d=Math.hypot(u-28,Math.min(0,y-62)*.8);if(d>=22)put(x+u,y,d<24?r[5]:r[2])}post(x+56,6,0,200,r[1])}post(0,W,0,22,r[1])},
 shelves:r=>{for(let j=0;j<8;j++){const y=6+j*25;for(let x=0;x<W;x+=3+hash(x,j)*3|0){const h=12+hash(x,j,3)*8,c=r[1+(hash(x,j,4)*4|0)];if(hash(x,j,9)>.12)post(x,3,y+20-h|0,y+20,c)}post(0,W,y+20,y+23,r[1],r[4])}for(let i=0;i<4;i++)post(i*58,4,0,200,r[1],r[3])},
 chimneys:r=>{for(let i=0;i<7;i++){const x=i*28+rnd()*10-5,h=70+rnd()*70;post(x,11,190-h,200,r[2],r[4]);post(x-1,13,190-h,193-h,r[3]);for(let q=0;q<26;q++){const Y=188-h-q*2;halo(x+5+Math.sin(q/4)*4+q*.5,Y,5+q/4|0,r[4],.25)}}post(0,W,172,204,r[1],r[3]);for(let x=4;x<W;x+=9)if(hash(x,1)>.4)box(x,178,3,4,glow)},
 pipes:r=>{for(let i=0;i<6;i++){post(i*32+rnd()*12,7,0,204,r[2],r[4]);post(0,W,18+i*30,22+i*30,r[1+i%2],r[3])}for(let i=0;i<5;i++){const x=rnd()*W,y=rnd()*130,q=12+rnd()*12|0;for(let a=0;a<6.28;a+=.03)for(let u=q-3;u<q+(a*q/3.14%2<1?3:0);u++)put(x+Math.cos(a)*u,y+Math.sin(a)*u,r[3])}},
 cave:r=>{fill(x=>70+fbm(x/20,3,5)*60,r[2]);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=16+fbm(x/16,2,6)*34+Math.max(0,1-Math.abs((x%26)-13)/7)*40*hash(x/26|0,4);const s=(12+fbm(y/15,5,7)*26)*(1-.2*Math.sin(y/60));if(y<t||x<s||x>W-s)put(x,y,y>t-2&&y<t||Math.abs(x-s)<1?r[3]:r[1])}},
 roots:r=>{for(let i=0;i<16;i++){const x=rnd()*W,l=30+rnd()*90;for(let y=0;y<l;y++){const w=Math.max(1,3.5*(1-y/l));for(let u=0;u<w;u++)put(x+Math.sin(y/11+i)*5+u,y,r[u<1?4:2])}}},
 orchard:r=>{for(let i=0;i<5;i++){const x=i*42+rnd()*14-6,h=60+rnd()*50;line(x,0,x,h-20,r[4],0);for(let j=-24;j<24;j++)for(let k=-16;k<16;k++)if(Math.hypot(j/24,k/15)+(hash(j/3|0,k/3|0,i)-.5)*.6<.9)put(x+j,h+k,hash(j/3|0,k/3|0,i+5)>.7?r[4]:r[3]);for(let q=0;q<5;q++)dot0(x+rnd()*36-18,h+rnd()*20-4,2,glow)}},
 masts:r=>{for(let i=0;i<4;i++){const x=14+i*50+rnd()*10,h=80+rnd()*50;post(x,3,190-h,196,r[2],r[4]);for(let j=0;j<3;j++){const y=196-h+j*26,w=18-j*-4;line(x-w,y,x+w,y,r[2],0);for(let k=0;k<20;k++)for(let u=-w+2;u<w-2;u++)if(hash(u/6|0,j,i)>.25&&k<17+Math.sin(u/5)*3)put(x+1+u,y+k,r[3])}for(let u=-24;u<26;u++)for(let k=0;k<10-Math.abs(u)/6;k++)put(x+u,190+k,r[1])}},
 waves:r=>{for(let k=0;k<4;k++)fill(x=>138+k*16+Math.sin(x/(13-k)+sd+k*2)*(4+k)+Math.abs(Math.sin(x/9+k))*3,r[4-k],r[6])},
 deep:r=>{for(let x=0;x<W;x++)for(let y=0;y<150;y++){const u=x+y*.4;if(vn(u/11,1,3)>.62)put(x,y,r[6],.12*(1-y/150)*(((x+y)&1)?1.4:.8))}for(let i=0;i<12;i++){const x=rnd()*W,h=30+rnd()*80;for(let y=0;y<h;y++){const X=x+Math.sin(y/13+i)*6;for(let u=-2-(y%9<4?2:0);u<2;u++)put(X+u,204-y,r[u<-1?3:2])}}},
 reeds:r=>{for(let i=0;i<46;i++){const x=rnd()*W,h=34+rnd()*66,l=rnd()*14-7;for(let y=0;y<h;y++)put(x+l*(y/h)**2,200-y,r[i%3+1]);if(i%3===0)post(x+l-1,3,200-h-7,200-h+2,r[1])}},
 graves:r=>{for(let i=0;i<8;i++){const x=i*24+rnd()*10-6,h=16+rnd()*18,w=12;for(let y=0;y<h;y++)for(let u=0;u<w;u++)if(y>4||Math.hypot(u-6,5-y)<6.5)put(x+u,198-h+y,u<1?r[4]:r[2])}},
 roofs:r=>{for(let i=0;i<7;i++){const x=i*28-6,w=24,h=36+rnd()*36;post(x,w,196-h,204,r[1],r[3]);for(let q=0;q<14;q++)line(x-2+q,196-h-q,x+w+2-q,196-h-q,q?r[1]:r[3],0);for(let a=0;a<3;a++)for(let b=0;b<2;b++)if(hash(i,a,b)>.4)box(x+5+b*10,204-h+a*13,3,5,glow)}},
 room:r=>{post(0,W,0,204,r[2]);for(let x=0;x<W;x+=18)post(x,1,0,204,r[1]);post(0,W,150,152,r[4]);const a=112,b=36;box(a-2,b-2,46,64,r[4]);for(let y=0;y<60;y++)for(let x=0;x<42;x++)put(a+x,b+y,mix(glow,r[6],y/80));post(a+20,2,b,b+60,r[3]);post(a,42,b+28,b+30,r[3]);box(18,44,34,3,r[4]);for(let i=0;i<7;i++)post(20+i*4,3,32+hash(i,3)*5|0,44,r[3+(i%3)])},
 clocks:r=>{for(let i=0;i<9;i++){const x=rnd()*W,y=rnd()*140,q=9+rnd()*17|0;for(let v=-q;v<=q;v++)for(let u=-q;u<=q;u++){const d=Math.hypot(u,v);if(d<q)put(x+u,y+v,d>q-2?r[5]:r[2])}line(x,y,x+Math.cos(i*2)*q*.7,y+Math.sin(i*2)*q*.7,r[6],0);line(x,y,x+Math.cos(i)*q*.45,y+Math.sin(i)*q*.45,r[6],0)}},
 clouds:r=>{for(let k=0;k<3;k++)for(let x=0;x<W;x++){const t=128+k*24-fbm(x/22,k,20,4)*52;for(let y=t|0;y<H;y++)put(x,y,y<t+3?r[6-k]:y<t+9?r[5-k]:r[4-k])}},
 storm:r=>{for(let y=0;y<90;y++)for(let x=0;x<W;x++){const n=fbm(x/24,y/12,21,4);if(n>.3+y/170)put(x,y,n>.62?r[4]:n>.5?r[3]:r[2])}let x=30+rnd()*110,y=40;for(let i=0;i<22;i++){const X=x+rnd()*16-8,Y=y+7;line(x,y,X,Y,WHITE,0);line(x+1,y,X+1,Y,r[6],0);x=X;y=Y}},
 crystals:r=>{for(let i=0;i<16;i++){const x=rnd()*W,h=30+rnd()*70,w=5+rnd()*8;for(let y=0;y<h;y++){const q=Math.min(w,(y+1)*.8);for(let u=-q;u<q;u++)put(x+u+(y-h)*.1*(i%3-1),200-h+y,u<-q*.3?r[5]:u<q*.4?r[4]:r[2])}}},
 web:r=>{for(let i=0;i<9;i++)line(90,60,90+Math.cos(i*.7)*190,60+Math.sin(i*.7)*190,r[4],0);for(let q=16;q<170;q+=17)for(let i=0;i<9;i++){const a=i*.7,b=a+.7;line(90+Math.cos(a)*q,60+Math.sin(a)*q,90+Math.cos(b)*q,60+Math.sin(b)*q,r[4],0)}},
 none:()=>{}}
const dot0=(x,y,q,c)=>{for(let j=-q;j<=q;j++)for(let i=-q;i<=q;i++)if(i*i+j*j<=q*q+.4)put(x+i,y+j,c)}
const GND={
 earth:(r,o)=>{for(let x=0;x<W;x++){const t=194+fbm(x/14,3,8)*9|0;for(let y=t;y<H;y++)put(x,y,y<t+1?r[5]:pick(r,.34-(y-t)/110+(fbm(x/12,y/3,9)-.5)*.5-Math.abs(x-90)/420,x,y))}},
 water:(r,o)=>{for(let y=196;y<H;y++)for(let x=0;x<W;x++){const n=vn(x/14,y/1.7,10)+vn(x/5,y,11)*.4;put(x,y,pick(r,.3+n*.42-(y-196)/90-Math.abs(x-90)/300,x,y))}},
 floor:(r,o)=>{for(let y=196;y<H;y++)for(let x=0;x<W;x++){const d=(y-188),u=(x-90)/d*8;put(x,y,Math.abs(u*.55-Math.round(u*.55))*d/4.4<.5||[199,206,216,230].includes(y)?r[1]:pick(r,.62-Math.abs(x-90)/230-(y-196)/170,x,y))}},
 snow:(r,o)=>{for(let x=0;x<W;x++){const t=193+Math.sin(x/21+sd)*4+fbm(x/9,1,8)*5|0;for(let y=t;y<H;y++)put(x,y,pick(r,.98-(y-t)/60-Math.abs(x-90)/260+(fbm(x/15,y/5,9)-.5)*.3,x,y))}},
 none:()=>{}}
// ---- finishing: rim light, front silhouettes, particles
function fin(o={}){const s=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&sub[y*W+x]===1
  if(o.rim!==0)for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)if(s(x,y)&&!s(x+1,y)&&s(x-1,y)&&y<GY+6&&vn(x/3,y/6,44)>.28)put(x,y,acc,.85)
  const k=[9,6,15]
  if(o.fg==='grass')for(let i=0;i<150;i++){const x=rnd()*W,h=5+rnd()*15+Math.abs(x-90)/9,l=rnd()*8-4;for(let y=0;y<h;y++)put(x+l*(y/h)**2,H-6-y+rnd(),k);}
  if(o.fg==='rocks')for(let x=0;x<W;x++){const t=H-5-fbm(x/8,7,15)*10-(Math.abs(x-90)/90)**2*18;for(let y=t|0;y<H;y++)put(x,y,k)}
  if(o.fg==='reeds')for(let i=0;i<34;i++){const x=i%2?rnd()*48:W-rnd()*48,h=30+rnd()*62,l=rnd()*16-8;for(let y=0;y<h;y++){put(x+l*(y/h)**2,H-y,k);put(x+1+l*(y/h)**2,H-y,k)}if(i%3<1)post(x+l-1,4,H-h-9|0,H-h+3|0,k)}
  if(o.fg==='roofs')for(let i=0;i<8;i++){if(i===3||i===4)continue;const x=i*23-2,w=17,h=10+rnd()*9|0;post(x,w,H-14-h,H,k);for(let q=0;q<10;q++)line(x-1+q,H-14-h-q,x+w+1-q,H-14-h-q,k,0);for(let q=3;q<w-3;q+=5)if(rnd()>.3)box(x+q,H-10-h,2,3,glow)}
  if(o.fg==='waves')for(let x=0;x<W;x++){const t=H-14+Math.sin(x/9+sd)*4;for(let y=t|0;y<H;y++)put(x,y,y<t+2?mix(k,acc,.5):k)}
  if(o.man){const X=o.man===1?28:o.man;['..11....2','..11....2','.1111...2','11111.112','1.111.1.2','..1111..2','..111...2','.11.1...2','.1..11..2','11...11.2'].forEach((q,y)=>[...q].forEach((c,i)=>{if(c!=='.')put(X+i,217+y,k)}));for(let i=0;i<14;i++)for(let x=X-4-i*2;x<X+12+i*2;x++)put(x,227+i,k)}
  const part=(n,f)=>{for(let i=0;i<n;i++)f(rnd()*W,rnd()*H,i)},c=o.pc||acc
  if(o.p==='ember')part(60,(x,y,i)=>put(x,y,FIRE[2+i%4]))
  if(o.p==='snow')part(130,(x,y,i)=>{put(x,y,WHITE,.9);if(i%5<1)put(x+1,y,WHITE,.8)})
  if(o.p==='spore')part(55,(x,y,i)=>{put(x,y,c);if(i%4<1){put(x+1,y,c);put(x,y+1,c);put(x+1,y+1,c)}})
  if(o.p==='leaf')part(34,(x,y,i)=>{put(x,y,c);put(x+1,y+(i&1),c);if(i%3<1)put(x+2,y,c)})
  if(o.p==='rain')part(110,(x,y)=>{for(let q=0;q<7;q++)put(x-q*.35,y+q,c,.4)})
  if(o.p==='bubble')part(26,(x,y,i)=>{const q=1+i%3;for(let a=0;a<6.3;a+=.4)put(x+Math.cos(a)*q,y+Math.sin(a)*q,c)})
  if(o.p==='page')part(17,(x,y,i)=>{const w=5+i%4;for(let q=0;q<w;q++)for(let j=0;j<4;j++)put(x+q,y+j+(i&1?q*.5:-q*.5),j===1&&q%3?BONE[3]:BONE[5])})
  if(o.p==='star')part(16,(x,y)=>{y*=.7;put(x,y,WHITE);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])put(x+a,y+b,c,.7)})
  if(o.p==='dust')part(90,(x,y,i)=>put(x,y,c,i%2?.5:.8))}
const out=()=>{const b=new P.Buf(W,H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*3;b.pset(x,y,[C[i]|0,C[i+1]|0,C[i+2]|0])}return b}
module.exports={P,W,H,GY,seed,rnd,cl,sm,hash,vn,fbm,R,mix,dim,FIRE,GOLD,STEEL,BONE,INK,WOOD,WHITE,put,start,mark,L,halo,eye,dot,line,box,teeth,spline,tube,limb,skyR,bg,fin,out,pick,setAcc:(a,g)=>{acc=a;glow=g||a}}
