import { rankLabel } from '../../engine/guild'
import type { Content, Life } from '../../engine/types'

export default function GuildBadge({ life, content }: { life: Life; content: Content }) {
  if (!life.guild) return null
  const name = content.guilds.find((g) => g.id === life.guild!.guildId)?.name ?? life.guild.guildId
  return (
    <p className="guild-badge">
      {name} · rank {rankLabel(life.guild.rank)} · {life.guild.reputation} rep
    </p>
  )
}
