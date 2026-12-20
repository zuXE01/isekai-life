// Activity menu icons for Isekai Life, in the same style as stat-icons.cjs:
// 14x14 bodies + 1px selective outline = 16x16, light from the top left.
// Run: node tools/art/activity-icons.cjs <preview dir> [export dir]
// Needs the codixel skill core at the path below.
const P = require("C:/Users/Aaron/.claude/skills/codixel/core/pixel.js");
const OUT = process.argv[2] || ".";
const N = 14, SS = 4;
const L = [-0.62, -0.62]; // toward the light (top left)
const WHITE = P.col([229, 243, 245]);

// ---------- shape helpers (pixel units, origin top-left of body) ----------
const circ = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) <= r;
const ell = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const rect = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
function inPoly(x, y, pts) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const poly = (pts) => (x, y) => inPoly(x, y, pts);
const union = (...fs) => (x, y) => fs.some((f) => f(x, y));
const minus = (a, b) => (x, y) => a(x, y) && !b(x, y);
const segD = (x, y, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
};
const seg = (ax, ay, bx, by, r) => (x, y) => segD(x, y, ax, ay, bx, by) <= r;

function mask(inside) {
  const m = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let c = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) if (inside(x + (i + 0.5) / SS, y + (j + 0.5) / SS)) c++;
    m[y * N + x] = c >= (SS * SS) / 2 ? 1 : 0;
  }
  return m;
}

// dome light for a round body (same as stat-icons.cjs)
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
    v[y * N + x] = base + k * (-(gx * L[0] + gy * L[1])) * 4 + hk * (H(x, y) - 0.6);
  }
  return v;
}

// valueAt returns a number (banded on `ramp`), { col } for a fixed color, or { v, ramp } for another ramp
function paint(m, valueAt, ramp) {
  const b = new P.Buf(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (!m[y * N + x]) continue;
    const r = valueAt(x, y, x + 0.5, y + 0.5);
    if (r == null) continue;
    if (typeof r === "object") {
      b.px[y * N + x] = r.col ?? r.ramp[P.band(r.v, r.ramp.length, x, y, 0.22)];
      continue;
    }
    b.px[y * N + x] = ramp[P.band(r, ramp.length, x, y, 0.22)];
  }
  return b;
}
const finish = (b, ramp, lit = ramp[Math.floor(ramp.length / 2)], shade = ramp[0]) => P.selout(P.rimLight(b, ramp), lit, shade);
const ramp = (o) => P.hueRamp(o.n ?? 6, o);
const facing = (nx, ny) => nx * L[0] + ny * L[1]; // -1..1, 1 = faces the light
const GOLD = ramp({ hue: 42, sat: 0.72, light: [0.2, 0.7], shift: 30, n: 5 });
const WOOD = ramp({ hue: 24, sat: 0.45, light: [0.14, 0.5], shift: 25, n: 4 });
const icons = {};

// ---------- Train: archery target with an arrow in the bullseye ----------
{
  const red = ramp({ hue: 356, sat: 0.7, light: [0.2, 0.58], shift: 25, n: 4 });
  const cream = ramp({ hue: 40, sat: 0.32, light: [0.5, 0.88], shift: 25, n: 4 });
  const C = [6.6, 7.4], R0 = 6.3;
  const board = circ(C[0], C[1], R0);
  const shaft = seg(C[0], C[1], 12.3, 1.7, 0.55);
  const fletch = union(seg(11.2, 1.3, 12.9, 1.3, 0.55), seg(12.7, 1.3, 12.7, 3.0, 0.55));
  const m = mask(union(board, shaft, fletch));
  const v = domeValue(mask(board), { sigma: 2.6 });
  const b = paint(m, (x, y, px, py) => {
    if (fletch(px, py) && !board(px, py)) return { col: red[2] };
    if (shaft(px, py) && Math.hypot(px - C[0], py - C[1]) > 1.4) return { col: WOOD[0] };
    const d = Math.hypot(px - C[0], py - C[1]);
    const ring = d < 1.6 ? 0 : d < 3.2 ? 1 : d < 4.8 ? 0 : 1;
    return { v: v[y * N + x], ramp: ring === 0 ? red : cream };
  }, red);
  icons.train = P.selout(b, red[1], red[0]);
}

// ---------- Guild Quests: rolled quest scroll with a wax seal ----------
{
  const parch = ramp({ hue: 38, sat: 0.48, light: [0.24, 0.86], shift: 30, n: 5 });
  const seal = ramp({ hue: 352, sat: 0.72, light: [0.2, 0.56], shift: 25, n: 3 });
  const sheet = rect(2.4, 2.2, 11.6, 11.8);
  const rollT = seg(1.3, 2.3, 12.7, 2.3, 1.3), rollB = seg(1.3, 11.7, 12.7, 11.7, 1.3);
  const wax = circ(9.6, 10.4, 1.75);
  const m = mask(union(sheet, rollT, rollB, wax));
  const lines = [[4, 9, 5], [4, 8, 7], [4, 7, 9]]; // [x0, x1, y]
  const b = paint(m, (x, y, px, py) => {
    if (wax(px, py)) return { v: 0.55 + 0.35 * facing((px - 9.6) / 1.75, (py - 10.4) / 1.75), ramp: seal };
    if (rollT(px, py) || rollB(px, py)) {
      const cy = rollT(px, py) ? 2.3 : 11.7, ends = px < 2.4 || px > 11.6;
      return 0.55 + 0.45 * facing(0, (py - cy) / 1.3) - (ends ? 0.18 : 0);
    }
    if (lines.some(([a, c, r]) => y === r && x >= a && x <= c)) return { col: parch[1] };
    return 0.72 - (px - 2.4) * 0.025;
  }, parch);
  icons.guild = finish(b, parch);
}

// ---------- Dungeon: stone archway onto stairs going down into the dark ----------
{
  const stone = ramp({ hue: 222, sat: 0.12, light: [0.18, 0.64], shift: 25, n: 5 });
  const dark = ramp({ hue: 255, sat: 0.4, light: [0.05, 0.22], shift: 20, n: 3 });
  const outer = union(circ(7, 6.6, 6.6), rect(0.4, 6.6, 13.6, 13.9));
  const inner = union(circ(7, 7.4, 3.5), rect(3.5, 7.4, 10.5, 13.9));
  const m = mask(outer);
  const v = domeValue(m, { sigma: 2.4, base: 0.55 });
  const b = paint(m, (x, y, px, py) => {
    if (inner(px, py)) {
      // stairs: a few lit step edges fading into the dark
      if (y === 10 && x >= 5 && x <= 9) return { col: dark[2] };
      if (y === 12 && x >= 4 && x <= 10) return { col: stone[1] };
      return { col: y < 10 ? dark[0] : dark[1] };
    }
    // mortar: radial joints in the arch, courses in the pillars
    const a = Math.atan2(py - 7, px - 7), r = Math.hypot(px - 7, py - 7);
    let mortar = false;
    if (py < 7.4) mortar = [-2.36, -1.57, -0.79].some((t) => Math.abs(a - t) * r < 0.45);
    else mortar = y === 9 || y === 12 || (y > 9 && y < 12 && (x === 1 || x === 12)) || (y < 9 && y > 7 && (x === 2 || x === 11));
    return mortar ? 0.12 : v[y * N + x];
  }, stone);
  icons.dungeon = finish(b, stone);
}

// ---------- Relationships: gold ring with a pink gem ----------
{
  const gem = ramp({ hue: 335, sat: 0.62, light: [0.3, 0.86], shift: 30, n: 4 });
  const C = [7, 8.9], ro = [5.6, 4.6], ri = [3.4, 2.5];
  const band = minus(ell(C[0], C[1], ro[0], ro[1]), ell(C[0], C[1], ri[0], ri[1]));
  const stone_ = poly([[7, 0.4], [9.8, 3.0], [7, 5.6], [4.2, 3.0]]);
  const m = mask(union(band, stone_));
  const b = paint(m, (x, y, px, py) => {
    if (stone_(px, py)) {
      const left = px < 7, top = py < 3.0;
      if (px > 5.5 && px < 6.6 && py > 1.6 && py < 2.8) return { col: WHITE };
      return { v: (top ? 0.55 : 0.15) + (left ? 0.3 : 0), ramp: gem };
    }
    const dx = (px - C[0]) / ro[0], dy = (py - C[1]) / ro[1], a = Math.atan2(dy, dx);
    const dIn = Math.hypot((px - C[0]) / ri[0], (py - C[1]) / ri[1]), dOut = Math.hypot(dx, dy);
    const t = Math.max(0, Math.min(1, (dOut - ri[0] / ro[0]) / (1 - ri[0] / ro[0]))) * (dIn > 1 ? 1 : 0);
    const n = 2 * t - 1; // -1 inner edge (faces in), 1 outer edge (faces out)
    return 0.5 + 0.55 * facing(Math.cos(a) * n, Math.sin(a) * n);
  }, GOLD);
  icons.relationships = finish(b, GOLD);
}

// ---------- Shop: tied coin pouch with a coin in front ----------
{
  const sack = ramp({ hue: 32, sat: 0.5, light: [0.18, 0.7], shift: 30, n: 5 });
  const body = union(circ(6.2, 9.3, 4.6), poly([[4.8, 6.0], [7.6, 6.0], [9.6, 7.4], [2.8, 7.4]]));
  const frill = poly([[2.6, 1.2], [9.8, 1.2], [7.6, 4.9], [4.8, 4.9]]);
  const tie = rect(4.0, 4.9, 8.4, 6.0);
  const coin = circ(10.7, 10.9, 2.55);
  const m = mask(union(body, frill, tie, coin));
  const v = domeValue(mask(union(body, frill)), { sigma: 2.2 });
  const b = paint(m, (x, y, px, py) => {
    if (coin(px, py)) {
      const d = Math.hypot(px - 10.7, py - 10.9);
      if (d < 1.2) return { col: GOLD[2] }; // stamped center
      return { v: 0.55 + 0.4 * facing((px - 10.7) / 2.55, (py - 10.9) / 2.55), ramp: GOLD };
    }
    if (tie(px, py)) return { col: WOOD[0] };
    if (frill(px, py)) return 0.5 + (px < 6.2 ? 0.2 : -0.15) - (x % 2 && y < 2 ? 0.2 : 0);
    return v[y * N + x];
  }, sack);
  icons.shop = finish(b, sack);
}

// ---------- Magic Study: closed spellbook with a gold rune ----------
{
  const cover = ramp({ hue: 238, sat: 0.5, light: [0.14, 0.56], shift: 30, n: 5 });
  const page = ramp({ hue: 42, sat: 0.35, light: [0.55, 0.88], shift: 20, n: 3 });
  const book = rect(1.01, 0.01, 11.99, 11.99), pages = union(rect(12.01, 1.01, 12.99, 12.99), rect(2.01, 12.01, 12.99, 12.99));
  const m = mask(union(book, pages));
  const rune = (px, py) => {
    const d = Math.hypot(px - 7.5, py - 6.0);
    return (d > 2.3 && d < 3.3) || Math.abs(px - 7.5) + Math.abs(py - 6.0) < 1.3;
  };
  const b = paint(m, (x, y, px, py) => {
    if (!book(px, py)) return { col: (x + y) % 2 && y < 12 ? page[1] : page[2] };
    if (px < 3.0) return 0.08; // spine
    if (rune(px, py)) return { v: 0.55 + 0.35 * facing((px - 7.5) / 3, (py - 6.0) / 3), ramp: GOLD };
    return 0.62 - ((px - 3) / 9) * 0.3 - (py / 12) * 0.25;
  }, cover);
  icons.magicStudy = finish(b, cover);
}

// ---------- Travel: brass compass, red needle pointing north ----------
{
  const brass = ramp({ hue: 38, sat: 0.6, light: [0.2, 0.66], shift: 30, n: 5 });
  const face = ramp({ hue: 40, sat: 0.28, light: [0.6, 0.9], shift: 20, n: 3 });
  const red = ramp({ hue: 356, sat: 0.72, light: [0.3, 0.58], n: 3, shift: 20 });
  const steel = ramp({ hue: 215, sat: 0.14, light: [0.3, 0.6], n: 3, shift: 20 });
  const C = [7, 7.2], R0 = 6.6, Rf = 4.7;
  const m = mask(circ(C[0], C[1], R0));
  const north = poly([[C[0], C[1] - 4.3], [C[0] + 1.25, C[1]], [C[0] - 1.25, C[1]]]);
  const south = poly([[C[0], C[1] + 4.3], [C[0] + 1.25, C[1]], [C[0] - 1.25, C[1]]]);
  const b = paint(m, (x, y, px, py) => {
    const dx = px - C[0], dy = py - C[1], d = Math.hypot(dx, dy);
    if (d > Rf) return 0.5 + 0.5 * facing(dx / d, dy / d);
    if (Math.hypot(dx, dy) < 0.75) return { col: GOLD[3] };
    if (north(px, py)) return { col: dx < 0 ? red[2] : red[1] };
    if (south(px, py)) return { col: dx < 0 ? steel[2] : steel[1] };
    if (d > Rf - 1.2 && (Math.abs(dx) < 0.5 || Math.abs(dy) < 0.5)) return { col: brass[1] }; // N E S W ticks
    return { col: d > Rf - 1.1 && facing(dx / d, dy / d) > 0.35 ? face[1] : face[2] }; // recessed face: shadow under the top-left rim
  }, brass);
  icons.travel = finish(b, brass);
}

// ---------- Property: cottage with a red roof ----------
{
  const roof = ramp({ hue: 8, sat: 0.6, light: [0.18, 0.56], shift: 25, n: 4 });
  const wall = ramp({ hue: 36, sat: 0.34, light: [0.42, 0.84], shift: 25, n: 4 });
  const glass = ramp({ hue: 46, sat: 0.85, light: [0.5, 0.75], n: 2, shift: 10 });
  const roofS = poly([[0.2, 7.6], [7, 1.0], [13.8, 7.6]]);
  const chim = rect(9.4, 1.6, 11.0, 5.0);
  const walls = rect(2.0, 7.0, 12.0, 13.6);
  const door = rect(7.6, 9.2, 9.8, 13.6), win = rect(3.6, 8.8, 5.8, 10.8);
  const m = mask(union(roofS, chim, walls));
  const b = paint(m, (x, y, px, py) => {
    if (roofS(px, py)) {
      const tile = y % 2 === 0 ? -0.1 : 0;
      return { v: (px < 7 ? 0.68 : 0.32) + tile, ramp: roof };
    }
    if (chim(px, py)) return { v: px < 10.2 ? 0.5 : 0.2, ramp: wall };
    if (door(px, py)) return { col: x === 8 && y >= 10 ? WOOD[0] : WOOD[1] };
    if (win(px, py)) return { col: glass[x < 5 && y < 10 ? 1 : 0] };
    return 0.7 - (y < 8 ? 0.45 : 0) - (px > 10.8 ? 0.2 : 0); // shadow under the eave, shaded right edge
  }, wall);
  icons.property = finish(b, wall);
}

// ---------- Business: gold balance scales ----------
{
  const postS = rect(6.4, 1.6, 7.6, 12.0);
  const knob = circ(7, 1.3, 1.15);
  const beam = rect(1.2, 2.8, 12.8, 3.8);
  const strL = seg(2.6, 3.8, 2.6, 7.2, 0.5), strR = seg(11.4, 3.8, 11.4, 7.2, 0.5);
  const pan = (cx) => (x, y) => y >= 7.0 && ((x - cx) / 2.6) ** 2 + ((y - 7.0) / 2.0) ** 2 <= 1;
  const base = poly([[4.0, 13.9], [10.0, 13.9], [8.6, 11.8], [5.4, 11.8]]);
  const m = mask(union(postS, knob, beam, strL, strR, pan(2.6), pan(11.4), base));
  const b = paint(m, (x, y, px, py) => {
    if (strL(px, py) || strR(px, py)) if (py < 7.0) return { col: GOLD[1] };
    if (pan(2.6)(px, py) || pan(11.4)(px, py)) return py < 7.6 ? 0.75 : 0.35;
    if (beam(px, py)) return py < 3.3 ? 0.8 : 0.45;
    if (knob(px, py)) return 0.55 + 0.4 * facing((px - 7) / 1.15, (py - 1.3) / 1.15);
    if (base(px, py)) return py < 12.4 ? 0.7 : 0.3;
    return px < 7 ? 0.72 : 0.38; // post: lit left half, shaded right
  }, GOLD);
  icons.business = finish(b, GOLD);
}

// ---------- output ----------
const order = ["train", "guild", "dungeon", "relationships", "shop", "magicStudy", "travel", "property", "business"];
const label = { train: "TRAIN", guild: "GUILD QUESTS", dungeon: "DUNGEON", relationships: "RELATIONSHIPS", shop: "SHOP", magicStudy: "MAGIC STUDY", travel: "TRAVEL", property: "PROPERTY", business: "BUSINESS" };
const BG = P.col([22, 20, 30]);
const onBg = (buf, pad = 2) => {
  const o = new P.Buf(buf.w + pad * 2, buf.h + pad * 2);
  o.px.fill(BG);
  for (let y = 0; y < buf.h; y++) for (let x = 0; x < buf.w; x++) { const c = buf.px[y * buf.w + x]; if (c >>> 24) o.px[(y + pad) * o.w + x + pad] = c; }
  return o;
};
const row = (list) => {
  const r = new P.Buf(list.length * 20 + 4, 20);
  r.px.fill(BG);
  list.forEach((ic, i) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const c = ic.px[y * 16 + x]; if (c >>> 24) r.px[(y + 2) * r.w + 4 + i * 20 + x] = c; } });
  return r;
};
let stats = [];
try {
  const sd = "C:/Users/Aaron/Desktop/isekai-life/public/art/icons/stats/";
  stats = ["strength", "magic", "charm", "luck", "karma", "health", "happiness", "mana"].map((k) => P.load(sd + k + ".png"));
} catch (e) { /* stat icons not exported */ }
const items = order.map((k) => ({ buf: onBg(icons[k]), label: label[k], scale: 8 }));
const extra = [{ buf: row(order.map((k) => icons[k])), label: "1X ON GAME BG", scale: 1 }, { buf: row(order.map((k) => icons[k])), label: "3X", scale: 3 }];
if (stats.length) extra.push({ buf: row(stats), label: "STAT ICONS 3X", scale: 3 });
P.save(P.sheet([...items, ...extra], { cols: 3 }), OUT + "/activity-icons-preview.png");

for (const k of order) {
  const ic = icons[k], e = P.edgeCheck(ic), cc = P.colorCount(ic);
  console.log(k.padEnd(14), ic.w + "x" + ic.h, "colors", cc.length, "top share", cc[0].share.toFixed(2), "nubs", e.nubs.length, "strips", e.strips.length, "holes", e.holes.length);
}
module.exports = { icons, order };

// ---------- game export (only after the preview is approved) ----------
if (process.argv[3]) {
  const dir = process.argv[3];
  for (const k of order) P.save(icons[k], `${dir}/${k}.png`);
  const packed = P.pack(order.map((k) => icons[k]), { cols: order.length, pad: 0 });
  P.save(packed, `${dir}/activity-icons.png`);
  require("fs").writeFileSync(`${dir}/activity-icons.json`, JSON.stringify({ frame: { w: 16, h: 16 }, cols: order.length, order }, null, 2) + "\n");
  console.log("exported", order.length, "icons +", packed.w + "x" + packed.h, "sheet to", dir);
}
