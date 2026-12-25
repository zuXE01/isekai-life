import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { voidEvents } from '../../src/content/void'
import { availableActions, performAction } from '../../src/engine/actions'
import { resolveChoice } from '../../src/engine/resolve'
import type { GameState, Life } from '../../src/engine/types'
import { makeLife, makeState } from '../helpers/fixtures'

const content = loadContent()
const at = (life: Partial<Life> = {}, extra: Partial<GameState> = {}, flags: Record<string, boolean> = { void_open: true }) =>
  makeState({ life: makeLife({ age: 30, actionPoints: 10, vocation: undefined, ...life }), ...extra, world: { ...makeState().world, flags } })
const option = (state: GameState) => availableActions(state, content).find((o) => o.action.type === 'visit_void')
const visit = (state: GameState) => performAction(state, content, { type: 'visit_void' }).state

describe('the Void', () => {
  it('is offered only once someone has opened the door', () => {
    expect(option(at({}, {}, {}))).toBeUndefined()
    expect(option(at())).toMatchObject({ label: 'Visit the Void', enabled: true })
    expect(option(at({ age: 15 }))).toMatchObject({ enabled: false, reason: 'From age 16' })
  })
  it('waits for the cards already on the table', () => {
    expect(option(at({}, { pending: ['void_quiet'] }))).toMatchObject({ enabled: false, reason: 'Finish the event first' })
  })
  it('costs two action points and opens once a year', () => {
    const after = visit(at())
    expect(after.life.actionPoints).toBe(8)
    expect(after.pending).toEqual(['void_street'])
    expect(option({ ...after, pending: [] })).toMatchObject({ enabled: false, reason: 'Once a year' })
    expect(option({ ...after, pending: [], life: { ...after.life, age: 31 } })?.enabled).toBe(true)
  })
  it('shows every place in order, then a quiet street for good', () => {
    let state = at()
    const seen: string[] = []
    for (let i = 0; i < 11; i++) {
      state = visit({ ...state, life: { ...state.life, age: 30 + i, actionPoints: 10, gold: 100 } })
      seen.push(state.pending[0]!)
      state = resolveChoice(state, content, content.eventsById.get(state.pending[0]!)!.choices.length - 1).state
    }
    expect(seen).toEqual(['void_street', 'void_kitchen', 'void_shop', 'void_school', 'void_shoes', 'void_clock', 'tenant_1', 'tenant_2', 'tenant_3', 'void_quiet', 'void_quiet'])
  })
  it('never kills anyone', () => {
    for (const event of voidEvents.filter((e) => !e.id.startsWith('tenant') && !e.id.startsWith('finale'))) for (let i = 0; i < event.choices.length; i++) {
      const { life } = resolveChoice(at({ health: 1, gold: 100 }, { pending: [event.id] }), content, i).state
      expect(life.alive, `${event.id} ${i}`).toBe(true)
    }
  })
})
