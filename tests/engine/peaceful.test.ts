import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { describeTrait, tree } from '../../src/content/vocations'
import { availableActions, performAction } from '../../src/engine/actions'
import { annual } from '../../src/engine/annual'
import { combatPower } from '../../src/engine/combat'
import { meetsRequires } from '../../src/engine/conditions'
import { lessonYear } from '../../src/engine/director'
import { runEconomy } from '../../src/engine/holdings'
import { newGame } from '../../src/engine/life'
import { rollAwakening } from '../../src/engine/magic'
import { createRng } from '../../src/engine/rng'
import { studyGain } from '../../src/engine/training'
import type { GameState, Life } from '../../src/engine/types'
import { needsMagic, startCeremony, traitsOf } from '../../src/engine/vocation'
import { makeLife } from '../helpers/fixtures'

const c = loadContent()
const as = (id: string, level = 5, extra: Parameters<typeof makeLife>[0] = {}): Life => makeLife({
  age: 20, vocation: { line: [id] }, jobs: [{ jobId: id, level }], focusJob: id, career: { version: 1, combat: id, bank: {} }, ...extra,
})
const game = (life: Life): GameState => ({ ...newGame(5, c), life, pending: [] })
const starts = Object.keys(tree).filter(id => tree[id].stage === 1 && tree[id].peaceful)
const withJob = (id: string, jobId: string) => as(id, 5, {
  jobs: [{ jobId: id, level: 5 }, { jobId, level: 5 }], career: { version: 1, combat: id, profession: jobId, bank: {} },
})

describe('non-battle classes', () => {
  it('adds five starting classes, each with four forms and a final for every form', () => {
    expect(starts).toEqual(['artisan', 'herbalist', 'envoy', 'performer', 'scholar'])
    for (const id of starts) {
      const forms = Object.keys(tree).filter(k => tree[k].from.includes(id))
      expect(forms).toHaveLength(4)
      for (const form of forms) expect(Object.values(tree).some(n => n.peaceful && n.from.includes(form)), form).toBe(true)
    }
  })
  it('gives them no battle traits, and every one a real reward', () => {
    for (const [id, n] of Object.entries(tree)) {
      if (!n.peaceful) continue
      for (const key of ['duel', 'expedition', 'power', 'party', 'guard'] as const) expect(n.trait[key], id).toBeUndefined()
      expect(describeTrait(n.trait).length, id).toBeGreaterThan(5)
    }
  })
  it('can be drawn by every race, less often than battle classes', () => {
    for (const race of c.races) {
      const got = Array.from({ length: 300 }, (_, i) => startCeremony(makeLife({ raceId: race.id, age: 12 }), c, createRng(i + 1)).life.vocation!.line[0])
      const share = got.filter(id => tree[id].peaceful).length / 300
      expect(share, race.id).toBeGreaterThan(0.1)
      expect(share, race.id).toBeLessThan(0.5)
    }
  })
  it('fights worse than a battle class of the same level', () => {
    expect(combatPower(as('artisan', 20), c)).toBeLessThan(combatPower(as('brawler', 20), c))
  })
  it('never forces magic awake', () => {
    expect(needsMagic({ ...as('scholar'), magic: { awakened: false, knownSchools: [], awakenRolls: 0 } })).toBe(false)
  })
  it('ends childhood stirrings once the crystal shows a class without magic', () => {
    const always = { chance: () => true } as unknown as Parameters<typeof rollAwakening>[2]
    const asleep = { awakened: false, knownSchools: [], awakenRolls: 0 }
    const stirs = (life: Life) => rollAwakening({ ...life, age: 14, magic: asleep }, c.races[0], always).awakened
    expect(stirs(as('artisan'))).toBe(false)
    expect(stirs(as('swordsman'))).toBe(false)
    expect(stirs(as('mage'))).toBe(true)
    expect(stirs(makeLife())).toBe(true)
  })
  it('learns from everyday work, unlike a battle class', () => {
    const work = (id: string) => performAction(game(withJob(id, 'smith')), c, { type: 'level_job' }).state.life
    expect(work('artisan').xp).toBeGreaterThan(0)
    expect(work('artisan').career!.bank.smith).toBeGreaterThan(0)
    expect(work('swordsman').xp).toBe(0)
  })
  it('calls unpaid-trade work a commission, not a guild contract', () => {
    const label = availableActions(game(as('artisan')), c).find(o => o.action.type === 'level_job')!.label
    expect(label).toBe('Take a commission · Artisan')
  })
  it('raises wages and salary', () => {
    const wage = (id: string) => performAction(game(withJob(id, 'smith')), c, { type: 'level_job' }).state.life.gold
    const salary = (id: string) => annual(game(withJob(id, 'smith')), c, 1).current.life.gold
    expect(traitsOf(as('artisan')).wage).toBeGreaterThan(0)
    expect(wage('artisan')).toBeGreaterThan(wage('swordsman'))
    expect(salary('artisan')).toBeGreaterThan(salary('swordsman'))
  })
  it('raises business income', () => {
    const earn = (line: string[]) => runEconomy(as('artisan', 12, { vocation: { line }, businesses: [{ uid: 'b1', businessId: 'smithy', level: 2, years: 0 }] }), c, createRng(4), 1).life.gold
    expect(earn(['artisan', 'architect'])).toBeGreaterThan(earn(['artisan']))
  })
  it('makes each year happier and each visit warmer', () => {
    const year = (id: string) => lessonYear(as(id, 5, { happiness: 50 }), c, 1).life.happiness
    expect(year('performer')).toBeGreaterThan(year('swordsman'))
    const base = game(as('envoy'))
    const friend = { ...newGame(5, c).life.people[0], alive: true, affinity: 10 }
    const talk = (line: string[]) => performAction({ ...base, life: { ...base.life, vocation: { line }, people: [friend] } }, c, { type: 'talk', person: friend.id }).state.life.people[0].affinity
    expect(talk(['envoy', 'matchmaker'])).toBeGreaterThan(talk(['envoy']))
  })
  it('speeds up study for a scholar', () => {
    const flame = c.schools.find(s => s.id === 'flame')!
    expect(studyGain(as('scholar'), flame)).toBeGreaterThan(studyGain(as('mage'), flame))
  })
  it('gives each one its own youth event', () => {
    for (const id of starts) {
      const own = c.events.filter(e => e.requires?.job?.includes(id))
      expect(own.length, id).toBeGreaterThan(0)
      expect(own.every(e => meetsRequires(as(id), e.requires, c))).toBe(true)
    }
  })
  it('stays out of reach of lives with the old classes', () => {
    const old = makeLife({ age: 20, gold: 5000, jobs: [{ jobId: 'mage', level: 1 }], focusJob: 'mage', flags: { class_offer: true }, stats: { str: 60, luk: 60, cha: 60, mag: 60 } })
    const ids = availableActions(game(old), c).flatMap(o => 'job' in o.action ? [o.action.job] : [])
    for (const id of starts) expect(ids).not.toContain(id)
  })
})
