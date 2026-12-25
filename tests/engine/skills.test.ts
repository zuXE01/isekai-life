import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { resolveBossTrick } from '../../src/engine/boss'
import { choiceBlockReason } from '../../src/engine/conditions'
import { applyEffects, gainXp } from '../../src/engine/effects'
import { reduceLoss } from '../../src/engine/gear'
import { advanceYear } from '../../src/engine/year'
import { performAction } from '../../src/engine/actions'
import { makeEvent, makeLife, makeState } from '../helpers/fixtures'
import { rollCheck } from '../../src/engine/checks'
import { createRng } from '../../src/engine/rng'
import { resolveChoice } from '../../src/engine/resolve'
import { checkOdds, tryEvolve } from '../../src/engine/skills'

const content = loadContent()

describe('cheat skills', () => {
  it('shows Appraisal Eye odds matching check outcomes and honors a Sovereign bonus', () => {
    const life = makeLife({ stats: { str: 40, luk: 20 }, cheatSkill: 'appraisal_eye', skills: [{ skillId: 'appraisal_eye', tier: 'unique' }] })
    const check = { stat: 'str' as const, dc: 60, bonus: 3 }
    let passes = 0
    const rng = createRng(12)
    for (let i = 0; i < 10_000; i++) if (rollCheck(life, check, rng, content).success) passes++
    expect(Math.abs(passes / 10_000 - checkOdds(life, check, content))).toBeLessThan(0.02)
    const sovereign = { ...life, skills: [{ skillId: 'eye_of_verdicts', tier: 'sovereign' as const }] }
    expect(checkOdds(sovereign, check, content)).toBeGreaterThan(checkOdds({ ...life, cheatSkill: 'none' }, check, content))
  })

  it('gives Monster Whisperer a boss-trick bonus and 50% Tamer XP', () => {
    const life = makeLife({
      cheatSkill: 'monster_whisperer',
      skills: [{ skillId: 'monster_whisperer', tier: 'unique' }],
      stats: { str: 0, luk: 0 },
      jobs: [{ jobId: 'tamer', level: 1 }],
      focusJob: 'tamer',
    })
    const boss = { id: 'test', dungeon: 'test_cave', floor: 1, name: 'Test', text: '', power: 50, gold: 0, trick: { label: 'Trick', stat: 'str' as const, dc: 50 } }
    const seed = Array.from({ length: 10_000 }, (_, i) => i + 1).find((candidate) => {
      const rng = createRng(candidate)
      const roll = rng.d100()
      return roll >= 85 && roll < 96
    })!
    expect(resolveBossTrick(life, content, boss, createRng(seed)).kind).toBe('win')
    const xp = gainXp(life, 100, content).life
    expect(xp.jobs[0].level).toBe(2)
    expect(xp.xp).toBe(50)
  })

  it('keeps Infinite Pantry happiness above its floor and makes gifts free', () => {
    const life = makeLife({
      age: 100,
      happiness: 10,
      cheatSkill: 'infinite_pantry',
      skills: [{ skillId: 'infinite_pantry', tier: 'unique' }],
      people: [{ id: 'p1', name: 'Old Parent', sex: 'f', raceId: 'human', role: 'parent', bornAt: -50, affinity: 10, alive: true, power: 0, health: 100, inParty: false, traits: [], ambition: null, remembers: [], debt: 0, regard: 10 }],
    })
    const oldAgeContent = { ...content, races: content.races.map((race) => race.id === 'human' ? { ...race, lifespan: 1 } : race) }
    expect(advanceYear(makeState({ life }), oldAgeContent).life.happiness).toBe(21)
    const gift = performAction(makeState({ life: { ...life, age: 20 } }), content, { type: 'gift', person: 'p1' })
    expect(gift.state.life.gold).toBe(0)
    expect(gift.state.life.actionPoints).toBe(2)
  })

  it('halves mana costs with Silent Casting', () => {
    const event = makeEvent({
      id: 'silent_test',
      choices: [{ label: 'Cast', manaCost: 5, outcomes: [{ chance: 1, effects: {} }] }],
    })
    const eventContent = { ...content, events: [...content.events, event], eventsById: new Map([...content.eventsById, [event.id, event]]) }
    const life = makeLife({
      age: 20,
      cheatSkill: 'silent_casting',
      skills: [{ skillId: 'silent_casting', tier: 'unique' }],
      mana: 3,
      manaMax: 3,
    })
    expect(choiceBlockReason(life, event.choices[0], eventContent)).toBeNull()
    expect(resolveChoice(makeState({ life, pending: [event.id] }), eventContent, 0).state.life.mana).toBe(0)
  })

  it('multiplies gold gains and reduces health loss before armour', () => {
    const life = makeLife({
      cheatSkill: 'golden_touch',
      skills: [{ skillId: 'golden_touch', tier: 'unique' }, { skillId: 'iron_body', tier: 'unique' }],
      inventory: [{ uid: 'a1', itemId: 'ringmail_vest', years: 0 }],
      equipped: { armor: 'a1' },
    })
    expect(applyEffects(life, { gold: 10 }, content).life.gold).toBe(12)
    expect(reduceLoss(10, life, content)).toBe(4)
    expect(applyEffects(life, { health: -10 }, content).life.health).toBe(76)
  })

  it('rerolls only the first failed Luck check per tap', () => {
    const life = makeLife({
      cheatSkill: 'fates_favor',
      skills: [{ skillId: 'fates_favor', tier: 'unique' }],
      stats: { luk: 0 },
    })
    const seed = Array.from({ length: 20_000 }, (_, i) => i + 1).find((candidate) => {
      const rng = createRng(candidate)
      const first = rng.d100()
      const second = rng.d100()
      return first > 5 && first < 96 && second >= 96
    })!
    const firstRng = createRng(seed)
    expect(rollCheck(life, { stat: 'luk', dc: 50 }, firstRng, content)).toMatchObject({ success: true, fateUsed: true })
    const usedRng = createRng(seed)
    expect(rollCheck({ ...life, flags: { fates_favor_used: true } }, { stat: 'luk', dc: 50 }, usedRng, content)).not.toHaveProperty('fateUsed')
    expect(usedRng.state()).not.toBe(firstRng.state())
  })

  it('evolves a soul-shaken Unique skill once and refills Unending Breath by decade', () => {
    const life = makeLife({
      raceLevels: 60,
      cheatSkill: 'second_wind',
      skills: [{ skillId: 'second_wind', tier: 'unique' }],
      flags: { soul_shaken: true },
      stats: { luk: 0 },
    })
    const passingSeed = Array.from({ length: 1000 }, (_, i) => i + 1).find((seed) => createRng(seed).d100() >= 96)!
    const evolved = tryEvolve(life, content, createRng(passingSeed))
    expect(evolved.life.skills).toContainEqual({ skillId: 'unending_breath', tier: 'sovereign' })
    expect(evolved.life.flags.soul_shaken).toBeUndefined()
    const aged = advanceYear(makeState({
      life: {
        ...evolved.life,
        age: 39,
        flags: { ...evolved.life.flags, second_wind_used: true },
      },
    }), content)
    expect(aged.life.flags.second_wind_used).toBe(false)
  })
})
