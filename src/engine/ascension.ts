import { rankIn } from './training'
import type { Content, Life } from './types'

function jobLevel(life: Life, id: string): number {
  return life.jobs.find((job) => job.jobId === id)?.level ?? -1
}

export function ascensionOfferEvents(life: Life, content: Content): string[] {
  const events: string[] = []
  if (!life.flags.apex_hero_offered && jobLevel(life, 'paladin') >= 10) events.push('power_apex_hero_paladin')
  if (!life.flags.apex_hero_offered && life.stats.kar >= 50 && jobLevel(life, 'spellblade') >= 10) {
    events.push('power_apex_hero_spellblade')
  }
  const hasMastery = content.schools.some((school) =>
    school.kind === 'magic' && rankIn(life, school.id) >= 5,
  )
  if (!life.flags.apex_sage_offered && jobLevel(life, 'mage') >= 15 && hasMastery) {
    events.push('power_apex_sage')
  }
  return events
}

export function eligibleAscensionEvents(life: Life, content: Content): string[] {
  const events: string[] = []
  if (
    !life.flags.ascended_hero && life.stats.kar >= 70 &&
    jobLevel(life, 'hero') >= 0 && life.flags.slew_calamity
  ) events.push('ascend_heros_calling')
  if (
    !life.flags.demon_sovereign && life.stats.kar <= -70 &&
    ['mossgrave_hollow', 'drowned_archive', 'cinderdeep'].every((id) => life.flags[`conquered_${id}`])
  ) events.push('ascend_crowning')
  if (
    !life.flags.saint && life.stats.kar >= 60 && life.age >= 40 &&
    content.schools.some((school) => school.id === 'radiance' && rankIn(life, school.id) >= 6)
  ) events.push('ascend_saint')
  return events
}
