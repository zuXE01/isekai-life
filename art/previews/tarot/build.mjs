// Frames source/<path id>.png as tarot cards. Run: node art/previews/tarot/build.mjs [id ...]
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../../..')
const browser = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find((p) => fs.existsSync(p))
const W = 1160, H = 2000
const font = pathToFileURL(path.join(root, 'public/fonts/cinzel/files/cinzel-latin-700-normal.woff2')).href
const paths = JSON.parse(fs.readFileSync(path.join(root, 'src/content/paths.json'), 'utf8'))

// Sigils are drawn around 0,0 inside roughly a 70 px radius.
const look = {
  chronicler: { no: 'I', accent: '#7fa9ab', sigil: '<path d="M-34 50 C-20 0 6 -36 44 -52 C40 -12 14 22 -22 36 M-34 50 L22 -28 M-12 18 L-14 -4 M4 -4 L2 -24 M-6 12 L16 10 M8 -8 L30 -10"/>' },
  masked_one: { no: 'II', accent: '#8f7cb8', sigil: '<path d="M-36 -44 C-14 -56 14 -56 36 -44 C42 0 26 40 0 56 C-26 40 -42 0 -36 -44 Z M-24 -12 C-18 -20 -10 -20 -6 -10 M6 -10 C10 -20 18 -20 24 -12 M-14 22 C-4 30 6 30 16 20 M10 -52 L2 -30 L14 -18 L6 4"/>' },
  gambler: { no: 'III', drop: 84, accent: '#c99a45', sigil: '<circle r="36" fill="#070709" stroke-width="9"/><circle r="47" stroke-width="2"/><path d="M0 -60V-46M0 60V46M-60 0H-46M60 0H46M-42 -42L-33 -33M42 42L33 33M-42 42L-33 33M42 -42L33 -33"/>' },
  ember: { no: 'IV', accent: '#d2382c', sigil: '<path d="M0 -58 C8 -30 36 -14 32 18 C30 42 14 54 0 56 C-16 54 -32 40 -32 16 C-32 0 -20 -8 -18 -26 C-8 -20 -4 -10 -4 -2 C6 -16 6 -38 0 -58 Z M0 54 C-14 44 -12 28 0 14 C12 28 14 44 0 54 Z"/>' },
  // Class pathways are not in paths.json, so they carry their own name and line.
  blade_sovereign: { no: 'V', name: 'Blade Sovereign', text: 'The rain parts for a sword that nobody saw drawn.', accent: '#a9d3e6', sigil: '<path d="M0 -62 L9 -46 V18 H-9 V-46 Z M0 -44 V12 M-32 18 H32 M-26 18 L-32 28 M26 18 L32 28 M0 18 V46 M-7 52 A7 7 0 1 0 7 52 A7 7 0 1 0 -7 52 M-46 -40 L-52 -14 M-32 -44 L-38 -18 M46 -40 L52 -14 M32 -44 L38 -18"/>' },
  eternal_arcana: { no: 'VI', drop: 84, dusk: true, name: 'Eternal Arcana', text: 'The first word was never spoken. It is still waiting for a mouth.', accent: '#5b86d8', sigil: '<path d="M-58 4 C-34 -34 34 -34 58 4 C34 42 -34 42 -58 4 Z M0 -22 L6 -3 L25 4 L6 11 L0 30 L-6 11 L-25 4 L-6 -3 Z M-42 -34 L-52 -48 M-15 -46 L-19 -62 M15 -46 L19 -62 M42 -34 L52 -48"/>' },
  golden_dominion: { no: 'VII', name: 'Golden Dominion', text: 'A crown weighs less than the coin that bought it.', accent: '#d9a83c', sigil: '<path d="M0 -58 V46 M-24 50 H24 M-46 -38 L46 -24 M-46 -38 L-62 6 H-30 Z M46 -24 L30 20 H62 Z M-62 6 C-58 22 -34 22 -30 6 M30 20 C34 36 58 36 62 20"/><circle cy="-60" r="5"/>' },
  abyss: { no: 'VIII', name: 'Abyss', text: 'Carry the lamp unlit. The dark should be able to see you coming.', accent: '#8fb58a', sigil: '<path d="M-14 -44 C-14 -64 14 -64 14 -44 M-26 -30 L-14 -44 H14 L26 -30 Z M-24 -30 V34 M24 -30 V34 M-30 34 H30 L24 48 H-24 Z M0 22 C-12 14 -10 0 0 -16 C10 0 12 14 0 22 Z M-38 12 C-48 2 -40 -8 -50 -20 M38 12 C48 2 40 -8 50 -20"/>' },
  divine_grace: { no: 'IX', name: 'Divine Grace', text: 'One heartbeat, lent out to every patient in the ward.', accent: '#e0a552', sigil: '<path d="M0 46 C-62 6 -44 -42 -16 -36 C-6 -34 0 -24 0 -16 C0 -24 6 -34 16 -36 C44 -42 62 6 0 46 Z M-64 4 H-22 L-12 -14 L2 20 L12 4 H64 M0 -48 V-62 M-28 -46 L-34 -58 M28 -46 L34 -58"/>' },
  wild_sovereign: { no: 'X', name: 'Wild Sovereign', text: 'The forest does not kneel. It lowers its head to be scratched.', accent: '#d58a3a', sigil: '<path d="M-10 24 C-16 4 -12 -4 -6 -10 C-30 -14 -46 -30 -46 -58 M-40 -30 L-60 -40 M-26 -17 L-28 -44 M10 24 C16 4 12 -4 6 -10 C30 -14 46 -30 46 -58 M40 -30 L60 -40 M26 -17 L28 -44 M-10 24 L0 54 L10 24 M-6 -10 H6 M-7 14 L-3 18 M7 14 L3 18"/>' },
  endless_evolution: { no: 'XI', name: 'Endless Evolution', text: 'You are what you eat. Tonight, it is the moon.', accent: '#e0489c', sigil: '<path d="M20 -52 A52 52 0 1 0 50 20 L30 14 L36 -4 L18 -12 L26 -32 Z M36 -50 L48 -56 L50 -42 Z M54 -26 L64 -28 L60 -16 Z M-34 -16 L-14 28 M-18 -22 L2 24 M-46 -4 L-30 30"/>' },
  sky_piercer: { no: 'XII', name: 'Sky Piercer', text: 'The spear hit the sky, and something behind it blinked.', accent: '#e8dc7a', sigil: '<path d="M0 -64 L10 -40 L0 -28 L-10 -40 Z M0 -28 V58 M-24 -34 C-62 -24 -56 12 -14 10 M24 -34 C62 -24 56 12 14 10 M-26 26 L-40 40 L-28 40 L-42 58 M26 26 L40 40 L28 40 L42 58"/>' },
  falling_stars: { no: 'XIII', name: 'Falling Stars', text: 'Close your eyes. The last arrow already knows the way.', accent: '#c3d2e2', sigil: '<path d="M-22 -58 C26 -40 26 40 -22 58 M-22 -58 L-40 0 L-22 58 M-40 0 H52 M40 -9 L54 0 L40 9 M34 -52 L38 -42 L48 -38 L38 -34 L34 -24 L30 -34 L20 -38 L30 -42 Z M50 -54 L62 -64"/>' },
  living_forge: { no: 'XIV', name: 'Living Forge', text: 'Every blade is a child that somebody will ask to do harm.', accent: '#e8772e', sigil: '<path d="M-60 -14 H42 V-2 C24 0 16 10 16 24 L28 44 H-28 L-16 24 C-16 8 -38 2 -60 -14 Z M-10 -30 L26 -62 M14 -70 L36 -48 L26 -38 L4 -60 Z M-34 -28 L-42 -40 M-20 -32 L-22 -46"/>' },
  silent_choir: { no: 'XV', name: 'Silent Choir', text: 'Hush. The whole world is breathing in.', accent: '#c39bc9', sigil: '<path d="M-20 46 C-58 18 -20 -14 -44 -54 C-56 -60 -60 -46 -52 -42 M20 46 C58 18 20 -14 44 -54 C56 -60 60 -46 52 -42 M-38 -30 H38 M-20 46 H20 M-14 54 H14 M-16 -30 V46 M-5 -30 V46 M6 -30 V46 M17 -30 V46"/>' },
  deep_roots: { no: 'XVI', name: 'Deep Roots', text: 'Plant it anyway. The city below has waited longer than you.', accent: '#7fa35a', sigil: '<path d="M0 6 V-34 C-8 -56 -34 -60 -48 -50 C-42 -32 -20 -24 0 -34 C8 -56 34 -60 48 -50 C42 -32 20 -24 0 -34 M-52 6 H52 M0 6 V60 M0 14 C-8 28 -28 24 -42 42 M0 14 C8 28 28 24 42 42 M0 34 C-6 44 -14 46 -20 58 M0 34 C6 44 14 46 20 58"/>' },
}

const corner = '<path d="M0 190 V30 L30 0 H190 M18 140 V44 L44 18 H140 M0 190 l-7 16 7 18 7 -18z M190 0 l16 -7 18 7 -18 7z"/><path stroke="none" fill="#b9b4a8" d="M30 30 C58 38 74 52 104 104 C70 82 46 70 30 30 Z M46 34 C76 32 100 38 132 32 C104 50 74 50 46 34 Z M34 46 C32 76 38 100 32 132 C50 104 50 74 34 46 Z"/>'

function card(p, l) {
  const img = pathToFileURL(path.join(here, 'source', `${p.id}.png`)).href
  const words = p.text.split(' ')
  const lines = ['']
  for (const w of words) {
    if ((lines.at(-1) + ' ' + w).length > 40) lines.push(w)
    else lines[lines.length - 1] = (lines.at(-1) + ' ' + w).trim()
  }
  const c = (t) => `<g transform="${t}">${corner}</g>`
  return `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:C;src:url("${font}")}html,body{margin:0;background:#070709;overflow:hidden}svg{display:block}</style>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070709"/><stop offset=".07" stop-color="#070709" stop-opacity="0"/><stop offset=".74" stop-color="#070709" stop-opacity="0"/><stop offset=".9" stop-color="#070709" stop-opacity=".94"/><stop offset="1" stop-color="#070709"/></linearGradient>
<filter id="ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="7"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter>
<filter id="worn"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="4" seed="3"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 5.6" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="#070709"/>
<image href="${img}" x="0" y="${78 + (l.drop ?? 0)}" width="${W}" height="${W * 1.5}"/>
<rect y="${78 + (l.drop ?? 0)}" width="${W}" height="${W * 1.5 + 2}" fill="url(#f)"/>
${l.dusk ? `<linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070709" stop-opacity="0"/><stop offset="1" stop-color="#070709"/></linearGradient><rect y="1320" width="${W}" height="300" fill="url(#d)"/><rect y="1619" width="${W}" height="381" fill="#070709"/>` : ''}
<rect y="1700" width="${W}" height="300" fill="#070709" opacity=".8"/>
<g filter="url(#ink)">
<g fill="none" stroke="#070709" stroke-width="64"><rect x="8" y="8" width="${W - 16}" height="${H - 16}"/></g>
<g fill="none" stroke="#b9b4a8"><rect x="42" y="42" width="${W - 84}" height="${H - 84}" stroke-width="5"/><rect x="58" y="58" width="${W - 116}" height="${H - 116}" stroke-width="1.6" opacity=".7"/></g>
<g fill="none" stroke="#b9b4a8" stroke-width="3.4" stroke-linecap="round">
${c('translate(74 74)')}${c(`translate(${W - 74} 74) scale(-1 1)`)}${c(`translate(74 ${H - 74}) scale(1 -1)`)}${c(`translate(${W - 74} ${H - 74}) scale(-1 -1)`)}
</g>
<path d="M${W / 2 - 104} 30 H${W / 2 + 104} L${W / 2 + 78} 122 L${W / 2} 146 L${W / 2 - 78} 122 Z" fill="#070709" stroke="#b9b4a8" stroke-width="4"/>
<g stroke="#b9b4a8" stroke-width="3" fill="none"><path d="M150 1652 H${W / 2 - 96} M${W / 2 + 96} 1652 H${W - 150}"/><path d="M190 1662 H${W / 2 - 104} M${W / 2 + 104} 1662 H${W - 190}" opacity=".5"/></g>
<g transform="translate(${W / 2} 1652)" color="${l.accent}" stroke="${l.accent}" fill="none" stroke-width="4.4" stroke-linejoin="round" stroke-linecap="round">${l.sigil}</g>
</g>
<g font-family="C" text-anchor="middle" filter="url(#worn)">
<text x="${W / 2}" y="104" font-size="54" fill="#d9d4c7">${l.no}</text>
<text x="${W / 2}" y="${p.name.length > 12 ? 1790 : 1798}" font-size="${p.name.length > 12 ? 72 : 96}" letter-spacing="${p.name.length > 12 ? 4 : 7}" fill="#e6e1d4">${p.name.toUpperCase()}</text>
</g>
<g font-family="C" text-anchor="middle" font-size="27" letter-spacing="1" fill="#aaa597">
${lines.map((t, i) => `<text x="${W / 2}" y="${1858 + i * 38}">${t}</text>`).join('')}
</g></svg>`
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tarot-'))
const extra = Object.entries(look).filter(([, l]) => l.name).map(([id, l]) => ({ id, name: l.name, text: l.text }))
const only = process.argv.slice(2)
for (const p of [...paths, ...extra]) {
  if (only.length && !only.includes(p.id)) continue
  const l = look[p.id]
  if (!l || !fs.existsSync(path.join(here, 'source', `${p.id}.png`))) { console.log('skipped (no art):', p.id); continue }
  const html = path.join(tmp, `${p.id}.html`)
  fs.writeFileSync(html, card(p, l))
  execFileSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${path.join(tmp, 'profile')}`, `--window-size=${W},${H}`, '--virtual-time-budget=4000', `--screenshot=${path.join(here, `${p.id}.png`)}`, pathToFileURL(html).href], { stdio: 'ignore', timeout: 45000 })
  console.log('built', p.id)
}
