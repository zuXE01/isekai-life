import { describe, expect, it } from 'vitest'
import { loadContent } from '../src/content'
import { checkContent } from '../tools/content-check'

describe('starter content', () => {
  it('loads and parses', () => {
    const c = loadContent()
    expect(c.races).toHaveLength(7)
    expect(c.jobs.filter((j) => j.tier === 'base' && j.awakenable && !j.vocation)).toHaveLength(12)
    expect(c.jobs.filter((j) => j.tier === 'base' && j.vocation)).toHaveLength(5)
    expect(c.skills.filter((s) => s.cheat)).toHaveLength(12)
    expect(c.events.length).toBeGreaterThanOrEqual(155)
    expect(c.endings.length).toBeGreaterThanOrEqual(40)
    expect(c.eventsById.size).toBe(c.events.length)
  })

  it('passes the content checker', () => {
    expect(checkContent(loadContent())).toEqual([])
  })
  it('gives every dungeon boss its own line and trick', () => {
    const { bosses } = loadContent()
    // Blank out names so a template with the name swapped counts as a repeat.
    const lines = bosses.map((boss) => boss.text.replaceAll(boss.name, ''))
    expect(new Set(lines).size).toBe(bosses.length)
    expect(new Set(bosses.map((boss) => boss.trick.label)).size).toBe(bosses.length)
  })
  it('ships the complete Phase 9B story content set', () => {
    const c = loadContent()
    expect(c.arcs.filter((arc) => arc.kind === 'shared')).toHaveLength(20)
    expect(c.arcs.filter((arc) => arc.kind === 'race')).toHaveLength(7)
    expect(c.arcs.filter((arc) => arc.kind === 'mystery')).toHaveLength(5)
    expect(c.worldEvents.length).toBeGreaterThanOrEqual(8)
    expect(c.earthIdeas).toHaveLength(10)
    expect(c.secrets).toHaveLength(5)
    expect(c.ambitions).toHaveLength(8)
    expect(c.events.filter((event) => event.tags?.includes('dilemma')).length).toBeGreaterThanOrEqual(25)
    for (const [kind, count] of [['letter', 15], ['rumour', 15], ['diary', 10], ['dream', 12]] as const) {
      expect(c.events.filter((event) => event.kind === kind).length).toBeGreaterThanOrEqual(count)
    }
    expect(c.events.filter((event) => event.id.startsWith('epilogue_'))).toHaveLength(8)
    expect(c.events.filter((event) => event.id.startsWith('goddess_'))).toHaveLength(10)
    expect(c.events.filter((event) => event.id.startsWith('earth_myth_'))).toHaveLength(4)
    expect(c.kingdoms.every((kingdom) => kingdom.festivals?.length === 2)).toBe(true)
    expect(c.endings.filter((ending) => ending.id.startsWith('the_one_who_was_remembered') ||
      ending.id.startsWith('the_goddess_s_chosen') || ending.id.startsWith('the_heretic_who_was_right') ||
      ending.id.startsWith('the_inventor_from_elsewhere') || ending.id.startsWith('crowned_by_a_secret'))).toHaveLength(5)
  })
  it('ships the six kingdoms, twelve properties, eight businesses and sixteen world events', () => {
    const c = loadContent()
    expect(c.kingdoms).toHaveLength(6)
    expect(c.properties).toHaveLength(12)
    expect(c.businesses).toHaveLength(8)
    expect(c.events.filter((event) => /^(world_|home_|business_)/.test(event.id))).toHaveLength(16)
    expect(new Set(c.dungeons.filter(d => d.id !== 'endless_stair').map(d => d.kingdom))).toEqual(new Set(c.kingdoms.map(k => k.id)))
  })

  it('reports a dangling chainEvent by event id', () => {
    const c = loadContent()
    const ev = { ...c.events[0], id: 'broken_event', choices: [{ label: 'Go', outcomes: [{ chance: 1, effects: { chainEvent: { id: 'ghost', inYears: 1 } } }] }] }
    const bad = { ...c, events: [...c.events, ev] }
    const problems = checkContent(bad)
    expect(problems.some((p) => p.includes('broken_event') && p.includes('ghost'))).toBe(true)
  })
  it('reports a card that gives an item that does not exist', () => {
    const c = loadContent()
    const ev = { ...c.events[0]!, id: 'broken_gift', choices: [{ label: 'Take', outcomes: [{ chance: 1, effects: { gainItem: 'ghost_blade' } }] }] }
    expect(checkContent({ ...c, events: [...c.events, ev] })).toContain('event "broken_gift": gainItem "ghost_blade" does not exist')
  })

  it('checks property kingdom and business job references', () => {
    const c = loadContent()
    const problems = checkContent({
      ...c,
      properties: [{ ...c.properties[0], kingdom: 'missing_kingdom' }, ...c.properties.slice(1)],
      businesses: [{ ...c.businesses[0], job: 'missing_job' }, ...c.businesses.slice(1)],
    })
    expect(problems.some((problem) => problem.includes('missing_kingdom'))).toBe(true)
    expect(problems.some((problem) => problem.includes('missing_job'))).toBe(true)
  })

  it('checks arc beats, dilemma costs, festival gates and deed-backed world flags', () => {
    const c = loadContent()
    const badDilemma = {
      ...c.events.find((event) => event.tags?.includes('dilemma'))!,
      choices: [
        { label: 'No cost', outcomes: [{ chance: 1, effects: {} }] },
        { label: 'Also no cost', outcomes: [{ chance: 1, effects: {} }] },
      ],
    }
    const events = c.events.map((event) => event.id === badDilemma.id ? badDilemma : event)
      .filter((event) => event.id !== c.arcs[0]!.beats[0]!.event)
    const kingdoms = c.kingdoms.map((kingdom, index) => index ? kingdom : ({
      ...kingdom,
      festivals: kingdom.festivals?.map((festival) => ({
        ...festival, cards: ['missing_festival_card'],
      })),
    }))
    const orphanFlagEvent = {
      ...c.events[0]!,
      id: 'orphan_world_flag',
      requires: { worldFlag: ['never_deeded'] },
    }
    const problems = checkContent({
      ...c,
      events: [...events, orphanFlagEvent],
      kingdoms,
      arcs: [{
        ...c.arcs[0]!,
        beats: [{ event: 'missing_arc_beat', gap: [0, 1] }],
      }, ...c.arcs.slice(1)],
    })
    expect(problems.some((problem) => problem.includes('missing_arc_beat'))).toBe(true)
    expect(problems.some((problem) => problem.includes(badDilemma.id) && problem.includes('negative effect'))).toBe(true)
    expect(problems.some((problem) => problem.includes('missing_festival_card'))).toBe(true)
    expect(problems.some((problem) => problem.includes('never_deeded'))).toBe(true)
  })

  it('checks Path ingredients, recipe flags and role-tag coverage', () => {
    const c = loadContent()
    const paths = c.paths.map((path) => path.id !== 'chronicler' ? path : {
      ...path,
      steps: path.steps.map((step) => step.step !== 9 ? step : {
        ...step,
        ingredients: ['missing_path_ingredient'],
        roleTags: ['study', 'orphan_role'],
      }),
    })
    const events = c.events.filter((event) => event.id !== 'power_recipe_chronicler_9')
    const problems = checkContent({ ...c, paths, events })
    expect(problems.some((problem) => problem.includes('missing_path_ingredient'))).toBe(true)
    expect(problems.some((problem) => problem.includes('recipe_chronicler_9'))).toBe(true)
    expect(problems.some((problem) => problem.includes('orphan_role'))).toBe(true)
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
    expect(c.jobs.filter((j) => j.tier === 'base' && j.caster).map((j) => j.id).sort()).toEqual(['bard', 'cleric', 'mage'])
    expect(c.events.length).toBeGreaterThanOrEqual(63)
    const usesNew = c.events.filter((e) => e.choices.some((ch) => ch.manaCost || ch.requires?.knowsTechnique))
    expect(usesNew.length).toBeGreaterThanOrEqual(4)
    expect(c.events.filter((e) => e.choices.some((ch) => ch.requires?.minMastery)).length).toBeGreaterThanOrEqual(2)
  })
  it('ships a complete item catalog, soul names, loot tables, and one boss per marked floor', () => {
    const c = loadContent()
    expect(c.items.length).toBeGreaterThanOrEqual(30)
    expect(c.items.filter((item) => item.slot === 'weapon').length).toBeGreaterThanOrEqual(18)
    expect(c.bosses).toHaveLength(Object.values(c.dungeons).reduce((n, d) => n + Object.keys(d.bosses).length, 0))
    expect(c.names.soulNames.length).toBeGreaterThanOrEqual(20)
    expect(c.events.filter((event) => event.id.startsWith('gear_')).length).toBeGreaterThanOrEqual(6)
    expect(c.endings.some((ending) => ending.id === 'bound_to_the_blade')).toBe(true)
    expect(c.endings.some((ending) => ending.id === 'the_dragon_collector')).toBe(true)
  })
  it('reports invalid gear references and boss mappings by id', () => {
    const c = loadContent()
    const badWeapon = { ...c.items.find((item) => item.slot === 'weapon')!, id: 'bad_power', power: 999 }
    const brokenDungeon = { ...c.dungeons[0], loot: ['missing_item'], bosses: { ...c.dungeons[0].bosses, '5': 'Wrong Name' } }
    const problems = checkContent({
      ...c,
      items: [...c.items, badWeapon],
      dungeons: [brokenDungeon, ...c.dungeons.slice(1)],
    })
    expect(problems.some((problem) => problem.includes('bad_power') && problem.includes('weapon power'))).toBe(true)
    expect(problems.some((problem) => problem.includes('missing_item'))).toBe(true)
    expect(problems.some((problem) => problem.includes(c.dungeons[0].id) && problem.includes('boss name mismatch'))).toBe(true)
    const invalidBoss = { ...c, bosses: [...c.bosses, { ...c.bosses[0], id: 'outside_floor', floor: 999 }] }
    expect(checkContent(invalidBoss).some((problem) => problem.includes('outside_floor') && problem.includes('outside'))).toBe(true)
  })
  it('reports an event whose only choice needs mana', () => {
    const c = loadContent()
    const ev = { ...c.events[0], id: 'mana_only', choices: [{ label: 'Cast', manaCost: 5, outcomes: [{ chance: 1, effects: {} }] }] }
    expect(checkContent({ ...c, events: [...c.events, ev] }).some((p) => p.includes('mana_only') && p.includes('always-open'))).toBe(true)
  })
  it('checks race youth coverage, school discovery, and evolution flags', () => {
    const c = loadContent()
    const ungated = { ...c.events[0], id: 'ungated_parents', title: 'Parents nearby', requires: undefined }
    const noFlameDiscovery = c.events.filter((event) => !JSON.stringify(event).includes('"learnSchool":"flame"'))
    const elfYouth = noFlameDiscovery.find((event) => event.requires?.race?.includes('elf') && event.ageRange[1] < 15 && !event.chainOnly)
    const missingElfYouth = noFlameDiscovery.filter((event) => event.id !== elfYouth?.id)
    const form = c.evolutions[0]
    const unknownFlagForm = { ...form, id: 'unknown_flag_form', requiresFlags: ['never_set_flag'] }
    const problems = checkContent({
      ...c,
      events: [...missingElfYouth, ungated],
      evolutions: [...c.evolutions, unknownFlagForm],
    })
    expect(problems.some((problem) => problem.includes('ungated_parents') && problem.includes('race gate'))).toBe(true)
    expect(problems.some((problem) => problem.includes('race path "elf"') && problem.includes('youth cards'))).toBe(true)
    expect(problems.some((problem) => problem.includes('school "flame": no event teaches it'))).toBe(true)
    expect(problems.some((problem) => problem.includes('unknown_flag_form') && problem.includes('never_set_flag'))).toBe(true)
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
    const t = { ...c.techniques[0], id: 'too_high', name: 'Too High', school: martial.id, circle: 6 }
    const orphan = { ...c.techniques[0], id: 'orphan_t', name: 'Orphan', school: 'nowhere', circle: 1 }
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

  it('has guilds, dungeons, quests, duelists, guild events and endings', () => {
    const c = loadContent()
    expect(c.guilds).toHaveLength(4)
    expect(c.dungeons.filter(d=>!d.id.startsWith('rift_') && d.id!=='endless_stair')).toHaveLength(9)
    expect(c.dungeons.filter(d=>d.id.startsWith('rift_'))).toHaveLength(6)
    expect(c.quests.length).toBeGreaterThanOrEqual(18)
    for (const g of c.guilds) expect(c.quests.filter((q) => q.guilds.includes(g.id)).length).toBeGreaterThanOrEqual(4)
    expect(c.duelists.length).toBeGreaterThanOrEqual(8)
    for (const s of c.schools.filter((x) => x.kind === 'martial')) {
      expect(c.duelists.filter((d) => d.school === s.id).length).toBeGreaterThanOrEqual(2)
    }
    expect(c.duelists.some((d) => d.school === undefined)).toBe(true)
    expect(c.events.length).toBeGreaterThanOrEqual(74)
    expect(c.events.filter((e) => e.id.startsWith('guild_')).length).toBeGreaterThanOrEqual(10)
    expect(c.endings.length).toBeGreaterThanOrEqual(15)
    expect(c.endings.find((e) => e.id === 'claimed_by_the_dungeon')!.requires!.deathCause).toEqual(
      expect.arrayContaining(['dungeon_trap', 'dungeon']),
    )
    expect(c.endings.find(e => e.id === 'last_contract')?.requires?.deathCause).toEqual(
      ['quest'],
    )
  })
  it('makes the martial schools a matchup circle', () => {
    const c = loadContent()
    const beats = Object.fromEntries(c.schools.filter((s) => s.kind === 'martial').map((s) => [s.id, s.beats]))
    expect(beats).toEqual({ tempest_school: 'serpent_school', serpent_school: 'still_water_school', still_water_school: 'tempest_school' })
  })
  it('reports guild, dungeon and duelist references that do not exist', () => {
    const c = loadContent()
    const quest = { id: 'lost_q', title: 'Lost', text: '.', stat: 'str' as const, guilds: ['ghost_guild'] }
    const duelist = { ...c.duelists[0], id: 'lost_d', school: 'ghost_school' }
    const ev = {
      ...c.events[0], id: 'young_guild', ageRange: [5, 12] as [number, number], requires: { inGuild: [c.guilds[0].id] },
      choices: [...c.events[0].choices, { label: 'Y', requires: { minFloor: { ghost_dungeon: 3 } }, outcomes: [{ chance: 1, effects: {} }] }],
    }
    const p = checkContent({ ...c, quests: [...c.quests, quest], duelists: [...c.duelists, duelist], events: [...c.events, ev] })
    expect(p.some((x) => x.includes('lost_q') && x.includes('ghost_guild'))).toBe(true)
    expect(p.some((x) => x.includes('lost_d') && x.includes('ghost_school'))).toBe(true)
    expect(p.some((x) => x.includes('young_guild') && x.includes('ghost_dungeon'))).toBe(true)
    expect(p.some((x) => x.includes('young_guild') && x.includes('15'))).toBe(true)
  })

  it('uses no titles borrowed from well-known fiction', () => {
    const c = loadContent()
    const borrowed = ['sword-saint', 'sword saint', 'kensei']
    const text = JSON.stringify([c.duelists, c.guilds, c.dungeons, c.quests, c.names.surnames]).toLowerCase()
    for (const b of borrowed) expect(text).not.toContain(b)
  })

  it('has surnames, people events and family endings', () => {
    const c = loadContent()
    expect(c.names.surnames.length).toBeGreaterThanOrEqual(30)
    expect(new Set(c.names.surnames).size).toBe(c.names.surnames.length)
    expect(c.events.length).toBeGreaterThanOrEqual(87)
    expect(c.endings.length).toBeGreaterThanOrEqual(18)
    const people = c.events.filter((e) => e.id.startsWith('people_'))
    expect(people.length).toBeGreaterThanOrEqual(12)
    const json = (x: unknown) => JSON.stringify(x)
    expect(people.filter((e) => json(e).includes('"hasRole"')).length).toBeGreaterThanOrEqual(4)
    expect(people.filter((e) => json(e).includes('"addPerson"')).length).toBeGreaterThanOrEqual(2)
    expect(people.filter((e) => /\{(parent|sibling|friend|rival|lover|spouse|child)\}/.test(json(e))).length).toBeGreaterThanOrEqual(3)
    for (const id of ['married_till_the_end', 'a_full_house', 'remembered_by_many']) expect(c.endings.some((e) => e.id === id)).toBe(true)
  })
  it('reports placeholders without the role, and unknown roles', () => {
    const c = loadContent()
    const base = c.events[0]
    const noRole = { ...base, id: 'loose_spouse', text: '{spouse} waves.' }
    const badRole = { ...base, id: 'cousin_ev', requires: { hasRole: ['cousin'] } } as unknown as typeof base
    const badAdd = {
      ...base, id: 'bad_add',
      choices: [...base.choices, { label: 'Z', outcomes: [{ chance: 1, effects: { addPerson: { role: 'spouse' } } }] }],
    } as unknown as typeof base
    const ending = { id: 'loose_end', title: 'T', text: 'With {child}.', priority: 1, requires: { minAge: 1 } }
    const p = checkContent({ ...c, events: [...c.events, noRole, badRole, badAdd], endings: [...c.endings, ending] })
    expect(p.some((x) => x.includes('loose_spouse') && x.includes('spouse'))).toBe(true)
    expect(p.some((x) => x.includes('cousin_ev') && x.includes('cousin'))).toBe(true)
    expect(p.some((x) => x.includes('bad_add') && x.includes('addPerson'))).toBe(true)
    expect(p.some((x) => x.includes('loose_end') && x.includes('child'))).toBe(true)
  })
})

