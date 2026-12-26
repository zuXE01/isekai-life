// One smooth pull effect per pathway tarot card. Each `fx` paints the whole scene into `c`.
// p: screen position, y from -1 to 1. H: half the card. T: seconds. F(q)/B(q): card front/back at q, alpha 0 outside.
export const LENGTH = 4.6

export const common = `precision highp float;
uniform vec2 R,H; uniform float T; uniform sampler2D uF,uB; uniform vec3 A;
#define PI 3.14159265
#define BONE vec3(.86,.83,.76)
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h2(p);return vec2(n,h2(p+n+17.));}
float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
mat2 rot(float a){float s=sin(a),k=cos(a);return mat2(k,-s,s,k);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*ns(p);p=rot(.6)*p*2.03+7.1;a*=.5;}return v;}
float sdB(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
vec4 F(vec2 q){return vec4(texture2D(uF,q/H*.5+.5).rgb,ss(.003,-.003,sdB(q,H)));}
vec4 B(vec2 q){return vec4(texture2D(uB,q/H*.5+.5).rgb,ss(.003,-.003,sdB(q,H)));}
void put(inout vec3 c,vec4 l){c=mix(c,l.rgb,clamp(l.a,0.,1.));}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 fire(float h){return clamp(vec3(h*2.2,h*h*1.7,h*h*h*h*1.3),0.,1.6);}
// soft drifting motes, one per grid cell
float mote(vec2 p,float s,float seed,float z){vec2 g=p*s,i=floor(g),f=fract(g)-.5;vec2 o=(h22(i+seed)-.5)*.55;
 float t=.55+.45*sin(T*(1.+3.*h2(i+seed+3.))+6.3*h2(i+seed+9.)),d=length(f-o);
 return (pow(ss(z,0.,d),3.)+.25*ss(z*2.2,0.,d))*t*step(.5,h2(i+seed+5.));}
float star(vec2 p,float z){float d=length(p);return z*z/(d*d+z*z*.4)*.5+ss(z*7.,0.,abs(p.x))*ss(z*.5,0.,abs(p.y))+ss(z*7.,0.,abs(p.y))*ss(z*.5,0.,abs(p.x));}
float cardGlow(vec2 p,float k){return exp(-max(sdB(p,H),0.)*k);}
`

export const effects = {
  chronicler: ['Drowned in ink', 'Black ink runs down the card, then drains away and leaves the picture behind. Loose pages turn in the dark.', `
float page(vec2 p,float i,out float sh){float s=h1(i+2.),t=T*(.12+.1*s)+h1(i)*9.;vec2 o=vec2((h1(i+4.)-.5)*1.1+.12*sin(t*3.),mod(t+s,2.6)-1.3);
 p=rot(t*2.+i)*(p-o);float f=cos(t*4.+i*2.);p.x/=max(abs(f),.08);sh=.45+.4*f;return ss(.004,-.004,sdB(p,vec2(.055,.08)+.03*s))*(.5+.5*ss(.0,.03,abs(fract(p.y*28.)-.5)-.1));}
void fx(vec2 p,inout vec3 c){
 c+=A*.22*exp(-3.*length(p-vec2(-.1,.55)))*(1.+.2*sin(T));c+=A*.05*fbm(p*2.+T*.1);
 for(int i=0;i<9;i++){float sh,m=page(p,float(i),sh);c=mix(c,BONE*sh*.42,m*.85*ss(0.,.7,T));}
 vec4 f=F(p),b=B(p);c+=A*.16*cardGlow(p,7.);
 float col=ns(vec2(p.x*8.,3.))*.55+ns(vec2(p.x*25.,7.))*.3+.05*sin(p.y*30.);
 float y=(p.y+H.y)/(2.*H.y);float lvl=1.15-ss(.5,1.9,T)*1.*(1.3+col)+.06*(1.-ss(.3,.5,T));
 float ink=ss(-.004,.006,y-lvl);
 float n=fbm(p*5.+vec2(0.,.3))*.75+.25*(1.-y);float w=ss(1.35,3.2,T)*1.25-.1;float wash=ss(-.02,.13,w-n);
 vec3 k=vec3(.012,.016,.02)+A*.35*pow(max(0.,1.-abs(y-lvl)*22.),3.)*b.a;k+=A*.10*pow(fbm(p*9.+vec2(0,T*.5)),4.)*3.;
 vec3 face=mix(b.rgb,k,ink);face=mix(face,f.rgb,wash);
 face+=A*1.1*ss(.10,.0,abs(w-n-.02))*ink*ss(1.35,1.6,T)*ss(3.5,2.9,T);
 put(c,vec4(face,f.a));
 // drips below the card
 float dx=p.x*14.;float id=floor(dx);float L=h1(id)*.26*ss(1.3,2.4,T)*ss(4.6,3.4,T);
 float dr=ss(.36,.22,abs(fract(dx)-.5)+.12*ss(0.,1.,(-H.y-p.y)/max(L,.01)))*step(p.y,-H.y+.004)*ss(-.01,.01,p.y+H.y+L)*step(abs(p.x),H.x-.02);
 c=mix(c,vec3(.02,.028,.032)+A*.12,dr);
}`],

  masked_one: ['The mask breaks', 'Violet light leaks through hairline cracks until the card back shatters like porcelain and falls away.', `
vec2 pt(int i){float n=float(i);return vec2(h1(n+.7)-.5,h1(n*1.7+3.1)-.5)*2.*H*.96;}
void fx(vec2 p,inout vec3 c){
 float sm=fbm(p*2.2+vec2(T*.12,-T*.2));c+=A*.30*sm*sm*exp(-1.3*length(p));c+=A*.22*cardGlow(p,6.);
 float go=max(T-1.75,0.);vec4 f=F(p);
 put(c,vec4(f.rgb*ss(1.7,2.7,T)+A*exp(-go*2.2)*.5*step(.001,go),f.a));
 float shake=ss(.9,1.7,T)*step(T,1.75)*.006;
 for(int i=0;i<13;i++){vec2 s=pt(i);float e=h1(float(i)+20.),g=max(go-e*.28-.25*(.5-s.y/H.y*.5),0.);
  vec2 off=vec2(s.x*.9+(e-.5)*.4,.25+.2*e)*g-vec2(0.,1.9)*g*g;off+=shake*vec2(sin(T*70.+e*9.),cos(T*63.));
  float an=(e-.5)*7.*g;vec2 q=rot(an)*(p-s-off);q.x/=max(.15,abs(cos(g*(2.+4.*e))));q=q*(1.+g*.15)+s;
  vec2 o3=vec2(.03*(ns(q*14.)-.5));float d0=length(q-s+o3),d1=9.;
  for(int j=0;j<13;j++){if(j==i)continue;d1=min(d1,(dot(q+o3-pt(j),q+o3-pt(j))-d0*d0)/(2.*length(pt(j)-s)));}
  float ed=d1*1.6;if(ed<0.)continue;vec4 b=B(q);
  vec3 po=mix(b.rgb,BONE*(.62+.25*fbm(q*4.)),.55);
  float grow=ss(.3,1.6,T)*1.1;float cr=ss(.022,.0,ed)*step(length(q-vec2(.05,.12)),grow)*b.a;
  po=mix(po,vec3(.03),ss(.012,.004,ed)*step(length(q-vec2(.05,.12)),grow));
  po+=A*2.2*cr*(.4+.6*ss(.8,1.7,T));po*=.7+.3*cos(g*(2.+4.*e));
  put(c,vec4(po,b.a*ss(1.9,1.1,g)));
 }
 c+=A*1.3*exp(-pow((T-1.78)*7.,2.))*exp(-2.*length(p));
 c+=mix(A,BONE,.5)*mote(p+vec2(0.,T*.10),9.,4.,.10)*.7*ss(1.8,2.6,T);
}`],

  gambler: ['The toss', 'The card is flicked into the air like a coin and spins in front of a burning eclipse. It lands your way up.', `
void fx(vec2 p,inout vec3 c){
 float r=clamp((T-.7)/2.1,0.,1.),e=1.-pow(1.-r,2.4);float land=ss(2.75,2.85,T);
 vec2 o=vec2(0.,.12);float R0=mix(.40,.80,ss(2.6,3.5,T))*ss(0.,.8,T);vec2 q=p-o*(1.-land);float l=length(q),an=atan(q.y,q.x);
 float ray=fbm(vec2(an*3.2+T*.1,l*2.-T*.7))*.6+fbm(vec2(an*9.,T*.35))*.4;ray=mix(ray,fbm(vec2((an-2.*PI*sign(an))*3.2+T*.1,l*2.-T*.7)),ss(2.6,PI,abs(an))*.5);
 float cor=exp(-max(l-R0,0.)*(9.-6.*ray))*ss(-.012,.01,l-R0);c+=A*cor*(.35+1.1*ray)*1.1;c+=vec3(1.,.85,.55)*exp(-abs(l-R0)*85.)*1.1;
 c+=vec3(.05,.10,.13)*fbm(p*2.5+3.)*.8;c+=vec3(.7,.75,.9)*mote(p,13.,2.,.06)*.6;c*=mix(1.,ss(R0-.02,R0,l),.85*step(l,R0));
 float th=PI*(1.+7.*e);float k=cos(th),s=sin(th);
 vec2 w=p-vec2(0.,.20*sin(PI*clamp(r*1.05,0.,1.)));w/=1.-.10*sin(PI*r);
 w=rot(.22*sin(PI*r)*sin(T*2.))*w;
 // turn about the vertical axis with a little perspective
 float z=w.x*s/max(abs(k),.02)*sign(k)*.45;float pe=1.+clamp(z,-.4,.4);vec2 u=vec2(w.x/max(abs(k),.015)*pe,w.y*pe);
 vec4 t=k>0.?F(u):B(u);float shade=.35+.75*abs(k);t.rgb=t.rgb*shade+vec3(1.,.8,.45)*pow(abs(s*k)*2.,6.)*.13*(1.-land);
 c*=1.-.6*exp(-max(sdB(w,vec2(H.x*abs(k),H.y)),0.)*14.);
 put(c,t);
 float edge=exp(-abs(w.x)*260.)*ss(.05,.0,abs(k))*ss(.0,-.01,abs(w.y)-H.y);c+=vec3(1.,.8,.4)*edge*1.5;
 float hit=max(T-2.8,0.);float rg=exp(-abs(sdB(p,H)-hit*1.1)*40.)*exp(-hit*3.)*step(.001,hit);c+=vec3(1.,.78,.4)*rg*1.4;
 for(int i=0;i<16;i++){float n=float(i),a=n*2.4,v=.5+.6*h1(n);vec2 g=vec2(cos(a)*H.x,sin(a)*H.y)+vec2(cos(a),sin(a))*v*hit*(1.-.25*hit)-vec2(0.,.5*hit*hit);
  float sp=abs(cos(hit*9.+n));float d=length((p-g)/vec2(max(sp,.15),1.));c+=vec3(1.,.8,.42)*step(.001,hit)*ss(1.7,.4,hit)*(ss(.018,.010,d)*(.4+sp)+.0006/(d*d+.0012));}
}`],

  ember: ['Burned through', 'A flame catches at the bottom edge and eats upward. The picture is what survives the fire.', `
void fx(vec2 p,inout vec3 c){
 float y=(p.y+H.y)/(2.*H.y);float n=fbm(p*4.+3.)*.42+fbm(p*13.)*.12;float th=ss(.7,3.1,T)*1.62-.12;float d=th-(y+n);
 vec2 hz=vec2(ns(vec2(p.x*9.,p.y*7.-T*4.))-.5,0.)*.012*ss(.3,1.,T)*ss(3.6,2.8,T);
 c+=vec3(.30,.03,.015)*(fbm(p*2.+vec2(0.,-T*.25))*.9)*ss(1.3,-.9,p.y)*ss(0.,1.,T);
 vec4 f=F(p+hz),b=B(p+hz);c+=vec3(.55,.13,.03)*cardGlow(p,6.)*(.25+.5*ss(.5,1.6,T))*(.85+.15*sin(T*9.));
 vec3 bk=b.rgb*mix(1.,.08,ss(-.24,-.02,d));bk+=fire(ss(-.13,.0,d)*(.5+.6*fbm(p*18.+T)))*1.1;
 vec3 fr=f.rgb*ss(.0,.22,d)+fire(ss(.16,.0,d)*.95);
 put(c,vec4(mix(bk,fr,ss(-.004,.012,d)),f.a));
 // tongues of flame that follow the burning line
 float line=(th-.30)*2.*H.y-H.y;float up=p.y-line;
 float fl=fbm(vec2(p.x*6.+sin(T)*.4,p.y*3.2-T*2.6))+.35*fbm(vec2(p.x*15.,p.y*8.-T*4.6));
 float act=ss(-H.y-.12,-H.y+.02,line)*ss(H.y+.02,H.y-.28,line);float body=fl*1.15-abs(up-.05)*2.5-.44-ss(H.x*.7,H.x*1.25,abs(p.x))*.6;
 c+=fire(clamp(body*1.9,0.,.92))*act;
 for(int i=0;i<3;i++){float s=float(i);vec2 q=p+vec2(.07*sin(p.y*4.+T*1.3+s*2.),-T*(.22+.12*s));c+=vec3(1.,.42,.10)*mote(q,6.+s*4.,s*7.,.07)*1.3*ss(.4,1.5,T);}
}`],

  blade_sovereign: ['One cut', 'Rain, silence, a single line of light. The card back slides apart before anyone sees the sword.', `
void fx(vec2 p,inout vec3 c){
 vec2 g=normalize(vec2(.42,1.)),nm=vec2(g.y,-g.x);float L=dot(p,nm),M=dot(p,g);float cut=1.45,k=max(T-cut,0.);
 float gap=ss(0.,1.3,k)*.95;
 float still=1.-.93*ss(1.0,1.35,T)*ss(1.75,1.45,T);
 c+=vec3(.05,.065,.085)*fbm(p*vec2(2.,3.)+vec2(T*.15,0.))*1.6;c+=A*.35*exp(-abs(L)*3.2)*ss(0.,.9,k);
 float rain=0.;for(int i=0;i<3;i++){float s=float(i);vec2 q=vec2((p.x+p.y*.10)*(38.+22.*s),p.y*(1.1-.2*s)+T*(4.2-s)+h1(floor((p.x+p.y*.10)*(38.+22.*s))+s*50.)*7.);
  float on=step(.62,h2(vec2(floor(q.x),floor(q.y)+s*9.)));rain+=on*ss(.5,.1,abs(fract(q.x)-.5))*ss(0.,.7,fract(q.y))*ss(1.,.9,fract(q.y))*(.5-.12*s);}
 rain*=ss(gap*.30,gap*.42+.02,abs(L)+.02*ns(p*20.));
 vec4 f=F(p);c+=A*.12*cardGlow(p,8.);put(c,vec4(f.rgb*(.15+.85*ss(.25,1.5,k)),f.a*step(.0001,k)));
 float sl=ss(.28,1.5,k);sl=sl*sl*.95;
 for(int i=0;i<2;i++){float sd=i==0?1.:-1.;vec2 q=p-nm*sd*(sl+.004*step(.05,k))-g*sd*(sl*-.55+.03*ss(.05,.3,k));q=rot(sd*sl*.35)*q;
  float side=dot(q,nm)*sd;vec4 b=B(q);b.rgb+=A*1.8*exp(-max(side,0.)*90.)*step(.0001,k)*ss(1.5,.2,k);b.a*=k>0.?step(0.,side):(sd>0.?1.:0.);b.a*=ss(1.6,1.1,k);put(c,b);}
 c+=vec3(.62,.72,.85)*rain*.30*still;
 float len=ss(0.,.09,k)*2.6;float bl=exp(-abs(L)*(130.+500.*k))*step(abs(M+.9-len*.75),len*.75)*exp(-k*3.8)*step(.0001,k);
 c+=vec3(.9,.97,1.)*bl*2.6+A*exp(-abs(L)*16.)*exp(-k*5.)*step(.0001,k)*.9;
}`],

  eternal_arcana: ['The eye opens', 'Star by star, a constellation is drawn inside turning rings. Then the card opens like a great eye.', `
vec2 sp(int i){float n=float(i);return vec2(h1(n+5.3)-.5,(n+.5)/8.-.5)*vec2(1.35*H.x,1.6*H.y);}
void fx(vec2 p,inout vec3 c){
 float l=length(p),an=atan(p.y,p.x),in_=ss(0.,1.1,T);
 c+=A*.16*fbm(p*2.+T*.06)*in_;c+=vec3(.75,.82,1.)*mote(p+.02*T,15.,3.,.06)*.8;
 float o=ss(1.75,2.95,T);o=o*o*(3.-2.*o);
 for(int i=0;i<4;i++){float n=float(i),rr=(.45+.155*n)*(.75+.25*in_)+o*.05,w=(mod(n,2.)*2.-1.)*T*(.35-.05*n);
  float ring=exp(-abs(l-rr)*240.);float arc=step(fract((an+w)/(2.*PI)),ss(.1*n,1.+.1*n,T));
  float tk=exp(-abs(l-rr-.015)*110.)*ss(.42,.5,abs(fract((an+w)*(12.+6.*n)/(2.*PI))-.5));
  c+=mix(A,BONE,.35)*(ring*.75+tk*.9)*arc;}
 for(int i=0;i<3;i++){vec2 q=rot(T*.12+float(i)*PI/3.)*p;float a=max(abs(q.x)*.866+q.y*.5,-q.y);c+=A*.45*exp(-abs(a-.40)*200.)*in_;}
 c+=A*.25*cardGlow(p,7.);vec4 b=B(p),f=F(p);b.rgb*=.55;
 float st=0.,li=0.;for(int i=0;i<8;i++){vec2 s=sp(i);float on=ss(.25+.16*float(i),.45+.16*float(i),T);st+=star(p-s,.010)*on;
  if(i<7){vec2 e=sp(i+1);float g=ss(.33+.16*float(i),.5+.16*float(i),T);li+=exp(-seg(p,s,mix(s,e,g))*330.)*step(.01,g);}}
 b.rgb+=(mix(A,vec3(1),.45)*min(st,1.6)+A*li*1.2)*ss(2.3,1.8,T);put(c,b);
 float x=p.x/(H.x*1.45);float lid=(1.-x*x)*H.y*2.05*o;float d=lid-abs(p.y)+.012*(ns(vec2(p.x*22.,1.))-.5);
 float m=ss(-.002,.012,d)*step(.001,o);put(c,vec4(f.rgb*(.35+.65*ss(0.,.16+.3*(1.-o),d))+0.,f.a*m));
 float live=step(.001,o)*ss(3.4,2.7,T);c+=mix(A,vec3(1),.35)*exp(-abs(d)*60.)*1.4*live*step(abs(p.x),H.x*1.4);
 float lash=pow(ns(vec2(an*16.,4.)),3.)*exp(-max(-d,0.)*7.)*step(d,0.);c+=A*2.2*lash*live;
 c+=vec3(.85,.92,1.)*star(p,.03)*exp(-pow((T-1.75)*3.6,2.))*1.2;
}`],

  golden_dominion: ['Paid in gold', 'Molten gold fills the card to the brim and sets. A bright sheen crosses it and the gold becomes a portrait, while coins rain.', `
vec3 gold(float v){return mix(vec3(.11,.055,.012),mix(vec3(.80,.50,.12),vec3(1.,.93,.66),ss(.62,1.,v)),ss(.08,.75,v));}
void coins(vec2 p,inout vec3 c,float lay){for(int i=0;i<9;i++){float n=float(i)+lay*20.,s=h1(n+1.),t=T*(.42+.3*s)+s*5.;float on=ss(1.2,1.9,T);
  vec2 o=vec2((h1(n+floor(t)*3.7)-.5)*1.15,1.2-2.5*fract(t));float w=cos(T*(4.+3.*s)+n*2.),r=.028+.022*s;vec2 q=rot(s*2.+T*.5)*(p-o);
  float d=length(vec2(q.x/max(abs(w),.13),q.y));float m=ss(r,r-.004,d)*on;float rim=ss(.003,.0,abs(d-r*.78));
  vec3 g=gold(.38+.5*abs(w)+.35*q.y/r*w-rim*.3);c=mix(c,g*(lay>0.?1.:.6),m*(lay>0.?.95:.8));}}
void fx(vec2 p,inout vec3 c){
 c+=vec3(.16,.09,.02)*fbm(p*2.+T*.05);c+=A*.30*cardGlow(p,5.)*ss(.3,1.8,T);coins(p,c,0.);
 vec4 b=B(p),f=F(p);float lv=-H.y*1.06+2.2*H.y*ss(.35,1.75,T);float wv=.018*sin(p.x*17.+T*6.)+.012*sin(p.x*31.-T*8.);wv*=ss(1.9,1.5,T);
 float d=lv+wv-p.y;float L=lum(f.rgb);float e=.004;
 vec2 gr=vec2(lum(texture2D(uF,(p+vec2(e,0.))/H*.5+.5).rgb)-L,lum(texture2D(uF,(p+vec2(0.,e))/H*.5+.5).rgb)-L);
 float set=ss(1.5,2.1,T);float liq=fbm(p*vec2(5.,3.5)+vec2(fbm(p*3.+T*.5)*1.6,-T*.5));
 float v=mix(.5+.5*sin(liq*15.),.34+.55*L+(gr.x+gr.y)*2.4+.16*sin(liq*9.),set);
 vec3 au=gold(clamp(v,0.,1.));vec3 face=mix(b.rgb,au,ss(-.002,.004,d));face+=vec3(1.,.85,.5)*exp(-abs(d)*75.)*ss(1.9,1.6,T)*.9;
 float sw=(p.x*.55+p.y)/(H.y*1.35);float s=1.25-ss(2.15,3.35,T)*2.6;float q=sw-s;
 face=mix(face,f.rgb,ss(-.01,.09,q));face+=vec3(1.,.90,.62)*(exp(-abs(q)*16.)*1.1+exp(-abs(q+.13)*40.)*.5)*ss(2.1,2.3,T);
 put(c,vec4(face,f.a));vec3 cc=c;coins(p,cc,1.);c=mix(c,cc,1.-ss(2.9,3.6,T)*f.a);
 c+=vec3(1.,.85,.5)*mote(p-vec2(0.,T*.05),10.,6.,.06)*.6*ss(2.,3.,T);
}`],

  abyss: ['Swallowed', 'The card twists down into a black pit. Green eyes open in the dark, and a dim lamp shows who climbed out.', `
float eye(vec2 p,vec2 o,float z,float n){float t=T-1.25-n*.12;float op=ss(0.,.18,t)*ss(3.0,2.5,T-n*.05);op*=1.-.9*exp(-pow((mod(T+n*.7,1.7)-.8)*14.,2.));
 float r=0.;for(int i=0;i<2;i++){vec2 q=(p-o-vec2(float(i)*2.-1.,0.)*z*1.35)/z;q.y+=(float(i)*2.-1.)*q.x*.35;float d=length(vec2(q.x,q.y/max(op*.55,.02)));r+=ss(1.,.55,d)*ss(.08,.2,abs(q.x))+.25*exp(-d*1.4)*op;}return r*op;}
void fx(vec2 p,inout vec3 c){
 float l=length(p);float s=ss(.55,2.0,T);float tw=5.5*s*s;vec2 q=rot(tw*exp(-l*1.6)+s*s*2.)*p*(1.+5.*s*s*s/(l+.35));
 float sm=fbm(rot(T*.25+1.2/(l+.35))*p*3.+vec2(0.,T*.1));
 c+=vec3(.035,.042,.038)*sm*2.2;c+=A*.10*sm*sm*ss(1.2,.2,l);
 vec4 b=B(q);b.rgb*=1.-.85*s;put(c,b);
 float hole=ss(.03,-.05,l-.62*ss(.7,2.,T)*ss(3.3,2.2,T)-.05*(sm-.5));float rim=exp(-abs(l-.62*ss(.7,2.,T))*16.)*ss(.7,1.2,T)*ss(2.3,1.8,T);
 c=mix(c,vec3(.004,.006,.005),hole);c+=A*.35*rim*pow(sm*1.6,3.);
 vec4 f=F(p);float fl=.9+.07*sin(T*11.)+.05*sin(T*23.+1.);vec2 lp=vec2(-.17,.10);float lr=ss(2.05,3.5,T);
 float n=fbm(p*4.+vec2(0.,-T*.3));float lit=ss(0.,.42,lr*1.75-length(p-lp)-.35*n+.0);
 vec3 dark=vec3(.004,.006,.005);vec3 fc=mix(dark,mix(f.rgb*vec3(.55,1.,.6)*1.1,f.rgb,ss(.35,1.,lit))*mix(fl,1.,lr),lit);
 put(c,vec4(fc,f.a*ss(1.75,2.05,T)));c+=A*.55*exp(-7.*length(p-lp))*ss(2.0,2.3,T)*ss(3.7,2.9,T)*fl;
 vec3 E=vec3(.62,1.,.50);c+=E*(eye(p,vec2(-.2,.52),.022,0.)+eye(p,vec2(.22,.34),.030,1.)+eye(p,vec2(-.12,-.18),.036,2.)+eye(p,vec2(.17,-.46),.024,3.)+eye(p,vec2(-.25,-.68),.018,4.)+eye(p,vec2(.05,.78),.016,5.));
 float td=fbm(vec2(atan(p.y,p.x)*3.,l*3.-T*.6));c*=1.-.75*ss(.45,.7,td)*ss(H.x,H.x+.25,sdB(p,H*.4))*ss(1.,2.,T);
}`],

  divine_grace: ['Four heartbeats', 'A small amber heart starts to beat. Each beat sends light along the veins and brings back more of the picture.', `
float bt(float i){return .55+i*.62;}
void fx(vec2 p,inout vec3 c){
 vec2 o=vec2(.02,.06),q=p-o;float l=length(q),an=atan(q.y,q.x);float rad=0.,wave=0.,pul=0.;
 for(int i=0;i<4;i++){float t=T-bt(float(i));if(t>0.){rad+=.225*(1.-exp(-t*6.))*(1.+.18*float(i));wave+=exp(-abs(l-t*1.15)*26.)*exp(-t*2.6);pul+=exp(-t*7.)+.6*exp(-pow((t-.2)*13.,2.));}}
 float after=ss(3.1,3.8,T);pul+=after*pow(max(0.,sin(T*5.07)),12.)*.5;
 c+=vec3(.16,.12,.08)*fbm(p*2.2+vec2(T*.08,0.))*.8;c+=A*.35*exp(-2.6*l)*(.4+pul);
 vec4 f=F(p),b=B(p);c+=A*.22*cardGlow(p,6.)*(.5+pul);
 // veins branch outwards from the heart
 vec2 w=q+.07*vec2(fbm(q*5.)-.5,fbm(q*5.+9.)-.5);float a2=atan(w.y,w.x),l2=length(w);float v=0.;
 for(int i=0;i<3;i++){float k=5.+float(i)*6.;float z=a2*k/(2.*PI)+.55*sin(l2*(11.+4.*float(i))+float(i)*2.);v+=exp(-abs(fract(z)-.5)*l2*(95.+30.*float(i))/k*5.)*ss(.05*float(i),.05*float(i)+.12,l2)*(1.-.22*float(i));}
 float reach=rad*1.25;float vm=ss(reach,reach-.16,l2);
 float n=fbm(p*5.)*.22;float m=ss(0.,.16,rad*1.18-l-n+.05);
 vec3 face=mix(b.rgb*(.5+.2*pul),f.rgb*(1.+.25*pul*(1.-after)),m);
 face+=A*v*vm*(.30+1.0*pul)*ss(3.6,2.9,T);put(c,vec4(face,f.a));c+=A*v*vm*(1.-f.a)*(.35+pul)*.7*(1.-.6*after);
 c+=mix(A,vec3(1),.35)*wave*.75;
 vec2 h=q*9.;h.y-=.12;h/=1.+.22*pul;float hd=length(vec2(h.x,h.y*1.12-sqrt(abs(h.x))*.72))-.62;
 float hs=ss(0.,.4,T)*ss(3.2,2.4,T);c+=(vec3(1.,.87,.6)*ss(.08,-.10,hd)*1.1+A*exp(-max(hd,0.)*3.2)*.75)*hs*(.65+.6*pul);
 c+=vec3(1.,.82,.55)*mote(p-vec2(.03*sin(T+p.y*5.),T*.07),8.,2.,.06)*.8*ss(1.,3.,T);
}`],

  wild_sovereign: ['Claws in the snow', 'Amber eyes watch from a blizzard. Three claws rake down the card and tear the back wide open.', `
float claw(vec2 p,float i){float y=(p.y+H.y)/(2.*H.y);float x=p.x-(i-1.)*.215+.17*(y-.5)+.035*sin(y*5.+i)+.018*(fbm(p*14.+i*5.)-.5)*2.;
 float t=T-1.45-i*.07;float tip=1.12-ss(0.,.26,t)*1.5;float taper=ss(-.05,.25,y-tip)*ss(1.15,.9,y);float w=(.018+.012*sin(y*3.))*step(0.,t)+ss(.42,1.75,t)*.36;w*=mix(taper,1.,ss(.6,1.4,t));return w-abs(x);}
void fx(vec2 p,inout vec3 c){
 c+=vec3(.10,.12,.15)*fbm(p*2.+vec2(T*.5,0.))*1.6*ss(0.,.7,T);
 float ey=ss(.4,.8,T)*ss(2.0,1.6,T);for(int i=0;i<4;i++){float n=float(i);vec2 o=vec2(n<2.?(n*2.-1.)*.30:(n*2.-5.)*.33,n<2.?.80:-.80+.05*n);for(int k=0;k<2;k++){vec2 q=p-o-vec2((float(k)-.5)*.075,0.);q.y+=(float(k)-.5)*q.x*.9;
  float d=length(q/vec2(1.,.55));c+=vec3(1.,.58,.16)*(ss(.017,.010,d)*ss(.0015,.005,abs(q.x))+.0004/(d*d+.0006))*ey;}}
 vec2 sh=vec2(sin(T*61.),cos(T*53.))*.008*exp(-pow((T-1.6)*6.,2.));
 vec4 f=F(p+sh),b=B(p+sh);c+=vec3(.5,.6,.7)*.10*cardGlow(p,6.);
 float d=max(claw(p,0.),max(claw(p,1.),claw(p,2.)));float hit=step(1.45,T);
 b.rgb*=1.-.75*ss(-.05,.0,d)*hit;b.rgb=mix(b.rgb,vec3(.80,.77,.70)*(.65+.5*fbm(p*30.)),ss(-.016,-.006,d)*hit);
 vec3 fr=f.rgb*(.25+.75*ss(0.,.05,d)*ss(1.5,2.6,T)+.0);put(c,vec4(mix(b.rgb,fr,ss(-.001,.003,d)*hit),f.a));
 c+=vec3(1.,.66,.30)*exp(-abs(d)*110.)*exp(-pow((T-1.62)*4.5,2.))*1.5*step(sdB(p,H+vec2(.07)),0.);
 for(int i=0;i<4;i++){float s=float(i);float z=5.+s*4.;vec2 q=p+vec2(T*(.55-.09*s)+.05*sin(T*1.3+p.y*3.),T*(.42-.06*s));c+=vec3(.86,.92,1.)*mote(q,z,s*5.+1.,.13-.015*s)*(.75-.12*s)*mix(1.,.55,ss(2.5,3.5,T));}
 float gust=ss(.55,.9,fbm(vec2(p.x*1.5+T*1.6,p.y*4.+T*.5)));c+=vec3(.55,.62,.7)*gust*.35*ss(3.,1.5,T);
}`],

  endless_evolution: ['It eats the card', 'Something magenta hatches in several places at once. The living cells swell, merge and devour the back.', `
void fx(vec2 p,inout vec3 c){
 float g=ss(.3,3.0,T);float pu=1.+.07*sin(T*7.)*(1.-ss(3.,3.8,T));
 c+=vec3(.12,.06,.09)*fbm(p*2.3+T*.08);vec3 mg=A;
 for(int i=0;i<6;i++){float n=float(i),t=T*(.18+.08*h1(n))+h1(n+3.);vec2 o=vec2((h1(n+floor(t))-.5)*1.1,1.15-2.3*fract(t));vec2 q=rot(T*(.5+h1(n))+n)*(p-o);float r=.02+.03*h1(n+8.);
  float d=max(abs(q.x)*.8+q.y*.6,-q.y*1.1+q.x*.25)-r;c=mix(c,mix(vec3(.75),mg,.35)*(.45+q.y/r*.2),ss(.003,-.003,d)*.8);c+=mg*.25*exp(-max(d,0.)*30.);}
 vec2 wq=p+.02*vec2(sin(p.y*17.+T*3.),cos(p.x*19.-T*2.6));float s=0.,near=9.,id=0.;
 for(int i=0;i<10;i++){float n=float(i);vec2 o=vec2(h1(n+1.3)-.5,(n+.5)/10.-.5)*vec2(1.8*H.x,1.95*H.y);o+=.02*vec2(sin(T*2.+n),cos(T*1.7+n*2.));
  float bd=h1(n+6.)*.9;float r=(.012+.27*ss(bd*.35,1.,g))*pu*ss(bd*.6,bd*.6+.25,T);float d=length(wq-o);s+=r*r/(d*d+.0004);if(d/r<near){near=d/r;id=n;}}
 float m=s-1.;vec4 b=B(p);float z=1.-ss(2.5,3.7,T);vec4 f=F(p+z*.035*vec2(fbm(p*6.+T*.7)-.5,fbm(p*6.-T*.6+4.)-.5)*2.);
 c+=mg*.28*cardGlow(p,6.)*(.6+.3*sin(T*7.)*z);
 b.rgb*=1.-.7*ss(-.55,0.,m);float vn=pow(1.-abs(2.*fbm(p*7.+T*.12)-1.),9.);b.rgb+=mg*vn*1.3*ss(-.85,-.1,m)*ss(.3,1.,T);
 float mem=exp(-abs(m)*6.);vec3 in_=f.rgb*(.25+.75*ss(.0,1.3,m+ss(2.6,3.6,T)*2.));in_+=mg*(.35*vn+.18)*z*ss(2.5,.3,m);
 float nuc=ss(.34,.10,near)*z*ss(2.2,1.2,T);in_+=mg*nuc*.9;
 vec3 face=mix(b.rgb,in_,ss(-.02,.06,m));face+=mix(mg,vec3(1.,.8,.95),.35)*mem*1.25*z;put(c,vec4(face,b.a));
 float out_=sdB(p,H);c+=mg*mem*z*exp(-max(out_,0.)*22.)*(1.-b.a)*.8;
}`],

  sky_piercer: ['Struck by lightning', 'Storm clouds open into a perfect hole. A bolt comes down through it and the card appears from the point of impact.', `
float bolt(vec2 p,float sd,float amp){float y=p.y*2.6;float x=(fbm(vec2(y*1.6,sd))-.47)*amp+(ns(vec2(y*9.,sd+4.))-.5)*amp*.22;return abs(p.x-x);}
void fx(vec2 p,inout vec3 c){
 float ht=1.4,k=max(T-ht,0.);vec2 hp=vec2(0.,.05);vec2 ho=vec2(0.,.80);vec2 q=p-ho;float hl=length(q*vec2(1.,1.5));
 float sw=fbm(rot(.9/(hl+.3)+T*.10)*q*2.6+vec2(0.,T*.05));float hole=.26*ss(.2,1.2,T);
 vec3 cl=vec3(.15,.165,.20)*sw*sw*2.8;cl*=ss(hole-.03,hole+.16,hl+.06*(sw-.5));c+=cl*ss(0.,.8,T);
 c+=A*.65*exp(-abs(hl-hole)*13.)*pow(sw*1.5,2.)*ss(.7,1.3,T);
 float seedT=floor(T*11.);float fl=exp(-k*2.6)*step(.0001,k);
 c+=A*cl*3.*fl;c+=A*.30*cardGlow(p,6.)*(.25+fl);
 vec4 b=B(p),f=F(p);b.rgb*=1.-.35*ss(.6,1.3,T);
 float l=length((p-hp)*vec2(1.15,1.));float an=atan(p.y-hp.y,p.x-hp.x);float jag=(ns(vec2(an*5.+10.,seedT))-.5)*.12+(ns(vec2(an*17.+30.,seedT+7.))-.5)*.05;
 float rr=(1.-exp(-k*1.9))*1.02;float live=ss(1.55,.7,k);float d=rr-l+jag*live;
 vec3 fc=f.rgb*(.55+.45*ss(0.,.3,d))+A*.8*exp(-max(d,0.)*7.)*live;put(c,vec4(mix(b.rgb,fc,ss(-.002,.008,d)*step(.0001,k)),f.a));
 c+=vec3(1.,.98,.8)*exp(-abs(d)*75.)*live*step(.0001,k)*1.5*(b.a+.35);
 float bo=exp(-pow((T-ht-.10)*3.6,2.))*step(ht-.03,T);
 if(bo>.01){float on=ss(hp.y-.05,hp.y+.02,p.y);float dd=bolt(p-vec2(hp.x,0.),2.+floor(T*9.)*.0,.30*ss(0.,.5,p.y-hp.y));c+=(vec3(1.,1.,.9)*.0035/(dd+.0012)+A*.012/(dd+.012))*on*bo;
  for(int i=0;i<4;i++){float n=float(i);vec2 z=rot(1.9+n*1.45)*(p-hp);float d2=bolt(z,n*3.+7.,.22*ss(0.,.3,z.y));float ln=ss(.62,.1,z.y)*ss(-.02,.05,z.y);c+=A*.0035/(d2+.0025)*ln*bo;}}
 // current that keeps crawling along the frame
 float s2=floor(T*7.);float e=sdB(p,H)-.012+(fbm(p*9.+s2*3.1)-.5)*.055;float seg2=ss(.52,.72,ns(vec2(an*1.6+s2*1.7,s2)));c+=(vec3(1.,1.,.85)*.0016/(abs(e)+.0011)+A*.004/(abs(e)+.01))*seg2*ss(.3,.8,k)*.55;
}`],

  falling_stars: ['The last arrow', 'Meteors cross a silent sky. One silver arrow strikes, and the picture gathers out of thousands of small stars.', `
void fx(vec2 p,inout vec3 c){
 c+=vec3(.025,.04,.075)*(1.+fbm(p*2.))*ss(0.,.6,T);c+=vec3(.8,.88,1.)*(mote(p,19.,1.,.05)+mote(p,11.,8.,.05))*.9;
 vec2 dr=normalize(vec2(-.62,-1.));
 for(int i=0;i<9;i++){float n=float(i),t=T*(.36+.22*h1(n))+h1(n+4.)*3.;float ph=fract(t);vec2 o=vec2((h1(n+floor(t)*2.3)-.15)*1.3,1.25)+dr*ph*2.9;float al=dot(p-o,-dr),ac=length(p-o+dr*al);
  float tl=ss(.55,0.,al)*step(0.,al);c+=vec3(.75,.85,1.)*(exp(-ac*(210.+500.*max(al,0.)))*tl*.9+.00025/(dot(p-o,p-o)+.0003))*ss(1.,.7,ph);}
 float ht=1.35;vec2 im=vec2(.0,.10);float fly=(T-ht)*4.2;vec2 ad=normalize(vec2(1.,.38));vec2 tip=im+ad*min(fly,0.);
 float k=max(T-ht,0.);vec4 b=B(p),f=F(p);c+=vec3(.5,.62,.85)*.22*cardGlow(p,7.);
 vec2 g=p*17.,gi=floor(g),gf=fract(g);float best=9.,br=0.,lead=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 q=vec2(float(x),float(y));vec2 id=gi+q;vec2 o=.5+.38*(h22(id)-.5)*2.;vec2 v=gf-q-o;
  vec2 w=(id+o)/17.;float t=k-length(w-im)*1.15-.35*h2(id+3.);float gr=ss(0.,1.05,t);vec2 a=abs(v);float shp=mix(pow(pow(a.x,.55)+pow(a.y,.55),1./.55)*.42,length(v),ss(.25,.9,gr));
  float dd=shp-gr*1.25;best=min(best,dd);float tw=exp(-pow((t-.22)*4.5,2.))*step(0.,t);br+=tw*(.012/(dot(v,v)+.012)+.6*ss(.55,0.,a.x)*ss(.05,0.,a.y)+.6*ss(.55,0.,a.y)*ss(.05,0.,a.x));}
 b.rgb*=1.-.8*ss(0.,1.1,k);vec3 fc=mix(b.rgb,f.rgb,ss(.03,-.05,best)*step(.0001,k));fc+=vec3(.80,.90,1.)*br*.95;put(c,vec4(fc,f.a));
 float al=dot(p-tip,-ad),ac=abs(dot(p-tip,vec2(-ad.y,ad.x)));float gone=ss(.45,.0,k);float sh=exp(-ac*230.)*step(0.,al)*ss(.62,.1,al);
 c+=vec3(.93,.97,1.)*(sh*1.8+ss(.014,.0,ac-.3*al*step(al,.045))*step(0.,al)*step(al,.045))*gone*step(-.55,fly);c+=vec3(.75,.86,1.)*exp(-ac*24.)*step(0.,al)*ss(1.1,0.,al)*.5*gone;
 c+=vec3(.85,.93,1.)*(star(p-im,.035)*exp(-k*4.5)*step(.0001,k)+exp(-abs(length(p-im)-k*1.15)*34.)*exp(-k*2.)*.6*step(.0001,k));
}`],

  living_forge: ['Three hammer blows', 'Three blows ring out and sparks fly. The card glows white-hot, then cools until a picture is left in the metal.', `
void fx(vec2 p,inout vec3 c){
 vec3 hx=vec3(.55,1.17,1.80);float ho=0.,lt=9.;vec2 lp=vec2(0.);float jolt=0.;
 for(int i=0;i<3;i++){float t0=i==0?hx.x:(i==1?hx.y:hx.z);vec2 o=i==0?vec2(-.14,-.26):(i==1?vec2(.15,.24):vec2(0.,.0));float t=T-t0;
  if(t>0.){float d=length(p-o);ho+=exp(-d*(i==2?1.2:4.6))*(i==2?1.7:1.45)*exp(-t*(i==2?.0:.55));lt=t;lp=o;jolt=exp(-t*13.)*sin(t*62.);c+=vec3(1.,.55,.18)*exp(-abs(d-t*1.7)*24.)*exp(-t*5.)*.7;}}
 c+=vec3(.22,.075,.02)*fbm(p*2.+vec2(0.,-T*.3))*ss(1.1,-1.,p.y)*1.2;
 vec2 q=p*(1.+vec2(-.02,.03)*jolt)+vec2(0.,.012*jolt);vec4 b=B(q),f=F(q);
 float n=fbm(q*4.5);float cool=max(T-1.8,0.);float ed=1.-ss(0.,.42,-sdB(q,H));float heat=T<1.8?clamp(ho*(.55+.6*n),0.,1.35):clamp(1.12-cool*.62-ed*.35+(n-.5)*.75,0.,1.1);
 float L=lum(f.rgb);vec3 metal=mix(b.rgb,vec3(.16,.15,.15)*(.6+.8*n),.25+.25*ss(.5,1.8,T));vec3 base=T<1.8?metal:f.rgb;
 float crust=ss(.42,.62,n+.35*L);vec3 hot=fire(clamp(heat*(1.05-.28*crust)+(T>1.8?.22*L*heat:0.),0.,1.25));
 vec3 face=mix(base*(1.-.5*ss(0.,.6,heat)),hot,ss(.08,.62,heat));c+=vec3(1.,.38,.08)*cardGlow(p,5.)*(.12+.55*clamp(ho*.4,0.,1.)*exp(-cool*.9));
 put(c,vec4(face,f.a));
 if(lt<1.5)for(int i=0;i<20;i++){float m=float(i)+floor(lp.x*50.)*3.,a=h1(m)*2.*PI,v=.5+1.3*h1(m+.5);float t=lt;vec2 o=lp+vec2(cos(a),sin(a)*.8+.35)*v*(1.-exp(-t*2.2))*.75-vec2(0.,.95*t*t);
  vec2 vel=normalize(vec2(cos(a),sin(a)*.8+.35)*v*exp(-t*2.2)*1.65-vec2(0.,1.9*t)+1e-4);float d=seg(p,o,o-vel*.05*exp(-t));float al=ss(1.15,.2,t+.4*h1(m+2.));c+=(vec3(1.,.92,.65)*exp(-d*430.)*1.8+vec3(1.,.42,.08)*exp(-d*60.)*.45)*al;}
 c+=vec3(1.,.8,.5)*star(p-lp,.04)*exp(-lt*11.);
 c+=vec3(1.,.45,.12)*mote(p+vec2(.05*sin(p.y*5.+T),-T*.24),9.,3.,.06)*ss(1.8,2.6,T);
}`],

  silent_choir: ['The held breath', 'Pale strings hum louder and louder, then stop. In the silence the card arrives as one soft wave of sound.', `
void fx(vec2 p,inout vec3 c){
 float hum=ss(.1,1.35,T)*ss(1.62,1.45,T),after=max(T-2.0,0.);float hush=ss(1.45,1.62,T)*ss(2.15,1.95,T);
 float mi=fbm(p*vec2(2.,3.)+vec2(fbm(p*2.+T*.15)*1.3,-T*.15));c+=mix(vec3(.20,.19,.21),A,.45)*mi*mi*.75*(1.-.8*hush);
 vec4 b=B(p+vec2(.05*hum*hum*sin(p.y*34.+T*21.),0.));float bg=ss(1.62,1.15,T);
 vec4 b2=B(p+vec2(-.05*hum*hum*sin(p.y*29.-T*18.),0.));c+=A*.18*cardGlow(p,6.)*(bg+ss(0.,1.,after));
 put(c,vec4(b.rgb*(1.-.4*hum),b.a*bg));put(c,vec4(b2.rgb,b2.a*bg*.45*ss(0.,.4,hum)));
 float am=.30*exp(-after*1.75)*step(.0001,after);float fr=22.-7.*ss(0.,1.5,after);float ph=p.y*fr-after*8.;
 vec2 o=vec2(am*sin(ph)*(.4+.6*sin(p.y*5.+1.)),am*.12*sin(p.x*18.+after*7.));vec4 f0=F(p+o),f1=F(p+o*1.55+.012*am),f2=F(p-o*.8);
 float vis=ss(0.,.75,after-abs(p.y)*.55);vec4 f=vec4((f0.rgb*f0.a+(f1.rgb*f1.a*vec3(.8,.6,1.)+f2.rgb*f2.a*vec3(.65,.6,.9))*ss(.02,.18,am))/(1.+1.05*ss(.02,.18,am)),max(f0.a,max(f1.a,f2.a)*.65*ss(.0,.1,am)));put(c,vec4(f.rgb,f.a*vis));
 for(int i=0;i<11;i++){float n=float(i)-5.;float x=n*.083;float env=1.-p.y*p.y*.8;float w=hum*.05*sin(p.y*(9.+abs(n)*1.7)+T*(19.+n))*env*(.5+.5*sin(p.y*PI*1.5+n));
  float d=abs(p.x-x-w-.5*am*sin(ph*.7+n)*.6);float al=ss(0.,.6,T-abs(n)*.05)*mix(1.,.16,ss(2.2,3.5,T))*(1.-.35*hush);al*=mix(1.,.12,F(p).a*ss(2.3,3.1,T));
  c+=mix(A,vec3(1),.25)*(exp(-d*380.)*.85+exp(-d*38.)*.16*(.3+hum))*al;}
 float rg=exp(-abs(abs(p.y)-after*1.35)*11.)*exp(-after*2.1)*step(.0001,after);c+=mix(A,vec3(1.),.3)*rg*.75;
 c+=A*exp(-abs(p.y)*95.)*exp(-abs(p.x)*1.6)*hush*1.3;
}`],

  deep_roots: ['Grown over', 'Roots climb out of the soil and wrap the card. Green light runs through them, then they loosen and leaves drift off.', `
float leaf(vec2 q,float z){q/=z;float d=length(vec2(abs(q.x)+.62,q.y))-1.;return d*z;}
void fx(vec2 p,inout vec3 c){
 c+=vec3(.075,.055,.035)*fbm(p*3.)*1.3;c+=A*.16*fbm(p*1.7+T*.05)*ss(.6,-1.,p.y);
 float g=ss(.25,2.1,T)*2.75-.45;float gone=ss(2.15,3.7,T);
 vec4 b=B(p),f=F(p);c+=A*.22*cardGlow(p,6.)*ss(.5,2.,T);
 vec2 w=p+.10*vec2(fbm(p*3.+5.)-.5,fbm(p*3.+11.)-.5);vec2 rw=w*vec2(3.6,1.7)+2.;float rf=fbm(rw),rx=fbm(rw+vec2(.04,0.))-rf,ry=fbm(rw+vec2(0.,.04))-rf;float r1=abs(rf-.47)/max(length(vec2(rx*3.6,ry*1.7))/.04,.55),r2=abs(fbm(w*vec2(6.5,3.1)+21.)-.47);
 float ht=p.y+1.05;float tip=g-ht+.55*(ns(vec2(p.x*7.,2.))-.5)+.2*(ns(vec2(p.x*21.,5.))-.5);
 float th=ss(0.,.75,tip)*(1.-gone*1.12+.18*(ns(p*6.)-.5)*step(.01,gone));float a1=.030*th-r1,a2=.026*max(th*1.05-.12,0.)-r2;float rt=max(a1,a2*1.2);
 float reveal=ss(.0,.35,ss(1.55,3.0,T)*1.9-(p.y+H.y)/(2.*H.y)*.9-fbm(p*4.)*.5);
 vec3 face=mix(b.rgb*(1.-.4*ss(0.,.6,tip)),f.rgb,reveal);face+=A*1.0*ss(.5,.0,abs(reveal-.5))*.42;put(c,vec4(face,f.a));
 float sh=exp(-max(-rt,0.)*85.)*ss(0.,.2,tip)*(1.-gone);c*=1.-.6*sh;
 float rm=ss(-.0015,.0015,rt)*step(.0,tip)*ss(0.,.06,th);float rnd=clamp(rt/.03,0.,1.);vec3 bark=mix(vec3(.10,.065,.04),vec3(.42,.31,.20),pow(rnd,.6))*(.65+.6*fbm(p*vec2(38.,12.)));
 float pulse=pow(.5+.5*sin(ht*7.-T*6.5),6.);bark+=A*(1.5*ss(.35,.0,tip)+.75*pulse*rnd)*1.1;c=mix(c,bark,rm);
 for(int i=0;i<11;i++){float n=float(i),t=(T-1.9-.12*n)*(.30+.1*h1(n));if(t<0.)continue;t=mod(t,1.35);vec2 o=vec2((h1(n+floor((T-1.9-.12*n)*(.30+.1*h1(n))/1.35)*5.)-.5)*1.05+.10*sin(T*1.4+n*2.),-1.0+2.1*t);
  vec2 q=rot(T*(.7+h1(n))+n*2.)*(p-o);q.x/=.35+.65*abs(cos(T*1.6+n));float z=.038+.030*h1(n+3.);float d=leaf(q,z);float vein=ss(.0025,.0,abs(q.x));c=mix(c,mix(A*.75,vec3(.60,.78,.36),.35+.4*q.y/z)*(1.-.35*vein),ss(.002,-.002,d)*ss(1.3,1.1,t));}
 c+=vec3(.72,.95,.50)*mote(p-vec2(.03*sin(T+p.y*4.),T*.06),9.,5.,.06)*.65*ss(1.6,3.,T);
}`],
}

export const main = `
void main(){vec2 p=(gl_FragCoord.xy*2.-R)/R.y;vec3 c=vec3(.022,.020,.030);fx(p,c);
 float v=length(p*vec2(.8,.7));c*=mix(1.,1.-.55*ss(.7,1.35,v),1.-ss(.0,-.01,sdB(p,H)));
 c=min(c,1.);c+=(h2(gl_FragCoord.xy*.731+fract(T))-.5)/255.;gl_FragColor=vec4(c*ss(0.,.35,T),1.);}`
