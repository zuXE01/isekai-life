import type { Content, Life } from './types'
import type { Rng } from './rng'

export function rollSecret(life: Life, content: Content, rng: Rng): Life {
  if (life.secret) return life
  const race = content.races.find((entry) => entry.id === life.raceId)
  const chance = race?.family === 'monstrous' ? 0.03 : 0.06
  if (!rng.chance(chance) || content.secrets.length === 0) return life
  const secret = content.secrets[rng.int(0, content.secrets.length - 1)]
  return secret ? { ...life, secret: { id: secret.id, revealed: false } } : life
}

export function revealedSecretName(life: Life, content: Content): string | undefined {
  if (!life.secret?.revealed) return undefined
  return content.secrets.find((secret) => secret.id === life.secret?.id)?.name
}
