import type { Content, GameState } from '../../engine/types'
import { loreOf } from '../../engine/lore'
import { rich } from './Rich'

export default function Lore({ game, content }: { game: GameState; content: Content }) {
  const sections = loreOf(game, content)
  const all = sections.flatMap((section) => section.entries)
  return <>
    <p>{all.filter((entry) => entry.known).length} of {all.length} discovered. Later lives in this world keep what you learn.</p>
    {sections.map(({ id, title, hint, entries }) => {
      const known = entries.filter((entry) => entry.known)
      const named = entries.filter((entry) => !entry.known && entry.name)
      const secret = entries.length - known.length - named.length
      return <details key={id} className="sheet-group" open={id === 'kingdoms'}>
        <summary>{title} · {known.length}/{entries.length}</summary>
        {known.map((entry) => <article key={entry.id} className="lore-entry">
          <strong>{entry.name}</strong>{entry.note && <small> · {entry.note}</small>}
          {entry.text.map((line, index) => <p key={index}>{rich(line)}</p>)}
        </article>)}
        {known.length < entries.length && <p className="sheet-note">
          {named.length > 0 && <>Not yet known: {named.map((entry) => entry.name).join(', ')}. </>}
          {secret > 0 && <>{secret} still to find. </>}{hint}
        </p>}
      </details>
    })}
  </>
}
