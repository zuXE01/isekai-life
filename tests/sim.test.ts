import { beforeAll, describe, expect, it } from 'vitest'
import { loadContent } from '../src/content/index'
import { simulateLives, type SimReport } from '../tools/sim'

describe('simulateLives', () => {
  const content = loadContent()
  let report: SimReport

  beforeAll(() => {
    expect(() => {
      report = simulateLives(200, 1, content)
    }).not.toThrow()
  }, 120000)

  it('runs 200 lives without getting stuck', () => {
    expect(report.lives.count).toBe(200)
    expect(report.deathCauses.stuck).toBeUndefined()
  })
  it('keeps lives within a mobile session', () => {
    expect(report.taps.max).toBeLessThanOrEqual(120)
  })
  it('reaches at least 8 distinct jobs', () => {
    expect(Object.keys(report.byJob).filter((j) => j !== 'none').length).toBeGreaterThanOrEqual(8)
  })
  it('spends action points on training', () => {
    expect(report.mastery.reachedRank3Pct).toBeGreaterThan(0)
    expect(report.medianManaMax).toBeGreaterThan(10)
    expect(report.mastery.medianTopRank).toBeGreaterThanOrEqual(0)
  })
  it('reports the Phase 9A race-path and awakening outcomes', () => {
    // The true rate is about 10%; 200 lives can land a few points either side.
    expect(report.lives.neverAwakenedPct).toBeGreaterThanOrEqual(5)
    expect(report.lives.neverAwakenedPct).toBeLessThanOrEqual(25)
    expect(report.lives.classChangePct).toBeGreaterThan(0)
    expect(report.lives.monsterStage2Pct).toBeGreaterThan(0)
    expect(report.lives.monsterStage3Pct).toBeGreaterThan(0)
    expect(report.lives.raceSpecificShareFirst15.slime).toBeGreaterThanOrEqual(0.5)
    // Humans average half, and single seeds of 200 lives ranged from 0.489 to 0.513. Allow two points for that luck.
    expect(Object.values(report.lives.raceSpecificShareFirst15).every((share) => share >= 0.48)).toBe(true)
  })
  it('joins guilds, climbs ranks and dives', () => {
    expect(report.guild.joinedPct).toBeGreaterThan(30)
    const aboveF = ['E', 'D', 'C', 'B', 'A', 'S', 'S+'].reduce((n, r) => n + (report.guild.rankCounts[r as 'C'] ?? 0), 0)
    expect(aboveF).toBeGreaterThan(0)
    expect(report.dungeons.conqueredPct).toBeGreaterThan(0)
  })
  it('uses gear, awakens soul-forged weapons, and beats scripted bosses', () => {
    expect(report.gear.equippedPct).toBeGreaterThan(30)
    expect(report.gear.soulForgedPct).toBeGreaterThan(0)
    expect(report.gear.bossesBeaten).toBeGreaterThan(0)
  })
  it('reaches Phase 5B advanced jobs and Arcane Paths', () => {
    expect(report.deep.advancedJobPct).toBeGreaterThan(5)
    expect(report.deep.pathPct).toBeGreaterThan(1)
  })
  it('makes friends, marries, raises children and continues lines', () => {
    expect(report.people.marriedPct).toBeGreaterThan(10)
    expect(report.people.medianChildren).toBeGreaterThanOrEqual(0)
    expect(report.people.heirPct).toBeGreaterThan(0)
    expect(report.people.maxGeneration).toBeGreaterThanOrEqual(2)
    expect(report.people.companionDeaths).toBeGreaterThanOrEqual(0)
  })
  it('travels, owns a home, runs businesses and reports the yearly economy', () => {
    expect(report.economy.homeOwnerPct).toBeGreaterThan(10)
    expect(report.economy.businessPct).toBeGreaterThan(5)
    expect(report.economy.travelledPct).toBeGreaterThan(20)
    expect(report.economy.repossessedPct).toBeGreaterThanOrEqual(0)
    expect(report.economy.medianPeakGold).toBeGreaterThanOrEqual(0)
  })
  it('finishes arcs and follows up on delayed choices', () => {
    expect(report.story.arcFinishedPct).toBeGreaterThanOrEqual(40)
    expect(report.story.seedsFiredPerLife).toBeGreaterThan(0.5)
    expect(report.story.epitaphUniquePct).toBeGreaterThanOrEqual(80)
  })
  it('lets a few lives meet a Keeper', () => {
    // 200 lives are too few for the 8-12% target; keepers.test.ts pins the rate over 10,000.
    expect(report.story.keeperMetPct).toBeGreaterThan(3)
    expect(report.story.keeperMetPct).toBeLessThan(18)
  })
  it('is deterministic for a seed', () => {
    expect(simulateLives(200, 1, content)).toEqual(report)
  }, 120000)
  it('marks lives that hit a tiny tap cap as stuck', () => {
    const r = simulateLives(20, 1, content, { maxTaps: 1 })
    expect(r.deathCauses.stuck).toBeGreaterThan(0)
  })
})
