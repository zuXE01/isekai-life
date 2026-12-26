const P=require('./engine.cjs').P
const Wd=180,H=240,b=new P.Buf(Wd,H),rnd=P.rng(7)
const cl=(v,a=0,z=1)=>Math.max(a,Math.min(z,v)),sm=(a,z,v)=>{v=cl((v-a)/(z-a));return v*v*(3-2*v)}
const hash=(x,y,s=0)=>{const n=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return n-Math.floor(n)}
const vn=(x,y,s=0)=>{const i=Math.floor(x),j=Math.floor(y),u=sm(0,1,x-i),v=sm(0,1,y-j);const a=hash(i,j,s),c=hash(i+1,j,s),d=hash(i,j+1,s),e=hash(i+1,j+1,s);return a+(c-a)*u+(d-a)*v+(a-c-d+e)*u*v}
const fbm=(x,y,s=0,o=4)=>{let t=0,a=.5,n=0;for(let i=0;i<o;i++){t+=a*vn(x,y,s+i*9);n+=a;x*=2;y*=2;a*=.5}return t/n}
const sky=[[18,13,33],[29,18,44],[47,23,54],[74,28,58],[112,36,54],[158,51,46],[204,82,44]]
const smoke=[[24,18,38],[38,27,51],[57,38,62],[82,50,68],[122,59,60],[176,78,52],[232,128,58]]
const rock=[[17,12,28],[29,21,42],[43,33,57],[61,49,73],[84,70,92],[112,98,114],[146,133,142]]
const warm=[[34,14,32],[62,20,36],[100,29,36],[146,46,36],[194,75,38],[232,120,48]]
const lava=[[150,34,30],[214,66,28],[246,124,34],[255,190,70],[255,240,170]]
const put=(x,y,c)=>{if(x>=0&&y>=0&&x<Wd&&y<H)b.pset(x,y,c)}
const pick=(r,v,x,y,s=.16)=>r[P.band(cl(v,0,.999),r.length,x,y,s)]
// sky: a red horizon, and smoke pouring out of the crater
for(let y=0;y<H;y++)for(let x=0;x<Wd;x++){
  const d=Math.hypot((x-88)/1.25,y-190)
  put(x,y,pick(sky,1.02-d/170+(fbm(x/40,y/14,3)-.5)*.16,x,y))
  const up=54-y,cx=84-up*.55+Math.sin(up/13)*5,w=15+Math.max(0,up)*.95
  const n=fbm(x/17,y/15,20,4),e=1-Math.abs(x-cx)/w
  if(up>-6&&e+(n-.5)*1.5>.22){
    const g=(fbm((x+3)/17,(y+4)/15,20,4)-n)*3.4
    put(x,y,pick(smoke,.36+g+.62*Math.exp(-Math.max(0,up)/15)+(n-.5)*.4,x,y))
  }
}
// far peaks
for(let x=0;x<Wd;x++){const t=168-Math.abs(((x+22)%58)-29)*.9-fbm(x/7,1,5)*13;for(let y=t|0;y<H;y++)put(x,y,sky[y<t+2?3:2])}
// the body: melted shapes make a height field, stone plates break it up
const E=(x,y,rx,ry,z=0)=>({t:0,x,y,rx,ry,z}),C=(ax,ay,bx,by,ra,rb,z=0)=>({t:1,ax,ay,bx,by,ra,rb,z})
const body=[E(90,168,50,62),E(90,128,46,30,4),E(50,117,30,24,6),E(131,117,30,24,6),
  C(38,120,22,162,19,15,8),C(22,162,36,200,16,20,12),E(40,206,23,16,16),
  C(142,112,160,80,19,14,8),C(160,80,151,42,15,18,12),E(149,33,20,17,16),
  C(80,72,44,112,15,21,3),C(98,72,136,112,15,21,3),E(89,82,23,30,20),E(89,106,21,15,27),E(137,28,8,9,27),E(146,22,8,9,28),E(156,22,8,9,27),E(164,30,7,8,24),E(141,42,10,6,31),C(70,75,86,81,5,6,40),C(108,75,92,81,5,6,40),E(73,88,8,7,36),E(105,88,8,7,36)]
const Z=(x,y)=>{let s=0,any=-1e9
  const px=x+(fbm(x/6,y/6,40,2)-.5)*7,py=y+(fbm(x/6,y/6,50,2)-.5)*7
  for(const q of body){let d,r
    if(q.t){const vx=q.bx-q.ax,vy=q.by-q.ay,h=cl(((px-q.ax)*vx+(py-q.ay)*vy)/(vx*vx+vy*vy));d=Math.hypot(px-q.ax-vx*h,py-q.ay-vy*h);r=q.ra+(q.rb-q.ra)*h;d/=r}
    else{d=Math.hypot((px-q.x)/q.rx,(py-q.y)/q.ry);r=Math.min(q.rx,q.ry)}
    if(d<1){const z=q.z+r*Math.sqrt(1-d*d);any=Math.max(any,z);s+=Math.exp(z/3.5)}}
  return any<-1e8?null:3.5*Math.log(s)}
const cell=(x,y,S)=>{let f1=1e9,f2=1e9,id;const i=Math.floor(x/S),j=Math.floor(y/S)
  for(let a=-1;a<2;a++)for(let c=-1;c<2;c++){const u=i+a,v=j+c,X=(u+.15+.7*hash(u,v,1))*S,Y=(v+.15+.7*hash(u,v,2))*S,d=Math.hypot(x-X,(y-Y)*1.15);if(d<f1){f2=f1;f1=d;id=[u,v]}else if(d<f2)f2=d}
  return{e:f2-f1,id}}
const rim=x=>55+Math.abs(x-89)*.12-[0,5,1,7,3,0,4,8,2,6][(((x-58)/5|0)+10)%10]
const mask=new Uint8Array(Wd*H),heat=(x,y)=>Math.max(1-Math.hypot((x-89)/36,(y-148)/46),.85-Math.hypot((x-149)/26,(y-34)/26),.7-Math.hypot((x-40)/28,(y-206)/20),.55-Math.hypot((x-89)/26,(y-62)/12))
const maw=(x,y,p)=>{x+=(fbm(x/5,y/5,140,2)-.5)*5;y+=(fbm(x/5,y/5,150,2)-.5)*5;const u=x-89,a=Math.abs(u);return a<17+p&&y>98-a*.12-p&&y<119-a*a*.055+p}
const mouth=(x,y)=>{if(!maw(x,y,0))return 0;const u=x-89,a=Math.abs(u),tri=(n,w)=>1-Math.abs(((u+n+70)%w)/w*2-1);return y>98-a*.12+tri(3.5,7)*6&&y<119-a*a*.055-tri(0,8)*4.5?1:0}
const eye=(x,y)=>{const u=Math.abs(x-89),v=y-(88-u*.28);return u>7&&u<17&&v>-1.2&&v<2.8-(u-7)*.12?1:0}
for(let y=0;y<H;y++)for(let x=0;x<Wd;x++){
  const z=Z(x,y);if(z===null||(Math.abs(x-89)<27&&y<rim(x)&&x<118))continue
  mask[y*Wd+x]=1
  const zx=(Z(x+1,y)??z-6)-(Z(x-1,y)??z-6),zy=(Z(x,y+1)??z-6)-(Z(x,y-1)??z-6)
  const c=cell(x+(fbm(x/9,y/9,60)-.5)*8,y+(fbm(x/9,y/9,70)-.5)*8,Math.abs(x-89)<24&&y<108?8:13)
  const nx=-zx*.5+(hash(...c.id,5)-.5)*1.1,ny=-zy*.5+(hash(...c.id,6)-.5)*1.1,l=Math.hypot(nx,ny,1)
  const key=cl((-nx*.55-ny*.62+.45)/l),fire=cl((ny*.75-nx*(x-89)/90*.6+.1)/l)
  const h=heat(x,y)-.75*(1-sm(.3,.55,fbm(x/15,y/15,120,2))),ao=c.e<1.3?.62:1
  let col=pick(rock,(key*.86+.05)*ao*(1-.3*sm(170,235,y)),x,y)
  const f=fire*(.35+.75*sm(120,220,y))+h*.34+.6*Math.exp(-((x-89)**2/420+(y-114)**2/170))*(y>104?.95:.25)
  if(f>.42&&key<.62)col=pick(warm,(f-.3)*1.05*ao,x,y)
  if(c.e<1.15+h*2.1&&h>.08)col=lava[Math.min(4,Math.floor(cl(h*1.25+(1.6-c.e)*.22)*4.6))]
  if(Math.abs(x-89)<19&&Math.hypot((Math.abs(x-89)-12)/8.5,(y-86)/6)<1)col=rock[0]
  if(eye(x,y))col=lava[Math.abs(Math.abs(x-89)-11)<3?4:3]
  if(maw(x,y,2)&&!maw(x,y,0))col=rock[0];else if(maw(x,y,0)&&!mouth(x,y))col=rock[y<106?4:3]
  if(mouth(x,y))col=(q=>q<.2?warm[0]:q<.34?warm[2]:lava[q<.5?1:q<.68?2:q<.9?3:4])(1.15-Math.hypot((x-90)/19,(y-117)/15)+(fbm(x/5,y/3.5,160,3)-.5)*.75)
  put(x,y,col)
}
const at=(x,y)=>x>=0&&y>=0&&x<Wd&&y<H&&mask[y*Wd+x]
// dark edge, with fire on the crater lip
for(let y=1;y<H;y++)for(let x=1;x<Wd-1;x++)if(at(x,y)&&(!at(x-1,y)||!at(x+1,y)||!at(x,y-1)))put(x,y,Math.abs(x-89)<24&&y<62?lava[y%3?3:4]:!at(x+1,y)&&at(x-1,y)&&x>96?warm[3+(y%7<3)]:(!at(x-1,y)||!at(x,y-1))&&y<200?rock[4]:rock[0])
// lava thrown from the crater, and embers
for(let i=0;i<17;i++){const vx=(rnd()-.5)*34,vy=-(16+rnd()*24);for(let t=.12;t<1.15+rnd()*.5;t+=.035){const x=89+vx*t*1.5|0,y=56+vy*t+16*t*t|0;if(y<56&&!at(x,y))put(x,y,lava[t<.4?4:t<.75?3:t<1?2:1])}}
for(let i=0;i<70;i++){const x=rnd()*Wd|0,y=60+rnd()*150|0;put(x,y,lava[1+(rnd()*3|0)])}
for(const [x0,y0,n] of [[142,16,11],[151,14,12],[160,17,11]])for(let i=0;i<n;i++)put(x0+(i>6),y0+i,rock[0])
// a forge town at its feet, for scale
const ink=[13,9,22],ink2=[31,17,35]
const g=x=>216+Math.sin(x/21)*4+fbm(x/6,2,90)*6
for(let x=0;x<Wd;x++)for(let y=g(x)-9|0;y<H;y++)if(y>g(x)-9+Math.abs(x-92)*.02)put(x,y,y<g(x)-7?warm[2]:ink2)
for(let y=196;y<232;y++)for(let x=46;x<132;x++){const d=Math.hypot((x-88)/38,(y-215)/13)+(fbm(x/6,y/3,130)-.5)*.7;if(d<1&&y>g(x)-11)put(x,y,d<.3?lava[3]:d<.52?lava[2]:d<.75?lava[1]:lava[0])}
const house=(x,w,h,ch)=>{const y=g(x+w/2)-3|0;for(let i=0;i<=w/2+1;i++)b.rect(x-1+i,y-h-i,x+w+1-i,y-h-i+1,ink);b.rect(x,y-h,x+w,y+9,ink);if(ch)b.rect(x+w-4,y-h-w/2-3|0,x+w-1,y-h,ink)
  for(let i=2;i<w-2;i+=4)if(hash(x,i)>.3)b.rect(x+i,y-h+3,x+i+2,y-h+5,lava[3])
  for(let i=0;i<=w/2+1;i++)put(x+w-i,y-h-i,warm[3])}
house(3,14,11,1);house(20,10,8);house(33,13,14,1);house(118,11,9);house(132,15,13,1);house(150,10,8);house(163,14,12,1)
for(let x=0;x<Wd;x++)for(let y=g(x)+4|0;y<H;y++)put(x,y,ink)
// one person who has not run yet
const px=88,py=g(88)+5|0;for(let i=0;i<13;i++)for(let x=px-6-i*2;x<=px+6+i*2;x++)put(x,py+i,ink)
const man=['..11....2','..11....2','.1111...2','11111.112','1.111.1.2','..1111..2','..111...2','.11.1...2','.1..11..2','.1...1..2','11...11.2']
man.forEach((r,y)=>[...r].forEach((k,i)=>{if(k!=='.')put(px-4+i,py-11+y,ink)}))
module.exports=b
if(require.main===module)P.save(b,process.argv[2]+'/varr.png');if(require.main===module)P.save(b.scaled(4),process.argv[2]+'/varr4.png')
