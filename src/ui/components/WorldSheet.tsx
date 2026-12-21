import WorldMap from './WorldMap'
import type { Action, ActionOption } from '../../engine/actions'
import { kingdomOf, standingOf } from '../../engine/world'
import type { Content, Life } from '../../engine/types'
import ActionSheet from './ActionSheet'

const GROUPS = [
  { title: 'Travel', types: ['travel'] as Action['type'][] },
  { title: 'Home', types: ['move_in'] as Action['type'][] },
  { title: 'Property', types: ['buy_property', 'upgrade', 'sell_property'] as Action['type'][] },
  { title: 'Business', types: ['start_business', 'manage', 'sell_business'] as Action['type'][] },
]

interface Props {
  life: Life
  content: Content
  options: ActionOption[]
  results: string[]
  onAct: (action: Action) => void
  onClose: () => void
  busy?: boolean
}

export default function WorldSheet({ life, content, options, results, onAct, onClose, busy }: Props) {
  const kingdom = kingdomOf(life, content)
  const holdings = [
    ...life.properties.flatMap((owned) => {
      const property = content.properties.find((entry) => entry.id === owned.propertyId)
      return property
        ? [`${property.name} (${life.home === owned.uid ? 'home, ' : ''}level ${owned.level})`]
        : []
    }),
    ...life.businesses.flatMap((owned) => {
      const business = content.businesses.find((entry) => entry.id === owned.businessId)
      return business ? [`${business.name}, level ${owned.level}`] : []
    }),
  ]
  return (
    <ActionSheet
      id="world-title"
      title="World"
      groups={GROUPS}
      options={options}
      onAct={onAct}
      onClose={onClose}
      busy={busy}
      renderLabel={({ action, label }) => action.type === 'travel' ? (
        <>
          <img className="card-landscape travel-landscape"
            src={`${import.meta.env.BASE_URL}art/world/travel/${action.kingdom}.png`}
            width={240} height={80} alt="" />
          {label}
        </>
      ) : label}
      header={
        <>
          <p className="sheet-note" data-testid="world-location">
            {kingdom?.name ?? life.kingdom} · standing {standingOf(life)}
          </p>
          <WorldMap kingdoms={content.kingdoms} current={life.kingdom} options={options} onAct={onAct} busy={busy}/>
          {holdings.length > 0 && (
            <ul className="roster" aria-label="Holdings">
              {holdings.map((holding,i) => <li key={i}>
                <span aria-hidden="true">{i<life.properties.length?'♜ ':'◆ '.repeat(life.businesses[i-life.properties.length]?.level ?? 1)}</span>{holding}
              </li>)}
            </ul>
          )}
          {results.length > 0 && <p className="result" role="status" aria-live="polite">{results.join(' ')}</p>}
        </>
      }
    />
  )
}
