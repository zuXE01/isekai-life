"""Ink-and-paint pass. Usage: python paint.py PASSES_DIR OUT.png  (PASSES_DIR holds w/ and g/ from render.sh)"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
S, OUT = sys.argv[1], sys.argv[2]
W, H = 1024, 1536
rng = np.random.default_rng(9)
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
mix = lambda a, b, t: a*(1-t)+b*t
C = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], np.float32)/255
def load(p): return np.asarray(Image.open(f'{S}/{p}.png').convert('RGB').resize((W, H)), np.float32)/255
def blur(a, r):
    if a.ndim == 3: return np.dstack([blur(a[..., i], r) for i in range(a.shape[2])])
    p = int(3*r)+1; b = np.pad(a, p, mode='edge'); f = [np.exp(-2*(np.pi*r*q)**2) for q in (np.fft.fftfreq(b.shape[0]), np.fft.rfftfreq(b.shape[1]))]
    return np.fft.irfft2(np.fft.rfft2(b)*f[0][:, None]*f[1][None, :], s=b.shape)[p:-p, p:-p].astype(np.float32)
def rs(a, w, h): return np.asarray(Image.fromarray(a.astype(np.float32)).resize((w, h), Image.BICUBIC))
def noise(cx, cy, oct=4):
    o, amp, tot = 0, 1, 0
    for i in range(oct):
        o = o+amp*rs(rng.random((max(2, int(cy*2**i)), max(2, int(cx*2**i)))), W, H); tot += amp; amp *= .55
    return np.clip(o/tot, 0, 1)
def sample(a, sx, sy):
    x, y = np.clip(sx, 0, W-1).astype(int), np.clip(sy, 0, H-1).astype(int); return a[y, x]
def over(img, col, a): return img*(1-a[..., None])+col*a[..., None]
def brush(a, amt=5, n=[None]):
    if n[0] is None: n[0] = (noise(26, 60, 3)-.5, noise(60, 26, 3)-.5)
    return sample(a, X+n[0][0]*amt*4, Y+n[0][1]*amt*4)

def ink_lines(nrm, mat, dep, w=1.0):
    e = 0
    for ch, k in ((nrm[..., 0], 1.6), (nrm[..., 1], 1.6), (dep, 9.), (mat, 3.)):
        c = blur(ch, .8); gy, gx = np.gradient(c); e = e+k*np.hypot(gx, gy)
    return ss(.13, .34, blur(e, w)*1.25)
def hatch(tone, nrm, f=.72, seed=0):
    wob = (noise(14, 20, 3)-.5)*9
    p1 = (Y*.92+X*.42)*f+nrm[..., 1]*13+wob; p2 = (Y*.5-X*.86)*f+nrm[..., 0]*13-wob
    brk = noise(150, 40, 2)
    a = ss(.0, .55, np.sin(p1)*.5+.5-tone*1.9+(brk-.5)*.7)
    b = ss(.0, .5, np.sin(p2)*.5+.5-tone*3.6-.12+(brk-.5)*.7)
    return np.clip(np.maximum(a, b), 0, 1)

fine, big, streak = noise(170, 250, 3), noise(4, 6, 5), noise(9, 120, 4)
# ---------- sky: flat blood red, dry-brushed, sinking to black at the top and sides
red, dred, blk = C('#a3161a'), C('#4c0a10'), C('#08070a')
t = ss(.25, .72, big*.75+streak*.35-.12)
img = mix(dred, red, t[..., None])*(.86+.28*fine[..., None])
halo = np.exp(-(((X-300)/420)**2+((Y-420)/430)**2))
img = img*(.45+.85*halo[..., None])
sm = noise(5, 9, 6); smoke = ss(.52, .74, sm+.16*(1-Y/H)-.03)
img = over(img, blk*1.3, smoke*.8)
img = over(img, blk, ss(230, -20, Y)*.75)

def ridge(img, base, amp, col, seed, a=1., rim=None):
    r = np.random.default_rng(seed); xs = np.arange(W); h = np.zeros(W)
    for o in range(1, 8):
        n = 2**o+1; h += np.interp(xs, np.linspace(0, W, n), r.random(n))*amp/1.75**o
    top = base-h; m = ss(-1, 1.5, Y-top[None, :])
    tex = (.65+.7*streak)[..., None]
    img = over(img, np.clip(col*tex, 0, 1), m*a)
    if rim is not None: img = over(img, rim, m*ss(9, 0, Y-top[None, :])*.55*ss(.35, .6, fine))
    return img
img = ridge(img, 800, 380, C('#350a0f'), 4, .85)

# ---------- the furnace giant, in haze
sc, ox, oy = .74, -205, 62
gx, gy = (X-ox)/sc, (Y-oy)/sc
inb = ((gx > 0) & (gx < W-1) & (gy > 0) & (gy < 1066)).astype(np.float32)
G, GN, GM = (np.dstack([sample(a[..., i], gx, gy)*inb for i in range(3)]) for a in (load('g/p0'), load('g/p1'), load('g/p2')))
gm = ss(.1, .3, GM[..., 0]); hole = ss(.5, .56, GM[..., 0])*gm
gt = brush(G[..., 1]*.75+G[..., 2]*.6, 3)
gh = hatch(gt*.8+.12, GN, .85)
gc = mix(C('#09070a'), C('#33191e'), ss(.12, .75, gt)[..., None])
gc = over(gc, C('#060507'), np.clip(gh*.85+ink_lines(GN, GM[..., 0], GM[..., 1], .8)*.9, 0, 1))
gc = gc+C('#c22420')*(ss(.2, .8, G[..., 2])*.8)[..., None]
cx, cy = 588*sc+ox, 455*sc+oy
heat = np.exp(-(((X-cx)/62)**2+((Y-cy)/88)**2))
gc = over(gc, C('#f0742a'), np.clip(hole*(.35+heat)*(.55+.8*noise(60, 90, 3)), 0, 1))
gc = over(gc, C('#ffd9a0'), hole*ss(.6, 1.05, heat)*.7)
img = over(img, gc, gm*.97)
img = img+C('#d8451c')*(np.exp(-(((X-cx)/190)**2+((Y-cy)/210)**2))*.30)[..., None]
img = over(img, C('#43090e'), ss(480, 800, Y)*.42*(.5+.7*sm))         # ground haze, for scale
img = ridge(img, 850, 210, C('#14090c'), 21, 1., C('#8c1a1a'))

# ---------- the woman
L, N, M = load('w/p0'), load('w/p1'), load('w/p2')
mat = np.rint(M[..., 0]*5).astype(int); fm = ss(.1, .2, M[..., 0]); dep = M[..., 1]; crk = M[..., 2]
is_ = lambda k: (mat == k).astype(np.float32)
skin, plate, arm, iron, cloak = (is_(k) for k in (1, 2, 3, 4, 5))
soft = np.clip(skin, 0, 1)
fl, key, rim = L[..., 0], L[..., 1], L[..., 2]
key = mix(brush(key, 5), key, soft*.75); flb = mix(brush(fl, 4), fl, soft*.7)
fall = ss(1420, 620, Y)*.75+.25
tone = np.clip(key*(.62+.36*soft)*fall, 0, 1)
tone = tone*(.8+.4*mix(streak, fine, .4))
base = np.zeros((H, W, 3), np.float32)
for m, d, mid, hi in ((skin, '#17151a', '#77706e', '#d2c8bd'), (plate, '#08080b', '#34363d', '#8d9096'), (arm, '#0f0d10', '#4a4344', '#a2968e'), (iron, '#0a0a0c', '#4a4b50', '#b4b3b0'), (cloak, '#060608', '#1e1c21', '#4d474a')):
    t1, t2 = ss(.03, .42, tone)[..., None], ss(.42, .95, tone)[..., None]
    base += m[..., None]*mix(mix(C(d), C(mid), t1), C(hi), t2)
warm = 1.05*(1-np.exp(-1.25*np.clip(flb-.05, 0, 9)))
lum = np.clip(warm+tone*.8, 0, 1)
h = np.maximum(hatch(lum*.95+.02+soft*.2, N, 1.15), .8*hatch(lum*1.5+.08+soft*.2, N[..., ::-1], .8))
base = over(base, C('#050507'), np.clip(h*(.8-.42*soft), 0, 1))
albedo = skin*.95+plate*.40+arm*.85+iron*.6+cloak*.33
wc = mix(C('#6a140c'), C('#f5762a'), ss(.18, 1.0, warm)[..., None])
base = base+wc*(np.clip(warm, 0, 1.15)*albedo*.72*(.72+.5*fine))[..., None]
right = ss(-.15, .6, N[..., 0]*2-1)
base = base+C('#c01c1e')*(ss(.12, .7, rim)*(.35+.65*right)*.85*(.6+.7*streak))[..., None]
# cooling-lava cracks in the arms
ck = np.maximum(crk, 0)*arm; glow = blur(ck, 7)
base = over(base, C('#ff8a34'), ss(.45, .9, ck)); base = over(base, C('#ffe2ad'), ss(.8, 1., ck)*.8); base = base+C('#d23a12')*(glow*.9)[..., None]
# scratches on the plate
sx = ss(.80, .86, noise(16, 200, 2)+.12*noise(200, 16, 1))*plate; base = over(base, C('#8f8a86'), sx*.22*ss(.15, .5, tone+warm)); pits = ss(.60, .72, noise(46, 70, 3))*plate; base = over(base, C('#070608'), pits*.6)
ink = ink_lines(N, M[..., 0], dep, .75)
base = over(base, C('#040405'), np.clip(ink*(.95-.35*soft), 0, 1))
# cloak burns away at its edge
inner = blur(fm, 26); eat = noise(26, 38, 4)
edge = (inner-.52)*1.7+(eat-.42)*1.25
keep = np.where(cloak > .5, ss(-.02, .03, edge), 1.)*fm
burn = cloak*ss(.13, .0, edge)*keep
base = over(base, C('#ff7a26'), burn*ss(.4, .6, fine)*.95)
def locks(img, items, seed):
    """items: (root, ctrl, tip, half width, shade, n, tint) - strands that meet at one tip, dark underneath, lit on top."""
    r = np.random.default_rng(seed); can = Image.fromarray((np.clip(img, 0, 1)*255).astype(np.uint8)).resize((W*2, H*2), Image.BICUBIC); d = ImageDraw.Draw(can)
    ts = np.linspace(0, 1, 20)
    bez = lambda a, b, c: ((1-ts)**2*a+2*ts*(1-ts)*b+ts**2*c)
    for (rx, ry), (cx_, cy_), (tx, ty), wd, sh, n, tint in items:
        nx, ny = -(cy_-ry), cx_-rx; q = max(1e-3, np.hypot(nx, ny)); nx, ny = nx/q, ny/q
        tx2, ty2 = -(ty-cy_), tx-cx_; q = max(1e-3, np.hypot(tx2, ty2)); mx, my = (nx+tx2/q)/2, (ny+ty2/q)/2
        L_ = [(bez(rx+nx*wd*o, cx_+mx*wd*o*1.15, tx), bez(ry+ny*wd*o, cy_+my*wd*o*1.15, ty)) for o in (-1, 1)]
        d.polygon([(x*2, y*2) for x, y in zip(*L_[0])]+[(x*2, y*2) for x, y in list(zip(*L_[1]))[::-1]], fill=tuple(int(255*c) for c in np.array([.035, .03, .04])+sh*.10))
        for k in range(n):
            o = r.uniform(-1, 1); px, py = bez(rx+nx*wd*o, cx_+mx*wd*o*1.15+r.normal(0, 2), tx+r.normal(0, 1.5)), bez(ry+ny*wd*o, cy_+my*wd*o*1.15, ty+r.normal(0, 7))
            g = sh*r.uniform(.25, 1.1)*(1.05-.55*abs(o+.25))
            for i in range(19):
                l = (.45+.75*np.sin(np.pi*min(1, ts[i]*1.25+.12)))
                c = np.clip(np.array([.93, .90, .87])*g*l+np.array(tint)*r.uniform(.4, 1)*l*(.3+.7*abs(o)), 0, 1)
                d.line([px[i]*2, py[i]*2, px[i+1]*2, py[i+1]*2], fill=tuple(int(q*255) for q in c), width=max(1, int(3.6*(1-ts[i]**2*.8)*r.uniform(.5, 1))))
    return np.asarray(can.resize((W, H), Image.LANCZOS), np.float32)/255
r_ = np.random.default_rng(5); RED = (.42, .03, .03)
back = []
for i in range(26):
    u = r_.uniform(-1, 1); back.append(((594+u*105, 330), (594+u*185, 420), (602+u*165+r_.normal(12, 16), r_.uniform(560, 650)), r_.uniform(12, 20), .20, 14, tuple(np.array(RED)*(.7 if u > .2 else .12))))
img = locks(img, back, 1)
img = over(img, np.clip(base, 0, 1.2), keep)
# torn mantle over the shoulders
rag = []
for i in range(120):
    a = r_.uniform(-1, 1); q = abs(a); x0, y0 = 594+a*250, 690+q*q*95+r_.normal(0, 10)
    if abs(a) < .12: continue
    ln = r_.uniform(60, 150)*(1.1-.3*q); sg = np.sign(a)
    rag.append(((x0, y0), (x0+sg*ln*.45, y0+ln*.12), (x0+sg*ln*(.55+.25*q)+r_.normal(0, 14), y0+ln*.95), r_.uniform(8, 17), r_.uniform(.10, .30)*(1.25 if a < 0 else .8), 16, tuple(np.array(RED)*(.55 if a > 0 else .16)) if q > .35 else (.20, .07, .02)))
rag.sort(key=lambda t: -abs(t[0][0]-594)); img = locks(img, rag, 2)
# shreds of cloak tearing off into the wind, glowing where they burn
shred = []
for i in range(46):
    left = i % 2; x0, y0 = (r_.uniform(70, 170), r_.uniform(1000, 1500)) if left else (r_.uniform(930, 1010), r_.uniform(980, 1500)); ln = r_.uniform(50, 170); sg = -1 if left else 1
    shred.append(((x0, y0), (x0+sg*ln*.4, y0+r_.uniform(-10, 40)), (x0+sg*ln*.75, y0-r_.uniform(-50, 90)), r_.uniform(6, 15), .07, 9, (.75, .20, .03) if i % 3 == 0 else (.16, .03, .02)))
img = locks(img, shred, 3)
# cropped, wind-swept hair: swept off the scar, choppy at the jaw
top = []
for i in range(64):                                       # crown to temples and sides
    sg = -1 if i % 2 else 1; q = r_.uniform(.5, 1); x0, y0 = 585+sg*r_.uniform(4, 70), 246+r_.uniform(0, 26)
    tipx = 594+sg*(128+34*q)+r_.normal(6, 9); top.append(((x0, y0), (594+sg*(120+52*q), 236+44*q), (tipx, r_.uniform(395, 560) if q > .62 else r_.uniform(360, 430)), r_.uniform(8, 16), r_.uniform(.45, .8)*(1. if sg < 0 else .62), 20, tuple(np.array(RED)*(.75 if sg > 0 else 0))))
for i in range(30):                                       # fringe, swept across to one side
    f = i/29; x0, y0 = 520+f*95+r_.normal(0, 5), 262-22*np.sin(f*3)+r_.normal(0, 4)
    top.append(((x0, y0), (x0+35+30*f, 268+r_.normal(0, 8)), (x0+68+48*f+r_.normal(0, 9), 330+38*f+r_.normal(0, 13)), r_.uniform(7, 13), r_.uniform(.6, .95)*(1.05-.35*f), 18, (.05*f, 0, 0)))
for i in range(16):                                       # stray tufts lifting in the updraught
    x0 = r_.uniform(520, 670); top.append(((x0, 250), (x0+r_.normal(8, 12), 222), (x0+r_.normal(34, 22), r_.uniform(196, 226)), r_.uniform(3, 7), .5, 8, tuple(np.array(RED)*.5)))
img = locks(img, top, 4)

# ---------- the flame she shelters
fx, fb = 594, 1128
fw = (rs(np.random.default_rng(8).random((22, 14)), W, H)-.5); fw2 = (rs(np.random.default_rng(4).random((60, 40)), W, H)-.5)
F = np.zeros((H, W), np.float32)
for ox_, hgt, wid, lean, y0 in ((0, 268, 47, 10, 0), (-24, 172, 24, -26, -10), (25, 196, 25, 30, -12), (-10, 215, 20, -8, -30), (11, 118, 32, 12, 4)):
    v = (fb+y0-Y)/hgt; vc = np.clip(v, 0, 1); cx_ = fx+ox_*(1-.3*vc)+lean*vc**1.6+(fw*95+fw2*20)*vc**.8
    w_ = wid*np.clip((v+.10)/.32, 0, 1)**.5*np.clip(1-v, 0, 1)**.85*1.25
    F = np.maximum(F, np.where((v > -.1) & (v < 1), np.clip(1-np.abs(X-cx_)/np.maximum(w_, .5), 0, 1)*(1.12-.55*vc), 0))
F = blur(F, 1.1)
r2 = np.hypot(X-fx, (Y-1035)*.8)
img = img+C('#ff5a14')*(np.exp(-(r2/150)**2)*.22)[..., None]+C('#ff8a34')*(np.exp(-(r2/62)**2)*.30)[..., None]
img = over(img, C('#c4300a'), ss(.03, .16, F)*.92); img = over(img, C('#ff7a1c'), ss(.16, .42, F)); img = over(img, C('#ffc063'), ss(.40, .68, F)); img = over(img, C('#fff3d2'), ss(.66, .95, F))

# ---------- ash and sparks
sp = Image.new('RGB', (W*2, H*2)); d = ImageDraw.Draw(sp); r = np.random.default_rng(77)
for i in range(420):
    if i < 230: x, y = r.choice([r.normal(70, 90), r.normal(985, 80)]), r.uniform(560, 1450)
    elif i < 300: x, y = r.normal(596, 60), r.uniform(560, 1000)
    else: x, y = r.uniform(0, W), r.uniform(60, 900)
    q = r.uniform(.6, 2.6)*(1.5 if i % 23 == 0 else 1); a = r.uniform(.9, 2.2); dx, dy = q*a*r.uniform(-.4, 1.5), -q*a*1.6; b = r.uniform(.45, 1)
    d.line([x*2, y*2, (x+dx)*2, (y+dy)*2], fill=(int(255*b), int(135*b*r.uniform(.6, 1.2)), int(45*b)), width=max(1, int(q*2)))
sp = np.asarray(sp.resize((W, H), Image.LANCZOS), np.float32)/255
img = img+sp+blur(sp, 6)*1.3
ash = ss(.86, .9, noise(130, 190, 1))*ss(.5, .7, noise(6, 9, 3)); img = over(img, C('#0a080a'), ash*.6*(1-fm))

# ---------- finish: grade, vignette, paper grain
vg = 1-.62*ss(.62, 1.22, np.hypot((X-W/2)/(W/2)*.86, (Y-H*.46)/(H/2)*.92)); img = img*vg[..., None]
img = over(img, blk, ss(1290, 1530, Y)*.93)
img = np.clip(img, 0, 1.3); img = 1-np.exp(-img*1.35); img = img/(1-np.exp(-1.35*1.15))
img = np.clip(img, 0, 1)**1.18
img = img*(.95+.1*fine[..., None])+(rng.random((H, W, 1))-.5)*.028
Image.fromarray((np.clip(img, 0, 1)*255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.2, 60, 2)).save(OUT)
