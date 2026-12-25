import type { Rng } from './rng'
import type { Content, Life, Rank } from './types'

export const RANKS: readonly Rank[] = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'S+']
/** Reputation needed to request promotion from rank index r (F→E … S→S+). */
export const REP_TO_PROMOTE: readonly number[] = [100, 250, 500, 900, 1500, 2500, 4000]

export function rankIndex(rank: Rank): number {
  return RANKS.indexOf(rank)
}

export function rankLabel(rank: Rank): string {
  return rank === 'S+' ? 'S+ Legend' : rank
}

export function nextRank(rank: Rank): Rank {
  return RANKS[Math.min(RANKS.length - 1, rankIndex(rank) + 1)]
}

export function promotionDc(rank: Rank): number {
  return 15 + 7 * rankIndex(rank)
}

export function canRequestPromotion(guild: NonNullable<Life['guild']>): boolean {
  const r = rankIndex(guild.rank)
  return r < RANKS.length - 1 && guild.reputation >= REP_TO_PROMOTE[r]
}

export function questNumbers(questRank: Rank, playerRank: Rank) {
  const q = rankIndex(questRank)
  return {
    dc: 10 + 10 * q + (q > rankIndex(playerRank) ? 10 : 0),
    gold: 20 * (q + 1) ** 2,
    rep: 10 * (q + 1) + 35 * Math.max(0, q - 2),
    xp: 20 + 10 * q,
    risk: 10 + 5 * q,
  }
}

/** Two quests at the member's rank and one above (capped at S+); [] for non-members. */
export function rollQuestBoard(life: Life, content: Content, rng: Rng): Life['questBoard'] {
  if (!life.guild) return []
  const guildId = life.guild.guildId
  let pool = content.quests.filter((q) => q.guilds.includes(guildId))
  if (pool.length === 0) return []
  const ranks = [life.guild.rank, life.guild.rank, nextRank(life.guild.rank)]
  const board: Life['questBoard'] = []
  for (const rank of ranks) {
    if (pool.length === 0) pool = content.quests.filter((q) => q.guilds.includes(guildId))
    const pick = pool[rng.int(0, pool.length - 1)]
    pool = pool.filter((q) => q.id !== pick.id)
    board.push({ templateId: pick.id, rank })
  }
  return board
}
