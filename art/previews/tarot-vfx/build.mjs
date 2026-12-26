// node build.mjs : bundles the effects and cards into one file, index.html
import fs from 'node:fs'
const here = new URL('.', import.meta.url), root = new URL('../../../', here)
const read = (u) => fs.readFileSync(new URL(u, here), 'utf8'), b64 = (u) => fs.readFileSync(new URL(u, root)).toString('base64')
const { effects } = await import('./effects.js'), ids = Object.keys(effects)
const accent = { chronicler: '#3fa7a0', masked_one: '#8f5bd6', gambler: '#e59a2c', ember: '#ff6a22', blade_sovereign: '#a9c6de', eternal_arcana: '#5f8dff', golden_dominion: '#ffc14a', abyss: '#4fbf62', divine_grace: '#ffae45', wild_sovereign: '#e09a45', endless_evolution: '#e0409a', sky_piercer: '#ffe04a', falling_stars: '#b4ccf5', living_forge: '#ff7a2a', silent_choir: '#b9a0ea', deep_roots: '#7fcf52' }
const rgb = Object.fromEntries(ids.map((i) => [i, [1, 3, 5].map((k) => +(parseInt(accent[i].slice(k, k + 2), 16) / 255).toFixed(3))]))
const names = Object.fromEntries(ids.map((i) => [i, i.split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')]))
const script = (read('effects.js') + read('player.js').replace(/^import .*\n/, '')).replace(/^export /gm, '').replace('__ACCENTS__', () => JSON.stringify(rgb))
const fill = { __FONT__: 'data:font/woff2;base64,' + b64('public/fonts/cinzel/files/cinzel-latin-700-normal.woff2'), __SCRIPT__: script,
  __CARDS__: JSON.stringify(Object.fromEntries(ids.map((i) => [i, 'data:image/webp;base64,' + b64(`public/art/tarot/${i}.webp`)]))), __NAMES__: JSON.stringify(names) }
fs.writeFileSync(new URL('index.html', here), read('page.html').replace(/__(FONT|SCRIPT|CARDS|NAMES)__/g, (m) => fill[m]))
console.log(ids.length, 'effects')
