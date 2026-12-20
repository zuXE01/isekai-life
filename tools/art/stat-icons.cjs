// Stat icons for Isekai Life: 14x14 bodies + 1px selective outline = 16x16.
// Run: node tools/art/stat-icons.cjs <preview dir> [export dir]
// Needs the codixel skill core at the path below.
const P = require("C:/Users/Aaron/.claude/skills/codixel/core/pixel.js");
const OUT = process.argv[2] || ".";
const N = 14, SS = 4; // body size, supersample
const L = [-0.62, -0.62]; // light from top left
const WHITE = P.col([229, 243, 245]);

// ---------- shape helpers (pixel units, origin top-left of body) ----------
const circ = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) <= r;
const poly = (pts) => (x, y) => P.inPoly ? P.inPoly(x, y, pts) : inPoly(x, y, pts);
function inPoly(x, y, pts) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const union = (...fs) => (x, y) => fs.some((f) => f(x, y));
const segD = (x, y, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
};

// coverage mask at 1x from a supersampled inside test
function mask(inside) {
  const m = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let c = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) if (inside(x + (i + 0.5) / SS, y + (j + 0.5) / SS)) c++;
    m[y * N + x] = c >= (SS * SS) / 2 ? 1 : 0;
  }
  return m;
}

// dome light for a round body: height = blurred mask, value = slope toward light + height
function domeValue(m, { sigma = 2.2, k = 0.9, base = 0.5, hk = 0.35 } = {}) {
  const g = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? 0 : m[y * N + x]);
  const R = Math.ceil(sigma * 2.5), h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let s = 0, w = 0;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const ww = Math.exp(-(i * i + j * j) / (2 * sigma * sigma));
      s += g(x + i, y + j) * ww; w += ww;
    }
    h[y * N + x] = s / w;
  }
  const H = (x, y) => h[Math.max(0, Math.min(N - 1, y)) * N + Math.max(0, Math.min(N - 1, x))];
  const v = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const gx = (H(x + 1, y) - H(x - 1, y)) / 2, gy = (H(x, y + 1) - H(x, y - 1)) / 2;
    // surface faces light when height rises toward the light's opposite... normal = (-gx,-gy); dot with light dir
    v[y * N + x] = base + k * (-(gx * L[0] + gy * L[1])) * 4 + hk * (H(x, y) - 0.6);
  }
  return v;
}

function paint(m, valueAt, ramp) {
  const b = new P.Buf(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (!m[y * N + x]) continue;
    const r = valueAt(x, y);
    if (r == null) continue;
    if (typeof r === "object") { b.px[y * N + x] = r.col; continue; }
    b.px[y * N + x] = ramp[P.band(r, ramp.length, x, y, 0.22)];
  }
  return b;
}
const finish = (b, ramp, lit = ramp[Math.floor(ramp.length / 2)], shade = ramp[0]) =>
  P.selout(P.rimLight(b, ramp), lit, shade);

const deNub = (b) => {
  const W = b.w, H = b.h, s = (x, y) => x >= 0 && y >= 0 && x < W && y < H && b.px[y * W + x] >>> 24;
  const out = new P.Buf(W, H); out.px.set(b.px);
  const e = P.edgeCheck(b);
  for (const [x, y] of e.nubs) out.px[y * W + x] = 0;
  for (const [x, y] of e.holes) out.px[y * W + x] = [b.px[y * W + x - 1], b.px[y * W + x + 1], b.px[(y - 1) * W + x], b.px[(y + 1) * W + x]].find((c) => c >>> 24);
  return out;
};
const ramp = (o) => P.hueRamp(o.n ?? 6, o);
const icons = {};

// ---------- Health: red heart ----------
{
  const R = ramp({ hue: 352, sat: 0.72, light: [0.16, 0.66], shift: 30 });
  const m = mask(union(circ(4.1, 4.9, 3.25), circ(9.9, 4.9, 3.25), poly([[1.05, 6.0], [12.95, 6.0], [7, 12.9]])));
  const v = domeValue(m);
  const b = paint(m, (x, y) => v[y * N + x], R);
  b.px[3 * N + 3] = WHITE; b.px[3 * N + 4] = WHITE; b.px[4 * N + 3] = WHITE;
  icons.health = finish(b, R);
}

// ---------- Mana: droplet in the slime's own colors ----------
{
  const S = [[31, 39, 88], [38, 71, 129], [41, 118, 174], [63, 172, 199], [107, 202, 200], [148, 209, 194]].map(P.col);
  const m = mask(union(circ(7, 8.7, 4.6), poly([[2.75, 7.4], [11.25, 7.4], [7, 0.4]])));
  const v = domeValue(m, { sigma: 2.0 });
  const b = paint(m, (x, y) => v[y * N + x], S);
  b.px[7 * N + 4] = WHITE; b.px[8 * N + 4] = WHITE; b.px[6 * N + 5] = WHITE;
  icons.mana = finish(b, S, S[2], P.col([21, 21, 50]));
}

// ---------- Happiness: round smiling face ----------
{
  const R = ramp({ hue: 46, sat: 0.85, light: [0.2, 0.72], shift: 40 });
  const m = mask(circ(7, 7, 6.7));
  const v = domeValue(m, { sigma: 2.6 });
  const b = paint(m, (x, y) => v[y * N + x], R);
  const eye = R[0];
  for (const [x, y] of [[4, 5], [4, 6], [9, 5], [9, 6], [5, 9], [6, 10], [7, 10], [8, 9]]) b.px[y * N + x] = eye;
  b.px[2 * N + 4] = WHITE; b.px[3 * N + 3] = WHITE;
  icons.happiness = finish(b, R);
}

// ---------- Karma: light/dark balance circle ----------
{
  const lightR = ramp({ hue: 44, sat: 0.55, light: [0.42, 0.86], shift: 25, n: 4 });
  const darkR = ramp({ hue: 255, sat: 0.45, light: [0.1, 0.34], shift: 25, n: 4 });
  const cx = 7, cy = 7, r = 6.7, rs = 3.25;
  const m = mask(circ(cx, cy, r));
  const v = domeValue(m, { sigma: 2.6 });
  const sideAt = (x, y) => {
    // x,y pixel center
    const px = x + 0.5, py = y + 0.5;
    if (Math.hypot(px - cx, py - (cy - rs)) <= 1.1) return "light"; // dot in the dark lobe
    if (Math.hypot(px - cx, py - (cy + rs)) <= 1.1) return "dark";
    if (Math.hypot(px - cx, py - (cy - rs)) <= rs) return "dark";
    if (Math.hypot(px - cx, py - (cy + rs)) <= rs) return "light";
    return px > cx ? "dark" : "light";
  };
  const b = new P.Buf(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (!m[y * N + x]) continue;
    const Rr = sideAt(x, y) === "light" ? lightR : darkR;
    b.px[y * N + x] = Rr[P.band(v[y * N + x], Rr.length, x, y, 0.3)];
  }
  b.px[3 * N + 3] = WHITE;
  icons.karma = P.selout(b, lightR[1], darkR[0]);
}

// ---------- Magic: four-point sparkle star ----------
{
  const R = ramp({ hue: 275, sat: 0.65, light: [0.2, 0.8], shift: 35 });
  const star = (cx, cy, r) => (x, y) => Math.pow(Math.abs(x - cx) / r, 0.42) + Math.pow(Math.abs(y - cy) / r, 0.42) <= 1;
  const big = star(6.5, 7.5, 7.3), small = star(11.6, 2.4, 2.5);
  const m = mask(union(big, small));
  const b = paint(m, (x, y) => {
    const px = x + 0.5, py = y + 0.5;
    const isSmall = Math.hypot(px - 11.6, py - 2.4) < 2.9;
    const [cx, cy, r] = isSmall ? [11.6, 2.4, 2.5] : [6.5, 7.5, 7.3];
    const d = Math.pow(Math.abs(px - cx) / r, 0.42) + Math.pow(Math.abs(py - cy) / r, 0.42);
    // brighter at the core, lit arms (up/left) one step lighter than shaded arms
    const lit = (px - cx) * L[0] + (py - cy) * L[1] > 0 ? 0.12 : -0.08;
    if (d < 0.3 && !isSmall) return { col: WHITE };
    return 1 - d * 0.95 + lit + 0.1;
  }, R);
  icons.magic = finish(b, R);
}

// ---------- Charm: five-petal flower ----------
{
  const R = ramp({ hue: 330, sat: 0.62, light: [0.22, 0.78], shift: 30 });
  const Y = ramp({ hue: 44, sat: 0.85, light: [0.3, 0.72], n: 4, shift: 30 });
  const C = [7, 7.2], pd = 3.85, pr = 2.75;
  const petals = [0, 1, 2, 3, 4].map((k) => {
    const a = ((-90 + k * 72 + (k % 2 ? 4 : -3)) * Math.PI) / 180;
    return [C[0] + Math.cos(a) * pd, C[1] + Math.sin(a) * pd];
  });
  const core = circ(C[0], C[1], 1.85);
  const m = mask(union(core, ...petals.map(([x, y]) => circ(x, y, pr))));
  const b = paint(m, (x, y) => {
    const px = x + 0.5, py = y + 0.5;
    if (core(px, py)) {
      const t = ((px - C[0]) * L[0] + (py - C[1]) * L[1]) / 1.85;
      return { col: Y[P.band(0.45 + 0.5 * t, Y.length, x, y)] };
    }
    // owner petal = nearest center; crease where a second petal is almost as close
    const ds = petals.map(([cx, cy]) => Math.hypot(px - cx, py - cy)).map((d, i) => [d, i]).sort((a, b) => a[0] - b[0]);
    const [pcx, pcy] = petals[ds[0][1]];
    const radial = Math.hypot(px - C[0], py - C[1]) / (pd + pr); // base dark -> tip light
    const facing = ((pcx - C[0]) * L[0] + (pcy - C[1]) * L[1]) / pd; // petals toward the light are lighter
    let v = 0.25 + radial * 0.6 + facing * 0.18;
    if (ds[1][0] - ds[0][0] < 0.55) v -= 0.22;
    return v;
  }, R);
  icons.charm = deNub(finish(b, R));
}

// ---------- Luck: four-leaf clover ----------
{
  const R = ramp({ hue: 118, sat: 0.6, light: [0.14, 0.62], shift: 40 });
  const C = [6.6, 6.4], d = 3.55, r = 2.55;
  const leaves = [-135, -45, 45, 135].map((deg, i) => {
    const a = ((deg + [4, -3, 5, -4][i]) * Math.PI) / 180;
    return { ax: Math.cos(a), ay: Math.sin(a), cx: C[0] + Math.cos(a) * d, cy: C[1] + Math.sin(a) * d, r: r * [1, 0.97, 1.02, 0.96][i] };
  });
  // gap between leaflets along the vertical and horizontal axes, closed near the centre
  const gap = (x, y) => {
    const rx = x - C[0], ry = y - C[1];
    return Math.hypot(rx, ry) > 1.9 && (Math.abs(rx) < 0.55 || Math.abs(ry) < 0.55);
  };
  const leafOf = (x, y) => leaves.findIndex((lf) => Math.hypot(x - lf.cx, y - lf.cy) <= lf.r);
  const stem = (x, y) => segD(x, y, C[0] + 0.8, C[1] + 0.8, 10.4, 13.3) <= 0.62;
  const m = mask((x, y) => stem(x, y) || leafOf(x, y) >= 0 || Math.hypot(x - C[0], y - C[1]) < 1.4);
  const b = paint(m, (x, y) => {
    const px = x + 0.5, py = y + 0.5;
    const i = leafOf(px, py);
    if (i < 0) return 0.12; // stem and centre: darkest
    const lf = leaves[i], rx = px - C[0], ry = py - C[1];
    const along = (rx * lf.ax + ry * lf.ay) / (d + r), across = rx * -lf.ay + ry * lf.ax;
    const facing = lf.ax * L[0] + lf.ay * L[1];
    let v = 0.18 + along * 0.62 + facing * 0.17;
    if (Math.abs(across) < 0.5 && along > 0.2 && along < 0.8) v -= 0.18; // midrib, one step
    if (gap(px, py)) return 0.05; // dark crease between leaflets
    return v;
  }, R);
  icons.luck = finish(b, R);
}

// ---------- Strength: short sword, point up-right ----------
{
  const steel = ramp({ hue: 210, sat: 0.16, light: [0.2, 0.86], shift: 25, n: 5 });
  const gold = ramp({ hue: 42, sat: 0.7, light: [0.22, 0.66], shift: 30, n: 4 });
  const wood = ramp({ hue: 22, sat: 0.45, light: [0.16, 0.42], shift: 20, n: 3 });
  const A = [3.6, 10.4], T = [12.9, 1.1]; // blade base -> tip
  const ux = (T[0] - A[0]) / Math.hypot(T[0] - A[0], T[1] - A[1]), uy = (T[1] - A[1]) / Math.hypot(T[0] - A[0], T[1] - A[1]);
  const nx = -uy, ny = ux; // across the blade (points down-right)
  const blade = (x, y) => {
    const t = (x - A[0]) * ux + (y - A[1]) * uy, s = (x - A[0]) * nx + (y - A[1]) * ny, len = Math.hypot(T[0] - A[0], T[1] - A[1]);
    if (t < 0 || t > len) return false;
    const half = t > len - 2.2 ? 1.25 * (len - t) / 2.2 : 1.25;
    return Math.abs(s) <= half;
  };
  const guard = (x, y) => segD(x, y, A[0] - nx * 2.9, A[1] - ny * 2.9, A[0] + nx * 2.9, A[1] + ny * 2.9) <= 0.8;
  const grip = (x, y) => segD(x, y, A[0], A[1], A[0] - ux * 2.6, A[1] - uy * 2.6) <= 0.75;
  const pommel = circ(A[0] - ux * 3.5, A[1] - uy * 3.5, 1.15);
  const m = mask(union(blade, guard, grip, pommel));
  const b = paint(m, (x, y) => {
    const px = x + 0.5, py = y + 0.5;
    if (guard(px, py) || pommel(px, py)) {
      const s = (px - A[0]) * L[0] + (py - A[1]) * L[1];
      return { col: gold[P.band(0.55 + s * 0.12, gold.length, x, y)] };
    }
    if (grip(px, py)) return { col: wood[1] };
    const s = (px - A[0]) * nx + (py - A[1]) * ny;
    return { col: s < -0.05 ? steel[4] : s < 0.7 ? steel[2] : steel[1] }; // lit bevel / flat / shaded edge
  }, steel);
  icons.strength = P.selout(b, steel[1], steel[0]);
}

// ---------- output ----------
const order = ["strength", "magic", "charm", "luck", "karma", "health", "happiness", "mana"];
const BG = P.col([22, 20, 30]);
const onBg = (buf, pad = 2) => {
  const o = new P.Buf(buf.w + pad * 2, buf.h + pad * 2);
  o.px.fill(BG);
  for (let y = 0; y < buf.h; y++) for (let x = 0; x < buf.w; x++) { const c = buf.px[y * buf.w + x]; if (c >>> 24) o.px[(y + pad) * o.w + x + pad] = c; }
  return o;
};
const row = (scale) => {
  const r = new P.Buf(order.length * 20 + 4, 20);
  r.px.fill(BG);
  order.forEach((k, i) => { const ic = icons[k]; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const c = ic.px[y * 16 + x]; if (c >>> 24) r.px[(y + 2) * r.w + 4 + i * 20 + x] = c; } });
  return r;
};
const slime = P.load("C:/Users/Aaron/text game/sprites/slime/slime.png");
const items = order.map((k) => ({ buf: onBg(icons[k]), label: k.toUpperCase(), scale: 8 }));
const sheet = P.sheet([...items, { buf: onBg(slime, 2), label: "SLIME REF", scale: 2 }, { buf: row(), label: "1X ON GAME BG", scale: 1 }, { buf: row(), label: "3X", scale: 3 }], { cols: 4 });
P.save(sheet, OUT + "/stat-icons-preview.png");

for (const k of order) {
  const ic = icons[k], e = P.edgeCheck(ic), cc = P.colorCount(ic);
  console.log(k.padEnd(10), ic.w + "x" + ic.h, "colors", cc.length, "top share", cc[0].share.toFixed(2), "nubs", e.nubs.length, "strips", e.strips.length, "holes", e.holes.length);
}
module.exports = { icons, order };

// ---------- game export: one PNG per stat + a packed sheet in the same order ----------
if (process.argv[3]) {
  const dir = process.argv[3];
  for (const k of order) P.save(icons[k], `${dir}/${k}.png`);
  const packed = P.pack(order.map((k) => icons[k]), { cols: order.length, pad: 0 });
  P.save(packed, `${dir}/stat-icons.png`);
  require("fs").writeFileSync(`${dir}/stat-icons.json`, JSON.stringify({ frame: { w: 16, h: 16 }, cols: order.length, order }, null, 2) + "\n");
  console.log("exported", order.length, "icons +", packed.w + "x" + packed.h, "sheet to", dir);
}
