import { describe, expect, it } from 'vitest'
import { loadContent } from '../src/content/index'
import { simulateLives } from '../tools/sim'

describe('simulateLives', () => {
  const content = loadContent()
  const report = simulateLives(200, 1, content)

  it('runs 200 lives without getting stuck', () => {
    expect(report.lives).toBe(200)
    expect(report.deathCauses.stuck).toBeUndefined()
  })
  it('keeps lives within a mobile session', () => {
    expect(report.taps.max).toBeLessThanOrEqual(120)
  })
  it('reaches at least 8 distinct jobs', () => {
    expect(Object.keys(report.byJob).length).toBeGreaterThanOrEqual(8)
  })
  it('is deterministic for a seed', () => {
    expect(simulateLives(200, 1, content)).toEqual(report)
  })
})
