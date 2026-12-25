import {rich} from './Rich'
import {AP_COST} from '../../engine/actions'
import WorldMap from './WorldMap'
import type { Action, ActionOption } from '../../engine/actions'
import { kingdomOf, standingOf } from '../../engine/world'
import type { Content, Life } from '../../engine/types'
import ActionSheet from './ActionSheet'

const GROUPS = [
  { title: 'Travel', types: ['travel'] as Action['type'][] },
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
          {rich(label)}
        </>
      ) : rich(label)}
      header={
        <>
          <p className="sheet-note" data-testid="world-location">
            {kingdom?.name ?? life.kingdom} · standing {standingOf(life)} · {rich(life.gold+' gold')}
          </p>
          <WorldMap kingdoms={content.kingdoms} current={life.kingdom} options={options} onAct={onAct} busy={busy}/>
          <nav className="power-tabs" aria-label="World sections">{['Business','Property','Travel'].map(t=>
            <button key={t} onClick={e=>{
              const target=e.currentTarget.closest('.sheet')?.querySelector<HTMLElement>('[data-section="'+t+'"]')
              if(target instanceof HTMLDetailsElement)target.open=true
              target?.scrollIntoView({block:'start'})
            }}>{t}</button>)}</nav>
          {results.length>0&&<p role="status" className="result">{rich(results.join(' '))}</p>}
          {(['Business','Property'] as const).map(kind=><details data-section={kind} className="estates" key={kind} open>
            <summary>{kind}</summary>
            {(kind==='Business'?content.businesses:content.properties).map(item=>{
              const ids='job' in item?life.businesses.filter(b=>b.businessId===item.id).map(b=>b.uid):life.properties.filter(p=>p.propertyId===item.id).map(p=>p.uid)
              const buttons=options.filter(({action:a})=>a.type==='buy_property'?a.property===item.id:
                a.type==='start_business'?a.business===item.id:
                'uid' in a && ['manage','upgrade','sell_business','sell_property','move_in'].includes(a.type)&&ids.includes(a.uid))
              return <article key={item.id}>
                <img className="card-landscape" alt="" width={240} height={80} loading="lazy" src={import.meta.env.BASE_URL+'art/destiny/'+item.id+'.png'}/>
                <h3>{item.name}{ids.length?' · Owned ×'+ids.length:''}</h3>
                <p>{item.text}</p>
                <small>{rich('job' in item?'Base income '+item.baseIncome+' gold/year':'Rent '+item.rent+' gold · Upkeep '+item.upkeep+' gold/year')}</small>
                {buttons.map(o=><button key={JSON.stringify(o.action)} className="choice" disabled={busy||!o.enabled} onClick={()=>onAct(o.action)}>
                  {rich(o.label)}<small aria-hidden="true"> · {AP_COST[o.action.type]===0?'0 AP':'1 AP'}</small>
                  {o.reason&&<span className="reason"> — {o.reason}</span>}
                </button>)}
              </article>
            })}
          </details>)}
          {holdings.length > 0 && (
            <ul className="roster" aria-label="Holdings">
              {holdings.map((holding,i) => <li key={i}>
                <span aria-hidden="true">{i<life.properties.length?'♜ ':'◆ '.repeat(life.businesses[i-life.properties.length]?.level ?? 1)}</span>{holding}
              </li>)}
            </ul>
          )}

        </>
      }
    />
  )
}
