import { loadImage, playScene, type Events } from '../scene'
import { LENGTH, accents, common, effects, main } from './effects'

/** The card back, drawn once per pull. It is the same for every pathway, so it gives nothing away. */
function drawBack() {
  const c = Object.assign(document.createElement('canvas'), { width: 580, height: 1000 }), g = c.getContext('2d')!
  const bg = g.createRadialGradient(290, 500, 20, 290, 500, 620)
  bg.addColorStop(0, '#23212b'); bg.addColorStop(1, '#0a090d'); g.fillStyle = bg; g.fillRect(0, 0, 580, 1000)
  g.strokeStyle = '#b9b4a8'; g.lineWidth = 3; g.strokeRect(21, 21, 538, 958); g.lineWidth = 1; g.strokeRect(30, 30, 520, 940)
  g.save(); g.translate(290, 500)
  for (let i = 0; i < 48; i++) { g.rotate(Math.PI / 24); g.globalAlpha = i % 2 ? .22 : .5; g.beginPath(); g.moveTo(0, i % 2 ? 150 : 135); g.lineTo(0, i % 6 ? 200 : 232); g.stroke() }
  g.globalAlpha = .75; g.lineWidth = 2
  for (const r of [126, 206, 214]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke() }
  g.globalAlpha = .55
  for (let k = 0; k < 2; k++) for (const s of [1, -1]) { g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI * 2 / 3 + (s > 0 ? 0 : Math.PI) + k * Math.PI / 6; g.lineTo(Math.sin(a) * 124, Math.cos(a) * 124) } g.stroke() }
  g.globalAlpha = 1; g.fillStyle = '#d9d4c7'
  for (let i = 0; i < 8; i++) { const l = i % 2 ? 44 : 104; g.save(); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, -l); g.lineTo(9, -9); g.lineTo(0, 0); g.lineTo(-9, -9); g.fill(); g.restore() }
  g.restore(); g.lineWidth = 2; g.globalAlpha = .7
  for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.save(); g.translate(290 + x * 260, 500 + y * 470); g.scale(-x, -y); g.beginPath(); g.moveTo(0, 90); g.quadraticCurveTo(8, 8, 90, 0); g.moveTo(14, 60); g.quadraticCurveTo(20, 20, 60, 14); g.stroke(); g.beginPath(); g.moveTo(20, 20); g.lineTo(62, 78); g.lineTo(78, 62); g.closePath(); g.stroke(); g.restore() }
  g.globalAlpha = .4; g.lineWidth = 1
  for (const y of [-1, 1]) for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(290, 500 + y * (300 + i * 26), 34 - i * 6, 0, 7); g.stroke() }
  return c
}

/** Plays a pathway's pull. Returns null when the device has no WebGL. */
export function playTarot(canvas: HTMLCanvasElement, pathId: string, cardUrl: string, on: Events) {
  if (!effects[pathId]) return null
  return playScene(canvas, async () => ({
    fragment: common + effects[pathId] + main,
    textures: [await loadImage(cardUrl), drawBack()],
    accent: accents[pathId],
    length: LENGTH,
    half: (aspect) => {
      const half = Math.min(.7, aspect * .84 / .58)
      return [half * .58, half]
    },
  }), on)
}
