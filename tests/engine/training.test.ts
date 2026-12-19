import { describe, expect, it } from 'vitest'
import {
  ACTION_POINTS_PER_YEAR, casterLevels, learnTechniques, manaMultiplier, manaTrainGain, masteryTitle,
  maxCircle, statTrainGain, studyGain, trialDc,
} from '../../src/engine/training'
import { makeContent, makeLife } from '../helpers/fixtures'

const content = makeContent()
const flame = content.schools.find((s) => s.id === 'flame')!
const tempest = content.schools.find((s) => s.id === 'tempest')!

describe('training formulas', () => {
  it('has 3 action points a year', () => {
    expect(ACTION_POINTS_PER_YEAR).toBe(3)
  })
  it('multiplies mana growth by age', () => {
    expect([0, 6, 7, 12, 13].map(manaMultiplier)).toEqual([3, 3, 2, 2, 1])
  })
  it('mana training gain', () => {
    expect(manaTrainGain(makeLife({ age: 3, stats: { mag: 40 } }))).toBe(12)
    expect(manaTrainGain(makeLife({ age: 20, stats: { mag: 40 } }))).toBe(4)
  })
  it('stat training gain shrinks near the cap', () => {
    expect(statTrainGain(10)).toBe(6)
    expect(statTrainGain(95)).toBe(1)
    expect(statTrainGain(100)).toBe(1)
  })
  it('study gain uses the school stat', () => {
    expect(studyGain(makeLife({ stats: { mag: 42 } }), flame)).toBe(18)
  })
  it('trial dc rises with rank', () => {
    expect(trialDc(0)).toBe(10)
    expect(trialDc(4)).toBe(50)
  })
  it('counts caster levels only', () => {
    const life = makeLife({ jobs: [{ jobId: 'mage', level: 7 }, { jobId: 'swordsman', level: 4 }] })
    expect(casterLevels(life, content)).toBe(7)
  })
  it('magic max circle is capped by caster levels', () => {
    const ranked = { mastery: { flame: { rank: 4, progress: 0 } } }
    expect(maxCircle(makeLife(ranked), flame, content)).toBe(1)
    expect(maxCircle(makeLife({ ...ranked, jobs: [{ jobId: 'mage', level: 10 }] }), flame, content)).toBe(3)
    expect(maxCircle(makeLife({ ...ranked, jobs: [{ jobId: 'mage', level: 15 }] }), flame, content)).toBe(4)
  })
  it('martial max circle equals rank', () => {
    expect(maxCircle(makeLife({ mastery: { tempest: { rank: 3, progress: 0 } } }), tempest, content)).toBe(3)
    expect(maxCircle(makeLife(), tempest, content)).toBe(0)
  })
  it('mastery titles come from content', () => {
    expect(masteryTitle(flame, 2)).toBe('Adept')
    expect(masteryTitle(flame, 0)).toBeNull()
    expect(masteryTitle(tempest, 5)).toBe('Grandmaster')
  })
  it('learns techniques once, with a log', () => {
    const life = makeLife({ mastery: { flame: { rank: 1, progress: 0 } } })
    const r = learnTechniques(life, content)
    expect(r.life.techniques).toEqual(['ember_spark'])
    expect(r.logs).toEqual(['You learned Ember Spark.'])
    const again = learnTechniques(r.life, content)
    expect(again.life.techniques).toEqual(['ember_spark'])
    expect(again.logs).toEqual([])
  })
  it('learns nothing untrained', () => {
    expect(learnTechniques(makeLife(), content).life.techniques).toEqual([])
  })
})
