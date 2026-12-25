import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { availableActions, fertileMax, performAction } from '../../src/engine/actions'
import { yearsLost } from '../../src/engine/ageing'
import { oldAgeChance } from '../../src/engine/death'
import { applyEffects } from '../../src/engine/effects'
import { evolutionChoiceReason, evolve } from '../../src/engine/evolution'
import { lessonYear } from '../../src/engine/director'
import { newGame } from '../../src/engine/life'
import { resolveChoice } from '../../src/engine/resolve'
import { createRng } from '../../src/engine/rng'
import { tryEvolve } from '../../src/engine/skills'
import { effectiveStanding } from '../../src/engine/society'
import type { GameState, Life } from '../../src/engine/types'
import { evolveClass, traitsOf } from '../../src/engine/vocation'
import { advanceYear } from '../../src/engine/year'
import { describeTrait, skillTraits } from '../../src/content/vocations'
import { combatPower } from '../../src/engine/combat'
import { makeLife } from '../helpers/fixtures'

const c = loadContent()
const holding = (id: string) => [{ skillId: id, tier: c.skills.find(s => s.id === id)!.tier }]
const grown = (raceId: string, extra: Parameters<typeof makeLife>[0] = {}): Life => ({
  ...newGame(4, c, undefined, raceId).life, age: 30, actionPoints: 10, gold: 3000, people: [], cheatSkill: 'none', skills: [],
  stats: { str: 60, mag: 60, cha: 60, luk: 60, kar: 0 }, vocation: { line: ['brawler'] }, jobs: [{ jobId: 'brawler', level: 30 }],
  focusJob: 'brawler', career: { version: 1, combat: 'brawler', bank: {} }, ...extra,
} as Life)
const game = (life: Life, rngState?: number): GameState => {
  const g = newGame(4, c)
  return { ...g, life, pending: [], rngState: rngState ?? g.rngState }
}

describe('monster evolution skills', () => {
  it('all do something, and say what', () => {
    for (const form of c.evolutions) {
      const trait = skillTraits[form.skill]
      expect(trait, form.skill).toBeDefined()
      expect(traitsOf(grown(form.raceId, { vocation: undefined, skills: holding(form.skill) })), form.skill).toEqual(trait)
      expect(c.skills.find(s => s.id === form.skill)!.text).toContain(describeTrait(trait))
    }
  })
  it('add to the class trait rather than replace it', () => {
    expect(traitsOf(grown('slime')).power).toBe(2)
    expect(traitsOf(grown('slime', { skills: holding('undertow') })).power).toBe(2 + skillTraits.undertow.power!)
  })
  it('counts a skill once when it is also the gift', () => {
    const both = grown('human', { cheatSkill: 'monster_whisperer', skills: holding('monster_whisperer') })
    expect(traitsOf(both).expedition).toBe(skillTraits.monster_whisperer.expedition)
  })
  it('names the new skill when you evolve', () => {
    expect(evolve(grown('slime'), 'slime_ooze', c).logs.join(' ')).toContain('Elastic Hide')
  })
  it('softens story wounds too', () => {
    const hurt = (skills: Life['skills']) => applyEffects(grown('slime', { health: 100, skills }), { health: -20 }, c).life.health
    expect(hurt(holding('elastic_hide'))).toBe(hurt([]) + skillTraits.elastic_hide.guard!)
  })
})

describe('human disguise', () => {
  it('stays through every later form', () => {
    for (const path of [['slime_mote', 'slime_prism', 'slime_tide'], ['goblin_shadow', 'goblin_veil', 'goblin_highlord'], ['goblin_shadow', 'goblin_veil', 'goblin_nightlord']]) {
      let life = grown(path[0].split('_')[0])
      for (const form of path) life = evolve(life, form, c).life
      expect(life.evolution.guise, path[2]).toBe(true)
      expect(effectiveStanding(life)).toBeGreaterThanOrEqual(40)
    }
  })
  it('is not given to someone who never had it, or lost it', () => {
    let life = grown('slime')
    for (const form of ['slime_ooze', 'slime_mire', 'slime_tide']) life = evolve(life, form, c).life
    expect(life.evolution.guise).toBe(false)
    let seen = grown('goblin')
    for (const form of ['goblin_shadow', 'goblin_veil']) seen = evolve(seen, form, c).life
    seen = applyEffects(seen, { unmask: true }, c).life
    expect(evolve(seen, 'goblin_highlord', c).life.evolution.guise).toBe(false)
  })
})

describe('Second Wind', () => {
  const wind = { cheatSkill: 'second_wind', skills: holding('second_wind') }
  const frail = { age: 90, health: 1 }
  it('answers failing health in old age, once', () => {
    const saved = Array.from({ length: 30 }, (_, i) => advanceYear(game(grown('elf', { ...wind, ...frail, age: 599 }), i * 7919 + 1), c)).find(s => s.life.alive)
    expect(saved?.life).toMatchObject({ health: 10, flags: { second_wind_used: true } })
    expect(advanceYear(game(grown('human', { ...wind, ...frail, flags: { second_wind_used: true } })), c).life.alive).toBe(false)
  })
  it('cannot hold off old age forever, even when it renews each decade', () => {
    let g = game(grown('slime', { age: 1000, health: 60, cheatSkill: 'second_wind', skills: holding('unending_breath') }))
    for (let i = 0; i < 40 && g.life.alive; i++) g = advanceYear({ ...g, pending: [] }, c)
    expect(g.life.alive).toBe(false)
  })
  it('answers wounds taken on a dungeon floor, and brings the loot out', () => {
    const kingdom = 'sunreach'
    const guild = { id: c.guilds[0].id, rank: 'A', reputation: 0 } as unknown as Life['guild']
    const dive = (extra: object, i: number) => {
      const start = game(grown('human', { kingdom, guild, health: 1, jobs: [{ jobId: 'brawler', level: 9 }], ...extra } as never), i * 7919)
      const option = availableActions(start, c).find(o => o.enabled && o.action.type === 'dive')!
      return performAction(start, c, option.action)
    }
    const seeds = Array.from({ length: 60 }, (_, i) => i + 1)
    const plain = seeds.filter(i => dive({}, i).state.life.deathCause === 'dungeon')
    expect(plain.length).toBeGreaterThan(5)
    for (const i of plain) {
      const { state, logs } = dive(wind, i)
      expect(state.life).toMatchObject({ alive: true, health: 10 })
      expect(state.life.dive).toBeUndefined()
      expect(logs.join(' ')).toContain('Second Wind')
    }
  })
  it('answers a story wound', () => {
    const event = c.events.find(e => e.choices.some(x => !x.requires && x.outcomes?.length === 1 && (x.outcomes[0].effects?.health ?? 0) < 0))!
    const choice = event.choices.findIndex(x => !x.requires && x.outcomes?.length === 1 && (x.outcomes[0].effects?.health ?? 0) < 0)
    const after = (extra: object) => {
      const life = grown('human', { health: 1, ...extra } as never)
      return resolveChoice({ ...game(life), pending: [event.id] }, c, choice).state.life
    }
    expect(after({}).alive).toBe(false)
    expect(after(wind)).toMatchObject({ alive: true, health: 10 })
  })
})

describe('Second Dawn', () => {
  it('gives back years when age was the cause', () => {
    let g: GameState | undefined
    for (let i = 1; i < 60 && !g; i++) {
      const next = advanceYear(game(grown('human', { cheatSkill: 'second_dawn', skills: holding('second_dawn'), age: 82, health: 100 }), i * 7919), c)
      if (next.bloodline.dawnUsed) g = next
    }
    const life = g!.life
    expect(life).toMatchObject({ alive: true, health: 30 })
    expect(oldAgeChance(life.age + yearsLost(life), 75)).toBe(0)
  })
  it('takes no years from the young', () => {
    const g = advanceYear(game(grown('human', { cheatSkill: 'second_dawn', age: 30, health: 0, flags: { shortened: 5 } })), c)
    expect(g.life.alive).toBe(true)
    expect(yearsLost(g.life)).toBe(5)
  })
})

describe('race limits', () => {
  const canOpen = (raceId: string, standing: number, extra: object = {}) => {
    const life = grown(raceId, extra as never)
    return availableActions(game({ ...life, standing: { ...life.standing, [life.kingdom]: standing } }), c).find(o => o.action.type === 'start_business')!.enabled
  }
  it('lets wolfkin and catkin open a business where they are tolerated', () => {
    for (const race of ['wolfkin', 'catkin']) {
      expect(canOpen(race, 10)).toBe(true)
      expect(canOpen(race, -10)).toBe(false)
    }
    // Everyone else needs to be known a little first.
    for (const race of ['human', 'goblin']) {
      expect(canOpen(race, 9)).toBe(false)
      expect(canOpen(race, 10)).toBe(true)
    }
  })
  it('gives goblins time for a family', () => {
    expect(fertileMax('goblin', c)).toBe(35)
    expect(fertileMax('human', c)).toBe(45)
    expect(fertileMax('elf', c)).toBe(360)
  })
  it('opens the sovereign gift by class level, the same for every race', () => {
    const tries = (raceId: string, level: number) => Array.from({ length: 40 }, (_, i) => tryEvolve(
      grown(raceId, { raceLevels: raceId === 'slime' ? 45 : 0, jobs: [{ jobId: 'brawler', level }], skills: holding('second_wind'), cheatSkill: 'second_wind', flags: { soul_shaken: true } }), c, createRng(i + 1),
    )).filter(r => r.logs.length).length
    for (const race of ['human', 'slime']) {
      expect(tries(race, 9), race).toBe(0)
      expect(tries(race, 10), race).toBe(40)
    }
  })
})

describe('evolving', () => {
  it('shakes the soul when a class evolves, as it does when a body does', () => {
    const life = grown('human', { vocation: { line: ['swordsman'] }, jobs: [{ jobId: 'swordsman', level: 12 }], focusJob: 'swordsman', flags: {} })
    expect(evolveClass(life, 'swordmaster', c).flags.soul_shaken).toBe(true)
  })
  it('says plainly when a form is behind you', () => {
    const life = grown('goblin', { evolution: { stage: 2, form: 'goblin_veil', guise: true } })
    expect(evolutionChoiceReason(life, 'goblin_shadow', c)).toBe('You have grown past this')
    expect(evolutionChoiceReason(grown('goblin'), 'goblin_highlord', c)).toBe('Needs evolution stage 2')
  })
})

describe('smaller gifts', () => {
  it('Golden Touch raises the yearly gold from a class', () => {
    const earned = (cheatSkill: string) => lessonYear(grown('human', { gold: 0, cheatSkill, vocation: { line: ['envoy', 'spymaster'] }, jobs: [{ jobId: 'spymaster', level: 12 }], focusJob: 'spymaster' }), c, 1).life.gold
    expect(earned('golden_touch')).toBe(Math.floor(earned('none') * 1.25))
  })
  it('Monster Whisperer helps any class on expeditions', () => {
    const power = (cheatSkill: string, context: 'duel' | 'expedition') => combatPower(grown('dwarf', { cheatSkill }), c, context)
    expect(power('monster_whisperer', 'expedition')).toBeGreaterThan(power('none', 'expedition'))
    expect(power('monster_whisperer', 'duel')).toBe(power('none', 'duel'))
  })
  it('say what they do', () => {
    const text = (id: string) => c.skills.find(s => s.id === id)!.text
    for (const [id, says] of Object.entries({
      appraisal_eye: /odds/, second_wind: /once a life.*action point/, monster_whisperer: /boss.*expeditions/, infinite_pantry: /[Gg]ifts are free/,
      silent_casting: /half the mana/, golden_touch: /25%/, iron_body: /25% less.*action point/, fates_favor: /[Oo]nce a year.*Luck/, second_dawn: /years/,
    })) expect(text(id), id).toMatch(says)
  })
})
