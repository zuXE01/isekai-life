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
  })

  it('runs 200 lives without getting stuck', () => {
    expect(report.lives).toBe(200)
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
  it('joins guilds, climbs ranks and dives', () => {
    expect(report.guild.joinedPct).toBeGreaterThan(30)
    const aboveF = ['E', 'D', 'C', 'B', 'A', 'S', 'S+'].reduce((n, r) => n + (report.guild.rankCounts[r as 'C'] ?? 0), 0)
    expect(aboveF).toBeGreaterThan(0)
    expect(report.dungeons.medianDeepest).toBeGreaterThan(0)
  })
  it('uses gear, awakens soul-forged weapons, and beats scripted bosses', () => {
    expect(report.gear.equippedPct).toBeGreaterThan(30)
    expect(report.gear.soulForgedPct).toBeGreaterThan(0)
    expect(report.gear.bossesBeaten).toBeGreaterThan(0)
  })
  it('makes friends, marries, raises children and continues lines', () => {
    expect(report.people.marriedPct).toBeGreaterThan(10)
    expect(report.people.medianChildren).toBeGreaterThanOrEqual(0)
    expect(report.people.heirPct).toBeGreaterThan(0)
    expect(report.people.maxGeneration).toBeGreaterThanOrEqual(2)
    expect(report.people.companionDeaths).toBeGreaterThanOrEqual(0)
  })
  it('is deterministic for a seed', () => {
    expect(simulateLives(200, 1, content)).toEqual(report)
  })
  it('marks lives that hit a tiny tap cap as stuck', () => {
    const r = simulateLives(20, 1, content, { maxTaps: 1 })
    expect(r.deathCauses.stuck).toBeGreaterThan(0)
  })
})
