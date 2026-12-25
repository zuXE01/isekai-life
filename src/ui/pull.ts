import { ABILITY_TIERS, type SkillTier } from '../schemas/content'
import { tierNumber } from '../engine/tiers'

/** Full-screen pull animations, drawn on a low-resolution canvas so they match the pixel art. */
export const PULL_TIERS = ['legendary', 'mythical', 'unique', 'sovereign', 'divine', 'transcendent'] as const
export type PullTier = typeof PULL_TIERS[number]
export const hasPull = (tier: SkillTier): tier is PullTier => (PULL_TIERS as readonly string[]).includes(tier)

/** Same colours as --tier-ink in base.css, in tier order. */
const INKS = ['#bac1cf', '#7bdd95', '#80baff', '#c29aff', '#ffac5c', '#ff8088', '#ffda69', '#55e2df', '#ffdef0', '#f8faff']
export const inkOf = (tier: SkillTier) => INKS[ABILITY_TIERS.indexOf(tier)]

const CHARGE: Record<PullTier, number> = { legendary: 1.35, mythical: 1.6, unique: 1.9, sovereign: 2.3, divine: 2.7, transcendent: 3.4 }
const ROLL = 1.2
const PX = 3
const TAU = Math.PI * 2
const PRISM = ['#f5ccff', '#87f6ec', '#fff0b2', '#ff9fc4', '#a9c4ff']
const CROWN = ['#.......#.......#', '#o......#......o#', '##.....###.....##', '##.....#o#.....##', '###...#####...###', '#o#..###o###..#o#',
  '####.#######.####', '#o#############o#', '#################', '-################', '#oo-##oo#oo##-oo#', '#################', '.---------------.']
const SWORD = ['..o..', '.o##.', ...Array<string>(12).fill('.o##.'), '#####', '--#--', '..-..', '..-..', '..#..']

type Point = [number, number]
interface Particle {
  x: number; y: number; vx: number; vy: number; gy: number; drag: number
  s: number; c: string; age: number; life: number; a: number; feather?: boolean; twinkle?: boolean
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const pick = <T,>(list: readonly T[]) => list[Math.random() * list.length | 0]
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const out = (t: number) => 1 - (1 - clamp(t)) ** 3
const col = (hex: string, a: number) =>
  `rgba(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))},${clamp(a)})`

/** Names spin, a star charges through the colours, then the rarity bursts and keeps moving until stop(). */
export function playPull(canvas: HTMLCanvasElement, tier: PullTier, on: {
  spin: () => void, charge: () => void, reveal: () => void
}) {
  const g = canvas.getContext('2d')
  if (!g) return null
  const top = tierNumber(tier) - 1
  const ink = inkOf(tier)
  let W = 1, H = 1, cx = 0, cy = 0
  let parts: Particle[] = []
  let bolts: { p: Point[], w: number, age: number }[] = []
  let cracks: Point[][] = []
  let marks: Record<string, number> = {}
  let phase: 'roll' | 'charge' | 'show' = 'roll'
  let clock = 0, start = 0, lastSpin = 0, climbed = -1, shake = 0, flash = 0, flashInk = '#ffffff'
  const sky = Array.from({ length: 70 }, () => [Math.random(), Math.random(), Math.random()])
  const galaxy = Array.from({ length: 260 }, (_, i) => ({ r: 6 + (i / 260) ** .8 * 88, a: (i % 3) * TAU / 3 + i / 52 + rnd(-.35, .35), c: i % 5 }))

  const fit = () => {
    W = canvas.width = Math.max(1, Math.ceil(canvas.clientWidth / PX))
    H = canvas.height = Math.max(1, Math.ceil(canvas.clientHeight / PX))
    cx = W / 2 | 0
    cy = H * .38 | 0
  }

  const dot = (x: number, y: number, s: number, c: string, a = 1) => {
    g.fillStyle = col(c, a)
    g.fillRect(Math.round(x), Math.round(y), s, s)
  }
  const glow = (x: number, y: number, r: number, c: string, a: number) => {
    if (r < 1 || a <= 0) return
    const f = g.createRadialGradient(x, y, 0, x, y, r)
    f.addColorStop(0, col(c, a))
    f.addColorStop(1, col(c, 0))
    g.fillStyle = f
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  const ring = (r: number, w: number, c: string, a: number, ry = r, y = cy) => {
    if (r <= 0 || a <= 0) return
    g.strokeStyle = col(c, a)
    g.lineWidth = w
    g.beginPath()
    g.ellipse(cx, y, r, Math.max(.1, ry), 0, 0, TAU)
    g.stroke()
  }
  const path = (p: Point[], w: number, c: string, a: number) => {
    g.strokeStyle = col(c, a)
    g.lineWidth = w
    g.beginPath()
    p.forEach(([x, y]) => g.lineTo(x, y))
    g.stroke()
  }
  const star = (x: number, y: number, r: number, c: string, a: number, turn = 0) => {
    g.fillStyle = col(c, a)
    g.beginPath()
    for (let i = 0; i < 8; i++) {
      const q = i % 2 ? r * .16 : i % 4 ? r * .62 : r, t = turn + i * TAU / 8
      g.lineTo(x + Math.sin(t) * q, y - Math.cos(t) * q)
    }
    g.fill()
  }
  const rays = (n: number, turn: number, len: number, c: string, a: number, w = .09) => {
    g.fillStyle = col(c, a)
    for (let i = 0; i < n; i++) {
      const t = turn + i * TAU / n
      g.beginPath()
      g.moveTo(cx, cy)
      g.lineTo(cx + Math.cos(t - w) * len, cy + Math.sin(t - w) * len)
      g.lineTo(cx + Math.cos(t + w) * len, cy + Math.sin(t + w) * len)
      g.fill()
    }
  }
  const sprite = (rows: string[], x: number, y: number, c: string) => rows.forEach((row, j) => [...row].forEach((k, i) => {
    if (k !== '.') dot(x - (row.length >> 1) + i, y + j, 1, k === '#' ? c : k === 'o' ? '#ffffff' : '#1b6f78')
  }))
  const zig = (x: number, y: number, X: number, Y: number): Point[] => [[x, y],
    ...Array.from({ length: 8 }, (_, i): Point => [x + (X - x) * (i + 1) / 9 + rnd(-9, 9), y + (Y - y) * (i + 1) / 9]), [X, Y]]

  const add = (p: Partial<Particle>) => {
    if (parts.length < 700) parts.push({ x: cx, y: cy, vx: 0, vy: 0, gy: 0, drag: 0, s: 1, c: ink, age: 0, life: 1, a: 0, ...p })
  }
  const boom = (n: number, speed: number, inks: string[], more: Partial<Particle> = {}) => {
    for (let i = 0; i < n; i++) {
      const t = Math.random() * TAU, v = rnd(.25, 1) * speed
      add({ vx: Math.cos(t) * v, vy: Math.sin(t) * v, drag: 2.2, life: rnd(.5, 1.4), s: Math.random() < .3 ? 2 : 1, c: pick(inks), ...more })
    }
  }
  const every = (key: string, gap: number) => {
    if (clock - (marks[key] ?? -9) < gap) return false
    marks[key] = clock
    return true
  }
  const once = (key: string, t: number, when: number) => {
    if (t < when || marks[key] !== undefined) return false
    marks[key] = clock
    return true
  }
  const hit = (a: number, c: string, s: number) => {
    flash = a
    flashInk = c
    shake = Math.max(shake, s)
  }

  // One signature per rarity. t is seconds since the reveal.
  const show: Record<PullTier, (t: number, c: string) => void> = {
    legendary(t, c) {
      if (once('i', t, 0)) { boom(90, 140, ['#ff6a2b', c, '#ffe08a'], { gy: 40 }); hit(.55, c, 6) }
      const w = out(t / .35) * 17 * (t < 1.4 ? 1 : .72) + Math.sin(clock * 9), foot = cy + 30
      glow(cx, cy + 20, 80, '#ff6a2b', .5)
      for (let y = 0; y < foot; y += 2) {
        const sway = Math.sin(y * .21 - clock * 16) * 3 + Math.sin(y * .09 + clock * 11) * 3
        const q = w * (.55 + .45 * y / foot) + sway
        for (const [c2, a, k] of [['#d8401b', .55, 1], [c, .75, .62], ['#fff1b8', .9, .26]] as const) {
          g.fillStyle = col(c2, a)
          g.fillRect(cx - q * k | 0, y, q * k * 2, 2)
        }
      }
      ring(out(t / .9) * 78, 3, c, 1 - t, out(t / .9) * 22, foot)
      if (every('e', .025)) for (let i = 0; i < 2; i++)
        add({ x: cx + rnd(-38, 38), y: cy + 34, vx: rnd(-8, 8), vy: -rnd(30, 75), life: rnd(.7, 1.6), s: Math.random() < .35 ? 2 : 1, c: pick(['#ff6a2b', c, '#ffe08a']) })
    },
    mythical(t, c) {
      [0, .42, .84, 1.3].forEach((when, i) => {
        if (!once('b' + i, t, when)) return
        const last = i === 3
        bolts.push({ p: zig(cx + [-22, 26, -6, 0][i] + rnd(-26, 26), 0, cx, cy), age: 0, w: last ? 4 : 2 })
        boom(34, 120, [c, '#ffffff'])
        hit(last ? .5 : .22, c, last ? 8 : 4)
        for (let j = 0; j < 3; j++) {
          const a = Math.random() * TAU
          cracks.push(zig(cx, cy, cx + Math.cos(a) * rnd(46, 80), cy + Math.sin(a) * rnd(34, 60)))
        }
      })
      glow(cx, cy, 64, '#c2183f', .5)
      cracks.forEach(p => { path(p, 2, '#7a0f2c', .9); path(p, 1, c, .45 + .35 * Math.sin(clock * 5 + p[1][0])) })
      if (t > 1.6 && every('z', .75)) {
        const a = Math.random() * TAU, b = a + rnd(1, 2.4)
        bolts.push({ p: zig(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32, cx + Math.cos(b) * 32, cy + Math.sin(b) * 32), age: .1, w: 1 })
      }
      star(cx, cy, 20 + Math.sin(clock * 7), c, 1)
      star(cx, cy, 12, '#ffffff', 1)
    },
    unique(t, c) {
      if (once('i', t, 0)) { boom(120, 150, [c, '#fffbe0', '#e39b1c'], { gy: 55, drag: 1.1, life: 1.9 }); hit(.65, '#fff0b0', 6) }
      const k = out(t / .6)
      rays(12, clock * .25, 130 * k, '#e39b1c', .3)
      rays(12, -clock * .18 + .2, 105 * k, c, .26, .05)
      glow(cx, cy, 70, c, .5)
      ring(out(t / .8) * 84, 4, c, 1 - t)
      ring(27, 1, '#fffbe0', .8 * k)
      ring(31, 1, c, .7 * k)
      if (every('g', .05)) add({ x: rnd(0, W), y: -2, vy: rnd(18, 42), vx: rnd(-5, 5), life: 3.4, twinkle: true, s: Math.random() < .3 ? 2 : 1, c: Math.random() < .4 ? '#fffbe0' : c })
      star(cx, cy, 30 * k + Math.sin(clock * 3) * 2, c, 1)
      star(cx, cy, 18 * k, '#fffbe0', 1, Math.PI / 4)
    },
    sovereign(t, c) {
      const land = .45, drop = clamp(t / land), k = out((t - .55) / .8)
      if (once('i', t, land)) { boom(120, 165, [c, '#ffffff', '#1b9fa5'], { drag: 1.7, life: 1.6 }); hit(.65, c, 10) }
      if (t > land) {
        const first = out((t - land) / .9), second = out(t - .6)
        glow(cx, cy, 84, '#138a92', .6)
        ring(first * 110, 4, c, 1.45 - t, first * 34, cy + 16)
        ring(second * 90, 2, '#ffffff', 1.5 - t, second * 27, cy + 16)
        ring(50 * k, 1, c, .5, 15 * k, cy + 16)
      }
      const blades = Array.from({ length: 8 }, (_, i) => {
        const a = clock * .7 + i * TAU / 8
        return { x: cx + Math.cos(a) * 50 * k, y: cy + Math.sin(a) * 15 * k + (1 - k) * H, near: Math.sin(a) }
      })
      const put = (front: boolean) => t > .55 && blades.filter(b => b.near >= 0 === front).forEach(b => {
        g.globalAlpha = .55 + .45 * (b.near + 1) / 2
        sprite(SWORD, b.x | 0, (b.y | 0) - 6, c)
        g.globalAlpha = 1
      })
      put(false)
      g.save()
      g.translate(cx, -20 + (cy + 14) * drop * drop + (t > 1 ? Math.sin(clock * 1.8) * 2 : 0) | 0)
      g.scale(2, 2)
      sprite(CROWN, 0, -6, c)
      g.restore()
      put(true)
      if (t > .5 && every('s', .07)) add({ x: cx + rnd(-52, 52), y: cy + 30, vy: -rnd(12, 34), life: 1.7, c: Math.random() < .3 ? '#ffffff' : c })
    },
    divine(t, c) {
      if (once('i', t, 0)) { boom(90, 90, [c, '#ffffff'], { life: 2, drag: 1.4 }); hit(.8, '#fff4fa', 3) }
      const k = out(t / 1.6), flap = k * (1 + Math.sin(clock * 1.6) * .05)
      for (let i = -3; i <= 3; i++) {
        const x = cx + i * W * .13 + Math.sin(clock * .4 + i) * 4, w = 5 + Math.abs(Math.sin(i * 2.3 + clock * .5)) * 7
        g.fillStyle = col(i % 2 ? '#ffe9b8' : c, .13 * k)
        g.beginPath()
        g.moveTo(cx + i * 8 - 2, 0)
        g.lineTo(cx + i * 8 + 2, 0)
        g.lineTo(x + w, H)
        g.lineTo(x - w, H)
        g.fill()
      }
      glow(cx, cy, 88, c, .5 * k)
      for (const side of [-1, 1]) for (let j = 2; j >= 0; j--) for (let i = 0; i < 9; i++) {
        const a = (-1.25 + i * .23 + j * .1) * flap + (1 - flap) * 1.3
        const len = (50 - j * 13 - Math.abs(i - 2) * 3) * (.35 + .65 * k), x = cx + side * 5
        const at = (q: number): Point => [x + side * Math.cos(a) * len * q, cy + 4 + Math.sin(a) * len * q]
        path([at(.25), at(1)], 3, ['#ffffff', c, '#e9a9cf'][j], .92)
      }
      ring(17 * k, 2, '#ffe49a', 1, 5 * k, cy - 27 + Math.sin(clock * 1.6))
      ring(out(t / 1.3) * 110, 2, '#ffffff', 1.1 - t)
      star(cx, cy + 2, 17, '#ffffff', 1)
      if (every('f', .14)) add({ feather: true, x: rnd(0, W), y: -3, vy: rnd(11, 20), a: Math.random() * TAU, life: 9, c: Math.random() < .5 ? '#ffffff' : c })
    },
    transcendent(t) {
      const dark = .25
      if (t < dark) {
        g.fillStyle = '#000'
        g.fillRect(0, 0, W, H)
        dot(cx, cy, 1, '#ffffff')
        return
      }
      if (once('i', t, dark)) { boom(230, 230, PRISM, { drag: 1.3, life: 2.4 }); hit(1, '#ffffff', 12) }
      const q = t - dark, k = out(q / 2)
      PRISM.forEach((c, i) => {
        ring(out((q - i * .13) / 1.8) * (150 - i * 8), 3, c, 1.5 - q)
        rays(5, clock * .15 * (i % 2 ? 1 : -1) + i * .25, 170 * k, c, .13, .08)
      })
      glow(cx, cy, 100, '#7b5cff', .45 * k)
      glow(cx, cy, 50, '#87f6ec', .35 * k)
      galaxy.forEach(s => {
        const a = s.a + clock * 5 / s.r ** .75, r = s.r * k
        dot(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .42, s.r < 24 || s.c === 2 ? 2 : 1, PRISM[(s.c + (clock * 2 | 0)) % 5], 1 - s.r / 130)
      })
      PRISM.forEach((c, i) => {
        const a = -clock * .6 + i * TAU / 5
        star(cx + Math.cos(a) * 58 * k, cy + Math.sin(a) * 46 * k, 7, c, 1, clock)
      })
      star(cx, cy, 42 * k + Math.sin(clock * 4) * 3, '#ffffff', .95)
      star(cx, cy, 26 * k, PRISM[(clock * 3 | 0) % 5], 1, Math.PI / 4)
      dot(cx - 3, cy - 3, 6, '#ffffff')
      if (every('s', .05)) {
        const a = Math.random() * TAU
        add({ x: cx + Math.cos(a) * 90, y: cy + Math.sin(a) * 70, vx: -Math.cos(a) * 40, vy: -Math.sin(a) * 31, life: 2, s: Math.random() < .4 ? 2 : 1, c: pick(PRISM) })
      }
    },
  }

  function charge(q: number) {
    const climb = Math.min(top, Math.floor(q * 1.18 * (top + 1))), c = INKS[climb]
    if (climb !== climbed) {
      if (climbed >= 0) { hit(.07, c, 1 + climb * .3); boom(10 + climb * 2, 60, [c]) }
      climbed = climb
    }
    g!.fillStyle = `rgba(4,3,8,${.8 * q})`
    g!.fillRect(0, 0, W, H)
    const bar = H * .1 * out(q * 3)
    g!.fillStyle = '#000'
    g!.fillRect(0, 0, W, bar)
    g!.fillRect(0, H - bar, W, bar)
    if (every('in', .05 - .035 * q)) for (let i = 0; i < 1 + top / 3; i++) {
      const a = Math.random() * TAU, d = rnd(45, 95), life = .8 - .35 * q
      add({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, vx: -Math.cos(a) * d / life, vy: -Math.sin(a) * d / life, life, c })
    }
    if (tier === 'transcendent') {
      for (let i = 0; i < 4; i++) ring(18 + i * 7 + Math.sin(clock * 6 + i) * 2, 2, PRISM[i], q * .8, (18 + i * 7) * .3)
      g!.fillStyle = '#000'
      g!.beginPath()
      g!.arc(cx, cy, 14 * q, 0, TAU)
      g!.fill()
    }
    glow(cx, cy, 20 + 50 * q, c, .25 + .45 * q)
    if (tier !== 'legendary') rays(6, clock * 1.4, 40 + 60 * q, c, .16 * q, .07)
    star(cx, cy, (7 + (12 + top * 1.6) * q * q) * (1 + Math.sin(clock * (10 + 18 * q)) * .12), c, 1, q * q * 9)
    star(cx, cy, 4 + 7 * q, '#ffffff', 1, -q * q * 9)
    shake = Math.max(shake, q * q * top * .35)
  }

  function reveal() {
    if (phase === 'show') return
    phase = 'show'
    start = clock
    marks = {}
    parts = []
    on.reveal()
  }

  function draw(dt: number) {
    if (!g) return
    g.setTransform(1, 0, 0, 1, 0, 0)
    const back = g.createLinearGradient(0, 0, 0, H)
    back.addColorStop(0, '#120d24')
    back.addColorStop(1, '#08060d')
    g.fillStyle = back
    g.fillRect(0, 0, W, H)
    sky.forEach(([x, y, z]) => dot(x * W, y * H, 1, '#cfc8ff', .15 + .35 * z * (.6 + .4 * Math.sin(clock * z * 2 + x * 9))))
    if (shake > .2) g.translate(rnd(-shake, shake) * .5 | 0, rnd(-shake, shake) * .5 | 0)
    shake *= Math.exp(-5 * dt)

    const t = clock - start
    if (phase === 'roll') {
      glow(cx, cy, 26, '#e8b532', .18)
      star(cx, cy, 7 + Math.sin(clock * 8), '#e9eef2', .8, clock * 2)
      if (clock - lastSpin > .045 + .2 * (t / ROLL) ** 2) { lastSpin = clock; on.spin() }
      if (t > ROLL) { phase = 'charge'; start = clock; on.charge() }
    } else if (phase === 'charge') {
      charge(clamp(t / CHARGE[tier]))
      if (t > CHARGE[tier]) reveal()
    } else show[tier](t, ink)

    parts = parts.filter(p => (p.age += dt) < p.life)
    for (const p of parts) {
      const slow = Math.exp(-p.drag * dt)
      p.vx *= slow
      p.vy = p.vy * slow + p.gy * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      const a = Math.min(1, (1 - p.age / p.life) * 2)
      if (p.feather) {
        const x = p.x + Math.sin(p.age * 1.7 + p.a) * 9, s = Math.cos(p.age * 1.7 + p.a)
        path([[x - 3 * s, p.y - 1.5], [x + 3 * s, p.y + 1.5]], 2, p.c, a * .85)
      } else dot(p.x, p.y, p.s, p.c, p.twinkle ? a * (.55 + .45 * Math.sin(p.age * 9 + p.x)) : a)
    }
    bolts = bolts.filter(b => (b.age += dt) < .38)
    bolts.forEach(b => {
      const a = 1 - b.age / .38
      path(b.p, b.w + 3, '#ff3355', a * .4)
      path(b.p, b.w, '#ffd9dd', a)
    })
    if (flash > .01) {
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.fillStyle = col(flashInk, flash)
      g.fillRect(0, 0, W, H)
      flash *= Math.exp(-(flash > .7 ? 2.4 : 4.5) * dt)
    }
  }

  const resize = new ResizeObserver(fit)
  resize.observe(canvas)
  fit()
  let previous = performance.now()
  let handle = requestAnimationFrame(function frame(now) {
    const dt = Math.max(0, Math.min(.05, (now - previous) / 1000))
    previous = now
    clock += dt
    draw(dt)
    handle = requestAnimationFrame(frame)
  })
  return { skip: reveal, stop() { cancelAnimationFrame(handle); resize.disconnect() } }
}
