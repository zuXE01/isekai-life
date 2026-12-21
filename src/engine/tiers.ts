import { ABILITY_TIERS, type SkillTier } from '../schemas/content'

export function tierNumber(tier: SkillTier) {
  return ABILITY_TIERS.indexOf(tier) + 1
}

export function tierLabel(tier: SkillTier) {
  return tierNumber(tier) + ' · ' + tier[0].toUpperCase() + tier.slice(1)
}

export function sovereignOrHigher(tier: SkillTier) {
  return tierNumber(tier) >= tierNumber('sovereign')
}
