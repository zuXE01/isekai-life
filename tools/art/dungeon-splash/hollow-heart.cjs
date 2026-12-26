const P=require('C:/Users/Aaron/.claude/skills/codixel/core/pixel.js')
const Wd=180,H=240,b=new P.Buf(Wd,H),rnd=P.rng(11)
const cl=(v,a=0,z=1)=>Math.max(a,Math.min(z,v)),sm=(a,z,v)=>{v=cl((v-a)/(z-a));return v*v*(3-2*v)}
const hash=(x,y,s=0)=>{const n=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return n-Math.floor(n)}
const vn=(x,y,s=0)=>{const i=Math.floor(x),j=Math.floor(y),u=sm(0,1,x-i),v=sm(0,1,y-j);const a=hash(i,j,s),c=hash(i+1,j,s),d=hash(i,j+1,s),e=hash(i+1,j+1,s);return a+(c-a)*u+(d-a)*v+(a-c-d+e)*u*v}
const fbm=(x,y,s=0,o=4)=>{let t=0,a=.5,n=0;for(let i=0;i<o;i++){t+=a*vn(x,y,s+i*9);n+=a;x*=2;y*=2;a*=.5}return t/n}
const cave=[[9,14,22],[13,24,32],[17,38,42],[24,56,53],[36,79,64],[58,106,76],[98,143,92]]
const bark=[[19,14,26],[34,24,35],[53,37,44],[76,54,52],[103,76,62],[134,104,76],[168,139,97]]
const moss=[[20,36,32],[31,56,38],[50,80,42],[79,108,48],[118,140,62]]
const glow=[[22,82,66],[42,136,90],[96,192,112],[172,232,142],[238,252,204]]
const ink=[8,10,18],ink2=[24,40,46]
const put=(x,y,c)=>{x|=0;y|=0;if(x>=0&&y>=0&&x<Wd&&y<H)b.pset(x,y,c)}
const pick=(r,v,x,y,s=.16)=>r[P.band(cl(v,0,.999),r.length,x,y,s)]
// cave air, brighter behind the heart, with one shaft of daylight
for(let y=0;y<H;y++)for(let x=0;x<Wd;x++){
  const d=Math.hypot((x-92)/1.05,(y-112)/1.25),sh=Math.exp(-(((x-150+(y*.42))/(9+y*.05))**2))*sm(190,20,y)*.3
  put(x,y,pick(cave,1.0-d/112+(fbm(x/34,y/22,3)-.5)*.3+sh,x,y))
}
// cave walls in two layers, stalactites and pillars
const wall=(c,rim,seed,dep)=>{const m=(x,y)=>{const n=fbm(x/13,y/19,seed)*22,l=dep+n-10*Math.sin(y/240*3.1),top=dep*.55+fbm(x/7,3,seed+4)*20+26*Math.pow(vn(x/6.5,1,seed+7),4)
  return x<l||x>Wd-1-(dep+fbm(x/13+9,y/17,seed+2)*22-10*Math.sin(y/240*3.1))||y<top}
  for(let y=0;y<H;y++)for(let x=0;x<Wd;x++)if(m(x,y))put(x,y,!m(x,y+1)||!m(x+1,y)||!m(x-1,y)?rim:fbm(x/7,y/10,seed+5)>.58?rim:c)}
wall(cave[2],cave[3],30,17);wall(cave[1],cave[2],50,3)
// height field: a heart of living wood, held up by roots thick as arteries
const E=(x,y,rx,ry,z=0)=>({t:0,x,y,rx,ry,z}),C=(ax,ay,bx,by,ra,rb,z=0)=>({t:1,ax,ay,bx,by,ra,rb,z}),body=[]
const path=(pts,r0,r1,z)=>{const q=[];for(let i=0;i<pts.length-1;i++){const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];for(let k=0;k<5;k++){const t=k/5,f=j=>.5*(2*p1[j]+(p2[j]-p0[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t*t+(3*p1[j]-p0[j]-3*p2[j]+p3[j])*t*t*t);q.push([f(0),f(1)])}}q.push(pts[pts.length-1])
  for(let i=0;i<q.length-1;i++){const a=i/(q.length-1),c=(i+1)/(q.length-1);body.push(C(...q[i],...q[i+1],r0+(r1-r0)*a,r0+(r1-r0)*c,z))}}
body.push(E(61,104,36,36,10),E(122,102,35,35,8),E(91,128,40,40,9),C(91,134,96,178,34,11,6))
path([[91,98],[88,66],[94,34],[86,-6]],10,10,-14);path([[124,80],[134,52],[126,26],[140,-6]],9,7,-8);path([[56,80],[43,54],[50,28],[35,-6]],9,6,-8)
path([[99,96],[104,60],[111,28],[108,-6]],5,4,-10)
path([[40,104],[22,96],[12,110],[-6,102]],7,5,-2);path([[146,104],[160,114],[168,104],[186,112]],7,5,-2);path([[44,130],[27,142],[18,136],[-6,152]],5,3,-2);path([[136,134],[152,146],[164,142],[186,160]],5,3,-2)
path([[96,170],[88,190],[66,200],[44,222]],11,5,2);path([[98,172],[108,190],[128,200],[146,224]],11,5,0);path([[90,176],[74,196],[70,208],[60,226]],6,3,8)
const Z0=(x,y)=>{let s=0,any=-1e9;const px=x+(fbm(x/7,y/7,40,2)-.5)*6,py=y+(fbm(x/7,y/7,50,2)-.5)*6
  for(const q of body){let d,r
    if(q.t){const vx=q.bx-q.ax,vy=q.by-q.ay,h=cl(((px-q.ax)*vx+(py-q.ay)*vy)/(vx*vx+vy*vy||1));d=Math.hypot(px-q.ax-vx*h,py-q.ay-vy*h);r=q.ra+(q.rb-q.ra)*h;d/=r}
    else{d=Math.hypot((px-q.x)/q.rx,(py-q.y)/q.ry);r=Math.min(q.rx,q.ry)}
    if(d<1){const z=q.z+r*Math.sqrt(1-d*d);any=Math.max(any,z);s+=Math.exp(z/3)}}
  return any<-1e8?null:3*Math.log(s)}
// the split in the front: distance 1 at its lip
const hol=(x,y)=>{const u=x-92,v=y-124,a=Math.atan2(v,u),R=1+.1*Math.sin(a*3+.6)+.07*Math.sin(a*5+2)+(fbm(x/7,y/7,140,2)-.5)*.28;return Math.hypot(u/20,v/24)/R}
const grain=(x,y)=>{const k=(x-92)*.012,yy=y-100,u=x*(1+yy*.0025)-yy*k*.5+(fbm(x/16,y/22,70)-.5)*17;return Math.abs(fbm(u/4.6,y/27,80,3)-.5)*2}
const cache=new Map(),Z=(x,y)=>{const k=y*999+x;if(cache.has(k))return cache.get(k);let z=Z0(x,y);if(z!==null){const h=hol(x,y);z+=grain(x,y)*6.5+(h<2?7*Math.exp(-(((h-1.2)/.17)**2)):0)}cache.set(k,z);return z}
const mask=new Uint8Array(Wd*H),inB=(x,y)=>x>=0&&y>=0&&x<Wd&&y<H&&mask[y*Wd+x]
for(let y=0;y<H;y++)for(let x=0;x<Wd;x++)if(Z(x,y)!==null)mask[y*Wd+x]=1
for(let y=0;y<H;y++)for(let x=0;x<Wd;x++){
  const z=Z(x,y);if(z===null)continue
  const zx=(Z(x+1,y)??z-5)-(Z(x-1,y)??z-5),zy=(Z(x,y+1)??z-5)-(Z(x,y-1)??z-5),nx=-zx*.5,ny=-zy*.5,l=Math.hypot(nx,ny,1)
  const key=cl((-nx*.58-ny*.62+.42)/l),h=hol(x,y),gr=grain(x,y)
  const dx=(92-x)/30,dy=(122-y)/42,dd=Math.hypot(dx,dy),lit=cl((nx*dx+ny*dy+.12)/l)*Math.exp(-dd*.75)
  const shade=(1-.45*sm(120,225,y))*(y<34?.62+y*.011:1)*(.62+.38*sm(0,.16,gr))
  let col=pick(bark,(key*.92+.06)*shade,x,y)
  if(-ny/l>.32&&fbm(x/10,y/8,41,3)>.47&&h>1.5)col=pick(moss,(key*1.02)*shade,x,y)
  if(lit>.36&&h>1&&h<1.9)col=pick([glow[0],glow[1],glow[2],glow[3]],(lit-.3)*1.5,x,y)
  // sap light in the deepest seams, strongest by the split
  const near=1-Math.hypot((x-92)/46,(y-122)/58)+(fbm(x/13,y/13,120,2)-.5)*1.1
  if(gr<.1&&near>.55&&h>1.35&&Math.abs(grain(x+1,y)-grain(x-1,y))+Math.abs(grain(x,y+1)-grain(x,y-1))<.34&&gr<=Math.min(grain(x-1,y),grain(x+1,y))&&(grain(x-2,y)>.16||grain(x+2,y)>.16))col=glow[Math.min(3,Math.floor(cl(near*1.2)*3.6))]
  if(h<1){ // hollow: ringed walls falling away to nothing
    const q=Math.hypot((x-94)/20,(y-119)/24)+(fbm(x/5,y/5,160,2)-.5)*.14,a=Math.atan2(y-119,x-94),low=.5+.5*Math.sin(a-.35),ring=Math.abs(((q*5.2+Math.sin(a*4)*.12)%1)-.5)*2
    const v=(q-.42)*1.25*(.45+.75*low)*(.62+.38*ring)
    col=q<.44?ink:pick([cave[0],glow[0],glow[1],glow[2],glow[3],glow[4]],v*1.12,x,y);if(h>.93&&low>.35)col=glow[4]}
  put(x,y,col)
}
// edges: warm-dark outline, lit top left, green light from behind on the right
for(let y=0;y<H;y++)for(let x=0;x<Wd;x++)if(mask[y*Wd+x]){
  const L=x>0&&!inB(x-1,y),R=x<Wd-1&&!inB(x+1,y),U=y>0&&!inB(x,y-1),D=y<H-1&&!inB(x,y+1)
  if(L||R||U||D)put(x,y,(L||U)&&y<190?bark[y<30?3:5]:R&&y<205?glow[y%9<3?1:0]:bark[0])}
// shelf fungus stepping up both sides
const shelf=(x,y,w,s)=>{x=s<0?0:Wd-1;while(!inB(x,y)||Math.abs(x-92)>62)x-=s;x-=s*2;for(let j=0;j<4;j++)for(let i=0;i<=w-j*1.6;i++){const X=x+s*i,Y=y+j;put(X,Y,j===0?glow[i>w-3?2:3]:j===1?glow[2]:j===2?glow[1]:glow[0])}for(let i=1;i<w-2;i+=2)put(x+s*i,y+4,bark[0])}
shelf(0,80,9,-1);shelf(0,89,12,-1);shelf(0,122,9,-1);shelf(0,79,9,1);shelf(0,90,12,1);shelf(0,124,8,1)
// hanging vines
for(const [x0,n] of [[14,62],[21,38],[62,30],[150,56],[158,34],[168,70],[74,22]])for(let i=0;i<n;i++){const x=x0+Math.sin(i/9+x0)*1.6;put(x,i,moss[i%7<2?2:1]);if(i%5===2)put(x+1,i,moss[2]);if(i%7===4)put(x-1,i,moss[1])}
// ground, a pool of light, graves and mushrooms
const g=x=>217-13*sm(62,0,x)-12*sm(118,180,x)+fbm(x/7,2,90)*6
for(let x=0;x<Wd;x++)for(let y=g(x)|0;y<H;y++){const d=Math.hypot((x-95)/52,(y-222)/12)+(fbm(x/8,y/3,130)-.5)*.6;put(x,y,y<g(x)+1.2?moss[2]:d<.36?glow[2]:d<.58?glow[1]:d<.85?glow[0]:cave[1])}
const f=x=>229-14*sm(50,0,x)-15*sm(128,180,x)+fbm(x/6,7,95)*5
for(let x=0;x<Wd;x++)for(let y=f(x)|0;y<H;y++)put(x,y,ink)
const grave=(x,w,h,t)=>{const y0=f(x+w/2)-h|0;for(let y=0;y<h+5;y++)for(let i=0;i<w;i++){if(y<2&&(i<2-y||i>w-3+y))continue;put(x+i+(h-y)*t,y0+y,i===w-1&&y>1?glow[0]:ink2)}}
grave(10,11,17,.12);grave(29,8,11,-.15);grave(140,9,12,.1);grave(157,12,19,-.08)
const mush=(x,h,w)=>{const y=f(x)|0;for(let i=0;i<h;i++){put(x,y-i,glow[1]);put(x+1,y-i,glow[0])}for(let j=0;j<=w/2;j++)for(let i=-w+j;i<=w-j;i++)if(Math.abs(i)<=w-j*j*.5)put(x+i,y-h-j,j===0?glow[1]:i<0?glow[4]:glow[3])}
mush(5,6,4);mush(25,8,5);mush(41,4,3);mush(48,7,4);mush(133,6,4);mush(152,8,5);mush(173,5,4)
// one person with a lantern, who was asked to check
const px=90,py=f(90)|0;for(let i=0;i<9;i++)for(let x=px-7-i*3;x<=px+7+i*3;x++)put(x,py+i,ink)
for(let y=196;y<232;y++)for(let x=68;x<122;x++){const d=Math.hypot((x-96)/23,(y-213)/17)+(fbm(x/5,y/5,170)-.5)*.35;if(d<1&&y<f(x)&&(!mask[y*Wd+x]||y>g(x)))put(x,y,d<.4?[186,146,76]:d<.68?[118,102,60]:d<.88?[58,82,58]:cave[3])}
const man=['...11.....','..1111....','..1111....','...11.....','..1111....','.111111111','.111111..2','.1.1111.23','.1.1111..2','...1111...','...1111...','..11.11...','..11.11...','..11.11...','..11.11...','.111.111..']
man.forEach((r,y)=>[...r].forEach((k,i)=>{if(k!=='.')put(px-4+i,py-15+y,k==='1'?ink:k==='2'?[214,140,54]:[255,224,140])}))
// spores drifting up
for(let i=0;i<85;i++){const x=rnd()*Wd|0,y=20+rnd()*195|0,k=rnd();put(x,y,glow[k<.45?1:k<.8?2:3]);if(k>.93){put(x+1,y,glow[1]);put(x-1,y,glow[1]);put(x,y-1,glow[1]);put(x,y+1,glow[1])}}
P.save(b,process.argv[2]+'/heart.png');P.save(b.scaled(4),process.argv[2]+'/heart4.png');console.log(P.colorCount(b).length)
