import { accents } from '../../../src/ui/calling/effects'
import { playCalling } from '../../../src/ui/calling/player'
import { loadContent } from '../../../src/content'

const skills = loadContent().skills
const list = document.querySelector('#list')!, stage = document.querySelector<HTMLDialogElement>('#stage')!
for (const id of Object.keys(accents)) {
  const { name, text } = skills.find((s) => s.id === id)!
  const button = Object.assign(document.createElement('button'), { textContent: name })
  button.style.setProperty('--ink', accents[id])
  button.onclick = () => {
    // A fresh canvas each time: a stopped one keeps its old WebGL state.
    const canvas = document.createElement('canvas')
    stage.replaceChildren(canvas)
    stage.showModal()
    const words = Object.assign(document.createElement('div'), { className: 'words' })
    words.append(Object.assign(document.createElement('p'), { textContent: text }))
    const close = () => { run?.stop(); canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext(); stage.close() }
    words.append(Object.assign(document.createElement('button'), { textContent: 'Back', onclick: close }))
    const run = playCalling(canvas, id, name, { reveal: () => stage.append(words), fail: () => stage.append(words) })
    if (!run) stage.append(words)
    canvas.onclick = () => run?.skip()
    stage.oncancel = close
  }
  list.append(button)
}
