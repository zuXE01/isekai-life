// Builds index.html, one self-contained page that plays every higher calling: node art/previews/calling-vfx/build.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = fileURLToPath(new URL('.', import.meta.url))
const font = readFileSync(here + '../../../public/fonts/cinzel/files/cinzel-latin-700-normal.woff2').toString('base64')
const { outputFiles } = await build({ entryPoints: [here + 'page.ts'], bundle: true, minify: true, format: 'iife', write: false, loader: { '.json': 'json' } })
const script = outputFiles[0].text.replaceAll('</script', '<\\/script')
writeFileSync(here + 'index.html', `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Higher callings</title>
<style>@font-face{font-family:Cinzel;font-weight:700;src:url(data:font/woff2;base64,${font}) format('woff2')}
body{margin:0;padding:24px 16px;background:#0b0911;color:#eee9f7;font:16px/1.5 system-ui,sans-serif}h1{font:700 1.8rem Cinzel,serif;margin:0}
#list{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:18px}
#list button{min-height:72px;border:1px solid var(--ink);background:#15111f;color:var(--ink);font:700 1.05rem Cinzel,serif;cursor:pointer}
dialog{width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#000;overflow:hidden}
canvas{width:100%;height:100%;display:block}.words{position:absolute;top:66%;inset-inline:16px;text-align:center;color:#fff}.words button{padding:12px 32px;border:0;background:#e5b32f;font:700 1rem Cinzel,serif}</style>
<h1>Higher callings</h1><p>Tap a name to play it. Tap again to skip to the end.</p><div id="list"></div><dialog id="stage"></dialog><script>${script}</script></html>`)
