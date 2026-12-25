import { characterLevel } from './vocation'
import { clamp } from './effects'
import type { Content, Evolution, Life, StatKey } from './types'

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
