// Shared drawing tools for the 180 x 240 splashes: noise, melted solids lit from the top left, figures and particles.
const P=require('C:/Users/Aaron/.claude/skills/codixel/core/pixel.js'),W=180,H=240
const cl=(v,a=0,z=1)=>Math.max(a,Math.min(z,v)),sm=(a,z,v)=>{v=cl((v-a)/(z-a));return v*v*(3-2*v)}
const hash=(x,y,s=0)=>{const n=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return n-Math.floor(n)}
const vn=(x,y,s=0)=>{const i=Math.floor(x),j=Math.floor(y),u=sm(0,1,x-i),v=sm(0,1,y-j),a=hash(i,j,s),c=hash(i+1,j,s),d=hash(i,j+1,s),e=hash(i+1,j+1,s);return a+(c-a)*u+(d-a)*v+(a-c-d+e)*u*v}
const fbm=(x,y,s=0,o=4)=>{let t=0,a=.5,n=0;for(let i=0;i<o;i++){t+=a*vn(x,y,s+i*9);n+=a;x*=2;y*=2;a*=.5}return t/n}
const E=(x,y,rx,ry,z=0)=>({t:0,x,y,rx,ry,z}),C=(ax,ay,bx,by,ra,rb,z=0)=>({t:1,ax,ay,bx,by,ra,rb,z})
/** A flat shape with rounded edges: h high in the middle, rounding off over b pixels. */
const G=(pts,z=0,h=10,b=14)=>({t:2,pts,z,h,b})
const curve=(pts,n=5)=>{const q=[];for(let i=0;i<pts.length-1;i++){const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];for(let k=0;k<n;k++){const t=k/n,f=j=>.5*(2*p1[j]+(p2[j]-p0[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t*t+(3*p1[j]-p0[j]-3*p2[j]+p3[j])*t*t*t);q.push([f(0),f(1)])}}q.push(pts[pts.length-1]);return q}
const path=(pts,r0,r1,z=0)=>{const q=curve(pts),o=[];for(let i=0;i<q.length-1;i++){const n=q.length-1;o.push(C(...q[i],...q[i+1],r0+(r1-r0)*i/n,r0+(r1-r0)*(i+1)/n,z))}return o}
const inside=(pts,x,y)=>{let r=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[i],[c,d]=pts[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)r=!r}return r}
const edge=(pts,x,y)=>{let m=1e9;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[j],vx=pts[i][0]-a,vy=pts[i][1]-b,h=cl(((x-a)*vx+(y-b)*vy)/(vx*vx+vy*vy||1));m=Math.min(m,Math.hypot(x-a-vx*h,y-b-vy*h))}return m}
const cell=(x,y,S,s=1)=>{let f1=1e9,f2=1e9,id;const i=Math.floor(x/S),j=Math.floor(y/S);for(let a=-1;a<2;a++)for(let c=-1;c<2;c++){const u=i+a,v=j+c,X=(u+.15+.7*hash(u,v,s))*S,Y=(v+.15+.7*hash(u,v,s+1))*S,d=Math.hypot(x-X,y-Y);if(d<f1){f2=f1;f1=d;id=[u,v]}else if(d<f2)f2=d}return{e:f2-f1,id}}
const pick=(r,v,x,y,s=.16)=>r[P.band(cl(v,0,.999),r.length,x,y,s)]
module.exports=(seed=1)=>{
  const b=new P.Buf(W,H),rnd=P.rng(seed)
  const put=(x,y,c)=>{x=Math.floor(x);y=Math.floor(y);if(c&&x>=0&&y>=0&&x<W&&y<H)b.pset(x,y,c)}
  const each=(f,x0=0,y0=0,x1=W,y1=H)=>{for(let y=Math.max(0,y0|0);y<Math.min(H,y1);y++)for(let x=Math.max(0,x0|0);x<Math.min(W,x1);x++)put(x,y,f(x,y))}
  const solid=(prims,o)=>{
    const wa=o.warp??3,ws=o.warpScale??7,melt=o.melt??2.5,ws0=o.seed??40,L=o.light??[-.58,-.62]
    const z0=(x,y)=>{let s=0,any=-1e9;const px=x+(wa?(fbm(x/ws,y/ws,ws0,2)-.5)*wa*2:0),py=y+(wa?(fbm(x/ws,y/ws,ws0+10,2)-.5)*wa*2:0)
      for(const q of prims){let z;if(q.t===2){if(!inside(q.pts,px,py))continue;const d=cl(edge(q.pts,px,py)/q.b);z=q.z+q.h*Math.sqrt(1-(1-d)**2)}
        else{let d,r;if(q.t){const vx=q.bx-q.ax,vy=q.by-q.ay,h=cl(((px-q.ax)*vx+(py-q.ay)*vy)/(vx*vx+vy*vy||1));d=Math.hypot(px-q.ax-vx*h,py-q.ay-vy*h);r=q.ra+(q.rb-q.ra)*h;d/=r}else{d=Math.hypot((px-q.x)/q.rx,(py-q.y)/q.ry);r=Math.min(q.rx,q.ry)}if(d>=1)continue;z=q.z+r*Math.sqrt(1-d*d)}
        any=Math.max(any,z);s+=Math.exp(z/melt)}
      return any<-1e8||(o.cut&&o.cut(x,y))?null:melt*Math.log(s)+(o.tex?o.tex(x,y):0)}
    const cache=new Float64Array((W+4)*(H+4)).fill(NaN),Z=(x,y)=>{const k=(y+2)*(W+4)+x+2;let z=cache[k];if(z!==z){z=z0(x,y);cache[k]=z===null?Infinity:z}return z===Infinity||z===null?null:z}
    const at=(x,y)=>x>=-1&&y>=-1&&x<=W&&y<=H&&Z(x,y)!==null
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const z=Z(x,y);if(z===null)continue
      const st=o.step??4,zx=(Z(x+1,y)??z-st)-(Z(x-1,y)??z-st),zy=(Z(x,y+1)??z-st)-(Z(x,y-1)??z-st),k=o.relief??.5,nx=-zx*k,ny=-zy*k,l=Math.hypot(nx,ny,1)
      const key=cl((nx*L[0]+ny*L[1]+(o.front??.42))/l),sh=o.shade?o.shade(x,y):1,R=typeof o.ramp==='function'?o.ramp(x,y):o.ramp
      let c=pick(R,(key*.92+.06)*sh,x,y)
      for(const g of o.glows??[]){const dx=(g.x-x)/g.r,dy=(g.y-y)/g.r,li=cl((nx*dx+ny*dy+(g.front??.15))/l)*Math.exp(-Math.hypot(dx,dy)*(g.fall??.8))*(g.amt??1);if(li>(g.cut??.26))c=pick(g.ramp,(li-(g.cut??.26)*.6)*1.35,x,y)}
      put(x,y,o.paint?.(x,y,{key,nx:nx/l,ny:ny/l,z,c})??c)}
    const e=o.edge;if(e)for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(at(x,y)){const l=!at(x-1,y),r=!at(x+1,y),u=!at(x,y-1),d=!at(x,y+1);if((l&&x>0)||(r&&x<W-1)||(u&&y>0)||(d&&y<H-1))put(x,y,(l||u)&&e.lit?e.lit:r&&e.rim?e.rim:e.dark)}
    return at}
  const MAN=['...11.....','..1111....','..1111....','...11.....','..1111....','.111111111','.111111..2','.1.1111.23','.1.1111..2','...1111...','...1111...','..11.11...','..11.11...','..11.11...','.111.111..']
  /** One person with a lantern, always the same size, so the thing in front of them reads as huge. */
  const man=(x,y,ink,flip)=>MAN.forEach((r,j)=>[...r].forEach((k,i)=>{if(k!=='.')put(x+(flip?5-i:i-4),y-15+j,k==='1'?ink:k==='2'?[214,140,54]:[255,224,140])}))
  const halo=(x,y,rx,ry,cols,ok,s=170)=>each((X,Y)=>{const d=Math.hypot((X-x)/rx,(Y-y)/ry)+(fbm(X/5,Y/5,s)-.5)*.35;if(d>=1.15||(ok&&!ok(X,Y)))return null;const e=(X+Y)%2;return d<.3?cols[0]:d<.45?cols[e?0:1]:d<.65?cols[1]:d<.85?(e?cols[1]:cols[2]):e?cols[2]:null},x-rx*1.3,y-ry*1.3,x+rx*1.3,y+ry*1.3)
  const sparks=(n,cols,y0=10,y1=215,star=.93)=>{for(let i=0;i<n;i++){const x=rnd()*W|0,y=y0+rnd()*(y1-y0)|0,k=rnd();put(x,y,cols[Math.min(cols.length-1,k*cols.length|0)]);if(k>star)for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]])put(x+a,y+c,cols[0])}}
  const line=(x0,y0,x1,y1,c,w=1)=>{const n=Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0)))||1;for(let i=0;i<=n;i++)for(let k=0;k<w;k++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;Math.abs(x1-x0)>Math.abs(y1-y0)?put(x,y+k,c):put(x+k,y,c)}}
  const stroke=(pts,c,w=1,n=8)=>{const q=curve(pts,n);for(let i=0;i<q.length-1;i++)line(...q[i],...q[i+1],typeof c==='function'?c(i/(q.length-1)):c,w)}
  const fill=(pts,c)=>{const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);each((x,y)=>inside(pts,x+.01,y+.01)?(typeof c==='function'?c(x,y):c):null,Math.min(...xs)-1,Math.min(...ys)-1,Math.max(...xs)+2,Math.max(...ys)+2)}
  const floor=(f,ink,rim)=>{for(let x=0;x<W;x++)for(let y=Math.floor(f(x));y<H;y++)put(x,y,y<f(x)+(rim?.9:0)?rim:ink)}
  const chain=(x0,y0,x1,y1,cols,sag=0)=>{const n=Math.hypot(x1-x0,y1-y0)/5|0;for(let i=0;i<n;i++){const t=i/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t+Math.sin(t*3.14)*sag;if(i%2)for(let k=-1;k<5;k++)put(x+(x1-x0)/n*k/5,y+(y1-y0)/n*k/5,cols[1]);else for(let a=0;a<14;a++){const g=a/14*6.283;put(x+Math.cos(g)*2.4,y+Math.sin(g)*2.9,cols[Math.sin(g)<-.2?2:Math.cos(g)>0?0:1])}}}
  return{P,W,H,b,rnd,put,each,solid,man,halo,sparks,line,stroke,fill,floor,chain}
}
Object.assign(module.exports,{P,W,H,cl,sm,hash,vn,fbm,E,C,G,path,curve,inside,edge,cell,pick})
