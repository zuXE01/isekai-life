/**
 * One smooth cinematic per higher calling, written as WebGL shader code. The calling's name is the subject:
 * uF holds it as red = letters, green = close glow, blue = wide glow.
 * p: screen position, y from -1 to 1. H: half the name's box. T: seconds. A: the calling's accent colour.
 * N(p) reads the name. Every effect ends on a readable name.
 */
export const LENGTH = 4.8

export const accents: Record<string, string> = {
  sword_saint: '#bcd6ee',
  archmage: '#9a7bff',
  martial_emperor: '#ff5a36',
  dragon_sovereign: '#ff7a1e',
  divine_merchant: '#ffc552',
  shadow_monarch: '#8a4dff',
  true_immortal: '#9ff0dc',
  sword_god: '#8fc4ff',
  arcane_deity: '#6f8cff',
  god_of_fortune: '#ffd35c',
  veil_sovereign: '#45c98a',
  celestial_saint: '#ffe3a3',
  primordial_beast_lord: '#4fd0a8',
  world_devourer: '#ff4fa6',
  storm_emperor: '#ffe45a',
  star_hunter: '#b8d2ff',
  forge_eternal: '#ff8a2a',
  voice_of_creation: '#e0a8ff',
  heart_of_the_world: '#86dc5a',
  scribe_of_eternity: '#5fd6cc',
  master_of_masquerades: '#b67bff',
  hand_of_destiny: '#ffb04d',
  undying_sun: '#ff8446',
}

export const nameTools = `
const vec2 AT=vec2(0.,.12);
vec3 N(vec2 p){vec2 q=(p-AT)/H;vec2 e=ss(1.,.96,abs(q.x))*vec2(ss(1.,.94,abs(q.y)),0.);return texture2D(uF,q*.5+.5).rgb*e.x;}
float bump(float t,float at,float k){return exp(-pow((t-at)*k,2.));}
float after(float t,float k){return step(0.,t)*exp(-max(t,0.)*k);}
// lays the name over the scene: a dark bed, its glow, then the lettering
void lay(inout vec3 c,vec3 n,vec3 face,vec3 glow,float on){c*=1.-.62*n.b*on;c+=glow*(n.g*.42+n.b*.38)*on;c=mix(c,face,clamp(n.r*on,0.,1.));}
float ny(vec2 p){return clamp((p.y-AT.y)/H.y*.8+.66,0.,1.);}
vec3 metal(vec2 p,vec3 lo,vec3 hi){float y=ny(p);float b=.5+.5*sin(y*9.+p.x*1.5);return mix(lo,hi,.38+.62*ss(.1,.95,b*.45+y*.6));}
float sheen(vec2 p,float t){return exp(-abs(p.x+p.y*.45-t)*16.);}
float loopSheen(vec2 p){return sheen(p,mod(T*.55,2.6)-1.3)*ss(4.2,5.,T);}
`

export const main = `
void main(){vec2 p=(gl_FragCoord.xy*2.-R)/R.y;vec3 c=vec3(.016,.014,.022);fx(p,c);
 float v=length(p*vec2(.75,.7));c*=1.-.6*ss(.6,1.3,v);c*=1.-.55*ss(4.,5.,T)*ss(-.22,-.45,p.y);
 float bar=.5*ss(.0,.5,T)*ss(3.3,2.5,T);c*=ss(.0,.01,1.-abs(p.y)-bar*.24);
 c=min(c,1.);c+=(h2(gl_FragCoord.xy*.731+fract(T))-.5)/255.;gl_FragColor=vec4(c*ss(0.,.4,T),1.);}`

export const effects: Record<string, string> = {
  // Ten cuts out of the dark, and the sliced name slides together.
  sword_saint: `
void fx(vec2 p,inout vec3 c){
 c+=vec3(.05,.065,.085)*fbm(p*2.+vec2(T*.15,0.))*1.3;float join=ss(1.5,2.5,T);
 for(int i=0;i<10;i++){float n=float(i),t=T-.45-n*.115,a=h1(n+2.)*3.14;vec2 d=vec2(cos(a),sin(a));vec2 o=AT+vec2(h1(n)-.5,h1(n+7.)-.5)*vec2(.5,.7);
  float l=abs(dot(p-o,vec2(-d.y,d.x))),m=dot(p-o,d);float run=ss(0.,.1,t)*3.;c+=(vec3(.92,.97,1.)*exp(-l*(190.+260.*max(t,0.)))*1.6+A*exp(-l*20.)*.35)*step(abs(m+1.2-run*.8),run*.8)*after(t,3.6);}
 vec2 q=p;float band=floor((p.y-p.x*.6)*9.);q.x+=(h1(band+30.)-.5)*1.5*(1.-join)*(1.-join);vec3 n=N(q);
float edge=min(fract((p.y-p.x*.6)*9.),1.-fract((p.y-p.x*.6)*9.));
 vec3 f=metal(p,vec3(.36,.44,.54),vec3(.97,.99,1.));f+=vec3(1.)*exp(-edge*22.)*bump(T,2.5,2.2)*1.5;
 lay(c,n,f+loopSheen(p)*.6,A*(.35+1.3*bump(T,2.55,2.6)),ss(1.35,1.9,T));
 c+=A*exp(-abs(p.y-AT.y)*50.)*exp(-abs(p.x)*1.6)*bump(T,2.52,4.)*1.4;c+=A*mote(p+vec2(0.,T*.04),11.,3.,.05)*.4*ss(2.5,3.3,T);
}`,

  // Rune rings lock into place and light writes the name.
  archmage: `
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;float l=length(q),an=atan(q.y,q.x);c+=A*.20*fbm(p*2.2+T*.07)*exp(-l*.9)*1.6;
 for(int i=0;i<4;i++){float n=float(i),r=.30+.15*n;float turn=(1.-ss(.4+.3*n,1.5+.3*n,T))*4.*(mod(n,2.)*2.-1.)+T*.08*(mod(n,2.)*2.-1.);
  float on=ss(.15+.22*n,.7+.22*n,T);c+=mix(A,vec3(1.),.35)*exp(-abs(l-r)*230.)*on*.8;
  float k=16.+n*8.,a=(an+turn)*k/(2.*PI),id=floor(a);vec2 g=vec2(fract(a)-.5,(l-r-.045)*k*.42/(r+.1)*r*2.2);
  float ru=0.;for(int j=0;j<3;j++){float s=id*3.+float(j)+n*50.;ru+=ss(.09,.03,seg(g,vec2(h1(s)-.5,h1(s+.3)-.5)*.75,vec2(h1(s+.6)-.5,h1(s+.9)-.5)*.75));}
  c+=A*min(ru,1.)*on*(.45+.55*bump(T,1.8+.2*n,3.));}
 float w=ss(1.7,3.,T)*2.5-1.25;float x=(p.x+.09*(fbm(p*7.)-.5))/H.x;float lit=ss(.03,-.03,x-w);
 vec3 n=N(p);lay(c,n,mix(vec3(.62,.50,1.),vec3(1.,.97,1.),ny(p))+loopSheen(p)*.6,A*(.7+.2*sin(T*2.)),lit);
 c+=mix(A,vec3(1.),.5)*exp(-abs(x-w)*13.)*(n.g*1.6+n.b*.7)*ss(3.1,2.9,T);
 c+=mix(A,vec3(1.),.5)*mote(p-vec2(0.,T*.09),9.,2.,.07)*.8*ss(1.,2.2,T);
}`,

  // Three blows. On the last the name lands hard and the ground cracks.
  martial_emperor: `
void fx(vec2 p,inout vec3 c){
 float hit=T-1.75;float sh=after(hit,7.);vec2 s=vec2(sin(T*83.),cos(T*71.))*.022*sh;vec2 q=p-AT;float l=length(q),an=atan(q.y,q.x);
 c+=vec3(.16,.035,.02)*fbm(p*2.+vec2(0.,-T*.4))*1.5;
 for(int i=0;i<3;i++){float t=T-(i==0?.6:(i==1?1.15:1.75)),k=i==2?1.8:.8;c+=mix(A,vec3(1.,.85,.6),.4)*exp(-abs(l-max(t,0.)*1.9)*(12.+8.*max(t,0.)))*after(t,2.9)*k;c+=vec3(1.,.8,.5)*exp(-l*6.)*after(t,8.)*k;}
 float cr=0.;for(int i=0;i<9;i++){float n=float(i),a=n*.698+h1(n)*.5;vec2 r=rot(-a)*q;float w=abs(r.y+(fbm(vec2(r.x*7.,n*5.))-.5)*.16*ss(0.,.3,r.x));cr+=exp(-w*(120.+90.*r.x))*step(0.,r.x)*ss(max(hit,0.)*4.5,max(hit,0.)*4.5-.2,r.x)*step(0.,hit);}
 c+=mix(A,vec3(1.,.8,.4),.3)*cr*(.35+1.2*exp(-max(hit,0.)*1.6));
 float z=1.+2.6*pow(1.-ss(1.45,1.75,T),2.);vec3 n=N((q+s)/z+AT);
 vec3 f=metal(p,vec3(.52,.08,.04),vec3(1.,.80,.42));f+=vec3(1.,.7,.4)*sh*1.4;
 lay(c,n,f+loopSheen(p)*.5,A*(.55+2.*sh),ss(1.42,1.72,T));
 for(int i=0;i<16;i++){float m=float(i),a=h1(m)*6.28,v=.4+.8*h1(m+4.);float t=max(hit,0.);vec2 o=vec2(cos(a),abs(sin(a)))*v*(1.-exp(-t*2.6))-vec2(0.,.5*t*t);vec2 r=rot(t*6.*(h1(m)-.5)+m)*(q-o);float d=sdB(r,vec2(.012+.016*h1(m+2.),.010));c=mix(c,vec3(.24,.13,.10)+A*.4*exp(-t*2.),ss(.003,-.003,d)*step(0.,hit)*ss(1.8,1.1,t));}
}`,

  // A slit eye opens, then breath burns the name into being.
  dragon_sovereign: `
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;float op=ss(.35,.95,T)*ss(1.95,1.5,T);vec2 e=q/vec2(.40,.19);float lid=(1.-e.x*e.x)*op-abs(e.y);float ir=length(q/vec2(.17,.17));
 float fib=fbm(vec2(atan(q.y,q.x)*7.,ir*3.-T*.3));vec3 iris=mix(vec3(1.,.72,.12),vec3(.72,.10,.02),ss(.1,1.05,ir))*(.45+1.1*fib);iris*=ss(.10,.22,abs(q.x)/.17+ir*ir*.10)*ss(1.25,.8,ir);
 c=mix(c,iris,ss(0.,.09,lid));c+=A*exp(-abs(lid)*16.)*op*.5;
 float w=ss(1.65,2.8,T)*3.-1.4;float x=p.x/H.x;float up=abs(q.y);float gate=ss(.35,-.15,x-w)*ss(-1.8,-.3,x-w);
 float fl=fbm(vec2(p.x*4.-T*5.5,p.y*5.))+.4*fbm(vec2(p.x*11.-T*9.,p.y*12.));float body=(fl*1.35-up*2.6-.22)*gate*ss(1.6,1.8,T)*ss(3.7,2.7,T);c+=fire(clamp(body*1.7,0.,1.))*1.05;
 vec3 n=N(p);float lit=ss(.1,-.25,x-w);vec2 g=vec2(p.x*20.,p.y*16.);g.x+=.5*mod(floor(g.y),2.);vec2 f2=fract(g)-vec2(.5,.95);float sc=ss(.95,.25,length(f2*vec2(1.,.75)));
 float heat=.5+.5*fbm(p*5.+vec2(0.,-T*.8));vec3 f=mix(vec3(.80,.24,.05),vec3(1.,.84,.42),ny(p)*.7+.3*sc)*(.62+.6*heat)+vec3(1.,.8,.45)*sc*.16;
 lay(c,n,f+loopSheen(p)*.6,A*(.55+.35*heat),lit);
 float lick=fbm(vec2(p.x*9.,p.y*6.-T*2.2));c+=fire(clamp((lick*1.5-.62)*n.g*1.6,0.,.75))*(1.-n.r)*lit*ss(2.4,3.2,T);
 for(int i=0;i<2;i++){float s=float(i);c+=vec3(1.,.45,.12)*mote(p+vec2(.05*sin(p.y*4.+T+s),-T*(.2+.1*s)),7.+s*4.,s*6.,.07)*ss(1.6,2.6,T);}
}`,

  // Scales tip, coins pour, and the pile becomes the name in gold.
  divine_merchant: `
vec3 au(float v){return mix(vec3(.16,.08,.015),mix(vec3(.86,.56,.14),vec3(1.,.95,.70),ss(.6,1.,v)),ss(.05,.72,v));}
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;c+=vec3(.15,.09,.02)*fbm(p*2.+T*.05)*1.3;c+=A*.20*exp(-length(q)*2.);
 float tip=.32*sin(T*2.6)*exp(-T*.7);float sc=ss(.2,.7,T)*ss(1.95,1.45,T);vec2 b=rot(tip)*(q-vec2(0.,.22));float s=exp(-seg(b,vec2(-.28,0.),vec2(.28,0.))*260.)+exp(-seg(q,vec2(0.,.27),vec2(0.,-.22))*260.);
 for(int i=0;i<2;i++){float d=float(i)*2.-1.;vec2 h=vec2(d*.28*cos(tip),.22+d*.28*sin(tip)*-1.);s+=exp(-seg(q,h,h+vec2(-.07,-.20))*330.)+exp(-seg(q,h,h+vec2(.07,-.20))*330.);vec2 m=(q-h-vec2(0.,-.20))/vec2(.095,.05);s+=ss(1.,.85,length(m))*step(m.y,0.);}
 c+=A*min(s,1.4)*sc;
 float fill=ss(1.6,2.7,T)*2.4-1.2;float y=(p.y-AT.y)/H.y+.06*sin(p.x*19.+T*7.)*ss(2.9,2.3,T);vec3 n=N(p);float lit=ss(.03,-.03,y-fill);
 float liq=fbm(p*vec2(6.,8.)+vec2(0.,-T*.5));vec3 f=mix(au(.5+.5*sin(liq*15.)),au(.30+.62*ny(p)+.12*sin(ny(p)*14.)),ss(2.4,3.2,T));
 lay(c,n,vec3(.10,.07,.03),A*.12,ss(1.5,1.9,T)*(1.-lit));lay(c,n,f+vec3(1.,.95,.75)*(loopSheen(p)+sheen(p,ss(2.7,3.7,T)*2.8-1.4)*step(T,3.9)),A*.60,lit);c+=vec3(1.,.9,.6)*exp(-abs(y-fill)*32.)*n.r*1.2*ss(2.9,2.6,T);
 for(int i=0;i<18;i++){float m=float(i),v=h1(m+1.),t=T*(.40+.32*v)+v*5.;vec2 o=vec2((h1(m+floor(t)*3.7)-.5)*1.1,1.2-2.5*fract(t));float w=cos(T*(4.+3.*v)+m*2.),r=.016+.018*v;vec2 z=rot(v*2.+T*.5)*(p-o);
  float d=length(vec2(z.x/max(abs(w),.13),z.y));vec3 g=au(.4+.5*abs(w)+.35*z.y/r*w-.3*ss(.003,0.,abs(d-r*.75)));c=mix(c,g,ss(r,r-.003,d)*ss(.9,1.5,T)*(1.-.85*ss(3.,3.8,T)*n.b));}
}`,

  // Shadows climb, the light goes out, and the name wakes in violet.
  shadow_monarch: `
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;float l=length(q);float sm=fbm(p*vec2(2.6,1.7)+vec2(fbm(p*3.+T*.2)*1.2,-T*.42));c+=A*.34*sm*sm*(1.25-.4*p.y)*ss(.1,1.2,T);
 float lt=exp(-l*3.4)*ss(.1,.7,T)*ss(1.7,1.2,T);c+=vec3(.8,.75,.95)*lt*.55;
 for(int i=0;i<9;i++){float n=float(i),x0=(n/8.-.5)*1.15;float g=ss(.4+.06*n,1.75,T)*2.2-1.05;float x=x0*(1.-.75*ss(-1.,.6,p.y))+.10*sin(p.y*4.+T*1.6+n*2.)+.05*sin(p.y*11.-T*2.+n);
  float w=.075*ss(g+.06,g-.8,p.y)*ss(3.1,2.1,T);float d=abs(p.x-x)-w;float th=ss(.0,.022,w);c=mix(c,vec3(.004,.002,.008),ss(.012,-.012,d)*th);c+=A*exp(-abs(d)*60.)*th*.42;}
 vec3 n=N(p+.012*vec2(sin(p.y*24.+T*3.),0.)*ss(3.4,2.2,T));float m=ss(0.,.3,ss(1.85,3.1,T)*1.4-fbm(p*6.+vec2(0.,-T*.3)));
 float rim=clamp(n.g*1.8-n.r*1.05,0.,1.);vec3 f=mix(vec3(.10,.04,.20),vec3(.78,.62,1.),pow(ny(p),1.5)*.75+.22);f+=A*pow(sm,2.)*.9;
 lay(c,n,f+loopSheen(p)*vec3(.6,.5,.9),A*(.95+.25*sin(T*2.3)),m);c+=mix(A,vec3(1.),.35)*rim*m*.55;
 float wsp=fbm(vec2(p.x*8.,p.y*5.-T*1.3));c+=A*ss(.5,.8,wsp)*n.b*ss(.0,.35,p.y-AT.y+.2)*m*.8;
 for(int i=0;i<2;i++){vec2 e=(q-vec2((float(i)*2.-1.)*.085,.30));e.y+=(float(i)*2.-1.)*e.x*-.45;float d=length(e/vec2(.045,.013));c+=mix(A,vec3(1.),.4)*(ss(1.,.6,d)+.35*exp(-d*.8))*ss(1.6,1.75,T)*ss(4.3,3.4,T);}
}`,

  // Sand falls through a great ring, stops, and runs back up as the name.
  true_immortal: `
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;float l=length(q),an=atan(q.y,q.x);vec3 pr=.5+.5*cos(vec3(0.,2.1,4.2)+an*1.+l*5.-T*.7);vec3 K=mix(A,pr,.35);
 c+=K*.13*fbm(p*2.+T*.06)*1.7;float r=.42;float sweep=ss(.2,1.5,T);float a=fract((an+PI)/(2.*PI)+T*.05);float dn=max(ss(0.,.10,a),ss(.85,1.,sweep));float sa=ss(0.,.10,sweep*1.11-a)*dn,sb=ss(0.,.10,sweep*1.11-1.+a)*max(ss(1.,.90,a),ss(.85,1.,sweep));
 c+=mix(K,vec3(1.),.3)*(exp(-abs(l-r)*110.)+.25*exp(-abs(l-r)*14.))*sa*(.55+.45*sin(an*3.-T*2.));c+=K*exp(-abs(l-r-.035)*220.)*sb*.6;
 for(int i=0;i<12;i++){float k=float(i)*PI/6.;vec2 z=rot(k)*q;c+=mix(K,vec3(1.),.4)*ss(.004,.001,abs(z.x))*ss(.012,.0,abs(z.y-r+.045))*ss(.5+.07*float(i),.7+.07*float(i),T);}
 float dir=T<1.75?1.:-1.;float tt=T<1.75?T:3.5-T;for(int i=0;i<3;i++){float s=float(i);vec2 g=vec2(p.x*(26.+8.*s),p.y*9.+tt*(5.+s)*1.3);vec2 id=floor(g),f=fract(g)-.5;float wd=.03+.20*pow(abs(q.y)/r,1.6);
  float on=step(.45,h2(id+s*9.))*ss(wd,wd*.4,abs(p.x))*ss(r,r-.05,abs(q.y));c+=mix(K,vec3(1.,.95,.8),.5)*ss(.30,.0,length(f*vec2(1.,.6)))*on*ss(.3,.7,T)*ss(3.3,2.5,T);}
 float form=ss(1.95,3.2,T);vec3 n=N(p+vec2(.05*(fbm(p*9.)-.5),.30*(fbm(p*vec2(13.,5.))-.3))*pow(1.-form,2.));float gr=clamp((ns(p*52.)*.6+ns(p*97.+5.)*.4-.12)*1.3,0.,1.);float m=ss(gr-.10,gr+.10,form*1.3-.12);
 vec3 f=mix(vec3(.52,.80,.76),vec3(1.),ny(p))*(.82+.3*pr);lay(c,n,f+loopSheen(p)*.6,K*(.65+.2*sin(T*1.7)),mix(m,1.,ss(3.,3.5,T))*ss(1.9,2.1,T));
 c+=vec3(1.)*bump(T,1.75,9.)*exp(-l*3.)*.8;c+=mix(K,vec3(1.),.4)*mote(p-vec2(0.,T*.05),10.,4.,.06)*.7*ss(2.4,3.4,T);
}`,

  // A ring of heavenly swords falls. The last blade splits the sky and the name stands in its light.
  sword_god: `
float blade(vec2 q,float s){q/=s;float b=max(abs(q.x)-.055*ss(-1.,-.72,q.y),abs(q.y+.15)-.85);float g=sdB(q-vec2(0.,.70),vec2(.20,.022));float h=sdB(q-vec2(0.,.86),vec2(.024,.15));return min(b,min(g,h))*s;}
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;float cl=fbm(p*vec2(1.6,3.)+vec2(T*.12,0.));c+=vec3(.05,.08,.15)*cl*1.9;c+=A*.35*exp(-abs(p.x)*2.4)*ss(-.6,1.,p.y)*cl;
 for(int i=0;i<9;i++){float n=float(i),t=T-.3-n*.12;float x=(n/8.-.5)*1.05;float y=mix(2.2,-.44+.10*abs(n-4.)*.6,1.-pow(1.-clamp(t/.42,0.,1.),1.)*1.);float z=.30+.03*mod(n,3.);float d=blade(p-vec2(x,y),z);
  c=mix(c,mix(vec3(.20,.28,.42),vec3(.82,.92,1.),ss(-.02,.03,p.x-x)),ss(.003,-.003,d)*.62*ss(4.6,3.2,T)+ss(.003,-.003,d)*.22);c+=A*exp(-max(d,0.)*42.)*.38*ss(0.,.1,t);c+=vec3(1.)*exp(-length((p-vec2(x,-.72))*vec2(1.,2.))*14.)*after(t-.42,6.);}
 float k=T-1.85;float w=.004+.13*after(k,3.4);c+=(vec3(.94,.98,1.)*ss(w,w*.2,abs(p.x))+A*exp(-abs(p.x)*8.)*.9)*after(k,.9)*1.2;
 vec3 n=N(p);float open=ss(0.,1.,k*1.5)*1.25;float x=abs(p.x)/H.x;float lit=ss(.02,-.08,x-open)*step(0.,k);
 vec3 f=metal(p,vec3(.42,.60,.88),vec3(1.));lay(c,n,f+loopSheen(p)*.7,A*(.75+1.2*after(k-.2,1.6)),lit);c+=vec3(1.)*exp(-abs(x-open)*16.)*(n.g+n.b*.5)*step(0.,k)*ss(1.1,.8,k)*1.5;
 c+=mix(A,vec3(1.),.5)*mote(p+vec2(0.,T*.12),12.,3.,.05)*.6*ss(2.2,3.,T);
}`,

  // A galaxy winds in on itself, bursts, and its stars settle into the name.
  arcane_deity: `
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;float l=length(q);float in_=ss(.9,1.8,T);float k=max(T-1.85,0.);float l2=l*(1.+3.5*in_*(1.-ss(0.,.7,k)));float an=atan(q.y,q.x);
 float sp=an*2.+log(l2+.03)*4.2+T*1.1;float arm=pow(.5+.5*cos(sp),2.5);float g=fbm(rot(T*.25+1./(l2+.3))*q*4.);float gal=(arm*(.35+1.1*g)+.25*g)*exp(-l2*3.)*1.6;
 c+=mix(vec3(.75,.35,.95),A,ss(.0,.45,l2))*gal*(1.-.55*ss(2.4,3.4,T));c+=vec3(1.,.95,1.)*exp(-l2*17.)*(1.-ss(2.,2.6,T))*ss(.1,.8,T);
 c+=vec3(.85,.9,1.)*mote(rot(T*.05)*p,17.,3.,.06)*.9;c+=A*.10*fbm(p*2.+4.);
 c+=(vec3(1.)*exp(-l*2.4)*1.2+A*star(q,.05))*after(T-1.85,4.5);c+=mix(A,vec3(1.),.4)*exp(-abs(l-k*1.3)*22.)*after(T-1.85,2.2);
 vec3 n=N(p);vec2 gd=p*30.,id=floor(gd),f=fract(gd)-.5-(h22(id)-.5)*.6;float h=h2(id+2.);float s=ss(h*.9,h*.9+.4,k*1.1);float tw=(.010/(dot(f,f)+.010)+ss(.5,0.,abs(f.x))*ss(.05,0.,abs(f.y))*.7+ss(.5,0.,abs(f.y))*ss(.05,0.,abs(f.x))*.7);
 c+=mix(A,vec3(1.),.6)*tw*n.g*1.5*s*ss(2.,1.1,k);float m=ss(.8,1.7,k);vec3 neb=mix(vec3(.55,.62,1.),vec3(1.,.93,1.),ny(p));neb=mix(neb,vec3(.95,.65,1.),fbm(p*5.+T*.15)*.6);
 neb+=vec3(1.)*tw*.4*step(.75,h)*(.5+.5*sin(T*3.+h*40.));lay(c,n,neb+loopSheen(p)*.5,mix(A,vec3(.8,.4,1.),.3)*.85,m);
}`,

  // The wheel of fortune spins, slows, and stops on you.
  god_of_fortune: `
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;float l=length(q),an=atan(q.y,q.x);float r=clamp(T/2.1,0.,1.);float ang=14.*(1.-pow(1.-r,2.6));float stop=T-2.05;
 float ray=pow(.5+.5*cos(an*12.+T*.35),3.);c+=A*ray*exp(-l*1.3)*(.10+.42*ss(0.,.5,stop))*ss(.1,.8,T);c+=vec3(.13,.08,.02)*fbm(p*2.);
 float dim=1.-.72*ss(.1,1.1,stop);float a=an+ang;float w=exp(-abs(l-.43)*90.)+exp(-abs(l-.36)*170.)+exp(-abs(l-.09)*120.);float sp=0.;float k=fract(a*8./(2.*PI))-.5;sp+=ss(.007,.002,abs(k)*l*.785)*ss(.09,.10,l)*ss(.43,.42,l);
 float id=floor(a*8./(2.*PI));float seg8=ss(.36,.355,l)*ss(.09,.095,l)*mod(id,2.);c+=A*seg8*.16*dim;c+=mix(A,vec3(1.,.95,.8),.35)*(w*.8+sp*.7)*dim*ss(.0,.6,T);
 float kn=fract(a*16./(2.*PI))-.5;c+=vec3(1.,.93,.7)*ss(.016,.008,length(vec2(kn*l*.393,l-.395)))*dim*1.1*ss(.2,.7,T);
 vec2 t3=q-vec2(0.,.475);c=mix(c,vec3(1.,.92,.65),ss(.003,-.003,max(abs(t3.x)*1.6+(-t3.y)*-.9-.03,-t3.y-.05))*dim);
 vec3 n=N(p);float m=ss(0.,.5,stop-abs(p.x)*.9);float gl=min(mote(p,34.,4.,.16)+mote(p,23.,9.,.14),1.)*1.6;
 vec3 f=metal(p,vec3(.72,.40,.06),vec3(1.,.96,.72));f+=vec3(1.,.95,.8)*gl;lay(c,n,f+loopSheen(p),A*(.7+1.3*after(stop,2.)),m);
 c+=vec3(1.,.9,.6)*star(q,.07)*after(stop,4.);c+=A*exp(-abs(l-max(stop,0.)*1.4)*18.)*after(stop,2.2);
 for(int i=0;i<22;i++){float j=float(i),v=h1(j+3.),b=h1(j)*6.28;float t=max(stop,0.);vec2 o=vec2(cos(b),sin(b)+.5)*(.35+.75*v)*(1.-exp(-t*2.))-vec2(.03*sin(T*3.+j),.17*t*t);vec2 z=rot(T*(2.+3.*v)+j)*(q-o);z.x/=max(abs(cos(T*(3.+2.*v)+j)),.2);float d=sdB(z,vec2(.010,.016));c=mix(c,mix(A,vec3(1.,.97,.8),v),ss(.003,-.002,d)*step(0.,stop)*ss(2.6,1.6,t));}
}`,

  // A dark veil hangs over everything, then parts like silk.
  veil_sovereign: `
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;float l=length(q);c+=A*.24*fbm(p*2.+vec2(T*.1,-T*.08))*exp(-l*.7)*1.7;c+=A*.55*exp(-l*4.)*ss(1.4,2.4,T)*(1.-.5*ss(3.,4.,T));
 vec3 n=N(p+vec2(.010*sin(p.y*16.+T*2.),0.)*ss(4.,2.8,T));vec3 f=mix(vec3(.12,.44,.32),vec3(.90,1.,.94),ny(p));lay(c,n,f+loopSheen(p)*.6,A*(.75+.2*sin(T*1.9)),ss(1.5,2.6,T));
 float o=ss(1.35,3.3,T);o=o*o*(3.-2.*o)*.92;
 for(int k=0;k<3;k++){float s=float(k);float gap=o*(1.-.10*s)+.03*sin(p.y*3.5+T*1.2+s*2.)*ss(0.,.3,o)+.05*o*p.y;float x=abs(p.x)-gap;float cov=ss(-.002,.012,x);if(o<.005)cov=1.;
  float fx_=(abs(p.x)-gap*.75)*(24.+7.*s)+1.4*sin(p.y*2.2+T*.8+s*3.)+2.*ns(p*2.+T*.2+s*5.);float fo=.5+.5*sin(fx_);float sil=pow(fo,2.2);vec3 v=mix(vec3(.004,.010,.008),vec3(.045,.12,.09)+A*.10,sil);v+=A*.30*pow(fo,14.)*(.3+.7*exp(-l*1.8));
  c=mix(c,v,cov*(.96-.16*s));c+=A*exp(-abs(x)*70.)*.5*step(.005,o)*ss(4.6,3.4,T);}
 float gli=ss(.35,1.35,T)*ss(2.1,1.5,T);c+=A*(n.g*.9+n.b*.3)*gli*(.35+.65*ns(vec2(p.x*7.-T*3.,p.y*3.)));
 for(int i=0;i<2;i++){float s=float(i);c+=mix(A,vec3(1.),.3)*mote(p-vec2(.04*sin(T+p.y*4.),T*.05),8.+3.*s,s*5.,.06)*.6*ss(2.2,3.3,T);}
}`,

  // The clouds open, light pours down, and white feathers fall around the name.
  celestial_saint: `
float feather(vec2 q,float s){q/=s;q.x+=.22*q.y*q.y;float w=.20*sqrt(max(0.,1.-q.y*q.y))*(.75+.25*q.y);float d=abs(q.x)-w;return ss(.05,-.03,d)*(.72+.28*sin((q.y-abs(q.x)*1.2)*34.))*step(abs(q.y),1.)+ss(.03,.0,abs(q.x))*step(abs(q.y+.15),1.1)*.5;}
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;vec2 s=p-vec2(0.,1.15);float an=atan(s.x,-s.y);float on=ss(.3,2.,T);float cl=fbm(p*vec2(1.7,3.)+vec2(T*.06,0.));c+=vec3(.12,.105,.09)*cl*1.7;
 float shaft=.45+.8*fbm(vec2(an*7.,T*.13))*fbm(vec2(an*19.+4.,T*.2))*2.6;c+=mix(A,vec3(1.),.25)*shaft*exp(-abs(an)*(3.6-1.8*on))*exp(-length(s)*.55)*on*.72;
 vec2 h=(q-vec2(0.,.33))/vec2(1.,.30);float hl=length(h);float draw=ss(.9,2.,T);c+=(vec3(1.,.97,.85)*exp(-abs(hl-.24)*70.)+A*exp(-abs(hl-.24)*11.)*.5)*draw*(1.+.8*bump(T,2.1,4.));
 vec3 n=N(p);float m=ss(1.8,3.1,T);float soft=ss(3.1,2.,T);vec3 f=mix(vec3(1.,.83,.52),vec3(1.,1.,.97),ss(.1,.7,ny(p)));
 lay(c,vec3(mix(n.r,n.g,soft),n.g,n.b),f+loopSheen(p)*.4,mix(A,vec3(1.),.2)*(.60+1.1*bump(T,2.6,2.)),m);
 for(int i=0;i<9;i++){float j=float(i),v=h1(j+2.),t=T*(.13+.06*v)+h1(j)*2.;float ph=fract(t);vec2 o=vec2((h1(j+floor(t)*2.)-.5)*1.1+.10*sin(T*1.1+j*2.),1.15-2.3*ph);float a=.9*sin(T*1.1+j*2.+1.)+j;float m2=feather(rot(a)*(p-o),.055+.035*v)*ss(1.2,2.2,T);c=mix(c,vec3(1.,.97,.90)*(.55+.45*v),clamp(m2,0.,1.)*.8*(1.-.8*n.b));}
 c+=vec3(1.,.9,.65)*mote(p+vec2(0.,T*.05),10.,2.,.06)*.7*on;
}`,

  // Northern lights, a hundred eyes, then four claws rake the name into the night.
  primordial_beast_lord: `
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;float au=0.;for(int i=0;i<3;i++){float s=float(i);float y=.52+.13*s+.10*sin(p.x*3.+T*.5+s*2.)+.06*sin(p.x*8.-T*.7+s);float d=p.y-y;au+=exp(-max(d,0.)*5.)*ss(-.03,.03,d)*(.4+.6*ns(vec2(p.x*20.+s*9.,T*.8)));}
 c+=mix(A,vec3(.35,.45,1.),ss(.4,1.,p.y))*au*.42*ss(.1,1.2,T);c+=vec3(.03,.05,.05)*fbm(p*2.5);
 float hill=-.52+.10*fbm(vec2(p.x*3.,2.))*2.+.02*ns(vec2(p.x*60.,1.));c=mix(c,vec3(.004,.008,.009),ss(.004,-.004,p.y-hill));
 for(int i=0;i<13;i++){float j=float(i);vec2 o=vec2((h1(j+1.)-.5)*1.0,-.60-.34*h1(j+5.));float op=ss(.35+.09*j,.5+.09*j,T)*(1.-.9*bump(mod(T+j*.9,3.),1.5,9.))*(1.-.55*ss(3.4,4.4,T));float z=.010+.009*h1(j+8.);
  for(int k=0;k<2;k++){vec2 e=p-o-vec2((float(k)-.5)*z*4.4,0.);e.y+=(float(k)*2.-1.)*e.x*-.4;float d=length(e/vec2(z,z*.55*max(op,.05)));c+=vec3(1.,.72,.22)*(ss(1.,.6,d)*ss(.0,.3,abs(e.x)/z)+.22*exp(-d*.9))*op;}}
 vec3 n=N(p);float m=0.,gl=0.;for(int i=0;i<4;i++){float j=float(i),t=T-1.75-j*.09;float x=p.x-(j-1.5)*H.x*.5-.16*(p.y-AT.y)+.02*(ns(vec2(p.y*22.,j))-.5);float tip=ss(0.,.28,t)*2.6;float dn=ss(.0,.2,tip-(1.-(q.y/H.y))*1.);float w=(.030+ss(.2,1.2,t)*.36)*step(0.,t);m=max(m,ss(.006,-.006,abs(x)-w)*dn);gl+=exp(-abs(abs(x)-w)*85.)*dn*after(t,1.7);}
 vec3 f=mix(vec3(.78,.42,.10),vec3(1.,.93,.74),ny(p));f*=.78+.36*fbm(vec2(p.x*34.+p.y*20.,p.y*7.));lay(c,n,f+loopSheen(p)*.5,mix(A,vec3(1.,.7,.2),.25)*.75,m);
 c+=vec3(1.,.70,.28)*gl*ss(1.35,.8,abs(q.y)/H.y)*1.2;c+=A*exp(-abs(length(q)-max(T-1.9,0.)*1.5)*16.)*after(T-1.9,2.4)*.7;c+=vec3(.8,1.,.9)*mote(p+vec2(T*.05,T*.04),11.,3.,.05)*.5;
}`,

  // A hungry star swallows the light, and the name is drawn back out of it.
  world_devourer: `
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;float gr=ss(.3,1.8,T),end=ss(2.1,3.3,T);float r=.23*gr+.10*end;float l=length(q);float bend=r*r*.9/(l*l+.012);vec2 st=p+q*bend*-1.2;c+=vec3(.9,.85,1.)*mote(st,15.,3.,.07);c+=mix(A,vec3(.4,.2,.7),.5)*.20*fbm(st*2.4+T*.05);
 vec2 d=vec2(q.x,q.y*3.6);float dl=length(d),da=atan(d.y,d.x);float disc=fbm(vec2(da*2.+T*2.2-3./(dl+.1),dl*13.))*fbm(vec2(da*2.-T*1.4+8.,dl*28.))*3.4;float rim=ss(r*1.05,r*1.5,dl)*exp(-max(dl-r*1.35,0.)*5.2);vec3 hot=mix(vec3(1.,.86,.72),A,ss(r*1.1,r*3.,dl));float dim=1.-.82*end;
 float halo=exp(-abs(l-r*1.12)*38.);c+=hot*disc*rim*1.35*gr*dim*step(0.,q.y+.0);c+=mix(vec3(1.,.9,.85),A,.35)*halo*gr*dim*(.8+.3*sin(da*2.+T));c=mix(c,vec3(0.),ss(r+.004,r-.006,l));c+=hot*disc*rim*1.5*gr*dim*step(q.y,0.);
 float k=ss(1.9,3.2,T);float sw=(1.-k)*(1.-k);vec2 z=rot(sw*5.*exp(-l*2.))*q*(1.+sw*3.2)+AT;vec3 n=N(z);vec3 f=mix(vec3(.95,.34,.66),vec3(1.,.95,.97),ny(p));float vn=pow(1.-abs(2.*fbm(p*8.+T*.12)-1.),8.);f=mix(f,vec3(.35,.02,.18),vn*.55);
 lay(c,n,f+loopSheen(p)*.6,A*(.80+.18*sin(T*3.)),ss(1.9,2.5,T));c+=A*exp(-abs(l-max(T-3.05,0.)*1.7)*17.)*after(T-3.05,2.6);
 for(int i=0;i<12;i++){float j=float(i),v=h1(j+2.);float t=fract(T*(.22+.12*v)+h1(j));float a=j*2.1+5.*t;vec2 o=vec2(cos(a),sin(a))*(1.05*(1.-t)+r);vec2 m=rot(a+T)*(q-o);float dd=max(abs(m.x)*.8+m.y*.6,-m.y*1.1+m.x*.25)-.013*(1.-t*.6);c=mix(c,vec3(.55,.45,.5)+A*.3,ss(.003,-.003,dd)*ss(0.,.15,t)*(1.-end));}
}`,

  // Thunder walks across the sky and strikes the letters alight.
  storm_emperor: `
float bolt(float y,float x,float sd,float amp){y*=2.6;return abs(x-(fbm(vec2(y*1.6,sd))-.47)*amp-(ns(vec2(y*9.,sd+4.))-.5)*amp*.24);}
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;float cl=fbm(p*vec2(1.8,2.8)+vec2(T*.22,fbm(p*3.-T*.1)));float fl=0.;vec3 n=N(p);float lit=0.;
 for(int i=0;i<5;i++){float j=float(i),t=T-(.55+.42*j);float x0=(i==4?0.:(j-1.5)*.24);float a=after(t,4.6)*(.65+.35*sin(T*70.));fl+=a;float ty=i<4?AT.y:AT.y;float on=ss(ty-.03,ty+.03,p.y);float d=bolt(p.y,p.x-x0,j*7.+2.,.34*ss(0.,.45,p.y-ty));
  c+=(vec3(1.,1.,.94)*.0032/(d+.0012)+A*.012/(d+.013))*on*a;float d2=bolt(p.y+.3,p.x-x0-(p.y-ty-.45)*.8*(h1(j)-.5)*2.,j*5.+9.,.25);c+=A*.004/(d2+.004)*ss(ty+.1,ty+.45,p.y)*a;
  c+=vec3(1.,1.,.85)*exp(-length((q-vec2(x0,0.))*vec2(1.,1.4))*9.)*a;lit=max(lit,step(0.,t)*ss(.10+max(t,0.)*.5,max(t,0.)*.5,abs(p.x-x0)));}
 c+=vec3(.14,.155,.19)*cl*cl*(1.6+5.*fl)*ss(-1.1,.6,p.y);c+=A*cl*fl*.22;
 vec3 f=metal(p,vec3(.86,.62,.10),vec3(1.,1.,.88))+vec3(1.)*fl*.4;lay(c,n,f+loopSheen(p)*.6,A*(.55+1.1*fl),lit);
 float s=floor(T*13.);float edge=abs(n.g-.42-(ns(p*34.+s*3.)-.5)*.42);c+=(vec3(1.,1.,.85)*ss(.055,.0,edge)*.9+A*ss(.2,0.,edge)*.25)*ss(.52,.72,ns(vec2(p.x*4.+s*1.7,p.y*5.+s)))*lit*ss(1.6,2.6,T)*(1.-n.r);
 float rn=0.;for(int i=0;i<2;i++){float k=float(i);vec2 g=vec2((p.x+p.y*.14)*(46.+20.*k),p.y*1.2+T*(4.4-k)+h1(floor((p.x+p.y*.14)*(46.+20.*k))+k*40.)*7.);rn+=step(.66,h2(vec2(floor(g.x),floor(g.y)+k*9.)))*ss(.5,.1,abs(fract(g.x)-.5))*ss(0.,.7,fract(g.y));}c+=vec3(.55,.62,.75)*rn*.13*(1.+3.*fl)*(1.-n.b*.8);
}`,

  // Bow stars burn overhead. An arrow of light crosses the dark and writes the name in its wake.
  star_hunter: `
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;c+=vec3(.025,.045,.09)*(1.+fbm(p*2.));c+=vec3(.85,.92,1.)*(mote(p,18.,1.,.06)+mote(p,10.,8.,.05));
 float bw=ss(.2,1.3,T);float pull=ss(1.,1.6,T)*ss(1.78,1.7,T);float ds=0.,ln=0.;vec2 pv=vec2(0.);vec2 ctr=vec2(0.,.68);
 for(int i=0;i<7;i++){float a=(float(i)/6.-.5)*2.3;vec2 o=ctr+vec2(cos(a)*.20-.10,sin(a)*.27);float on=ss(.12*float(i)+.2,.12*float(i)+.4,T);ds+=star(p-o,.009)*on;if(i>0)ln+=exp(-seg(p,pv,mix(pv,o,on))*330.)*on;pv=o;}
 vec2 e0=ctr+vec2(cos(1.15)*.20-.10,-sin(1.15)*.27),e1=ctr+vec2(cos(1.15)*.20-.10,sin(1.15)*.27),nk=ctr+vec2(-.02-.16*pull,0.);ln+=(exp(-seg(p,e0,nk)*380.)+exp(-seg(p,nk,e1)*380.))*ss(1.,1.2,T);float fade=1.-.55*ss(3.,4.,T);c+=(mix(A,vec3(1.),.5)*min(ds,1.6)+A*ln*.75)*fade;
 for(int i=0;i<5;i++){float j=float(i),t=T*(.33+.2*h1(j))+h1(j+4.)*3.;float ph=fract(t);vec2 dr=normalize(vec2(-.6,-1.));vec2 o=vec2((h1(j+floor(t)*2.3)-.1)*1.3,1.25)+dr*ph*2.9;float al=dot(p-o,-dr),ac=length(p-o+dr*al);c+=vec3(.75,.85,1.)*exp(-ac*(230.+500.*max(al,0.)))*ss(.5,0.,al)*step(0.,al)*ss(1.,.7,ph)*.7;}
 float w=ss(1.72,2.55,T)*3.-1.5;vec2 a=vec2(w*H.x,AT.y-H.y*.02);float x=p.x-a.x;float ac=abs(p.y-a.y);float fly=step(1.72,T)*ss(2.75,2.5,T);
 c+=(vec3(1.)*exp(-ac*(150.+260.*max(-x,0.)))*ss(-.75,0.,x)*step(x,0.)*1.5+A*exp(-ac*20.)*ss(-.9,0.,x)*step(x,0.)*.5+vec3(1.)*star(p-a,.018))*fly;
 vec3 n=N(p);float lit=ss(.02,-.10,x)*step(1.72,T);vec3 f=mix(vec3(.55,.70,.98),vec3(1.),ny(p));vec2 g=p*34.,id=floor(g);float h=h2(id);vec2 fr=fract(g)-.5;f+=vec3(1.)*.012/(dot(fr,fr)+.012)*step(.84,h)*(.5+.5*sin(T*4.+h*60.));
 lay(c,n,f+loopSheen(p)*.6,A*(.65+1.4*exp(-abs(x+.12)*7.)*fly),lit);float dst=mote(p+vec2(T*.03,0.),26.,2.,.16)+mote(p-vec2(0.,T*.04),15.,6.,.13);c+=mix(A,vec3(1.),.5)*dst*n.b*lit*ss(3.6,2.4,T)*3.;
}`,

  // Hammer blows shape white-hot metal, and it cools into the name.
  forge_eternal: `
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;float lt=9.,ho=0.;vec2 lp=vec2(0.);for(int i=0;i<4;i++){float j=float(i),t=T-(.55+.45*j);vec2 o=AT+vec2((mod(j,2.)-.5)*.34*(1.-step(2.5,j)),(j-1.5)*.05);if(t>0.){lt=t;lp=o;ho+=.42;c+=vec3(1.,.55,.2)*exp(-abs(length(p-o)-t*1.8)*24.)*exp(-t*5.)*.7;}}
 c+=vec3(.20,.065,.015)*fbm(p*2.+vec2(0.,-T*.35))*(1.4-p.y);c+=vec3(1.,.35,.07)*exp(-length(q*vec2(1.,1.6))*3.)*(.12+.5*exp(-lt*5.));
 float shape=ss(.9,1.95,T);vec2 jl=vec2(0.,.012*exp(-lt*13.)*sin(lt*62.));vec3 n=N(p+jl);vec2 bq=q/vec2(H.x*.74,H.y*.40);float bar=ss(.05,-.05,sdB(bq,vec2(.93,.80))-.12+.22*(fbm(p*6.)-.5));float cool=max(T-2.1,0.);
 float nz=fbm(p*6.);float ingot=bar*(1.-ss(.8,2.05,T));float heat=clamp(ho*.8+.5*exp(-lt*5.)-.25*(nz-.3),0.,1.05);c=mix(c,fire(heat)*(.75+.5*nz),ingot*ss(.35,.6,T));
 float h=clamp(1.15-cool*.52+(nz-.5)*.7,0.,1.1);vec3 st=metal(p,vec3(.36,.30,.28),vec3(1.,.90,.78));vec3 f=mix(st,fire(h)*1.1,ss(.12,.65,h));float vein=pow(1.-abs(2.*fbm(p*9.+T*.06)-1.),9.);f+=vec3(1.,.45,.10)*vein*(.45+.35*sin(T*2.))*ss(3.,4.,T);
 lay(c,n,f+loopSheen(p)*.5,vec3(1.,.42,.10)*(.45+1.*h),shape);
 if(lt<1.6)for(int i=0;i<24;i++){float m=float(i)+floor(lp.x*50.+lp.y*90.)*3.,a=h1(m)*2.*PI,v=.5+1.3*h1(m+.5);float t=lt;vec2 dr=vec2(cos(a),sin(a)*.8+.35)*v;vec2 o=lp+dr*(1.-exp(-t*2.2))*.7-vec2(0.,.95*t*t);vec2 vel=normalize(dr*exp(-t*2.2)*1.6-vec2(0.,1.9*t)+1e-4);float d=seg(p,o,o-vel*.05*exp(-t));c+=(vec3(1.,.92,.65)*exp(-d*430.)*1.8+vec3(1.,.42,.08)*exp(-d*60.)*.4)*ss(1.2,.2,t+.4*h1(m+2.));}
 c+=vec3(1.,.8,.5)*star(p-lp,.045)*exp(-lt*10.);c+=vec3(1.,.45,.12)*mote(p+vec2(.05*sin(p.y*5.+T),-T*.22),9.,3.,.06)*ss(1.8,2.6,T);
}`,

  // One note becomes a chord. Rings of sound gather the name out of silence.
  voice_of_creation: `
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;float l=length(q*vec2(1.,1.15)),an=atan(q.y,q.x);vec3 pr=.55+.45*cos(vec3(0.,2.1,4.2)+l*6.-T*1.6+an);vec3 K=mix(A,pr,.45);float amp=ss(.1,1.7,T);
 for(int i=0;i<6;i++){float j=float(i);float r=fract(T*.30+j/6.)*1.35;float wob=.018*amp*sin(an*(5.+j)+T*(3.+j));c+=K*exp(-abs(l-r-wob)*(70.-30.*r))*ss(0.,.1,r)*ss(1.35,.5,r)*amp*(.62-.38*ss(3.,4.2,T));}
 c+=K*.15*fbm(p*2.+vec2(fbm(p*2.+T*.1)*1.5,T*.1))*1.7;float hum=ss(.2,1.,T)*ss(2.1,1.7,T);
 for(int i=0;i<5;i++){float j=float(i)-2.;float y=AT.y+(.05+.05*abs(j))*sin(p.x*(9.+3.*j)+T*(7.+j*2.))*hum*exp(-p.x*p.x*7.);c+=mix(K,vec3(1.),.4)*(exp(-abs(p.y-y)*260.)+.16*exp(-abs(p.y-y)*28.))*ss(.1,.5,T)*ss(2.45,1.9,T)*.8;}
 float k=T-1.95;float a=.16*exp(-max(k,0.)*2.1);vec2 o=vec2(a*sin(p.y*30.-T*9.),a*.35*sin(p.x*22.+T*8.));vec3 n0=N(p+o),n1=N(p+o*1.6+vec2(a*.12,0.)),n2=N(p-o*.7-vec2(a*.12,0.));float m=ss(0.,.7,k-abs(p.x)*.35);
 vec3 sp=vec3(n1.r,n0.r,n2.r);vec3 n=vec3(max(n0.r,max(n1.r,n2.r)*ss(.004,.04,a)*.6),n0.g,n0.b);vec3 f=mix(vec3(.80,.62,1.),vec3(1.),ny(p));f=mix(f,f*(.72+.5*pr),.6);f=mix(f,sp*1.1,ss(.01,.08,a)*.7);
 lay(c,n,f+loopSheen(p)*.6,K*(.68+.16*sin(T*2.4)),m);c+=mix(K,vec3(1.),.4)*exp(-abs(l-max(k,0.)*1.3)*15.)*after(k,1.9);
 c+=mix(K,vec3(1.),.4)*mote(p-vec2(.03*sin(T+p.y*6.),T*.08),9.,5.,.07)*.75*ss(1.8,3.,T);
}`,

  // A pulse under the soil. Roots reach up, wrap the dark, and the name blooms.
  heart_of_the_world: `
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;float l=length(q);float bt=mod(T+.25,1.05);float pul=exp(-bt*6.)+.6*exp(-pow((bt-.22)*13.,2.));c+=vec3(.06,.05,.03)*fbm(p*3.)*1.2;c+=A*exp(-l*3.)*(.14+.32*pul)*ss(.1,.8,T);
 float g=ss(.35,2.1,T)*2.2;vec2 w=q+.10*vec2(fbm(q*3.+5.)-.5,fbm(q*3.+11.)-.5);float a=atan(w.y,w.x),wl=length(w);float rt=0.,pl=0.;
 for(int i=0;i<3;i++){float j=float(i),k=5.+j*4.;float z=a*k/(2.*PI)+.42*sin(wl*(6.+3.*j)+j*2.)+.2*(fbm(w*5.+j*7.)-.5);float d=abs(fract(z)-.5)*wl*2.*PI/k;float th=(.020-.005*j)*ss(g-.0,g-.8,1.25-wl)*ss(.04,.25,wl);float e=ss(.003,-.003,d-th)*step(.001,th);rt=max(rt,e*(1.-.7*clamp(d/max(th,.001),0.,1.)));pl+=e*pow(.5+.5*sin(wl*9.-T*6.),6.);}
 float away=1.-.68*ss(2.7,3.8,T);c=mix(c,mix(vec3(.10,.065,.04),vec3(.44,.32,.20),rt)*(.75+.5*fbm(p*vec2(30.,12.))),ss(0.,.3,rt)*.92*away);c+=A*pl*.85*away;
 c=mix(c,c*.35+A*.05,exp(-l*4.)*ss(1.6,2.4,T));vec3 n=N(p);float gr=ss(1.75,3.1,T)*1.5-.15;float m=ss(0.,.14,gr-l*.95-fbm(p*8.)*.4);vec3 f=mix(vec3(.50,.80,.30),vec3(.98,1.,.88),ny(p));float vn=pow(1.-abs(2.*fbm(p*11.)-1.),8.);f=mix(f,vec3(.20,.42,.12),vn*.5);
 lay(c,n,f+loopSheen(p)*.6,A*(.50+.45*pul),m);c+=mix(A,vec3(1.,1.,.8),.4)*ss(.14,.0,abs(gr-l*.95-fbm(p*8.)*.4))*(n.g+.2*n.b)*ss(1.75,2.,T)*ss(3.4,2.8,T);
 for(int i=0;i<13;i++){float j=float(i),v=h1(j+3.),t=T-2.3-.07*j;if(t<0.)continue;float b=h1(j)*6.28;vec2 o=vec2(cos(b)*.75,sin(b)*.55+.15)*(1.-exp(-t*1.1))*(.5+.7*v)+vec2(.05*sin(T*1.5+j),-.035*t);vec2 z=rot(T*(.6+v)+j*2.)*(q-o);z.x/=.35+.65*abs(cos(T*1.5+j));float s=.024+.02*v;z/=s;float d=(length(vec2(abs(z.x)+.62,z.y))-1.)*s;c=mix(c,mix(A*.75,vec3(.98,.86,.92),step(.6,v))*(.85+.3*z.y),ss(.002,-.002,d)*ss(0.,.3,t)*(1.-.75*n.b));}
 c+=vec3(.8,1.,.55)*mote(p-vec2(.03*sin(T+p.y*4.),T*.06),9.,5.,.06)*.7*ss(1.8,3.,T);
}`,

  // Line after line of handwriting fills the dark, then one stroke of light writes the name.
  scribe_of_eternity: `
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;c+=A*.13*fbm(p*2.2+vec2(0.,T*.06))*1.4;c+=vec3(.10,.08,.05)*fbm(p*9.)*.35;float away=1.-.72*ss(1.8,3.,T);
 for(int i=0;i<11;i++){float n=float(i),y=.86-n*.17+.02*T;float x=(p.x+(y-p.y)*.45)*17.+n*31.;float w=ss(-.03,.05,ns(vec2(x*.42,n*7.))-.36);
  float line=y+.034*sin(x*5.2+3.*ns(vec2(x*.8,n)))*(.25+1.1*ns(vec2(x*1.7,n+4.)))+.010*sin(x*10.3);float d=abs(p.y-line)*.55;
  float t=(T-.15-n*.13)*2.6-1.1;float on=ss(.02,-.02,p.x-t);c+=mix(A,vec3(1.,.96,.86),.35)*(exp(-d*210.)*.75+exp(-d*34.)*.10)*w*on*away;
  c+=vec3(1.,.97,.88)*exp(-length((p-vec2(t,line))*vec2(1.,1.4))*46.)*step(-1.,t)*step(t,1.)*away;}
 c*=1.-.45*exp(-dot(q,q)*5.)*ss(1.5,2.3,T);
 float w=ss(1.75,3.15,T)*2.5-1.25,x=(p.x+p.y*.10)/H.x;float lit=ss(.025,-.025,x-w);vec3 n=N(p);
 vec3 f=mix(vec3(.30,.78,.74),vec3(1.,.99,.93),ny(p));float wet=ss(.75,0.,w-x);f+=vec3(.5,.7,.65)*wet;
 lay(c,n,f+loopSheen(p)*.6,A*(.65+.7*wet),lit);
 float nib=ss(1.7,1.85,T)*ss(3.25,3.1,T);vec2 o=vec2(w*H.x,AT.y+.09*sin(w*13.));c+=(vec3(1.,.97,.88)*star(p-o,.03)+A*exp(-length(p-o)*13.)*.8)*nib;
 c+=mix(A,vec3(1.),.4)*mote(p+vec2(T*.03,-T*.05),10.,6.,.05)*.6*ss(2.2,3.2,T);
}`,

  // Masks turn out of the dark to look at you. The last one falls away and the name is behind it.
  master_of_masquerades: `
float face(vec2 q){float o=length(q*vec2(1.18,q.y<0.?.80:1.))-.42;vec2 e=vec2(abs(q.x)-.17,q.y-.06);e=rot(.28)*e;float eye=length(e*vec2(1.,2.3))-.095;float mo=max(abs(length(q-vec2(0.,-.10))-.17)-.014,q.y+.16);return max(o,-min(eye,mo));}
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;float l=length(q);c+=A*.22*fbm(p*2.+vec2(T*.08,T*.05))*exp(-l*.6)*1.7;
 for(int i=0;i<9;i++){float n=float(i),a=n*.698+T*.16,t=T-.25-n*.13;vec2 o=vec2(cos(a)*.44,sin(a)*.66);float s=.24+.07*h1(n+3.);
  float turn=cos(3.14*(1.-ss(0.,.9,t)));vec2 z=rot(.18*sin(T*.9+n*2.))*(q-o)/s;z.x/=max(abs(turn),.06);float d=face(z)*s;float on=ss(0.,.3,t)*(1.-.62*ss(2.3,3.3,T));
  vec3 m=mix(A*.35,mix(A,vec3(1.,.96,1.),.62),ss(-.45,.45,z.y-z.x*.5))*(turn<0.?.35:1.);c=mix(c,m,ss(.004,-.004,d)*on*.85);c+=A*exp(-max(d,0.)*30.)*.20*on;}
 float k=T-2.05;vec2 z=rot(max(k,0.)*.7)*(q+vec2(-.12*max(k,0.),.95*max(k,0.)*max(k,0.)));float g=.95-.05*ss(1.,2.,T);float big=face(z/g)*g;float hold=ss(.8,1.5,T)*ss(1.1,.6,k);
 vec3 n=N(p);vec3 f=metal(p,vec3(.50,.28,.82),vec3(1.,.95,1.));lay(c,n,f+loopSheen(p)*.6,A*(.7+.8*after(k,1.6)),ss(-.15,.6,k));
 vec3 por=mix(vec3(.30,.20,.44),vec3(.99,.95,1.),ss(-.42,.46,q.y-q.x*.4))*(.93+.07*fbm(p*7.));por+=vec3(1.)*exp(-abs(big)*60.)*.25;c=mix(c,por,ss(.004,-.004,big)*hold);
 c+=A*exp(-max(big,0.)*13.)*.45*hold;c+=A*exp(-abs(l-max(k,0.)*1.4)*20.)*after(k,2.4);
 c+=mix(A,vec3(1.),.4)*mote(p+vec2(.03*sin(T+p.y*5.),T*.05),9.,8.,.06)*.6*ss(2.3,3.3,T);
}`,

  // Five cards are dealt out of the dark. They turn over together, and every one is yours.
  hand_of_destiny: `
void fx(vec2 p,inout vec3 c){
 vec2 q=p-AT;float l=length(q),an=atan(q.y,q.x);float k=T-2.;c+=vec3(.13,.07,.02)*fbm(p*2.+T*.04)*1.3;c+=A*pow(.5+.5*cos(an*10.+T*.3),4.)*exp(-l*1.4)*.42*ss(0.,.6,k);
 float dim=1.-.66*ss(.4,1.4,k);
 for(int i=0;i<5;i++){float n=float(i)-2.,t=ss(0.,.55,T-.25-(n+2.)*.2);float a=-n*.24*ss(1.1,1.7,T);vec2 o=mix(vec2(n*.5,-1.9),vec2(n*.17,-.02-.035*n*n),t);
  vec2 z=rot(-a-(1.-t)*2.5)*(q-o);float fl=cos(3.14*ss(-.45,.15,k-abs(n)*.05));z.x/=max(abs(fl),.04);float d=sdB(z,vec2(.145,.225))-.016;float in_=ss(.003,-.003,d);
  vec3 back=mix(vec3(.20,.05,.07),vec3(.42,.12,.10),step(.5,fract((z.x+z.y)*13.))*.5+step(.5,fract((z.x-z.y)*13.))*.5);
  float su=min(length(z-vec2(-.030,.0))-.042,min(length(z-vec2(.030,.0))-.042,length(z-vec2(0.,.052))-.042));su=min(su,max(abs(z.x)-.010-max(-z.y-.03,0.)*.25,abs(z.y+.055)-.045));
  vec3 fr=mix(vec3(1.,.95,.84),vec3(.80,.42,.05),ss(.003,-.003,su));vec3 m=fl>0.?back:fr;m=mix(m,A,ss(.006,.002,abs(d+.016)));
  c=mix(c,vec3(0.),ss(.05,-.02,d)*.45*t);c=mix(c,m*dim*(.72+.28*ss(-.3,.3,z.y)),in_*t);c+=A*exp(-max(d,0.)*28.)*.30*t*dim*(1.-in_);}
 vec3 n=N(p);vec3 f=metal(p,vec3(.80,.40,.06),vec3(1.,.97,.80));lay(c,n,f+loopSheen(p),A*(.7+1.2*after(k-.4,2.)),ss(.35,1.,k-abs(p.x)*.4));
 c+=vec3(1.,.92,.7)*star(q,.07)*after(k-.1,4.);c+=A*exp(-abs(l-max(k-.1,0.)*1.4)*20.)*after(k-.1,2.3);
 c+=mix(A,vec3(1.),.4)*mote(p-vec2(0.,T*.07),10.,2.,.06)*.7*ss(2.3,3.2,T);
}`,

  // The sun goes down, and the dark holds for a breath. Then it comes back up with a name.
  undying_sun: `
void fx(vec2 p,inout vec3 c){
 float k=T-1.55;float y=k<0.?mix(.10,-1.7,pow(ss(.1,1.35,T),1.4)):mix(-1.7,AT.y,1.-pow(1.-clamp(k/1.15,0.,1.),3.));vec2 q=p-vec2(0.,y);float l=length(q),an=atan(q.y,q.x);
 float r=.40+.17*ss(.6,1.7,k)+.010*sin(T*2.2);vec2 u=q/max(l,.001);float up=ss(0.,1.1,k);float day=ss(-1.6,.1,y);c+=mix(vec3(.10,.02,.05),vec3(.42,.13,.05),ss(.9,-.9,p.y))*fbm(p*vec2(1.2,3.)+vec2(T*.1,0.))*1.5*day;
 float fl=fbm(u*3.+q*2.-u*T*.9+3.)+.5*fbm(u*5.+q*3.-u*T*1.3+9.);float ray=pow(.5+.5*cos(an*14.+2.*fbm(u*2.+T*.3)),3.);
 c+=fire(clamp(1.25-(l-r)*3.6+(fl-.75)*.9,0.,1.))*ss(-.02,.02,l-r)*exp(-max(l-r,0.)*3.4)*(1.15-.45*ss(.8,1.8,k))*mix(vec3(1.),vec3(1.,.66,.34),ss(.8,1.8,k));c+=A*ray*exp(-max(l-r,0.)*1.9)*.38*ss(r,r+.1,l)*up;
 float gr=fbm(q*7.+vec2(T*.15,-T*.1));vec3 disc=mix(vec3(1.,.42,.10),vec3(1.,.86,.48),ss(.25,.75,gr))*(.72+.45*sqrt(max(1.-l*l/(r*r),0.)));c=mix(c,disc*(1.-.55*ss(1.1,2.,k)),ss(.006,-.006,l-r));
 float ho=exp(-abs(p.y+.62)*26.);c+=vec3(1.,.55,.22)*ho*exp(-abs(p.x)*1.3)*(bump(T,1.1,4.)*.7+bump(k,.32,5.)*1.5);
 vec3 n=N(p);float m=ss(.75,1.6,k-abs(p.x)*.3);vec3 f=mix(vec3(1.,.74,.30),vec3(1.,1.,.94),ny(p));lay(c,n,f+loopSheen(p)*.6,mix(A,vec3(1.,.6,.2),.4)*(.65+.12*sin(T*2.2)),m);
 c+=vec3(1.,.55,.18)*mote(p+vec2(.05*sin(p.y*5.+T),-T*.16),9.,7.,.06)*.9*ss(1.9,2.9,T);
}`,
}
