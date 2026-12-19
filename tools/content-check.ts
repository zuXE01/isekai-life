import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadContent } from '../src/content/index'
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

  const chained = new Set<string>()
  for (const { eventId, effects } of allEffects(content)) {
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
  }

  const checkRequires = (owner: string, req: Requires | undefined) => {
    if (!req) return
    for (const id of req.job ?? []) if (!jobIds.has(id)) problems.push(`${owner}: requires missing job "${id}"`)
    for (const id of req.race ?? []) if (!raceIds.has(id)) problems.push(`${owner}: requires missing race "${id}"`)
    for (const id of req.hasSkill ?? []) if (!skillIds.has(id)) problems.push(`${owner}: requires missing skill "${id}"`)
    for (const id of req.cheatSkill ?? []) if (!skillIds.has(id)) problems.push(`${owner}: requires missing cheat skill "${id}"`)
  }
  for (const e of content.events) checkRequires(`event "${e.id}"`, e.requires)
  for (const j of content.jobs) checkRequires(`job "${j.id}"`, j.requires)
  for (const e of content.endings) checkRequires(`ending "${e.id}"`, e.requires)

  for (const e of content.events) {
    if (e.chainOnly && !chained.has(e.id)) problems.push(`event "${e.id}" is chainOnly but no chainEvent references it`)
    if (!e.chainOnly) {
      const candidates = content.races.filter(
        (r) =>
          (!e.requires?.race || e.requires.race.includes(r.id)) &&
          (!e.requires?.raceFamily || e.requires.raceFamily.includes(r.family)),
      )
      const reachable = candidates.some((r) => r.lifespan === 0 || r.lifespan >= e.ageRange[0])
      if (!reachable) problems.push(`event "${e.id}": ageRange ${e.ageRange[0]}-${e.ageRange[1]} is unreachable by any eligible race`)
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
