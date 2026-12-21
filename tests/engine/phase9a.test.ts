import { describe, expect, it } from 'vitest'
import { availableActions } from '../../src/engine/actions'
import { pickCalling, jobFit, jobsOpen } from '../../src/engine/callings'
import { applyEffects } from '../../src/engine/effects'
import { evolve, evolutionChoiceReason, nextForms, raceName } from '../../src/engine/evolution'
import { awakenChance, rollAwakening } from '../../src/engine/magic'
import { advanceYear } from '../../src/engine/year'
import { loadContent } from '../../src/content'
import { resolveChoice } from '../../src/engine/resolve'
import { runMilestones } from '../../src/engine/year'
import { effectiveStanding, shiftClass, standingTier } from '../../src/engine/society'
import { createRng } from '../../src/engine/rng'
import { makeContent, makeLife, makeState } from '../helpers/fixtures'

describe('Phase 9A class and standing', () => {
  it('clamps class movement and records social change', () => {
    const risen = shiftClass(makeLife({ class: 'commoner' }), 1)
    expect(risen.life.class).toBe('merchant')
    expect(risen.life.flags.class_rose).toBe(true)
    expect(risen.logs).toContain('You rose to the merchant class.')
    expect(shiftClass(makeLife({ class: 'noble' }), 1).life.class).toBe('noble')
    const fallen = shiftClass(makeLife({ class: 'noble' }), -1)
    expect(fallen.life.class).toBe('merchant')
    expect(fallen.life.flags.class_fell).toBe(true)
  })

  it('uses the standing thresholds and the guise override', () => {
    expect(standingTier(-21)).toBe('feared')
    expect(standingTier(-20)).toBe('tolerated')
    expect(standingTier(40)).toBe('accepted')
    expect(effectiveStanding(makeLife({ standing: -60, evolution: { stage: 1, form: 'slime_ooze', guise: true } }))).toBe(40)
  })
})

describe('Phase 9A awakening and callings', () => {
  it('limits awakening rolls to ages 5–15 and tracks failed attempts', () => {
    const race = makeContent().races[0]
    const chance = awakenChance(race, 50)
    expect(chance).toBeCloseTo(0.14)
    const tryNo = (n: number) => ({ chance: () => n === 1 } as unknown as Parameters<typeof rollAwakening>[2])
    const tooYoung = rollAwakening(makeLife({ age: 4, magic: { awakened: false, knownSchools: [], awakenRolls: 0 } }), race, tryNo(1))
    expect(tooYoung.awakened).toBe(false)
    expect(tooYoung.life.magic.awakenRolls).toBe(0)
    const failed = rollAwakening(makeLife({ age: 5, magic: { awakened: false, knownSchools: [], awakenRolls: 2 } }), race, tryNo(0))
    expect(failed.awakened).toBe(false)
    expect(failed.life.magic.awakenRolls).toBe(3)
    const succeeded = rollAwakening(makeLife({ age: 15, magic: { awakened: false, knownSchools: [], awakenRolls: 0 } }), race, tryNo(1))
    expect(succeeded.awakened).toBe(true)
    expect(succeeded.life.magic.awakenRolls).toBe(1)
  })

  it('hides all magic options before awakening and grants mana plus Gale to elves', () => {
    const content = loadContent()
    const life = makeLife({ age: 20, magic: { awakened: false, knownSchools: [], awakenRolls: 11 }, mana: 0, manaMax: 0 })
    const options = availableActions(makeState({ life }), content)
    expect(options.some(({ action }) => action.type === 'train_mana' || action.type === 'study' || action.type === 'trial')).toBe(false)
    const awakening = applyEffects(
      makeLife({ raceId: 'elf', magic: { awakened: false, knownSchools: [], awakenRolls: 0 }, mana: 0, manaMax: 0 }),
      { awaken: true },
      content,
    )
    expect(awakening.life.magic).toEqual({ awakened: true, knownSchools: ['gale'], awakenRolls: 0 })
    expect(awakening.life.mana).toBe(10)
    expect(awakening.life.manaMax).toBe(10)
  })

  it('queues the age-six magic-gift awakening and resolves it', () => {
    const content = loadContent()
    const gift = content.skills.find((skill) => skill.magicGift)!
    const state = makeState({
      life: makeLife({
        age: 5,
        cheatSkill: gift.id,
        skills: [{ skillId: gift.id, tier: gift.tier }],
        magic: { awakened: false, knownSchools: [], awakenRolls: 0 },
        mana: 0,
        manaMax: 0,
      }),
    })
    const aged = advanceYear(state, content)
    expect(aged.life.age).toBe(6)
    expect(aged.pending[0]).toBe('magic_mana_stirs')
    const resolved = resolveChoice(aged, content, 0).state
    expect(resolved.life.magic.awakened).toBe(true)
    expect(resolved.life.mana).toBe(10)
    expect(resolved.life.manaMax).toBe(10)
  })

  it('learns techniques only for known schools and sufficient mastery', () => {
    const content = makeContent()
    const base = makeLife({ magic: { awakened: true, knownSchools: [], awakenRolls: 0 }, techniques: [] })
    const unknown = applyEffects(base, { learnTechnique: 'ember_spark' }, content)
    expect(unknown.life.techniques).toEqual([])
    const known = makeLife({
      magic: { awakened: true, knownSchools: ['flame'], awakenRolls: 0 },
      mastery: { flame: { rank: 1, progress: 0 } },
      techniques: [],
    })
    expect(applyEffects(known, { learnTechnique: 'ember_spark' }, content).life.techniques).toEqual(['ember_spark'])
  })

  it('opens only stat-qualified jobs and chooses the best permitted calling', () => {
    const content = makeContent()
    const life = makeLife({ stats: { str: 40, mag: 30 } })
    expect(jobFit(life, content.jobs[0], content)).toBe(15)
    expect(jobsOpen(makeLife(), content).find(({ job }) => job.id === 'mage')?.missing.mag).toBe(15)
    expect(pickCalling(life, content, createRng(1)).job?.id).toBe('swordsman')
    expect(pickCalling(makeLife({ stats: { str: 10, mag: 10 } }), content, createRng(1)).faint).toBe(true)
  })

  it('limits a dwarf to its race-path calling and gives monsters no ceremony', () => {
    const dwarfContent = makeContent({
      races: [{ id: 'dwarf', name: 'Dwarf', family: 'kin', lifespan: 100, raceLevels: 0, statMods: {}, weight: 1 }],
      racePaths: [{ raceId: 'dwarf', rebirthLine: 'Dwarf.', birthFamily: 'family', youth: 'apprentice', callings: ['mage'], stirText: 'Stir.' }],
    })
    expect(pickCalling(makeLife({ raceId: 'dwarf', stats: { mag: 60 } }), dwarfContent, createRng(1)).job?.id).toBe('mage')
    const monsterContent = makeContent({
      races: [{ id: 'goblin', name: 'Goblin', family: 'monstrous', lifespan: 0, raceLevels: 15, statMods: {}, weight: 1 }],
      racePaths: [{ raceId: 'goblin', rebirthLine: 'Goblin.', birthFamily: 'tribe', youth: 'raids', callings: ['mage'], stirText: 'Stir.' }],
    })
    const result = runMilestones(makeLife({ raceId: 'goblin', age: 12 }), monsterContent, createRng(1))
    expect(result.life.jobs).toEqual([])
    expect(result.logs).toEqual([])
  })

  it('logs a faint Calling when no job minimum is met', () => {
    const result = runMilestones(makeLife({ age: 12, stats: { str: 10, mag: 10 } }), makeContent(), createRng(1))
    expect(result.logs[0]).toMatch(/Your Calling is faint/)
    expect(result.life.jobs).toHaveLength(1)
  })
})

describe('Phase 9A evolution', () => {
  const form = {
    id: 'slime_ooze',
    raceId: 'slime',
    name: 'Ooze',
    text: 'A deep slime.',
    stage: 1,
    minLevel: 15,
    raceLevels: 5,
    statMods: { str: 3 },
    skill: 'ooze_body',
    minStats: { mag: 35 },
    requiresFlags: [] as string[],
    guise: false,
  }

  it('explains unmet requirements, enforces budget, and applies a valid form', () => {
    const content = makeContent({
      evolutions: [form],
      skills: [{ id: 'ooze_body', name: 'Ooze Body', tier: 'common', text: 'Soft.', cheat: false }],
    })
    const base = makeLife({ raceId: 'slime', class: undefined, raceLevels: 15 })
    expect(nextForms(base, content)[0].reason).toBe('Needs Magic 35')
    expect(evolutionChoiceReason(base, form.id, content)).toBe('Needs Magic 35')
    const full = makeLife({
      raceId: 'slime',
      class: undefined,
      raceLevels: 15,
      jobs: [
        { jobId: 'swordsman', level: 15 },
        { jobId: 'mage', level: 15 },
        { jobId: 'other', level: 15 },
        { jobId: 'other2', level: 15 },
        { jobId: 'other3', level: 15 },
        { jobId: 'other4', level: 15 },
      ],
      stats: { mag: 40 },
    })
    expect(nextForms(full, content)[0].reason).toBe('No room in your level budget')
    const ready = makeLife({ raceId: 'slime', class: undefined, raceLevels: 15, stats: { mag: 40 } })
    const result = evolve(ready, form.id, content)
    expect(result.life.evolution.form).toBe(form.id)
    expect(result.life.raceLevels).toBe(20)
    expect(result.life.stats.str).toBe(13)
    expect(result.life.skills.map(({ skillId }) => skillId)).toContain('ooze_body')
    expect(result.life.flags.soul_shaken).toBe(true)
    expect(raceName(result.life, content)).toBe('Ooze')
  })

  it('unmasks a guise with a standing penalty and gates soul-bond forms', () => {
    const content = loadContent()
    const guiseForm = content.evolutions.find((item) => item.guise)!
    const base = makeLife({
      raceId: guiseForm.raceId,
      class: undefined,
      standing: -60,
      raceLevels: 15,
      jobs: [{ jobId: 'swordsman', level: 10 }],
      evolution: { stage: guiseForm.stage - 1, form: null, guise: false },
      stats: { str: 100, mag: 100, cha: 100, luk: 100 },
      flags: { soul_bonded: true, eaten_mage: true },
    })
    const transformed = evolve(base, guiseForm.id, content).life
    expect(transformed.evolution.guise).toBe(true)
    const unmasked = applyEffects(transformed, { unmask: true }, content).life
    expect(unmasked.evolution.guise).toBe(false)
    expect(unmasked.standing[unmasked.kingdom]).toBe(-90)

    const bondedForm = content.evolutions.find((item) => item.requiresFlags?.includes('soul_bonded'))!
    const monster = makeLife({
      raceId: bondedForm.raceId,
      class: undefined,
      evolution: { stage: bondedForm.stage - 1, form: null, guise: false },
      raceLevels: 15,
      jobs: [{ jobId: 'swordsman', level: 10 }],
      flags: {},
    })
    expect(evolutionChoiceReason(monster, bondedForm.id, content)).toBe('Needs a soul bond')
  })
})
