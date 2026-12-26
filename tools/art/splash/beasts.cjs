const X=require('./person.cjs')
const {L,eye,dot,line,box,put,halo,teeth,tube,limb,bg,fin,quad,bird,bat,wyrm,bug,blob,spirit,brute,person,fan,head,both,horn,antler,spikes,crown,R,dim,mix,BONE,STEEL,GOLD,FIRE,INK,WOOD,WHITE,SK,HAIR,GY,W,H,hash,rnd,fbm,PROP,blade,U}=X
const RED=R(355,.6),PINK=R(350,.4,.2,.9),GREEN=R(115,.5),MOSS=R(95,.35,.07,.6),ICE=R(200,.4,.25,.97),SAND=R(38,.45,.14,.86),TEAL=R(178,.5),SEA=R(200,.5),PLUM=R(290,.35),BLACK=R(255,.22,.03,.3),SNOW=R(215,.14,.35,.98),MUD=R(32,.35,.06,.46),SOOT=R(270,.12,.05,.4),GLASS=R(185,.35,.4,.98),SALT=R(200,.08,.4,.98),SLAG=R(20,.25,.07,.42),BRASS=R(40,.6,.12,.86),COPPER=R(20,.6,.12,.8)
// pieces for the odd ones
const mouth=(x,y,w,h,o={})=>{L([[x,y,w,h,40]],{r:o.r||R(355,.6,.05,.38),e:o.e??1});const n=o.n||Math.max(4,w/4|0);teeth(x-w*.82,x+w*.82,y-h*.62,h*.62|0,n,BONE[5]);teeth(x-w*.7,x+w*.7,y+h*.66,h*.5|0,n-1,BONE[4],1);if(o.glow)halo(x,y,w|0,o.glow,.5);if(o.tongue)L(tube([[x,y+h*.4],[x+3,y+h],[x-5,y+h*1.9]],5,3,10).map(q=>[...q.slice(0,6),50]),{r:RED,t:'slime'})}
const eyes=(x,y,d,w,c=[255,214,90],h=4)=>{eye(x-d,y,w,c,.35,h);eye(x+d,y,w,c,-.35,h)}
const fish=(o={})=>{const {r=SEA,r2=dim(r,.75),y=118,b=34,l=64,ec=[255,230,120]}=o;L([{p:[[90+l*.75,y],[90+l+16,y-34],[90+l+6,y],[90+l+14,y+32]],d:6}],{r:r2,t:'cloth',e:1});if(o.sail)L([{p:[[60,y-b*.7],[72,y-b-o.sail],[100,y-b-o.sail*.8],[134,y-b*.3]],d:5}],{r:o.sr||r2,t:'cloth',e:1});L([[62,y,b*1.15,b,3],[62,y,90+l*.8,y,b*.92,6,3]],{r,t:o.t||'scale',g:o.g});L([[66,y+b*.5,104,y+b*.4,b*.4,b*.18,16]],{r:o.belly||BONE,line:0});L([{p:[[84,y+b*.4],[112,y+b*1.35],[72,y+b*.95]],d:4,z:20}],{r:r2,t:'cloth',e:.6});
  if(o.maw!==0)mouth(44,y+b*.32,o.maw||20,(o.maw||20)*.62);eye(o.ex||60,y-b*.36,11,ec,.25,6);if(o.gills)for(let i=0;i<4;i++)for(let q=0;q<13;q++)put(86+i*5+Math.sin(q/5)*2,y-8+q,r[0]);if(o.lure){L(tube([[66,y-b*.8],[58,y-b-34],[26,y-b-26],[22,y-b-8]],2.6,1.3,20),{r:r2});halo(22,y-b-2,30,o.lure,.8);dot(22,y-b-2,5,o.lure);dot(21,y-b-3,2,WHITE)}return y}
const squid=(o={})=>{const {r=R(330,.45),r2=dim(r,.75),y=88,n=8,ec=[255,220,110]}=o;for(let i=0;i<n;i++){const u=i/(n-1)*2-1,s=u<0?-1:1,x=90+u*24;L(tube([[x,y+26],[90+u*62,y+56+hash(i,1)*14],[90+u*(40+hash(i,2)*30),y+92],[90+u*80+Math.sin(i*2)*8,y+112-hash(i,3)*50]],8,2,26),{r:i%2?r:r2,t:'slime',e:.6});for(let q=0;q<7;q++)dot(90+u*(40+q*4)-s*2,y+44+q*7,1,r[6])}L([[90,y-6,30,40,4],[90,y+20,28,20,4],[90,y-36,90,y-60,20,4,2]],{r,t:'slime',e:1});both([{p:[[112,y-40],[136,y-28],[112,y-14]],d:5}],{r:r2});eyes(90,y+16,13,12,ec,7);if(o.crown)crown(90,y-54,17)}
const tree=(o={})=>{const {r=R(28,.3,.06,.52),lf=R(115,.45,.07,.62),y=108,w=26}=o;for(const k of [-1,1]){for(const [a,b,c] of [[50,-52,7],[72,-20,5],[34,-80,6]])L(tube([[90+k*8,y-6],[90+k*a*.6,y+b*.4],[90+k*a,y+b]],c+3,2,12),{r,t:'bark'});L(tube([[90+k*w*.6,GY-18],[90+k*48,GY-4],[90+k*74,GY+3]],11,2,12),{r,t:'bark'})}
  if(lf&&o.leaf!==0)for(const [a,b,q] of [[-58,-60,27],[58,-60,27],[-24,-84,30],[26,-86,30],[0,-66,32],[-70,-28,18],[72,-28,18]])L([[90+a,y+b,q*1.05,q*.8]],{r:lf,t:'leaf'});if(o.fruit)for(let i=0;i<13;i++)o.fruit(26+hash(i,1)*128,y-86+hash(i,2)*66)
  L([[90,y-30,90,GY-4,w*.8,w*1.12]],{r,t:'bark',e:1.6});if(o.face!==0){L([[80,y+12,8,7,30],[100,y+12,8,7,30]],{r:INK,line:0});L([[70,y+2,86,y+7,3.6,3.6,34],[110,y+2,94,y+7,3.6,3.6,34],[90,y+14,90,y+28,4,6,30]],{r,t:'bark',e:.4});eyes(90,y+12,10,7,o.ec||[190,255,130],3);if(o.maw!==0)L([[90,y+42,14,7,34]],{r:INK,e:1.6})}if(o.beard)L([[90,y+50,90,y+50+o.beard,17,3,32]],{r:o.br||MOSS,t:'fur'});if(o.crown)crown(90,y-26,22)}
const hands=(xs,y,r,up=1)=>{for(const x of xs){L([[x,y+44,x+4,y,6,5]],{r});for(let q=-2;q<3;q++)L([[x+4+q*2,y,x+4+q*6,y-15+Math.abs(q)*2,2.6,1.4]],{r,e:0})}}
const ghostship=(x,y,s,r,sail)=>{L([{p:[[-46,0],[44,0],[34,22],[-30,24]].map(([a,b])=>[x+a*s,y+b*s]),d:9*s},{p:[[-46,0],[-64,-9],[-44,8]].map(([a,b])=>[x+a*s,y+b*s]),d:3}],{r,t:'wood'});for(const m of [-22,4,28]){L([[x+m*s,y,x+m*s,y-66*s,2*s,1.2*s]],{r,t:'wood',e:0});for(let j=0;j<2;j++)L([{p:[[-13,-60+j*28],[12,-60+j*28],[15,-37+j*28],[5,-41+j*28],[-4,-36+j*28],[-15,-38+j*28]].map(([a,b])=>[x+(m+a)*s,y+b*s]),d:4*s}],{r:sail,t:'cloth',e:1})}}
const imp=(r,o={})=>{both([{p:[[96,130],[136,92],[142,124],[126,122],[122,146],[104,146]],d:4}],{r:dim(r,.7)});person({h:112,skin:r,c:o.c||dim(r,.7),wear:'tunic',bald:1,pointy:1,hat:'horn',hc:o.hc||BONE,eyes:'glow',ec:o.ec||[255,230,90],pants:dim(r,.6),lh:[-38,46],rh:[36,66],glove:r,sleeve:r,smile:1,...o})}
const hag=(sk,c,o={})=>person({fem:1,old:1,skin:sk,c,hair:'grey',long:34,hat:'witch',hc:dim(c,.6),eyes:'glow',lp:'staff',lh:[-36,66],rp:'none',rh:[38,58],...o})
const TH={
 verdane:(m,o)=>bg({h:128,mid:m||'trunks',acc:[206,240,130],...o}),ashmoor:(m,o)=>bg({h:14,s:.6,mid:m||'chimneys',acc:[255,150,60],glow:FIRE[4],...o}),highvale:(m,o)=>bg({h:214,mid:m||'peaks',ground:'snow',low:.55,acc:[190,230,255],...o}),
 sunreach:(m,o)=>bg({h:30,s:.6,mid:m||'dunes',low:.62,acc:[255,220,130],glow:[255,226,150],...o}),thornwick:(m,o)=>bg({h:268,s:.32,mid:m||'dead',acc:[196,170,240],glow:[190,255,170],...o}),mistral_coast:(m,o)=>bg({h:196,mid:m||'waves',ground:'water',low:.46,acc:[150,240,230],...o})}
const FN={verdane:{fg:'grass',p:'leaf'},ashmoor:{fg:'rocks',p:'ember'},highvale:{p:'snow'},sunreach:{p:'dust',fg:'rocks'},thornwick:{fg:'reeds',p:'rain'},mistral_coast:{fg:'waves',p:'bubble'}}
const A={},K=(k,l)=>{for(const [n,f,m,b,e] of l)A[n.toLowerCase().replaceAll(' ','_')]={k,n,draw(){TH[k](m,b);f();fin({...FN[k],...e})}}}
const rat=(r,o)=>quad({t:'hide',r,len:66,leg:30,b:24,neck:[-20,-4],hd:16,sn:22,ear:'round',tail:'rat',whisk:1,far:9,ec:[255,90,70],...o})
const cat=(r,o)=>quad({t:'hide',r,leg:50,b:19,tail:'cat',sn:8,hd:18,whisk:1,neck:[-18,-24],...o})
const hound=(r,o)=>quad({t:'fur',r,b:21,leg:58,...o})
const wisp=(r,o)=>spirit({wisp:1,r,...o})
const scal=(r,o)=>wyrm({r,...o})
const coil=[[30,206],[86,204],[150,196],[146,166],[70,168],[40,140],[84,116],[108,90],[78,64]]
const up=[[150,204],[136,176],[100,168],[112,130],[118,96],[80,72]]
const gol=(r,o)=>brute({r,...o})
K('verdane',[
['Moss Rat',()=>rat(MOSS,{mane:1,mr:GREEN,mt:'leaf'})],['Fern Viper',()=>scal(R(120,.5),{fin:9,fr:GREEN,crest:12,ct:'leaf',cr:GREEN}),'roots'],
['Thistle Boar',()=>quad({r:R(280,.22,.06,.5),leg:34,b:32,neck:[-24,2],hd:22,sn:18,tusk:1,ear:'round',tail:'stub',hoof:1,quill:15,qr:R(300,.5,.2,.8)})],
['Lantern Toad',()=>blob({kind:'toad',r:R(105,.45),wart:R(70,.5,.3,.8),lamp:1}),'roots',{ground:'water'}],
['Briar Wolf',()=>hound(R(90,.25,.05,.52),{quill:14,qr:R(20,.4,.15,.7),ec:[220,255,120]})],
['Bark Mimic',()=>{tree({leaf:0,face:0,y:120,w:34});eyes(90,112,17,13,[255,200,80],7);mouth(90,150,30,20,{tongue:1})}],
['Hollow Stag',()=>{quad({t:'hide',r:R(95,.12,.08,.6),leg:62,b:21,neck:[-20,-50],hd:13,sn:17,antler:1.05,ar:WOOD,hoof:1,thin:3.6,tail:'stub',fang:0,ear:'flop',ec:[190,255,190]});L([[100,120,24,13,40]],{r:INK,e:2});for(let i=0;i<5;i++)L([[82+i*9,110,80+i*9,130,1.6,1.4,44]],{r:BONE,e:0});halo(100,120,24,[170,255,170],.5)},'trunks',{disc:[118,70,34,[214,240,190]]}],
['Root Crab',()=>bug({r:R(28,.4,.08,.56),t:'bark',claw:22,ey:'stalk',legs:4,ec:[220,255,130],shell:y=>{for(let i=0;i<7;i++)L([[66+i*8,y-26,58+i*11,y-46-hash(i,1)*16,3,1]],{r:WOOD,t:'bark'});L([[74,y-46,10,8],[104,y-52,12,9]],{r:GREEN,t:'leaf'})}}),'roots'],
['Dew Wisp',()=>wisp(R(150,.5,.25,.98)),'trunks',{},{p:'bubble'}],
['Sap Beetle',()=>bug({r:R(36,.85,.12,.8),b:44,h:38,seam:1,sp:GOLD[5],horn:46,y:142})],
['Petal Mantis',()=>bug({r:R(335,.45,.2,.92),b:17,h:36,y:140,scythe:1,tri:1,neck:1,hy:-54,ant:1,legs:2,sr:R(345,.5,.3,.95),ab:22,ar:R(330,.5,.2,.9),ec:[130,255,150],wing:1,wr:R(340,.4,.4,.97)}),'orchard'],
['Wood Imp',()=>imp(R(95,.4,.1,.62),{hc:WOOD})],
['Pollen Drake',()=>wyrm({r:R(52,.7,.15,.85),r2:R(80,.4,.3,.9),wing:'bat',wr:R(60,.6,.2,.85),horns:12,legs:1,pts:up}),'orchard',{},{p:'spore',pc:[255,230,110]}],
['Rotcap',()=>blob({kind:'shroom',r:R(300,.35,.08,.55),sr:R(70,.2,.2,.75),sp:R(80,.5,.3,.85),b:50}),'roots',{},{p:'spore'}],
['Fiddlehead Asp',()=>scal(R(95,.55),{hood:1,r2:R(60,.5,.25,.88),pts:coil})],
['Oak Golem',()=>{gol(R(28,.35,.06,.5),{t:'bark',lt:'bark',arms:'right',b:1.05,ec:[190,255,110],back:y=>{for(const [a,b,q] of [[-22,-26,22],[24,-28,24],[0,-40,24]])L([[90+a,y+b,q,q*.8]],{r:GREEN,t:'leaf'})}})}],
['Reed Cat',()=>cat(R(75,.35,.1,.7),{stripe:1,ec:[255,220,80]}),'reeds',{ground:'water'},{fg:'reeds'}],
['Honey Badger',()=>quad({r:BLACK,r2:BONE,len:82,leg:28,b:25,neck:[-24,2],hd:18,sn:17,ear:'round',tail:'stub',mane:.75,mr:BONE,ec:[255,190,60],fang:6}),'orchard'],
['Vine Strangler',()=>{for(let i=0;i<9;i++){const u=i/4-1;L(tube([[90+u*14,GY],[90+u*70,170-hash(i,1)*30],[90+u*30,104],[90+u*80,50+hash(i,2)*50]],7,2,30),{r:i%2?GREEN:R(100,.4,.06,.45),t:'skin',e:1});for(let q=0;q<3;q++)L([[90+u*(40+q*12),78+q*26,7,4]],{r:GREEN,t:'leaf'})}L([[90,126,32,36]],{r:R(110,.45,.08,.55),t:'bark'});eyes(90,114,13,10);mouth(90,140,20,13)}],
['Mulch Worm',()=>wyrm({r:R(20,.35,.09,.56),t:'skin',worm:1,ring:1,belly:0,hd:22,rb:22,ra:9,pts:[[160,214],[150,170],[110,176],[104,136],[122,100],[82,78]]}),'roots'],
['Green Hag',()=>hag(R(100,.4,.15,.7),R(140,.3,.06,.45),{lo:{r:R(110,.7,.3,.95)}})],
['Foxglove Spider',()=>bug({r:R(310,.45),ab:38,b:22,h:18,legs:4,ey:8,hair:1,ll:62,t:'fur',mark:(x,y)=>{for(let i=0;i<9;i++)L([[x-24+i%3*24,y-18+(i/3|0)*17,5,6,50]],{r:PINK,line:0})}}),'web'],
['Acorn Gremlin',()=>imp(R(35,.5,.14,.72),{hat:'beret',hc:R(22,.5,.1,.5),lp:'hammer',lo:{r:WOOD,t:'wood',q:8}})],
['Spore Bat',()=>bat({r:R(85,.25),m:R(75,.35,.08,.5),ec:[230,255,110]}),'cave',{ground:'none'},{p:'spore',fg:'rocks'}],
['Lichen Bear',()=>quad({r:R(100,.22,.07,.56),len:78,leg:44,b:33,neck:[-28,-14],hd:23,sn:15,ear:'round',tail:'stub',spots:R(80,.5,.3,.8),thin:8,ec:[255,190,70]})],
['Ivory Unicorn',()=>quad({t:'hide',r:R(230,.1,.4,.99),mr:R(300,.25,.4,.97),leg:62,b:22,neck:[-22,-48],hd:15,sn:22,drop:10,uni:1,crest:1,hoof:1,tail:'horse',fang:0,mouth:PINK,ec:[160,230,255],thin:3.8}),'trunks',{disc:[100,82,52,[225,250,215]]},{p:'star'}],
['Elder Dryad',()=>person({fem:1,wear:'dress',skin:R(90,.3,.15,.78),c:GREEN,tex:'leaf',hair:'green',long:60,hat:'flower',eyes:'glow',ec:[210,255,150],lp:'staff',lh:[-38,60],lo:{r:R(110,.7,.3,.95)},rp:'none',rh:[40,54]}),'trunks',{disc:[90,74,50,[210,240,170]]},{p:'spore'}],
['Orchard Kirin',()=>quad({t:'scale',r:R(95,.45,.12,.75),mr:R(345,.5,.25,.92),mane:.9,leg:58,b:21,neck:[-20,-40],hd:15,sn:18,antler:.75,ar:WOOD,hoof:1,tail:'horse',ec:[255,240,130],crest:1}),'orchard',{glow:[255,150,150]},{p:'leaf',pc:[255,180,200]}],
['Moonlit Peryton',()=>quad({t:'hide',r:R(200,.2,.12,.8),leg:58,b:20,neck:[-20,-44],hd:13,sn:16,antler:.95,hoof:1,tail:'brush',fang:0,wing:{r:R(210,.25,.12,.85),l:62,arm:26,a0:-1.5,a1:.1},ec:[220,240,255]}),'pines',{h:220,disc:[60,64,40,[225,235,250]],stars:40}],
['Vernal Basilisk',()=>wyrm({r:R(125,.55),r2:R(60,.6,.3,.9),crown:GOLD,frill:1,fr:R(345,.55,.2,.85),hd:21,rb:20,pts:coil,ec:[255,120,190]}),'ruins',{h:128}]])
K('ashmoor',[
['Coal Rat',()=>rat(SOOT,{ec:[255,140,40],tr:SLAG})],['Ash Viper',()=>scal(R(20,.08,.12,.75),{r2:FIRE,ec:[255,110,40],pts:coil}),'dead'],
['Smelt Hound',()=>quad({t:'rock',r:SLAG,g:(x,y)=>.55,sz:12,leg:54,ec:[255,240,150],tail:'cat'})],
['Cinder Moth',()=>bat({moth:1,r:R(20,.3,.12,.7),m:R(15,.75,.14,.75),mt:'feather'}),'cave',{ground:'none'}],
['Lava Toad',()=>blob({kind:'toad',r:R(8,.6,.08,.6),r2:FIRE,wart:FIRE}),'cave'],
['Clinker Crab',()=>bug({r:SLAG,t:'rock',g:()=>.45,sz:11,claw:25,ey:'stalk',legs:4,ec:[255,220,100]}),'cave'],
['Brass Gremlin',()=>imp(BRASS,{ec:[255,110,60],rp:'hammer',rh:[36,56],c:SLAG})],
['Smoke Wraith',()=>spirit({r:R(260,.12,.12,.72),hood:SOOT,ec:[255,130,50]})],
['Scoria Bat',()=>bat({r:R(8,.4,.08,.55),m:SLAG,mt:'rock',ec:[255,200,80]}),'cave',{ground:'none'}],
['Ember Lynx',()=>cat(R(18,.65,.14,.76),{spots:SLAG,fire:1,tail:'stub',ec:[255,250,160]})],
['Flint Beetle',()=>bug({r:R(230,.12,.08,.62),t:'rock',b:44,h:37,seam:1,horn:40,y:142,ec:[255,170,60]}),'cave'],
['Sulfur Slug',()=>blob({kind:'slug',r:R(56,.8,.16,.85),r2:R(40,.6,.1,.6),sp:R(25,.8,.2,.7)}),'cave'],
['Ironjaw',()=>{quad({t:'hide',r:R(15,.2,.08,.48),b:31,leg:34,len:70,neck:[-26,-6],hd:27,sn:20,jaw:15,fang:11,st:13,tail:'club',thin:9,ear:0,mouth:R(5,.6,.06,.4)});L([[34,154,74,162,9,12,30]],{r:STEEL,t:'metal',e:0});for(let i=0;i<5;i++)dot(38+i*9,157+i,1,STEEL[6])}],
['Basalt Troll',()=>gol(R(250,.12,.05,.48),{t:'rock',arms:'left',b:1.1,tusk:1,ears:1,hair:SOOT,ec:[255,130,40],cloth:MUD}),'cave'],
['Fire Salamander',()=>wyrm({r:R(5,.75,.09,.6),r2:GOLD,t:'slime',legs:1,horns:0,fangs:0,crest:20,cr:FIRE,ct:'flame',pts:[[156,120],[162,170],[110,190],[60,172],[66,130],[106,112],[80,84]],hd:21,rb:19}),'cave'],
['Kiln Mimic',()=>{L([[90,150,48,44],[90,186,54,20]],{r:R(14,.5,.1,.62),t:'rock',sz:12});L([[90,112,90,72,18,14]],{r:R(14,.4,.08,.5),t:'rock',sz:9});L([[90,72,12,8],[88,68,84,36,9,1]],{r:FIRE,t:'flame',e:2});mouth(90,162,32,22,{glow:FIRE[4],r:FIRE.slice(0,6)});eyes(90,126,18,11,FIRE[5],6);both([[60,190,40,206,8,6]],{r:SLAG,t:'rock'})}],
['Soot Imp',()=>imp(SOOT,{ec:[255,140,50],hc:FIRE,rp:'orb',rh:[38,54]})],
['Pyre Widow',()=>bug({r:SOOT,ab:38,ar:R(5,.7,.08,.5),b:21,h:18,legs:4,ey:8,ll:62,mark:(x,y)=>L([{p:[[x-10,y-14],[x+10,y-14],[x,y],[x+10,y+15],[x-10,y+15],[x,y]],d:5,z:50}],{r:FIRE,line:0})}),'web'],
['Obsidian Roc',()=>bird({r:BLACK,r2:R(280,.35,.06,.5),b:24,t:'feather',br:FIRE,ec:[255,120,50]}),'peaks',{ground:'none'}],
['Slag Worm',()=>wyrm({r:SLAG,t:'rock',g:()=>.5,sz:12,worm:1,belly:0,hd:24,rb:23,ra:10,ec:[255,170,60],pts:[[24,214],[40,160],[90,172],[118,138],[80,110],[92,78]]}),'cave'],
['Ruby Golem',()=>gol(R(350,.7,.12,.8),{t:'gem',arms:'both',ec:[255,240,200],sz:13}),'crystals',{h:340}],
['Charred Knight',()=>person({wear:'armor',m:R(260,.08,.04,.42),c:R(5,.5,.06,.4),hat:'helm',hc:R(260,.08,.04,.42),ec:[255,150,40],cape:R(5,.5,.05,.4),lp:'greatsword',lh:[-34,66],lo:{r:FIRE},b:1.1})],
['Magma Ray',()=>{L([{p:[[90,58],[128,84],[172,96],[146,126],[112,140],[90,156],[68,140],[34,126],[8,96],[52,84]],d:18}],{r:SLAG,t:'rock',g:(x,y)=>.75-Math.hypot(x-90,y-108)/110,sz:12});L(tube([[90,150],[100,178],[84,200],[96,222]],7,1.5,20),{r:SLAG,t:'rock',g:()=>.4});both([[80,66,74,46,6,2]],{r:SLAG});eyes(90,84,14,10,FIRE[5],5);mouth(90,108,16,7,{glow:FIRE[4]})},'cave',{ground:'none'}],
['Furnace Drake',()=>wyrm({r:R(8,.55,.08,.58),r2:FIRE,wing:'bat',horns:16,legs:1,pts:up,ec:[255,240,140]})],
['Flare Wisp',()=>wisp(FIRE),'cave'],
['Solar Phoenix',()=>bird({r:R(16,.9,.2,.78),r2:GOLD,wing:{r:R(8,.85,.18,.7),r2:GOLD,l:74},crest:26,ct:'flame',cr:FIRE,tl:74,tw:8,y:112,ec:[255,255,220]}),'peaks',{ground:'none',disc:[90,84,58,[255,210,110]]}],
['Volcanic Ifrit',()=>spirit({r:FIRE,t:'flame',torso:R(8,.65,.08,.56),tt:'rock',g:()=>.4,arms:'up',horns:1,hr:BLACK,fire:1,b:36,ec:[255,250,180]}),'cave'],
['Molten Hydra',()=>{const o={r:SLAG,t:'rock',r2:FIRE,g:()=>.45,belly:0,hd:14,rb:11,ra:14,horns:9,ec:[255,240,140],sz:9};for(const p of [[[104,170],[140,130],[126,92],[146,60]],[[80,170],[36,140],[60,104],[34,82]],[[92,170],[96,120],[84,80],[78,50]]])wyrm({...o,pts:p});L([[90,184,56,28]],{r:SLAG,t:'rock',g:()=>.6})},'cave'],
['Obsidian Behemoth',()=>quad({t:'gem',r:R(265,.25,.03,.5),len:84,leg:40,b:36,neck:[-30,-4],hd:26,sn:20,horn2:1,hr:FIRE,thin:11,tail:'club',ear:0,g:()=>.28,sz:15,ec:[255,120,40]})],
['Crown of Sparks',()=>{halo(90,110,80,FIRE[3],.5);crown(90,124,44,GOLD,5,40);for(let i=0;i<5;i++){const x=48+i*21;L([[x,82-Math.sin(i*.8)*14,6,7],[x,78-Math.sin(i*.8)*14,x+(i-2)*4,38+Math.abs(i-2)*9,6,1]],{r:FIRE,t:'flame',e:2})}eyes(90,126,16,12,[255,255,220],6);for(let i=0;i<26;i++){const a=i*.9,d=54+hash(i,1)*30;line(90+Math.cos(a)*d,120+Math.sin(a)*d*.8,90+Math.cos(a)*(d+9),120+Math.sin(a)*(d+9)*.8,FIRE[3+i%4])}},'cave']])
K('highvale',[
['Snow Hare',()=>quad({t:'fur',r:SNOW,len:50,leg:36,b:27,neck:[-20,-22],hd:19,sn:8,ear:'long',tail:'stub',hump:44,whisk:1,ec:[255,90,110],fang:5}),'pines'],
['Crag Wolf',()=>hound(R(220,.12,.1,.7),{mane:1.15,ec:[150,220,255]})],['Ice Mite',()=>bug({r:ICE,t:'ice',b:42,h:36,legs:4,hw:17,ec:[255,120,140],y:144}),'crystals'],
['White Harpy',()=>{bird({r:SNOW,r2:R(200,.2,.3,.97),face:SK[0],hr:HAIR.white,crest:10,ec:[130,220,255]})},'clouds',{ground:'none'}],
['Rime Bat',()=>bat({r:SNOW,m:R(205,.4,.15,.85),ec:[120,220,255]}),'cave',{ground:'none'}],
['Frost Lynx',()=>cat(R(210,.2,.25,.95),{spots:R(220,.3,.15,.6),tail:'stub',t:'fur',ec:[140,255,240]}),'pines'],
['Slate Ram',()=>quad({t:'rock',r:R(225,.15,.12,.7),ram:1,hoof:1,tail:'stub',leg:44,b:28,neck:[-24,-18],hd:17,sz:9,fang:0,ec:[255,220,110]})],
['Peak Ogre',()=>gol(R(205,.2,.14,.74),{t:'skin',lt:'skin',belly:10,arms:'left',tusk:1,ears:1,cloth:R(25,.4,.1,.5),beard:22,br:SNOW,prop:(x,y)=>L([[x,y+18,x-10,y-44,6,15]],{r:WOOD,t:'bark'})})],
['Alpine Wisp',()=>wisp(ICE),'pines'],['Chasm Spider',()=>bug({r:R(225,.25,.06,.5),ab:35,b:22,h:18,legs:4,ey:8,ec:[120,230,255],hair:1,ll:62,t:'fur'}),'cave'],
['Wind Hawk',()=>bird({r:R(210,.3,.12,.78),r2:SNOW,wing:{r:R(205,.35,.15,.82),r2:SNOW,l:74},ec:[255,230,110]}),'clouds',{ground:'none'}],
['Granite Gargoyle',()=>{const r=R(230,.08,.12,.7);both([{p:[[100,110],[132,52],[172,40],[168,92],[150,84],[142,120],[124,112],[112,136]],d:7}],{r:dim(r,.75),t:'rock'});gol(r,{y:78,b:.85,horns:16,hc:r,ears:1,ec:[255,120,90]})},'ruins',{h:214}],
['Horned Yeti',()=>gol(SNOW,{t:'fur',lt:'fur',arms:'both',horns:18,hr:R(210,.2,.2,.72),htx:'skin',ec:[120,210,255],b:1.12,tusk:1})],
['Hail Drake',()=>wyrm({r:ICE,t:'scale',wing:'bat',wr:R(210,.45,.18,.8),horns:14,legs:1,pts:up,ec:[255,255,255]})],
['Mist Cat',()=>cat(R(220,.12,.3,.92),{t:'fur',tail:'brush',ec:[190,240,255]}),'clouds',{},{p:'dust'}],
['Quartz Golem',()=>gol(R(300,.18,.35,.98),{t:'gem',arms:'right',sz:13,ec:[190,130,255]}),'crystals'],
['Thunder Elk',()=>quad({t:'hide',r:R(225,.25,.1,.62),leg:62,b:23,neck:[-22,-46],hd:14,sn:18,antler:1.2,ar:R(50,.8,.4,.98),hoof:1,thin:4,mane:.95,tail:'stub',fang:0,ec:[255,250,150]}),'storm'],
['Cloud Jelly',()=>blob({kind:'jelly',r:R(205,.25,.35,.99),r2:R(260,.3,.3,.9),ec:[90,120,220]}),'clouds',{ground:'none'}],
['Cliff Wyvern',()=>{wyrm({r:R(235,.3,.1,.65),wing:'bat',horns:18,legs:1,pts:[[140,190],[118,214],[92,180],[104,140],[112,104],[78,82]]})}],
['Tundra Warg',()=>quad({r:R(215,.15,.2,.92),b:29,leg:52,neck:[-24,-16],hd:21,sn:21,mane:1.2,fang:7,ec:[255,90,90],thin:6})],
['Glass Finch',()=>bird({r:GLASS,r2:R(200,.5,.4,.98),b:22,wing:{l:46,t:'gem',r:GLASS,arm:24},hd:15,beak:8,tl:34,ec:[255,170,200]}),'crystals'],
['Storm Crow',()=>bird({r:BLACK,r2:R(230,.35,.06,.5),br:STEEL,beak:17,ec:[150,210,255]}),'storm',{ground:'none'},{p:'rain'}],
['Glacier Worm',()=>wyrm({r:ICE,t:'ice',worm:1,ring:0,belly:0,hd:24,rb:22,ra:9,ec:[130,220,255],pts:[[160,212],[130,162],[80,176],[56,130],[92,104],[88,74]]}),'crystals'],
['Shale Mimic',()=>{for(let i=0;i<6;i++)L([[90+(i%2?4:-4),GY-8-i*9,56-i*3,9]],{r:R(225,.14,.12,.66),t:'rock',sz:14});for(let i=0;i<5;i++)L([[84+(i%2?4:-2),106-i*8,48-i*5,8]],{r:R(225,.14,.14,.72),t:'rock',sz:14});mouth(90,133,44,15,{tongue:1,n:9});eyes(90,96,18,12,[255,210,90],6)}],
['Sky Serpent',()=>wyrm({r:R(205,.6,.14,.82),r2:SNOW,fin:9,fr:GOLD,whisk:1,horns:14,wing:{r:SNOW,r2:R(205,.5,.3,.9),l:44,arm:20},pts:[[166,176],[120,196],[40,176],[44,132],[126,138],[136,96],[78,72]]}),'clouds',{ground:'none'}],
['Aurora Griffin',()=>quad({t:'hide',r:R(275,.3,.18,.82),leg:50,b:24,neck:[-20,-34],hd:18,sn:9,beak:1,fang:0,tail:'cat',mane:1,mr:SNOW,mt:'feather',ear:'point',wing:{r:R(165,.55,.2,.88),r2:R(290,.45,.25,.88),l:70,a0:-1.6,a1:.05,arm:30},ec:[255,235,130]}),'peaks',{h:165,stars:50}],
['Frost Giant',()=>{for(const k of [0])gol(R(205,.4,.16,.86),{t:'skin',lt:'skin',b:1.15,arms:'left',beard:32,br:ICE,bt:'ice',hair:SNOW,horns:18,cloth:R(215,.35,.1,.6),ec:[200,250,255],prop:(x,y)=>{PROP.axe(x,y+6,-1.7,{r:ICE,l:64,k:-1})}})}],
['Heavenly Qilin',()=>quad({t:'scale',r:R(190,.45,.18,.9),mr:GOLD,mane:1.05,crest:1,leg:58,b:22,neck:[-20,-42],hd:16,sn:18,horn2:1,hr:GOLD,hoof:1,tail:'horse',ec:[255,240,160]}),'clouds',{disc:[90,80,54,[250,236,190]]},{p:'star'}],
['Thunderbird',()=>bird({r:R(225,.45,.08,.6),r2:R(50,.85,.3,.95),wing:{r:R(228,.5,.08,.55),r2:R(50,.85,.3,.92),l:80},crest:20,b:23,ec:[255,255,200],beak:15}),'storm',{ground:'none'},{p:'rain'}],
['Winter Sphinx',()=>{const q=quad({t:'hide',r:SNOW,leg:46,b:25,neck:[-18,-38],hd:1,sn:1,ear:0,fang:0,ew:.1,nose:.1,tail:'cat',wing:{r:R(205,.35,.25,.93),l:62,a0:-1.5,a1:.05,arm:26}});L([[q.nx,q.ny-2,22,26],[q.nx-12,q.ny+4,q.nx-16,q.ny+34,9,6],[q.nx+12,q.ny+4,q.nx+16,q.ny+34,9,6]],{r:R(215,.5,.14,.72),t:'cloth'});L([[q.nx-2,q.ny,13,17,20]],{r:SK[0],e:0});eyes(q.nx-2,q.ny-2,6,6,[130,220,255],3);line(q.nx-6,q.ny+9,q.nx+2,q.ny+9,SK[0][0]);crown(q.nx-1,q.ny-19,15,ICE)},'crystals']])
K('sunreach',[
['Dune Fox',()=>quad({t:'hide',r:SAND,r2:BONE,len:58,leg:42,b:16,neck:[-18,-22],hd:15,sn:15,ear:'fox',tw:12,ec:[90,60,30]&&[255,170,50]})],['Sand Flea',()=>bug({r:R(30,.6,.14,.74),b:32,h:44,y:132,legs:3,kn:1,ll:58,ec:[255,80,60]})],
['Sun Cobra',()=>scal(R(42,.75,.14,.82),{hood:1,r2:R(25,.7,.2,.85),pts:coil,hd:18}),'ruins'],['Ochre Scorpion',()=>bug({r:R(30,.7,.12,.7),tail:1,claw:20,legs:4,b:28,h:22,y:158,ey:8})],
['Dust Devil',()=>{for(let i=0;i<13;i++){const y=GY-i*12,w=8+i*4.4,x=90+Math.sin(i*.9)*7;L([[x-w,y,x+w,y-3,7,7]],{r:SAND,t:'ghost',fade:300,s:2,e:3})}eyes(94,92,16,13,[255,240,150],6);L([[94,114,18,8]],{r:INK,s:0,e:2})}],
['Salt Beetle',()=>bug({r:SALT,t:'gem',b:44,h:37,seam:1,horn:36,y:142,ec:[90,200,255]})],['Mirage Hound',()=>hound(R(190,.3,.35,.95),{ec:[255,200,90]}),'dunes',{disc:[110,70,34,[255,240,190]]}],
['Copper Asp',()=>scal(COPPER,{t:'scale',r2:TEAL,ec:[120,255,220]}),'ruins'],['Sirocco Bat',()=>bat({r:R(25,.5,.12,.66),m:SAND}),'ruins',{ground:'none'}],
['Bone Vulture',()=>bird({r:BONE,r2:R(30,.2,.15,.7),wing:{r:R(20,.2,.08,.5),r2:BONE},hd:12,nr:R(355,.4,.3,.8),hr:BONE,br:SOOT,beak:18,ec:[255,90,50]}),'ruins',{ground:'none'}],
['Clay Guardian',()=>gol(R(18,.5,.12,.68),{t:'skin',lt:'skin',ec:[90,240,220],crown:TEAL,cloth:TEAL,arms:'left',prop:(x,y)=>PROP.spear(x,y+10,-1.5)}),'columns'],
['Glass Scarab',()=>bug({r:R(170,.5,.25,.96),t:'gem',b:44,h:38,seam:1,y:142,wing:1,ec:[255,220,120]}),'ruins'],
['Desert Ghoul',()=>person({skin:R(60,.18,.12,.68),c:R(35,.3,.1,.6),wear:'tunic',bald:1,eyes:'glow',ec:[255,130,50],lh:[-40,54],rh:[40,48],half:R(35,.3,.2,.7),after:(v,s)=>{for(const [k,y] of [[-1,54],[1,48]])for(let q=-1;q<2;q++){const [a,b]=v(k*42,y);L([[a,b,a+k*(8+q*2),b-10+q*6,2.4,.6]],{r:BONE,e:0})}}}),'graves'],
['Cactus Imp',()=>{L([[90,GY-10,90,96,22,20],[60,150,46,112,9,8],[120,140,134,100,9,8],[82,146,60,150,9,9],[98,138,120,140,9,9]],{r:R(120,.45,.09,.62),t:'cloth'});for(let i=0;i<46;i++){const x=70+hash(i,1)*42,y=88+hash(i,2)*106;line(x,y,x+3,y-3,BONE[6])}eyes(90,112,10,10,[255,220,80],5);mouth(90,134,13,8);for(let i=0;i<5;i++)L([[90+(i-2)*6,74-Math.abs(i-2)*-2,5,6]],{r:R(335,.7,.3,.9),e:.4})}],
['Sand Shark',()=>{fish({r:R(34,.4,.14,.8),t:'skin',maw:23,sail:34,gills:1,y:138});X.L([[90,214,120,22]],{r:SAND,t:'cloth',s:0})}],
['Oasis Leech',()=>blob({kind:'slug',r:R(160,.45,.08,.6),mouth:1,sp:R(50,.6,.3,.8)}),'dunes',{ground:'water'}],
['Gold Jackal',()=>quad({t:'hide',r:GOLD,b:18,leg:60,ear:'long',tail:'cat',hd:15,sn:20,ec:[255,70,70]}),'ruins'],
['Tomb Wight',()=>spirit({r:R(70,.2,.18,.85),skull:1,crown:1,arms:'up',ec:[120,255,190],torso:R(45,.2,.12,.68),tt:'cloth'}),'columns',{ground:'floor'}],
['Lapis Mantis',()=>bug({r:R(222,.75,.12,.75),b:17,h:36,y:140,scythe:1,tri:1,neck:1,hy:-54,ant:1,legs:2,sr:GOLD,ab:22,ec:[255,220,90]}),'ruins'],
['Sandstone Ogre',()=>gol(R(30,.5,.14,.76),{t:'rock',belly:12,arms:'right',tusk:1,ears:1}),'ruins'],
['Dry Well Mimic',()=>{L([[90,186,50,26]],{r:R(30,.35,.12,.66),t:'rock',sz:12});L([[90,164,48,14,10]],{r:R(30,.35,.14,.72),t:'rock',sz:10});mouth(90,164,38,12,{n:9,tongue:0});both([[50,160,50,76,4,4]],{r:WOOD,t:'wood'});L([{p:[[34,82],[90,44],[146,82]],d:9}],{r:R(12,.5,.1,.6),t:'scale'});eyes(90,146,14,11,[255,190,60],6);L(tube([[90,164],[74,120],[100,100],[86,84]],7,3,20),{r:RED,t:'slime'})}],
['Sunscale Drake',()=>wyrm({r:R(40,.85,.18,.88),r2:R(15,.8,.25,.85),wing:'bat',wr:R(20,.75,.18,.78),horns:14,legs:1,pts:up}),'dunes',{disc:[90,80,46,[255,240,180]]}],
['Dune Worm',()=>wyrm({r:R(32,.5,.14,.76),t:'skin',worm:1,ring:1,belly:0,hd:32,rb:30,ra:16,ec:[255,110,60],pts:[[150,230],[140,170],[112,130],[92,92]]})],
['Brass Lion',()=>quad({t:'metal',r:BRASS,mr:COPPER,mane:1.5,mt:'scale',leg:50,b:24,hd:18,sn:10,tail:'cat',ear:'round',ec:[120,240,255]}),'ruins'],
['Buried Archer',()=>{person({skin:BONE,c:R(35,.3,.12,.62),wear:'tunic',bald:1,eyes:'glow',ec:[255,190,70],hood:R(20,.4,.08,.5),lp:'bow',lh:[-44,46],rh:[20,46],gy:228});L([[90,222,100,18]],{r:SAND,t:'cloth',s:0})},'ruins'],
['Golden Simurgh',()=>bird({r:GOLD,r2:R(178,.6,.2,.85),wing:{r:GOLD,r2:R(12,.75,.2,.8),l:76},crest:24,tl:76,tw:8,y:110,ec:[255,255,220]}),'dunes',{ground:'none',disc:[90,84,56,[255,238,170]]}],
['Sand Djinn',()=>spirit({r:SAND,torso:R(28,.55,.16,.8),crown:1,arms:'up',b:34,ec:[110,240,255],after:0}),'ruins'],
['Daybreak Chimera',()=>{const q=quad({t:'fur',r:R(32,.65,.14,.82),mr:R(12,.7,.14,.66),mane:1.3,leg:48,b:26,hd:18,sn:12,tail:'snake',tr:GREEN,ear:'round',ec:[255,240,130]});L([[110,122,112,96,9,8],[112,94,13,11],[106,96,96,102,7,5]],{r:BONE,t:'fur'});horn([[114,86],[126,74],[132,86]],3.4);horn([[108,86],[116,68],[126,70]],3.4);eye(106,93,6,[255,90,60])},'dunes',{disc:[70,76,44,[255,236,180]]}],
['Celestial Scarab',()=>bug({r:R(225,.7,.1,.7),b:46,h:40,seam:1,y:146,wing:1,wr:GOLD,sp:GOLD[6],ec:[255,240,150],horn:0,shell:y=>{halo(90,66,34,[255,230,140],.7);L([[90,66,20,20]],{r:GOLD,t:'metal',e:0})}}),'dunes',{h:235,stars:70},{p:'star'}],
['Lion of Noon',()=>quad({t:'hide',r:R(40,.75,.2,.92),mr:FIRE,mt:'flame',mane:1.7,leg:50,b:26,hd:19,sn:11,tail:'cat',ear:'round',ec:[255,255,230],thin:6}),'dunes',{disc:[72,96,66,[255,248,205]]}]])
K('thornwick',[
['Bog Rat',()=>rat(MUD,{tr:R(80,.3,.1,.5)}),'reeds',{ground:'water',h:90}],['Mire Leech',()=>blob({kind:'slug',r:R(340,.35,.06,.45),mouth:1}),'reeds',{ground:'water'}],
['Marsh Adder',()=>scal(R(80,.35,.07,.56),{r2:R(50,.4,.2,.8)}),'reeds',{ground:'water',h:90}],['Peat Golem',()=>gol(MUD,{t:'bark',lt:'bark',belly:9,sink:14,ec:[190,255,110],arms:'right',hair:MOSS,ht:'leaf'}),'dead'],
['Fen Witch',()=>hag(R(150,.25,.14,.7),PLUM,{hair:'black',lp:'lantern',lh:[-38,46],lo:{c:[180,255,140]}}),'reeds',{ground:'water'}],
['Toadstool Imp',()=>imp(R(75,.3,.15,.75),{hat:0,ec:[255,230,90],top:(x,y,h)=>{L([{p:[[x-30,y-2],[x-20,y-20],[x,y-29],[x+20,y-20],[x+30,y-2],[x,y-7]],d:14,z:30}],{r:R(355,.65,.12,.66),e:.6});for(const [a,b] of [[-14,-14],[2,-21],[16,-12],[-3,-11]])dot(x+a,y+b,2,BONE[6])}})],
['Swamp Ghast',()=>spirit({r:R(110,.35,.12,.75),mouth:9,ec:[220,255,120],hair:MOSS}),'reeds',{ground:'water',h:110}],['Cattail Cat',()=>cat(R(35,.35,.1,.6),{t:'fur',tail:'cat',tw:9,stripe:1,ec:[180,255,120]}),'reeds',{ground:'water'}],
['Mudskipper',()=>{blob({kind:'toad',r:MUD,r2:R(60,.25,.2,.7),h:34,b:44});L([{p:[[118,190],[160,150],[172,176],[166,206],[130,208]],d:5}],{r:R(28,.4,.12,.6),t:'cloth',e:1})},'reeds',{ground:'water',h:90}],
['Dusk Wisp',()=>wisp(R(285,.55,.2,.95)),'reeds',{ground:'water'}],['Reed Stalker',()=>brute({r:R(75,.4,.08,.6),t:'wood',lt:'wood',b:.7,y:58,arms:'down',hd:16,sink:-6,hair:R(70,.4,.08,.6),ht:'wood',ec:[230,255,120]}),'reeds',{ground:'water',h:90}],
['Gloom Bat',()=>bat({r:PLUM,m:BLACK,ec:[230,130,255]}),'dead',{ground:'none',disc:[90,76,46,[205,190,230]]}],['Pitch Slime',()=>blob({r:R(270,.35,.03,.55),ec:[255,120,190]}),'dead'],
['Black Heron',()=>{quad;const r=BLACK;L([[98,GY,96,140,2.4,2.4],[112,GY,108,140,2.4,2.4]],{r:STEEL,e:0});for(let i=0;i<6;i++)L([[104,120,146-i*3,136+i*8,12,5]],{r:i%2?R(250,.3,.06,.5):r,t:'cloth'});L([[100,120,30,24]],{r,t:'feather'});L(tube([[82,112],[60,92],[84,70],[70,50]],10,6,20),{r,t:'feather'});L([[66,48,11,9]],{r});L([[72,42,98,30,3,1]],{r});blade(60,50,Math.PI-.12,42,3,GOLD);eye(63,46,6,[255,90,90])},'reeds',{ground:'water',disc:[112,70,36,[210,196,232]]}],
['Grave Hound',()=>{hound(R(260,.1,.06,.5),{ec:[150,255,190],tail:'rat'});for(let i=0;i<5;i++)L([[88+i*8,122,86+i*8,142,1.7,1.4,44]],{r:BONE,e:0})},'graves'],['Thorn Lizard',()=>quad({t:'scale',r:R(105,.35,.07,.55),leg:28,b:22,len:80,neck:[-24,2],hd:17,sn:21,tail:'club',quill:13,qr:R(20,.4,.2,.75),ear:0,thin:6}),'dead'],
['Silt Crab',()=>bug({r:R(45,.25,.1,.62),claw:24,ey:'stalk',legs:4}),'reeds',{ground:'water',h:90}],['Mourning Crow',()=>{bird({r:BLACK,r2:PLUM,br:STEEL,beak:17,ec:[230,230,255]});L([{p:[[74,86],[90,78],[106,86],[116,130],[90,124],[64,130]],d:5,z:40}],{r:BLACK,t:'cloth',a:.5,s:0})},'graves',{ground:'none'}],
['Blood Moth',()=>bat({moth:1,r:R(350,.3,.12,.6),m:R(350,.75,.1,.62),mt:'feather',er:GOLD}),'dead',{h:335,ground:'none',disc:[90,80,50,[235,130,130]]}],
['Tangle Horror',()=>{for(let i=0;i<14;i++){const a=i*.449;L(tube([[90,124],[90+Math.cos(a)*44,124+Math.sin(a)*36],[90+Math.cos(a+.6)*64,124+Math.sin(a+.6)*56],[90+Math.cos(a+.2)*84,124+Math.sin(a+.2)*82]],8,1.6,24),{r:i%2?PLUM:BLACK,t:'bark'})}L([[90,124,36,34]],{r:PLUM,t:'bark'});for(let i=0;i<7;i++)eye(70+hash(i,1)*42,104+hash(i,2)*24,7+hash(i,3)*5,[255,120,190],0,5);mouth(90,144,22,10)}],
['Mire Eel',()=>wyrm({r:R(100,.3,.05,.5),t:'slime',fin:7,fr:R(80,.5,.15,.7),belly:0,pts:coil}),'reeds',{ground:'water',h:100}],
['Pale Revenant',()=>person({skin:R(200,.08,.3,.92),c:R(240,.1,.12,.66),cape:R(240,.14,.05,.42),hair:'white',long:26,eyes:'glow',ec:[150,220,255],lp:'sword',lh:[-34,70],la:-1.9}),'graves'],
['Sedge Spider',()=>bug({r:R(80,.35,.08,.56),ab:33,b:22,h:18,legs:4,ey:8,ec:[190,255,120],hair:1,ll:64,t:'fur'}),'reeds',{ground:'water',h:90}],
['Wicker Knight',()=>person({wear:'armor',m:R(38,.5,.12,.72),c:MUD,hat:'helm',hc:R(38,.5,.12,.72),ec:[255,150,50],b:1.12,lp:'spear',lh:[-36,64],after:(v,s)=>{const [x,y]=v(0,36);for(let j=0;j<46;j++)for(let i=-20;i<21;i++)if(Math.abs(i)<19-j*.12&&((i+j)%7===0||(i-j+70)%7===0))put(x+i,y+j,R(30,.5)[1])}}),'dead'],
['Drowned Troll',()=>brute({r:R(155,.25,.08,.56),t:'skin',lt:'skin',belly:8,tusk:1,ears:1,hair:MOSS,arms:'left',cloth:MUD,ec:[170,255,220]}),'reeds',{ground:'water'}],
['Black Shuck',()=>quad({r:R(255,.2,.02,.26),b:30,leg:56,mane:1.2,neck:[-24,-20],hd:21,sn:21,fang:8,ec:[255,50,50],ew:10,thin:6}),'graves',{disc:[118,66,36,[214,204,236]]}],
['Marsh Kelpie',()=>quad({t:'hide',r:R(165,.35,.06,.52),mr:MOSS,mt:'leaf',crest:1,leg:60,b:22,neck:[-22,-46],hd:15,sn:23,drop:10,hoof:1,tail:'horse',fang:5,ec:[150,255,220],thin:4}),'reeds',{ground:'water',h:165}],
['Twilight Banshee',()=>spirit({r:R(270,.3,.25,.97),hair:R(230,.1,.3,.98),mouth:11,arms:'up',ec:[255,170,255]}),'dead'],
['Dream Eater',()=>{quad({t:'fur',r:R(255,.4,.08,.62),r2:R(320,.5,.2,.85),len:76,leg:36,b:33,neck:[-28,-8],hd:22,sn:14,nose:3,tail:'brush',spots:R(320,.5,.35,.92),ear:'round',fang:0,ec:[255,190,250],thin:8});L(tube([[34,136],[18,146],[16,166],[28,174]],9,5,14),{r:R(255,.4,.08,.62),t:'fur'})},'dead',{stars:70},{p:'star',fg:'grass'}],
['Nine Tailed Fox',()=>quad({r:R(18,.7,.18,.86),len:56,leg:46,b:17,neck:[-20,-24],hd:15,sn:17,tail:'nine',ec:[255,240,130],x:84}),'dead',{h:300,disc:[100,76,52,[250,220,230]]},{fg:'grass',p:'spore',pc:[255,180,120]}]])
K('mistral_coast',[
['Salt Rat',()=>rat(R(210,.1,.25,.88)),'masts'],['Tide Crab',()=>bug({r:R(205,.55,.1,.72),claw:24,ey:'stalk',legs:4,ec:[255,220,90]})],['Foam Slime',()=>{blob({r:R(185,.5,.2,.96),ec:[30,70,120]&&[255,250,200]});for(let i=0;i<26;i++)L([[40+hash(i,1)*100,128+hash(i,2)*22-Math.sin(hash(i,1)*3.14)*14,4+hash(i,3)*5,4+hash(i,3)*5]],{r:SNOW,e:0,line:0})}],
['Anchor Mimic',()=>{const r=R(215,.2,.08,.62);L(tube([[34,150],[44,190],[90,206],[136,190],[146,150]],7,7,24),{r,t:'metal',e:.6});both([{p:[[24,162],[34,134],[52,158]],d:6}],{r,t:'metal'});L([[90,70,90,200,12,14]],{r,t:'metal',e:.6});L([[58,84,122,84,6,6]],{r,t:'metal'});for(let a=0;a<6.3;a+=.04)for(let q=9;q<14;q++)put(90+Math.cos(a)*q,54+Math.sin(a)*q,r[a>3?4:2]);eyes(90,112,9,10,[255,210,80],6);mouth(90,144,19,14,{tongue:1})},'masts'],
['Reef Serpent',()=>scal(R(330,.5,.14,.76),{r2:TEAL,fin:8,fr:R(20,.8,.25,.85),frill:1}),'deep',{ground:'earth'}],
['Pearl Oyster',()=>{const r=R(230,.2,.1,.66);L([[90,182,62,26]],{r,t:'scale'});L([[90,160,54,14,14]],{r:PINK,t:'slime'});L([{p:[[30,150],[36,106],[62,78],[90,70],[118,78],[144,106],[150,150],[90,140]],d:18}],{r,t:'scale'});L([[90,142,48,9,30]],{r:R(340,.35,.1,.5)});halo(90,154,34,[255,240,250],.7);L([[90,154,16,16,40]],{r:R(320,.12,.5,1),e:0,line:0});eyes(90,112,22,13,[150,240,255],6)},'deep',{ground:'earth'}],
['Ink Squid',()=>squid({r:R(260,.35,.08,.62)}),'deep',{ground:'none'}],['Brine Hag',()=>hag(R(185,.3,.15,.74),R(200,.35,.06,.45),{hair:'teal',lp:'hook',lh:[-40,44],hat:0}),'masts'],
['Sailfin Drake',()=>wyrm({r:TEAL,r2:BONE,fin:22,fr:R(18,.75,.2,.82),legs:1,horns:12}),'waves'],['Surf Hound',()=>hound(R(200,.45,.14,.84),{mane:1.2,mr:SNOW,tail:'brush',ec:[255,240,130]})],
['Barnacle Golem',()=>{const b=brute({r:R(200,.14,.09,.58),arms:'both',ec:[130,255,230]});for(let i=0;i<24;i++){const x=58+hash(i,1)*64,y=108+hash(i,2)*66;L([[x,y,5,4.4,40]],{r:BONE,e:.3});dot(x,y-1,1,INK[0])}},'masts'],
['Gull Harpy',()=>bird({r:SNOW,r2:R(215,.12,.25,.8),face:SK[1],hr:HAIR.blond,crest:8,ec:[255,220,100]}),'masts',{ground:'none'}],
['Shipwreck Ghost',()=>{ghostship(130,176,.62,dim(WOOD,.7),R(200,.15,.12,.5));spirit({r:R(170,.35,.18,.9),hat:1,ec:[255,255,200],arms:'one',skull:1})},'waves'],
['Coral Viper',()=>scal(R(8,.65,.18,.82),{r2:SNOW,crest:16,cr:PINK,pts:coil}),'deep',{ground:'earth'}],['Kelp Witch',()=>hag(R(140,.35,.14,.7),R(150,.45,.06,.46),{hair:'green',long:62,htex:'leaf',lo:{r:TEAL}}),'deep',{ground:'earth'}],
['Lantern Fish',()=>fish({r:R(235,.4,.06,.56),lure:[170,255,220],maw:24,b:38}),'deep',{ground:'none',low:.24}],
['Storm Ray',()=>{L([{p:[[90,52],[130,82],[176,92],[148,128],[112,140],[90,156],[68,140],[32,128],[4,92],[50,82]],d:18}],{r:R(225,.4,.08,.66),t:'skin'});L(tube([[90,150],[102,180],[82,204],[98,228]],7,1.5,20),{r:R(225,.4,.08,.6)});for(let i=0;i<12;i++)dot(40+hash(i,1)*100,84+hash(i,2)*36,2,[255,240,130]);eyes(90,82,14,10,[255,245,150],5);line(80,104,100,104,INK[0])},'storm',{ground:'water'},{p:'rain'}],
['Hull Borer',()=>wyrm({r:R(20,.3,.18,.82),t:'skin',worm:1,ring:1,belly:0,hd:23,rb:21,ra:9,pts:[[30,210],[60,160],[116,172],[132,122],[90,86]]}),'masts'],
['Abyssal Eel',()=>wyrm({r:R(225,.45,.03,.4),r2:R(180,.8,.3,.9),t:'slime',fin:9,fr:R(180,.8,.2,.8),belly:0,pts:coil,ec:[120,255,240]}),'deep',{ground:'none',low:.24}],
['Sea Goblin',()=>imp(TEAL,{hat:0,lp:'spear',lh:[-36,62],top:(x,y,h)=>L([{p:[[x-5,y-6],[x-2,y-28],[x+7,y-19],[x+8,y-3]],d:4,z:30}],{r:R(20,.7,.2,.8),e:.4})})],
['Pool Siren',()=>{const r=TEAL;L(tube([[92,140],[108,176],[70,196],[40,188],[24,166]],17,6,24),{r,t:'scale'});L([{p:[[26,172],[4,150],[20,154],[28,136],[36,160]],d:5}],{r,t:'cloth'});person({fem:1,h:130,wear:'dress',c:R(170,.45,.12,.75),skin:0,hair:'red',long:62,gy:232,lh:[-36,46],rh:[32,70],lp:'none',eyes:'glow',ec:[140,255,240],belt:0});L(tube([[74,176],[104,186],[128,204],[60,212],[34,204]],15,8,20),{r,t:'scale'});for(let y=206;y<240;y++)for(let x=0;x<180;x++)if((x+y*3)%7<5)put(x,y,[20,66,84],.75)},'reeds'],
['Fathom Shark',()=>fish({r:R(215,.3,.08,.62),t:'skin',maw:25,sail:32,gills:1,b:36,ec:[255,90,80]}),'deep',{ground:'none'}],
['Quill Urchin',()=>{for(let i=0;i<54;i++){const a=i*.1163*1+hash(i,2)*.1;L([[90,138,90+Math.cos(a)*(66+hash(i,1)*20),138+Math.sin(a)*(60+hash(i,1)*18),4,.5]],{r:i%2?R(285,.5,.1,.76):R(260,.45,.06,.56),e:0})}L([[90,138,38,36]],{r:R(280,.45,.06,.5),t:'skin'});eyes(90,132,13,13,[255,210,110],8);mouth(90,154,14,7)},'deep',{ground:'earth'}],
['Shell Knight',()=>person({wear:'armor',m:R(18,.35,.25,.92),c:SEA,hat:'helm',hc:R(18,.35,.25,.92),ec:[120,240,255],cape:SEA,lp:'spear',lh:[-36,64],rp:'shield',rh:[34,74],ro:{r:R(340,.3,.3,.95),r2:R(18,.35,.35,.97)},b:1.05})],
['Wave Wisp',()=>wisp(R(195,.7,.2,.97))],
['Abyssal Kraken',()=>{squid({r:R(350,.5,.06,.56),n:12,y:84,ec:[255,230,90]});for(const k of [-1,1])L(tube([[90+k*30,206],[90+k*84,170],[90+k*70,100],[90+k*82,48],[90+k*60,30]],11,3,36),{r:R(350,.5,.06,.56),t:'slime'});ghostship(150,70,.34,WOOD,BONE)},'waves',{h:210}],
['Pearl Naga',()=>{L(tube([[90,150],[130,176],[96,204],[36,196],[30,160]],18,5,34),{r:R(320,.2,.3,.97),t:'scale'});person({fem:1,wear:'tunic',h:138,skin:R(190,.2,.3,.93),c:R(320,.25,.3,.96),hair:'violet',long:52,hat:'crown',lp:'orb',lh:[-38,44],lo:{r:SNOW,t:'slime'},rh:[38,52],gy:224,eyes:'glow',ec:[190,250,255],boot:R(320,.2,.3,.9)});L(tube([[82,146],[118,170],[112,202],[50,212],[26,190]],19,7,30),{r:R(320,.2,.3,.97),t:'scale'})},'deep',{ground:'earth'}],
['Sea Dragon',()=>wyrm({r:R(195,.65,.1,.76),r2:R(165,.4,.35,.92),fin:16,fr:TEAL,horns:22,frill:1,whisk:1,hd:23,rb:23,ra:7,pts:[[170,196],[110,212],[30,190],[36,142],[120,146],[142,102],[86,74]]}),'storm',{ground:'water'}],
['Ghost Whale',()=>{const r=R(190,.25,.25,.95);L([{p:[[142,130],[174,96],[168,132],[178,160]],d:7}],{r,t:'ghost',fade:300,s:2});L([[70,124,60,40,4],[80,122,146,130,34,8,4]],{r,t:'ghost',fade:300,s:2,e:1.5});for(let i=0;i<9;i++)L([[62+i*8,132,58+i*8,158-i*1.5,1.6,1.2,50]],{r:BONE,e:0,a:.6});for(let i=0;i<40;i++)put(16+i*1.3,138+Math.sin(i/9)*4,r[1]);eye(38,116,10,[255,255,220],.1,5);for(let i=0;i<60;i++)put(66+(hash(i,1)-.5)*(i*.9),82-i*.9,r[6])},'deep',{ground:'none',stars:40}],
['Crowned Hippocampus',()=>{const r=R(180,.5,.14,.84);L(tube([[104,130],[124,166],[92,196],[60,182],[78,164],[90,178]],22,5,34),{r,t:'scale'});fan(112,116,1,{r:R(20,.6,.25,.88),l:38,arm:16,t:'cloth'});L(tube([[108,140],[110,104],[88,76]],24,14,18),{r,t:'scale'});for(let i=0;i<8;i++)L([[100+i*2.6,64+i*9,116+i*3,56+i*9,5,1.4]],{r:R(20,.7,.25,.88)});L([[84,72,16,15],[78,74,50,88,11,7]],{r,t:'scale'});dot(47,87,1,INK[0]);both;L([{p:[[88,64],[92,46],[98,62]],d:3}],{r});eye(74,70,8,[255,230,120]);crown(86,58,14)},'deep',{ground:'earth'}]])
module.exports={...X,A,K,TH,FN,mouth,eyes,fish,squid,tree,hands,ghostship,imp,hag,gol,rat,cat,hound,coil,up,RED,PINK,GREEN,MOSS,ICE,SAND,TEAL,SEA,PLUM,BLACK,SNOW,MUD,SOOT,GLASS,SALT,SLAG,BRASS,COPPER}
