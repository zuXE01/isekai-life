import { characterLevel } from './vocation'
import { clamp } from './effects'
import { rankIndex } from './guild'
import type { Content, Dungeon, Evolution, Life, Rank, StatKey } from './types'

/** Guilds turn feared folk away, so a monster's own form stands in for a guild rank underground. */
const FORM_RANK: Rank[] = ['F', 'D', 'B', 'S+']
const NTH = ['', 'first', 'second', 'third']

const isMonster = (life: Life, content: Content) => content.races.find((race) => race.id === life.raceId)?.family === 'monstrous'

/** The highest dungeon rank this life may enter, or undefined when only a guild could let them in. */
export function dungeonRank(life: Life, content: Content): Rank | undefined {
  const form = isMonster(life, content) ? FORM_RANK[life.evolution.stage] : undefined
  const guild = life.guild?.rank
  return form && guild ? (rankIndex(form) > rankIndex(guild) ? form : guild) : form ?? guild
}

export function dungeonRankReason(life: Life, dungeon: Dungeon, content: Content): string | undefined {
  const rank = dungeonRank(life, content)
  if (!rank) return 'Join a guild first'
  if (rankIndex(rank) >= rankIndex(dungeon.minRank)) return undefined
  const byRank = `Needs rank ${dungeon.minRank}`
  if (!isMonster(life, content)) return byRank
  const evolution = `your ${NTH[FORM_RANK.findIndex((form) => rankIndex(form) >= rankIndex(dungeon.minRank))]} evolution`
  return life.guild ? `${byRank} or ${evolution}` : `Needs ${evolution}`
}

const STAT_NAME: Record<StatKey, string> = {
  str: 'Strength',
  mag: 'Magic',
  cha: 'Charm',
  luk: 'Luck',
  kar: 'Karma',
}

export { characterLevel }

function formReason(life: Life, form: Evolution): string | undefined {
  if (characterLevel(life) < form.minLevel) return `Needs level ${form.minLevel}`
  for (const [stat, value] of Object.entries(form.minStats ?? {})) {
    if (life.stats[stat as StatKey] < value) return `Needs ${STAT_NAME[stat as StatKey]} ${value}`
  }
  for (const flag of form.requiresFlags ?? []) {
    if (life.flags[flag]) continue
    if (flag === 'soul_bonded') return 'Needs a soul bond'
    if (flag === 'eaten_mage') return 'Needs: you have eaten a mage'
    return `Needs: ${flag.replace(/_/g, ' ')}`
  }
  if (characterLevel(life) + form.raceLevels > 100) return 'No room in your level budget'
  return undefined
}

export function nextForms(life: Life, content: Content): { form: Evolution; reason?: string }[] {
  const stage = life.evolution.stage + 1
  return content.evolutions
    .filter((form) => form.raceId === life.raceId && form.stage === stage)
    .map((form) => ({ form, reason: formReason(life, form) }))
}

export function evolve(life: Life, formId: string, content: Content): { life: Life; logs: string[] } {
  const form = content.evolutions.find((item) => item.id === formId)
  if (!form || form.raceId !== life.raceId || form.stage !== life.evolution.stage + 1) {
    throw new Error(`evolve: unavailable form ${formId}`)
  }
  const reason = formReason(life, form)
  if (reason) throw new Error(`evolve: ${reason}`)
  const next = {
    ...life,
    raceLevels: life.raceLevels + form.raceLevels,
    stats: { ...life.stats },
    skills: [...life.skills],
    evolution: { stage: form.stage, form: form.id, guise: Boolean(form.guise) || life.evolution.guise },
    flags: { ...life.flags, evolved: true, soul_shaken: true },
  }
  for (const [stat, amount] of Object.entries(form.statMods)) {
    const key = stat as StatKey
    if (key === 'kar') next.stats.kar = clamp(next.stats.kar + amount!, -100, 100)
    else next.stats[key] = clamp(next.stats[key] + amount!, 0, 100)
  }
  const logs = [`You evolved into ${/^[AEIOU]/.test(form.name) ? 'an' : 'a'} ${form.name}.`]
  if (isMonster(life, content)) {
    const rank = FORM_RANK[form.stage]
    logs.push(rank === 'S+' ? 'Every dungeon is open to you now.' : `Dungeons up to rank ${rank} are open to you now.`)
  }
  if (!next.skills.some((skill) => skill.skillId === form.skill)) {
    const skill = content.skills.find((item) => item.id === form.skill)
    if (skill) {
      next.skills.push({ skillId: skill.id, tier: skill.tier })
      logs.push(`You gained ${skill.name}. ${skill.text}`)
    }
  }
  return { life: next, logs }
}

export function raceName(life: Life, content: Content): string {
  if (life.flags.demon_sovereign) return 'Demon Sovereign'
  const form = content.evolutions.find((item) => item.id === life.evolution.form)
  return form?.name ?? content.races.find((race) => race.id === life.raceId)?.name ?? life.raceId
}

export function evolutionChoiceReason(life: Life, formId: string, content: Content): string | undefined {
  const form = content.evolutions.find((item) => item.id === formId)
  if (!form) return 'Unknown form'
  if (form.stage <= life.evolution.stage) return 'You have grown past this'
  if (form.stage !== life.evolution.stage + 1) return `Needs evolution stage ${form.stage - 1}`
  return formReason(life, form)
}
