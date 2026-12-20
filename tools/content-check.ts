import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadContent } from '../src/content/index'
import { ROLES } from '../src/engine/people'
import { tapStep } from '../src/engine/year'
import type { Content, Effects, Requires } from '../src/schemas/content'

function allEffects(content: Content): { eventId: string; effects: Effects }[] {
  const list: { eventId: string; effects: Effects }[] = []
  for (const e of content.events) {
    for (const c of e.choices) {
      if (c.success) list.push({ eventId: e.id, effects: c.success.effects })
      if (c.failure) list.push({ eventId: e.id, effects: c.failure.effects })
      for (const o of c.outcomes ?? []) list.push({ eventId: e.id, effects: o.effects })
    }
  }
  return list
}

/** Ages a life of this race actually stands on after each tap, up to 110% of lifespan (ageless: 500). */
function visitedAges(lifespan: number): number[] {
  const limit = lifespan === 0 ? 500 : lifespan * 1.1
  const ages: number[] = []
  for (let age = 0; age <= limit; age += tapStep(lifespan, age)) ages.push(age)
  return ages
}

export function checkContent(content: Content): string[] {
  const problems: string[] = []
  const eventIds = new Set<string>()
  for (const e of content.events) {
    if (eventIds.has(e.id)) problems.push(`duplicate event id "${e.id}"`)
    eventIds.add(e.id)
  }
  const skillIds = new Set(content.skills.map((s) => s.id))
  const jobIds = new Set(content.jobs.map((j) => j.id))
  const raceIds = new Set(content.races.map((r) => r.id))
  const endingIds = new Set(content.endings.map((e) => e.id))
  const schoolIds = new Set(content.schools.map((s) => s.id))
  const techniqueIds = new Set(content.techniques.map((t) => t.id))
  const guildIds = new Set(content.guilds.map((g) => g.id))
  const dungeonIds = new Set(content.dungeons.map((d) => d.id))
  const itemIds = new Set(content.items.map((item) => item.id))
  const pathIds = new Set<string>()
  const arcanePathIds = new Set<string>()

  for (const q of content.quests) {
    for (const g of q.guilds) if (!guildIds.has(g)) problems.push(`quest "${q.id}": guild "${g}" does not exist`)
  }
  for (const job of content.jobs) {
    if (!job.minStats || Object.keys(job.minStats).length === 0) problems.push(`job "${job.id}": needs minStats`)
    for (const id of Object.keys(job.requires?.minJobLevel ?? {})) {
      if (!jobIds.has(id)) problems.push(`job "${job.id}": requires missing job level "${id}"`)
    }
  }
  for (const path of content.paths) {
    if (arcanePathIds.has(path.id)) problems.push(`duplicate Arcane Path "${path.id}"`)
    arcanePathIds.add(path.id)
    if (path.steps.length !== 5 || [5, 6, 7, 8, 9].some((n) => path.steps.filter((step) => step.step === n).length !== 1)) {
      problems.push(`path "${path.id}": needs steps 9 through 5 exactly once`)
    }
    for (const step of path.steps) {
      for (const ingredient of step.ingredients) {
        const item = content.items.find((entry) => entry.id === ingredient)
        if (!item) problems.push(`path "${path.id}" step ${step.step}: missing ingredient "${ingredient}"`)
        else if (item.slot !== 'material') problems.push(`path "${path.id}" step ${step.step}: ingredient "${ingredient}" is not a material`)
      }
    }
  }
  if (content.paths.length !== 4) problems.push(`paths: needs 4 Arcane Paths, has ${content.paths.length}`)
  for (const path of content.racePaths) {
    if (pathIds.has(path.raceId)) problems.push(`duplicate race path "${path.raceId}"`)
    pathIds.add(path.raceId)
    if (!raceIds.has(path.raceId)) problems.push(`race path "${path.raceId}": race does not exist`)
    for (const id of path.callings) if (!jobIds.has(id)) problems.push(`race path "${path.raceId}": calling "${id}" does not exist`)
    const youthCount = content.events.filter((event) =>
      event.requires?.race?.includes(path.raceId) && event.ageRange[1] < 15 && !event.chainOnly,
    ).length
    const expected = path.raceId === 'slime' || path.raceId === 'goblin' ? 12 : 8
    if (youthCount !== expected) problems.push(`race path "${path.raceId}": needs ${expected} youth cards, has ${youthCount}`)
  }
  for (const race of content.races) if (!pathIds.has(race.id)) problems.push(`race "${race.id}": no race path`)
  for (const g of content.guilds) {
    const n = content.quests.filter((q) => q.guilds.includes(g.id)).length
    if (n < 3) problems.push(`guild "${g.id}": needs at least 3 quest templates for a full board, has ${n}`)
  }
  for (const d of content.duelists) {
    if (d.school !== undefined && !schoolIds.has(d.school)) problems.push(`duelist "${d.id}": school "${d.school}" does not exist`)
  }
  for (const s of content.schools) {
    if (s.beats !== undefined && !schoolIds.has(s.beats)) problems.push(`school "${s.id}": beats missing school "${s.beats}"`)
  }
  const itemNames = new Set<string>()
  for (const item of content.items) {
    if (itemNames.has(item.name)) problems.push(`duplicate item name "${item.name}"`)
    itemNames.add(item.name)
    if (item.slot === 'weapon') {
      const materialPower = [4, 8, 12, 18, 26, 36][['iron', 'steel', 'silversteel', 'starmetal', 'dragonbone', 'aetherite'].indexOf(item.material!)]
      const gradeBonus = [0, 3, 7, 12][['common', 'fine', 'rare', 'heroic'].indexOf(item.grade!)]
      if (item.power !== materialPower + gradeBonus) problems.push(`item "${item.id}": weapon power does not match material and grade`)
    }
  }
  if (content.items.length < 30) problems.push(`items: needs at least 30, has ${content.items.length}`)
  if (content.names.soulNames.length < 20) problems.push(`names.soulNames: needs at least 20, has ${content.names.soulNames.length}`)
  for (const dungeon of content.dungeons) {
    if (dungeon.loot.length < 4 || dungeon.loot.length > 8) problems.push(`dungeon "${dungeon.id}": loot needs 4–8 items`)
    for (const id of dungeon.loot) if (!itemIds.has(id)) problems.push(`dungeon "${dungeon.id}": loot item "${id}" does not exist`)
  }
  const bossNames = new Set<string>()
  const bossFloors = new Set<string>()
  for (const boss of content.bosses) {
    if (bossNames.has(boss.name)) problems.push(`duplicate boss name "${boss.name}"`)
    bossNames.add(boss.name)
    const floorKey = `${boss.dungeon}:${boss.floor}`
    if (bossFloors.has(floorKey)) problems.push(`duplicate boss record "${floorKey}"`)
    bossFloors.add(floorKey)
    const dungeon = content.dungeons.find((d) => d.id === boss.dungeon)
    if (!dungeon) {
      problems.push(`boss "${boss.id}": dungeon "${boss.dungeon}" does not exist`)
      continue
    }
    if (boss.floor > dungeon.floors) problems.push(`boss "${boss.id}": floor ${boss.floor} is outside ${dungeon.id}`)
    if (boss.power !== boss.floor * dungeon.dangerPerFloor + 20) problems.push(`boss "${boss.id}": power does not match floor danger`)
    if (boss.gold !== dungeon.goldPerFloor * boss.floor * 3) problems.push(`boss "${boss.id}": gold does not match floor reward`)
    if (dungeon.bosses[String(boss.floor)] !== boss.name) {
      problems.push(`boss "${boss.id}": name/floor does not match dungeon "${boss.dungeon}"`)
    }
    if (boss.item && !itemIds.has(boss.item)) problems.push(`boss "${boss.id}": item "${boss.item}" does not exist`)
    if (boss.floor % 15 === 0 || boss.floor === dungeon.floors) {
      const drop = content.items.find((item) => item.id === boss.item)
      if (!drop || drop.slot !== 'weapon' || drop.grade !== 'heroic') {
        problems.push(`boss "${boss.id}": milestone drop must be a heroic weapon`)
      }
    }
  }
  for (const dungeon of content.dungeons) {
    for (const [floor, name] of Object.entries(dungeon.bosses)) {
      const boss = content.bosses.find((entry) => entry.dungeon === dungeon.id && entry.floor === Number(floor))
      if (!boss) problems.push(`dungeon "${dungeon.id}": boss floor ${floor} has no boss record`)
      else if (boss.name !== name) problems.push(`dungeon "${dungeon.id}": boss name mismatch at floor ${floor}`)
    }
  }

  for (const s of content.schools) {
    if (s.titles.length !== 7) problems.push(`school "${s.id}": needs exactly 7 titles, has ${s.titles.length}`)
  }
  for (const t of content.techniques) {
    const school = content.schools.find((s) => s.id === t.school)
    if (!school) problems.push(`technique "${t.id}": school "${t.school}" does not exist`)
    else if (t.circle > school.maxRank) problems.push(`technique "${t.id}": circle ${t.circle} is above ${school.id} maxRank ${school.maxRank}`)
  }

  const roles = new Set<string>(ROLES)
  const placeholderRoles = (text: string | undefined) =>
    [...(text ?? '').matchAll(/\{(\w+)\}/g)].map((m) => m[1]).filter((r) => roles.has(r))
  for (const { eventId, effects } of allEffects(content)) {
    if (effects.addPerson && !['friend', 'rival', 'lover'].includes(effects.addPerson.role)) {
      problems.push(`event "${eventId}": addPerson role "${effects.addPerson.role}" must be friend, rival or lover`)
    }
    if (effects.affinity && !roles.has(effects.affinity.role)) {
      problems.push(`event "${eventId}": affinity names unknown role "${effects.affinity.role}"`)
    }
  }
  for (const e of content.events) {
    const eventRoles = new Set<string>(e.requires?.hasRole ?? [])
    const check = (where: string, text: string | undefined, extra: string[] = []) => {
      for (const r of placeholderRoles(text)) {
        if (!eventRoles.has(r) && !extra.includes(r)) problems.push(`event "${e.id}": ${where} uses {${r}} but requires.hasRole lacks "${r}"`)
      }
    }
    check('title', e.title)
    check('text', e.text)
    for (const ch of e.choices) {
      const own = ch.requires?.hasRole ?? []
      check(`choice "${ch.label}"`, ch.label, own)
      for (const log of [ch.success?.log, ch.failure?.log, ...(ch.outcomes ?? []).map((o) => o.log)]) check(`choice "${ch.label}" log`, log, own)
    }
  }
  for (const en of content.endings) {
    const has = new Set<string>(en.requires?.hasRole ?? [])
    for (const r of placeholderRoles(en.text)) {
      if (!has.has(r)) problems.push(`ending "${en.id}": text uses {${r}} but requires.hasRole lacks "${r}"`)
    }
  }

  const chained = new Set<string>()
  const setFlags = new Set<string>()
  for (const { eventId, effects } of allEffects(content)) {
    for (const [flag, value] of Object.entries(effects.flag ?? {})) if (value) setFlags.add(flag)
    if (effects.chainEvent) {
      chained.add(effects.chainEvent.id)
      if (!eventIds.has(effects.chainEvent.id)) {
        problems.push(`event "${eventId}": chainEvent targets missing event "${effects.chainEvent.id}"`)
      }
    }
    if (effects.addSkill && !skillIds.has(effects.addSkill)) {
      problems.push(`event "${eventId}": addSkill references missing skill "${effects.addSkill}"`)
    }
    if (effects.unlockEnding && !endingIds.has(effects.unlockEnding)) {
      problems.push(`event "${eventId}": unlockEnding references missing ending "${effects.unlockEnding}"`)
    }
    if (effects.learnSchool && !schoolIds.has(effects.learnSchool)) problems.push(`event "${eventId}": learnSchool references missing school "${effects.learnSchool}"`)
    if (effects.learnTechnique && !techniqueIds.has(effects.learnTechnique)) problems.push(`event "${eventId}": learnTechnique references missing technique "${effects.learnTechnique}"`)
    if (effects.evolve && !content.evolutions.some((form) => form.id === effects.evolve)) problems.push(`event "${eventId}": evolve references missing form "${effects.evolve}"`)
  }
  for (const skill of content.skills) {
    if (skill.evolvesTo && !skillIds.has(skill.evolvesTo)) problems.push(`skill "${skill.id}": evolves to missing skill "${skill.evolvesTo}"`)
  }
  for (const path of content.paths) {
    if (!setFlags.has(`path_known_${path.id}`)) problems.push(`path "${path.id}": no event sets its discovery flag`)
    for (const step of path.steps) {
      const recipeFlag = `recipe_${path.id}_${step.step}`
      if (!setFlags.has(recipeFlag)) problems.push(`path "${path.id}" step ${step.step}: no event sets recipe flag "${recipeFlag}"`)
      if (step.ritual && !setFlags.has(`ritual_${path.id}_${step.step}`)) {
        problems.push(`path "${path.id}" step ${step.step}: no event sets its ritual flag`)
      }
      for (const tag of step.roleTags) {
        const count = content.events.filter((event) => event.tags?.includes(tag)).length
        if (count < 2) problems.push(`path "${path.id}" step ${step.step}: role tag "${tag}" appears on fewer than 2 events`)
      }
    }
  }
  const phase5bEvents = content.events.filter((event) => event.id.startsWith('power_'))
  if (phase5bEvents.length < 24) problems.push(`power events: needs at least 24, has ${phase5bEvents.length}`)
  const pathTags = new Set(content.paths.flatMap((path) => path.steps.flatMap((step) => step.roleTags)))
  const taggedExisting = content.events.filter((event) =>
    !event.id.startsWith('power_') && event.tags?.some((tag) => pathTags.has(tag)),
  ).length
  if (taggedExisting < 15) problems.push(`events: needs role tags on 15 existing events, has ${taggedExisting}`)
  setFlags.add('soul_bonded')
  setFlags.add('evolved')
  for (const form of content.evolutions) {
    if (!raceIds.has(form.raceId)) problems.push(`evolution "${form.id}": race "${form.raceId}" does not exist`)
    if (!skillIds.has(form.skill)) problems.push(`evolution "${form.id}": skill "${form.skill}" does not exist`)
    for (const flag of form.requiresFlags ?? []) if (!setFlags.has(flag)) problems.push(`evolution "${form.id}": required flag "${flag}" is never set`)
  }
  for (const school of content.schools) {
    if (!content.events.some((event) => allEffects({ ...content, events: [event] }).some(({ effects }) => effects.learnSchool === school.id))) {
      problems.push(`school "${school.id}": no event teaches it`)
    }
  }

  const checkRequires = (owner: string, req: Requires | undefined) => {
    if (!req) return
    for (const id of req.job ?? []) if (!jobIds.has(id)) problems.push(`${owner}: requires missing job "${id}"`)
    for (const id of req.race ?? []) if (!raceIds.has(id)) problems.push(`${owner}: requires missing race "${id}"`)
    for (const id of req.hasSkill ?? []) if (!skillIds.has(id)) problems.push(`${owner}: requires missing skill "${id}"`)
    for (const id of req.cheatSkill ?? []) if (!skillIds.has(id)) problems.push(`${owner}: requires missing cheat skill "${id}"`)
    for (const id of Object.keys(req.minMastery ?? {})) if (!schoolIds.has(id)) problems.push(`${owner}: requires missing school "${id}"`)
    for (const id of Object.keys(req.minJobLevel ?? {})) if (!jobIds.has(id)) problems.push(`${owner}: requires missing job "${id}"`)
    for (const id of req.onPath ?? []) if (!arcanePathIds.has(id)) problems.push(`${owner}: requires missing path "${id}"`)
    for (const id of req.knowsTechnique ?? []) if (!techniqueIds.has(id)) problems.push(`${owner}: requires missing technique "${id}"`)
    for (const id of req.inGuild ?? []) if (!guildIds.has(id)) problems.push(`${owner}: requires missing guild "${id}"`)
    for (const id of Object.keys(req.minFloor ?? {})) if (!dungeonIds.has(id)) problems.push(`${owner}: requires missing dungeon "${id}"`)
    for (const r of req.hasRole ?? []) if (!roles.has(r)) problems.push(`${owner}: hasRole names unknown role "${r}"`)
  }
  for (const e of content.events) {
    const searchable = [
      e.title,
      e.text,
      ...e.choices.flatMap((choice) => [
        choice.label,
        choice.success?.log ?? '',
        choice.failure?.log ?? '',
        ...(choice.outcomes ?? []).map((outcome) => outcome.log ?? ''),
      ]),
    ].join(' ')
    if (/\b(parents?|school|family)\b/i.test(searchable) && !e.requires?.race?.length && !e.requires?.raceFamily?.length) {
      problems.push(`event "${e.id}": parents, school or family text needs a race gate`)
    }
    checkRequires(`event "${e.id}"`, e.requires)
    for (const c of e.choices) checkRequires(`event "${e.id}" choice "${c.label}"`, c.requires)
  }
  for (const j of content.jobs) checkRequires(`job "${j.id}"`, j.requires)
  for (const g of content.guilds) checkRequires(`guild "${g.id}"`, g.requires)
  for (const e of content.endings) checkRequires(`ending "${e.id}"`, e.requires)

  for (const e of content.events) {
    const engineQueued = /^(magic_mana_stirs|magic_near_death|magic_spring|magic_goddess_whisper|magic_cheat_flare|path_losing_control|evolve_(slime|goblin)|(slime|goblin)_instinct)$/.test(e.id)
    if (e.chainOnly && !chained.has(e.id) && !engineQueued) problems.push(`event "${e.id}" is chainOnly but no chainEvent references it`)
    if (!e.chainOnly) {
      const candidates = content.races.filter(
        (r) =>
          (!e.requires?.race || e.requires.race.includes(r.id)) &&
          (!e.requires?.raceFamily || e.requires.raceFamily.includes(r.family)),
      )
      const reachable = candidates.some((r) => visitedAges(r.lifespan).some((a) => a >= e.ageRange[0] && a <= e.ageRange[1]))
      if (!reachable) problems.push(`event "${e.id}": ageRange ${e.ageRange[0]}-${e.ageRange[1]} is unreachable by any eligible race`)
    }
    const needsGuild = e.requires?.inGuild || e.requires?.minGuildRank || e.requires?.minFloor
    if (needsGuild && e.ageRange[1] < 15) {
      problems.push(`event "${e.id}": needs a guild or dungeon but its ageRange ends before 15`)
    }
    if (!e.choices.some((c) => c.requires === undefined && !c.manaCost)) {
      problems.push(`event "${e.id}": needs at least one always-open choice (no requires, no manaCost)`)
    }
    for (const c of e.choices) {
      if (c.check === undefined && (c.outcomes === undefined || c.outcomes.length === 0)) {
        problems.push(`event "${e.id}": choice "${c.label}" has neither a check nor outcomes`)
      }
    }
  }

  if (!content.endings.some((e) => !e.requires)) problems.push('no fallback ending (an ending without requires)')

  if (content.names.given.m.length === 0) problems.push('names.given.m is empty')
  if (content.names.given.f.length === 0) problems.push('names.given.f is empty')
  if (content.names.kingdoms.length === 0) problems.push('names.kingdoms is empty')
  if (content.names.earthDeaths.length === 0) problems.push('names.earthDeaths is empty')
  if (!content.skills.some((s) => s.cheat)) problems.push('no cheat skill exists')

  return problems
}

const isEntry = process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))
if (isEntry) {
  const problems = checkContent(loadContent())
  if (problems.length > 0) {
    for (const p of problems) console.error(`- ${p}`)
    console.error(`${problems.length} content problem(s)`)
    process.exit(1)
  }
  console.log('content OK')
}
