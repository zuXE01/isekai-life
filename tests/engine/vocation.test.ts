import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { availableActions, performAction, type Action } from '../../src/engine/actions'
import { applyEffects, characterLevel, gainXp } from '../../src/engine/effects'
import { combatPower } from '../../src/engine/combat'
import { meetsRequires } from '../../src/engine/conditions'
import { newGame } from '../../src/engine/life'
import { createRng } from '../../src/engine/rng'
import { evolveClass, jobLevelOf, levelCap, nextClasses, startCeremony, traitsOf } from '../../src/engine/vocation'
import { lessonYear } from '../../src/engine/director'
import { maxCircle } from '../../src/engine/training'
import { advanceYear, runMilestones } from '../../src/engine/year'
import { ascensionOfferEvents } from '../../src/engine/ascension'
import { describeNeeds, vocationJobs, tree } from '../../src/content/vocations'
import { routes } from '../../src/content/destiny'
import { GameStateSchema } from '../../src/schemas/state'
import type { GameState, Life } from '../../src/engine/types'
import { makeLife } from '../helpers/fixtures'

const c = loadContent()
const as = (line: string[], level: number, extra: Parameters<typeof makeLife>[0] = {}): Life => makeLife({
  age: 20, vocation: { line }, jobs: [{ jobId: line.at(-1)!, level }], focusJob: line.at(-1)!,
  career: { version: 1, combat: line.at(-1)!, bank: {} }, ...extra,
})
const game = (life: Life): GameState => ({ ...newGame(5, c), life, pending: [] })
const find = (g: GameState, type: Action['type']) => availableActions(g, c).filter(o => o.action.type === type)

describe('the ceremony at 12', () => {
  it('gives every race one combat class from its own list, monsters included', () => {
    for (const race of c.races) {
      const list = c.racePaths.find(p => p.raceId === race.id)!.callings
      for (let seed = 1; seed < 40; seed++) {
        const { life } = startCeremony(makeLife({ raceId: race.id, age: 12 }), c, createRng(seed))
        const id = life.vocation!.line[0]
        expect(list).toContain(id)
        expect(c.jobs.find(j => j.id === id)).toMatchObject({ kind: 'combat', tier: 'base' })
        expect(life.jobs).toEqual([{ jobId: id, level: 1 }])
      }
    }
  })
  it('leans towards trained stats without ever guaranteeing a class', () => {
    const roll = (mag: number) => {
      const got = Array.from({ length: 600 }, (_, i) =>
        startCeremony(makeLife({ age: 12, stats: { mag } }), c, createRng(i + 1)).life.vocation!.line[0])
      return { magic: got.filter(id => id === 'mage' || id === 'cleric').length / 600, kinds: new Set(got).size }
    }
    const low = roll(5), high = roll(60)
    expect(high.magic).toBeGreaterThan(low.magic * 1.5)
    expect(high.magic).toBeLessThan(0.75)
    expect(high.kinds).toBe(13)
  })
  it('happens once, at 12, and leaves older lives with their old classes', () => {
    expect(runMilestones(makeLife({ age: 11 }), c, createRng(1)).life.vocation).toBeUndefined()
    expect(runMilestones(makeLife({ age: 12 }), c, createRng(1)).life.vocation?.ceremony).toBe(true)
    const old = makeLife({ age: 30, jobs: [{ jobId: 'mage', level: 6 }], focusJob: 'mage' })
    expect(runMilestones(old, c, createRng(1)).life).toEqual(old)
  })
  it('allows one reroll to a different class, then closes for good', () => {
    const start = game(startCeremony(makeLife({ age: 12 }), c, createRng(3)).life)
    const again = performAction(start, c, { type: 'reroll_class' }).state
    expect(again.life.vocation!.line[0]).not.toBe(start.life.vocation!.line[0])
    expect(again.life.jobs).toHaveLength(1)
    expect(find(again, 'reroll_class')).toHaveLength(0)
    const kept = performAction(again, c, { type: 'keep_class' }).state
    expect(find(kept, 'keep_class')).toHaveLength(0)
    expect(find(performAction(start, c, { type: 'keep_class' }).state, 'reroll_class')).toHaveLength(0)
  })
  it('can be answered while a story card is waiting, and closes by itself next year', () => {
    const start = { ...game(startCeremony(makeLife({ age: 12 }), c, createRng(3)).life), pending: ['magic_mana_stirs'] }
    expect(find(start, 'keep_class')[0].enabled).toBe(true)
    expect(advanceYear({ ...start, pending: [] }, c).life.vocation!.ceremony).toBeUndefined()
  })
  it('wakes magic for a magic class', () => {
    const life = { ...as(['mage'], 1), age: 12, magic: { awakened: false, knownSchools: [], awakenRolls: 0 }, mana: 0, manaMax: 0 }
    const g = game({ ...life, vocation: { line: ['mage'], ceremony: true } })
    expect(performAction(g, c, { type: 'keep_class' }).state.pending).toContain('magic_mana_stirs')
    expect(advanceYear(g, c).pending).toContain('magic_mana_stirs')
  })
  it('lets an old monster instinct card start the ceremony', () => {
    const { life } = applyEffects(makeLife({ raceId: 'goblin', age: 12, class: undefined, tribeRank: 0 }), { assignCalling: true }, c, createRng(2))
    expect(life.vocation?.ceremony).toBe(true)
  })
})

describe('evolution', () => {
  it('opens at class level 10 and shows what is missing', () => {
    expect(nextClasses(as(['swordsman'], 9, { stats: { str: 60 } }), c).every(n => n.reason === 'Needs class level 10')).toBe(true)
    const open = nextClasses(as(['swordsman'], 10, { stats: { str: 60, cha: 60 } }), c)
    expect(open.find(n => n.job.id === 'swordmaster')!.reason).toBeUndefined()
    expect(open.find(n => n.job.id === 'paladin')!.reason).toMatch(/karma/i)
  })
  it('replaces the class, keeps its level, and never lowers power', () => {
    for (const [id, node] of Object.entries(tree)) for (const from of node.from) {
      const before = as([from], 12, { stats: { str: 50, mag: 20, cha: 20, luk: 50 } })
      if (tree[from]?.from.length) continue
      const after = evolveClass(before, id, c)
      expect(after.jobs).toEqual([{ jobId: id, level: 12 }])
      expect(after.vocation!.line).toEqual([from, id])
      expect(combatPower(after, c), id).toBeGreaterThanOrEqual(combatPower(before, c))
      if (!node.peaceful) expect(combatPower(after, c), id).toBeGreaterThan(combatPower(before, c))
    }
  })
  it('is offered as a free action and cannot be undone', () => {
    const g = game(as(['swordsman'], 10, { stats: { str: 60 } }))
    const after = performAction(g, c, { type: 'evolve_class', job: 'swordmaster' })
    expect(after.state.life.jobs[0].jobId).toBe('swordmaster')
    expect(after.state.life.actionPoints).toBe(g.life.actionPoints)
    expect(after.logs.join()).toContain('Swordmaster')
    expect(find(after.state, 'evolve_class').some(o => o.enabled)).toBe(false)
  })
  it('raises the level cap at each stage and saves the overflow', () => {
    const full = as(['swordsman'], 15, { stats: { str: 60 } })
    expect(levelCap(full, 'swordsman', c)).toBe(15)
    const waiting = gainXp(full, 5000, c).life
    expect(waiting.jobs[0].level).toBe(15)
    expect(gainXp(evolveClass(waiting, 'swordmaster', c), 0, c).life.jobs[0].level).toBeGreaterThan(15)
  })
  it('gives every starting class three or more forms, one of them open to any trained life', () => {
    for (const base of c.jobs.filter(j => j.tier === 'base' && j.kind === 'combat')) {
      const forms = nextClasses(as([base.id], 10, { stats: { [base.primary]: 45, kar: 0 } }), c)
      expect(forms.length, base.id).toBeGreaterThanOrEqual(3)
      expect(forms.some(f => !f.reason), base.id).toBe(true)
    }
  })
  it('gives every evolved class a final form', () => {
    const evolved = Object.entries(tree).filter(([, n]) => n.stage === 2).map(([id]) => id)
    expect(evolved.length).toBeGreaterThanOrEqual(30)
    for (const id of evolved) expect(Object.values(tree).some(n => n.stage === 3 && n.from.includes(id)), id).toBe(true)
  })
  it('sends an invitation to every class that can become Hero or Sage', () => {
    for (const end of ['hero', 'sage']) for (const from of tree[end].from) {
      const life = as([tree[from].from[0], from], 20, { stats: { kar: 60 }, mastery: { flame: { rank: 5, progress: 0 } } })
      expect(ascensionOfferEvents(life, c).some(id => id.startsWith('power_apex_' + end)), from).toBe(true)
    }
  })
  it('says what every form needs', () => {
    expect(describeNeeds('paladin')).toBe('Needs Charm 35, karma 20')
    expect(describeNeeds('ronin')).toBe('Needs Strength 35, karma 0 or lower')
    expect(describeNeeds('spellblade')).toBe('Needs Magic 35, awakened magic')
    for (const [id, n] of Object.entries(tree)) expect(describeNeeds(id).length > 6, id).toBe(n.stage > 1)
  })
  it('turns an ascension into the final class', () => {
    const r = routes[0]
    const life = as([r.base, r.job], 25, { stats: { str: 80 }, path: { pathId: r.id, step: 0, digestion: 100 } })
    const after = performAction(game(life), c, { type: 'transcend', id: r.skill }).state.life
    expect(after.jobs[0]).toEqual({ jobId: r.skill, level: 25 })
    expect(after.skills.some(s => s.skillId === r.skill)).toBe(true)
    expect(nextClasses(after, c)).toEqual([])
  })
})

describe('class and job stay apart', () => {
  const both = as(['swordsman'], 8, {
    stats: { str: 50, cha: 50 }, jobs: [{ jobId: 'swordsman', level: 8 }, { jobId: 'merchant', level: 9 }],
    career: { version: 1, combat: 'swordsman', profession: 'merchant', bank: {} },
  })
  it('jobs add no levels, power or spell circles', () => {
    const alone = { ...both, jobs: [both.jobs[0]] }
    expect(characterLevel(both)).toBe(8)
    expect(combatPower(both, c)).toBe(combatPower(alone, c))
  })
  it('only plain jobs can be learned, never a second class or an evolved job', () => {
    const ids = find(game({ ...both, gold: 5000 }), 'learn_job').map(o => (o.action as { job: string }).job)
    expect(ids).toEqual(['merchant', 'smith', 'farmer', 'bard'])
    expect(find(game(both), 'choose_class')).toHaveLength(0)
  })
  it('sends story XP to the class and work XP to the job', () => {
    const g = game(both)
    const after = performAction(g, c, { type: 'level_job' }).state.life
    expect(after.focusJob).toBe('swordsman')
    expect(after.xp).toBe(both.xp)
    expect(after.career!.bank.merchant).toBeGreaterThan(0)
    expect(gainXp(after, 50, c).life.xp).toBe(50)
  })
  it('switches jobs without touching the class', () => {
    const two = { ...both, jobs: [...both.jobs, { jobId: 'smith', level: 2 }] }
    const focus = find(game(two), 'focus_job').map(o => (o.action as { job: string }).job)
    expect(focus).toEqual(['merchant', 'smith'])
    const after = performAction(game(two), c, { type: 'focus_job', job: 'smith' }).state.life
    expect(after.career).toMatchObject({ combat: 'swordsman', profession: 'smith' })
    expect(after.focusJob).toBe('swordsman')
  })
  it('two points of training beat two paid contracts', () => {
    const g = game(as(['swordsman'], 8, { actionPoints: 4 }))
    const trained = performAction(g, c, { type: 'train_class' }).state.life.xp
    const once = performAction(g, c, { type: 'level_job' }).state
    expect(trained).toBeGreaterThan(performAction(once, c, { type: 'level_job' }).state.life.xp)
  })
})

describe('what depends on classes', () => {
  it('an evolved class still counts as the class it grew from', () => {
    const life = as(['swordsman', 'paladin'], 18)
    expect(jobLevelOf(life, 'swordsman')).toBe(18)
    expect(jobLevelOf(life, 'mage')).toBe(-1)
    expect(meetsRequires(life, { job: ['swordsman'] }, c)).toBe(true)
    expect(meetsRequires(life, { minJobLevel: { paladin: 10 } }, c)).toBe(true)
  })
  it('traits stack along the line', () => {
    const base = traitsOf(as(['swordsman'], 10)), next = traitsOf(as(['swordsman', 'swordmaster'], 10))
    expect(next.duel).toBeGreaterThan(base.duel!)
  })
  it('yearly healing stops at old age', () => {
    const heal = (age: number) => lessonYear(as(['cleric'], 5, { age, health: 50 }), c, 1).life.health
    expect(heal(30)).toBe(53)
    expect(heal(70)).toBe(50)
  })
  it('a scout slips away once every ten years', () => {
    const dive = { dungeonId: 'cinderdeep', floor: 2, loot: 0, xp: 0, items: [] }
    for (let seed = 1; seed < 30; seed++) {
      const g = { ...game(as(['scout'], 1, { dive, raceLevels: 0 })), rngState: createRng(seed).state() }
      const r = performAction(g, c, { type: 'dive_deeper' })
      if (!r.logs.some(l => l.includes('found the way out'))) continue
      expect(r.state.life.alive).toBe(true)
      expect(r.state.life.flags.slipped_away).toBe(20)
      return
    }
    throw new Error('no deadly floor seen')
  })
  it('magic classes reach high circles sooner, others still can', () => {
    const flame = c.schools.find(s => s.id === 'flame')!
    const mastery = { flame: { rank: 7, progress: 0 } }
    expect(maxCircle(as(['mage'], 10, { mastery }), flame, c)).toBe(3)
    expect(maxCircle(as(['swordsman'], 10, { mastery }), flame, c)).toBe(2)
  })
  it('saves and loads every stage', () => {
    for (const job of vocationJobs) expect(job.text.length).toBeGreaterThan(10)
    const life = as(['swordsman', 'paladin', 'hero'], 60, { jobs: [{ jobId: 'hero', level: 60 }, { jobId: 'merchant', level: 15 }, { jobId: 'smith', level: 15 }, { jobId: 'bard', level: 15 }] })
    expect(GameStateSchema.safeParse(game(life)).error).toBeUndefined()
  })
})
