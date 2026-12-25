import { describe, expect, it } from 'vitest'
import { makeContent, makeEvent, makeLife, makeState } from '../helpers/fixtures'
import { addMemory, epitaph } from '../../src/engine/memory'
import { seasonOf } from '../../src/engine/world'
import { createRng } from '../../src/engine/rng'
import { storyStep } from '../../src/engine/story'
import { advanceYear } from '../../src/engine/year'
import { resolveChoice } from '../../src/engine/resolve'

describe('Phase 9B story systems', () => {
  it('does not start the ghost thread randomly and reserves space for a queued ghost', () => {
    const content = makeContent({ arcs: ['the_restless_parent', 'a', 'b'].map(id => ({
      id, title: id, kind: 'shared' as const, trigger: { requires: {}, chance: 1 },
      beats: [{ event: id, gap: [1, 1] as [number, number] }],
    })) })
    const fresh = storyStep(makeState(), content, createRng(4))
    expect(fresh.state.life.arcs.map(a => a.id)).toEqual(['a', 'b'])
    const heir = makeState({ chains: [{ id: 'epilogue_ghost', atAge: 5 }] })
    expect(storyStep(heir, content, createRng(4)).state.life.arcs).toHaveLength(1)
  })
  it('caps memories at 30 by dropping the oldest light memory first', () => {
    let life = makeLife({
      memories: Array.from({ length: 30 }, (_, i) => ({
        id: `m${i}`, age: i, text: `Memory ${i}`, tags: [], weight: i === 0 ? 1 : 2,
      })),
    })
    life = addMemory(life, { id: 'new', text: 'A new memory.', tags: ['deed'], weight: 1 })
    expect(life.memories).toHaveLength(30)
    expect(life.memories.some((memory) => memory.id === 'm0')).toBe(false)
    expect(life.memories.at(-1)?.id).toBe('new')
  })

  it('builds a deterministic, identity-bearing epitaph of two to four sentences', () => {
    const life = makeLife({
      name: 'Ari', raceId: 'human', memories: [
        { id: 'first', age: 12, text: 'the bell rang for a village', tags: ['deed'], weight: 3 },
      ],
    })
    const content = makeContent()
    const first = epitaph(life, content)
    expect(epitaph(life, content)).toBe(first)
    expect(first).toContain('Ari')
    expect(first.split(/[.!?](?:\s|$)/).filter(Boolean).length).toBeGreaterThanOrEqual(2)
    expect(first.split(/[.!?](?:\s|$)/).filter(Boolean).length).toBeLessThanOrEqual(4)
  })

  it('cycles seasons by world year', () => {
    expect([0, 1, 2, 3, 4].map(seasonOf)).toEqual(['spring', 'summer', 'autumn', 'winter', 'spring'])
  })

  it('queues no more than one eligible story beat in a story step', () => {
    const beat = makeEvent({
      id: 'arc_first', chainOnly: true, requires: { arcActive: 'test_arc' },
      choices: [{ label: 'Keep going', outcomes: [{ chance: 1, effects: { arc: { advance: 'test_arc' } } }] }],
    })
    const content = makeContent({
      events: [beat],
      arcs: [{
        id: 'test_arc', title: 'The Test Thread', kind: 'shared',
        trigger: { requires: {}, chance: 1 },
        beats: [{ event: 'arc_first', gap: [0, 0] }, { event: 'arc_second', gap: [1, 1] }],
      }],
    })
    const state = makeState({ life: makeLife({ age: 10 }) })
    const result = storyStep(state, content, createRng(4))
    expect(result.cards.filter((id) => id.startsWith('arc_'))).toEqual(['arc_first'])
    expect(result.state.life.arcs).toHaveLength(1)
    const next = advanceYear(state, content)
    expect(next.life.arcs[0]?.id).toBe('test_arc')
    expect(next.pending[0]).toBe('arc_first')
    expect(resolveChoice(next, content, 0).state.life.arcs[0]?.beat).toBe(1)
  })

  it('keeps a second due epilogue queued for the next tap', () => {
    const ids = ['epilogue_a', 'epilogue_b']
    const content = makeContent({ events: ids.map(id => makeEvent({ id, chainOnly: true })) })
    const state = makeState({ chains: ids.map(id => ({ id, atAge: 1 })) })
    const next = advanceYear(state, content)
    expect(next.pending.filter(id => ids.includes(id))).toEqual([ids[0]])
    expect(next.chains.map(c => c.id)).toContain(ids[1])
  })
})

it('supports twelve public threads and five consecutive mystery chapters', async () => {
  const { loadContent } = await import('../../src/content')
  const content = loadContent()
  expect(content.arcs.filter(a => a.kind === 'shared' && !a.trigger.requires.secret).length).toBeGreaterThanOrEqual(12)
  let state = makeState({ life: makeLife({ age: 30 }) })
  for (let i = 1; i <= 5; i++) {
    const id = 'mystery_chapter_' + i
    const arc = content.arcs.find(a => a.id === id)!
    expect(arc.trigger.requires.mysteryChapter).toBe(i-1)
    state.life.arcs.push({ id, beat: 0, nextAt: 0, branch: {} })
    for (const beat of arc.beats) {
      state = resolveChoice({ ...state, pending: [beat.event] }, content, 0).state
    }
    expect(state.bloodline.mystery?.chapter).toBe(i)
  }
})

it('lets an eligible thread run while another waits for its missing person', () => {
  const content = makeContent({
    events: [makeEvent({id:'blocked',requires:{hasRole:['sibling']}}),makeEvent({id:'ready'})],
    arcs: ['blocked','ready'].map(id=>({id,title:id,kind:'shared' as const,trigger:{requires:{},chance:0},beats:[{event:id,gap:[1,2] as [number,number]}]})),
  })
  const state=makeState({life:makeLife({age:12,people:[],arcs:['blocked','ready'].map(id=>({id,beat:0,nextAt:10,branch:{}}))})})
  const step=storyStep(state,content,createRng(1))
  expect(step.cards).toEqual(['ready'])
  expect(step.state.life.arcs[0].ended).toBeFalsy()
})
