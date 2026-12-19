import { describe, expect, it } from 'vitest'
import { loadContent } from '../src/content'
import { checkContent } from '../tools/content-check'

describe('starter content', () => {
  it('loads and parses', () => {
    const c = loadContent()
    expect(c.races).toHaveLength(7)
    expect(c.jobs.filter((j) => j.awakenable)).toHaveLength(12)
    expect(c.skills.filter((s) => s.cheat)).toHaveLength(8)
    expect(c.events.length).toBeGreaterThanOrEqual(30)
    expect(c.endings.length).toBeGreaterThanOrEqual(10)
    expect(c.eventsById.size).toBe(c.events.length)
  })

  it('passes the content checker', () => {
    expect(checkContent(loadContent())).toEqual([])
  })

  it('reports a dangling chainEvent by event id', () => {
    const c = loadContent()
    const ev = { ...c.events[0], id: 'broken_event', choices: [{ label: 'Go', outcomes: [{ chance: 1, effects: { chainEvent: { id: 'ghost', inYears: 1 } } }] }] }
    const bad = { ...c, events: [...c.events, ev] }
    const problems = checkContent(bad)
    expect(problems.some((p) => p.includes('broken_event') && p.includes('ghost'))).toBe(true)
  })

  it('reports duplicate ids, orphan chainOnly events and missing fallback', () => {
    const c = loadContent()
    const orphan = { ...c.events[0], id: 'orphan_ev', chainOnly: true }
    const dup = { ...c.events[0] }
    const problems = checkContent({ ...c, events: [...c.events, orphan, dup], endings: c.endings.filter((e) => e.requires) })
    expect(problems.some((p) => p.includes('orphan_ev'))).toBe(true)
    expect(problems.some((p) => p.includes('duplicate') && p.includes(dup.id))).toBe(true)
    expect(problems.some((p) => p.includes('fallback'))).toBe(true)
  })
})
