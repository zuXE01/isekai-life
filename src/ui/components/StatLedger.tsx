import type { Life } from '../../engine/types'

interface Row { label: string; value: number; min: number; max: number; text?: string }

// 16x16 pixel icons in public/art/icons/stats, named after the lower-case label
const iconSrc = (label: string) => `${import.meta.env.BASE_URL}art/icons/stats/${label.toLowerCase()}.png`

export default function StatLedger({ life }: { life: Life }) {
  const rows: Row[] = [
    { label: 'Strength', value: life.stats.str, min: 0, max: 100 },
    { label: 'Magic', value: life.stats.mag, min: 0, max: 100 },
    { label: 'Charm', value: life.stats.cha, min: 0, max: 100 },
    { label: 'Luck', value: life.stats.luk, min: 0, max: 100 },
    { label: 'Karma', value: life.stats.kar, min: -100, max: 100 },
    { label: 'Health', value: life.health, min: 0, max: 100 },
    { label: 'Happiness', value: life.happiness, min: 0, max: 100 },
    ...(life.magic.awakened ? [{ label: 'Mana', value: life.mana, min: 0, max: Math.max(1, life.manaMax), text: `${Math.round(life.mana)}/${life.manaMax}` }] : []),
  ]
  return (
    <div className="bars stat-ledger" role="group" aria-label="Stat ledger">
      {rows.map((r) => {
        const pct = ((r.value - r.min) / (r.max - r.min)) * 100
        return (
          <div className="bar" key={r.label}>
            <span className="bar-label">
              <img className="bar-icon" src={iconSrc(r.label)} alt="" width={16} height={16} />
              {r.label}
            </span>
            <div className="bar-track" role="progressbar" aria-label={r.label} aria-valuemin={r.min} aria-valuemax={r.max} aria-valuenow={r.value}>
              <div className="bar-fill" style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
            </div>
            <span className="bar-value">{r.text ?? Math.round(r.value)}</span>
          </div>
        )
      })}
    </div>
  )
}

