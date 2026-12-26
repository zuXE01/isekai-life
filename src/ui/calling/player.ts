import { playScene, type Events, type Scene } from '../scene'
import { common } from '../tarot/effects'
import { LENGTH, accents, effects, main, nameTools } from './effects'

/** Splits a long name over two lines of similar length, so it stays large on a phone. */
export function nameLines(name: string): string[] {
  const words = name.split(' ')
  if (words.length < 2) return [name]
  const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])
  return cuts.reduce((best, cut) => Math.max(...cut.map((l) => l.length)) < Math.max(...best.map((l) => l.length)) ? cut : best)
}

/** The name as light: red = letters, green = close glow, blue = wide glow. */
function drawName(name: string) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 640 })
  const g = canvas.getContext('2d')!
  const lines = nameLines(name)
  const font = (size: number) => { g.font = `700 ${size}px Cinzel, serif` }
  font(200)
  const size = Math.min(210, 200 * 860 / Math.max(...lines.map((line) => g.measureText(line).width)))
  font(size)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = '#000'
  g.fillRect(0, 0, 1024, 640)
  g.globalCompositeOperation = 'lighter'
  // The glow layers draw only the shadow: the text itself sits off the canvas.
  for (const [colour, blur, times] of [['#f00', 0, 1], ['#0f0', 26, 2], ['#00f', 95, 3]] as const) {
    const off = blur ? 3000 : 0
    g.fillStyle = colour
    g.shadowColor = colour
    g.shadowBlur = blur
    g.shadowOffsetX = off
    for (let i = 0; i < times; i++)
      lines.forEach((line, row) => g.fillText(line, 512 - off, 325 + (row - (lines.length - 1) / 2) * size * 1.02))
  }
  return canvas
}

export async function callingScene(id: string, name: string): Promise<Scene> {
  await document.fonts?.load('700 100px Cinzel', name).catch(() => [])
  return {
    fragment: common + nameTools + effects[id] + main,
    textures: [drawName(name)],
    accent: accents[id],
    length: LENGTH,
    half: (aspect) => {
      const half = Math.min(aspect * 1.08, .95)
      return [half, half * .625]
    },
  }
}

/** Plays a higher calling's cinematic. Returns null when the device has no WebGL. */
export function playCalling(canvas: HTMLCanvasElement, id: string, name: string, on: Events) {
  return effects[id] ? playScene(canvas, () => callingScene(id, name), on) : null
}
