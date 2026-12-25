import { expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { resolveChoice } from '../../src/engine/resolve'
import { makeLife, makeState } from '../helpers/fixtures'

const content = loadContent()
const id = 'the_night_wash'
const arc = content.arcs.find(a => a.id === id)!

it.each([
  { choices: [0, 0, 0, 0], fate: 'return' },
  { choices: [1, 1, 1, 1], fate: 'archive' },
  { choices: [0, 1, 0, 2], fate: 'choice' },
  { choices: [1, 0, 1, 3], fate: 'mend' },
  { choices: [1, 1, 2, 4], fate: 'quiet' },
])('records the $fate ending of the night wash', ({ choices, fate }) => {
  let state = makeState({ life: makeLife({ arcs: [{ id, beat: 0, nextAt: 0, branch: {} }] }) })
  for (const [i, choice] of choices.entries()) {
    expect(state.life.arcs[0]?.beat).toBe(i)
    state = { ...state, pending: [arc.beats[i]!.event] }
    if (i === 2) expect(() => resolveChoice(state, content, 1 - choices[0]!)).toThrow('choice unavailable')
    if (i === 3) expect(() => resolveChoice(state, content, 1 - choices[1]!)).toThrow('choice unavailable')
    state = resolveChoice(state, content, choice).state
  }
  expect(state.life.arcs[0]).toMatchObject({ ended: true, branch: { outcome: fate } })
  expect(state.world.flags['night_wash_' + fate]).toBe(true)
  expect(state.life.memories.some(m => m.id === 'night_wash_' + fate)).toBe(true)
})
