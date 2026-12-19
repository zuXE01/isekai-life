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

describe('training content', () => {
  it('has schools, techniques, caster jobs and training events', () => {
    const c = loadContent()
    expect(c.schools).toHaveLength(9)
    expect(c.schools.filter((s) => s.kind === 'magic').map((s) => s.name)).toEqual(['Flame', 'Tide', 'Gale', 'Stone', 'Radiance', 'Umbral'])
    expect(c.schools.filter((s) => s.kind === 'martial').every((s) => s.maxRank === 5)).toBe(true)
    expect(c.schools.filter((s) => s.kind === 'magic').every((s) => s.maxRank === 7)).toBe(true)
    expect(c.techniques.length).toBeGreaterThanOrEqual(57)
    for (const s of c.schools) {
      for (let circle = 1; circle <= s.maxRank; circle++) {
        expect(c.techniques.some((t) => t.school === s.id && t.circle === circle)).toBe(true)
      }
    }
    expect(c.jobs.filter((j) => j.caster).map((j) => j.id).sort()).toEqual(['bard', 'cleric', 'mage'])
    expect(c.events.length).toBeGreaterThanOrEqual(63)
    const usesNew = c.events.filter((e) => e.choices.some((ch) => ch.manaCost || ch.requires?.knowsTechnique))
    expect(usesNew.length).toBeGreaterThanOrEqual(4)
    expect(c.events.filter((e) => e.choices.some((ch) => ch.requires?.minMastery)).length).toBeGreaterThanOrEqual(2)
  })
  it('reports an event whose only choice needs mana', () => {
    const c = loadContent()
    const ev = { ...c.events[0], id: 'mana_only', choices: [{ label: 'Cast', manaCost: 5, outcomes: [{ chance: 1, effects: {} }] }] }
    expect(checkContent({ ...c, events: [...c.events, ev] }).some((p) => p.includes('mana_only') && p.includes('always-open'))).toBe(true)
  })
  it('reports an elf-only event between two 10-year taps as unreachable', () => {
    const c = loadContent()
    const elf = c.races.find((r) => r.lifespan > 150)!
    const ev = { ...c.events[0], id: 'elf_gap', once: false, requires: { race: [elf.id] }, ageRange: [21, 29] as [number, number] }
    expect(checkContent({ ...c, events: [...c.events, ev] }).some((p) => p.includes('elf_gap') && p.includes('unreachable'))).toBe(true)
  })
  it('reports a technique above its school top rank and unknown references', () => {
    const c = loadContent()
    const martial = c.schools.find((s) => s.kind === 'martial')!
    const t = { id: 'too_high', name: 'Too High', school: martial.id, circle: 6, manaCost: 0, text: '.' }
    const orphan = { id: 'orphan_t', name: 'Orphan', school: 'nowhere', circle: 1, manaCost: 0, text: '.' }
    const ev = {
      ...c.events[0],
      id: 'bad_refs',
      choices: [
        ...c.events[0].choices,
        { label: 'X', requires: { minMastery: { ghost_school: 1 }, knowsTechnique: ['ghost_tech'] }, outcomes: [{ chance: 1, effects: {} }] },
      ],
    }
    const problems = checkContent({ ...c, techniques: [...c.techniques, t, orphan], events: [...c.events, ev] })
    expect(problems.some((p) => p.includes('too_high'))).toBe(true)
    expect(problems.some((p) => p.includes('orphan_t') && p.includes('nowhere'))).toBe(true)
    expect(problems.some((p) => p.includes('bad_refs') && p.includes('ghost_school'))).toBe(true)
    expect(problems.some((p) => p.includes('bad_refs') && p.includes('ghost_tech'))).toBe(true)
  })
})
