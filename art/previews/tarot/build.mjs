// Frames source/<path id>.png as tarot cards. Run: node art/previews/tarot/build.mjs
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
<text x="${W / 2}" y="1798" font-size="96" letter-spacing="7" fill="#e6e1d4">${p.name.toUpperCase()}</text>
</g>
<g font-family="C" text-anchor="middle" font-size="27" letter-spacing="1" fill="#aaa597">
${lines.map((t, i) => `<text x="${W / 2}" y="${1858 + i * 38}">${t}</text>`).join('')}
</g></svg>`
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tarot-'))
for (const p of paths) {
  const l = look[p.id]
  if (!l || !fs.existsSync(path.join(here, 'source', `${p.id}.png`))) { console.log('skipped (no art):', p.id); continue }
  const html = path.join(tmp, `${p.id}.html`)
  fs.writeFileSync(html, card(p, l))
  execFileSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${path.join(tmp, 'profile')}`, `--window-size=${W},${H}`, '--virtual-time-budget=4000', `--screenshot=${path.join(here, `${p.id}.png`)}`, pathToFileURL(html).href], { stdio: 'ignore', timeout: 45000 })
  console.log('built', p.id)
}
