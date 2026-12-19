import type { Life } from '../../engine/types'

interface Row { label: string; value: number; min: number; max: number }

export default function StatBars({ life }: { life: Life }) {
  const rows: Row[] = [
    { label: 'Strength', value: life.stats.str, min: 0, max: 100 },
    { label: 'Magic', value: life.stats.mag, min: 0, max: 100 },
    { label: 'Charm', value: life.stats.cha, min: 0, max: 100 },
    { label: 'Luck', value: life.stats.luk, min: 0, max: 100 },
    { label: 'Karma', value: life.stats.kar, min: -100, max: 100 },
    { label: 'Health', value: life.health, min: 0, max: 100 },
    { label: 'Happiness', value: life.happiness, min: 0, max: 100 },
  ]
  return (
    <div className="bars">
      {rows.map((r) => {
        const pct = ((r.value - r.min) / (r.max - r.min)) * 100
        return (
          <div className="bar" key={r.label}>
            <span>{r.label}</span>
            <div className="bar-track" role="progressbar" aria-label={r.label} aria-valuemin={r.min} aria-valuemax={r.max} aria-valuenow={r.value}>
              <div className="bar-fill" style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
            </div>
            <span className="bar-value">{Math.round(r.value)}</span>
          </div>
        )
      })}
    </div>
  )
}
