// Splash art for every monster, boss and named character. Previews only: the game does not load these yet.
// node tools/art/splash/build.cjs [part] [parts]   draws the pictures (split the work with e.g. "0 3", "1 3", "2 3")
// node tools/art/splash/build.cjs sheets           lays the finished pictures out on contact sheets
const fs = require('node:fs'), path = require('node:path')
const { P, seed, start, out } = require('./engine.cjs')
const root = path.join(__dirname, '../../../art/previews/splash')
const all = Object.assign({}, ...['./beasts.cjs', './bosses.cjs', './folk.cjs'].map((f) => require(f).A))
const ids = Object.keys(all), [mode, parts] = process.argv.slice(2)
if (mode === 'sheets') {
  const groups = {}
  for (const id of ids) (groups[all[id].k] ??= []).push(id)
  fs.mkdirSync(path.join(root, 'sheets'), { recursive: true })
  for (const [k, list] of Object.entries(groups))
    P.save(P.sheet(list.map((id) => ({ buf: P.load(path.join(root, k, id + '.png')), label: all[id].n.slice(0, 29), scale: 1 })), { cols: Math.min(6, list.length), gap: 4 }), path.join(root, 'sheets', k + '.png'))
} else ids.forEach((id, i) => {
  if (parts && i % +parts !== +mode) return
  const { k, file, draw } = all[id]
  let buf
  if (file) buf = require(file)
  else { seed(id); start(); draw(); buf = out() }
  fs.mkdirSync(path.join(root, k), { recursive: true })
  P.save(buf, path.join(root, k, id + '.png'))
})
module.exports = all
