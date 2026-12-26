import {startFloor} from '../../engine/stair'
import {STAIR} from '../../content/stair'
import {diveWarning} from '../../engine/risk'
import {floorDanger,threatRank} from '../../engine/combat'
import {worldDangerMod} from '../../engine/world'
import type {GameState} from '../../engine/types'
import {useState} from 'react'
import {rich,Monster} from './Rich'
import CastArt from './CastArt'
import {encounter} from '../../content/bestiary'
import type { Content, Life } from '../../engine/types'
import type { Action, ActionOption } from '../../engine/actions'
import DungeonLandscape from './DungeonLandscape'
import ActionSheet, { type ActionGroup } from './ActionSheet'

const GROUPS: ActionGroup[] = [
  { title: 'Guild', types: ['join_guild', 'rank_trial'], icon: 'guild' },
  { title: 'Quest board', types: ['quest'], icon: 'guild' },
  { title: 'Duels', types: ['duel'] },
  { title: 'World bosses', types: ['hunt'] },
  { title: 'Dungeons', types: ['dive'], icon: 'dungeon', art: 'world/dungeon.webp' },
  { title: 'The Void', types: ['visit_void'] },
]

interface Props {
  content: Content
  world?:GameState['world']
  life: Life
  options: ActionOption[]
  power: number
  results: string[]
  onAct: (action: Action) => void
  onClose: () => void
  busy?: boolean
}

export default function AdventureSheet({ content, world, life, options, power, results, onAct, onClose, busy }: Props) {
  const [fought, setFought] = useState<string>()
  return (
    <ActionSheet
      id="adventure-title"
      title="Adventure"
      icon="dungeon"
      groups={GROUPS}
      options={options}
      onAct={(action) => {
        setFought(action.type === 'duel' ? action.duelist : action.type === 'hunt' ? action.target : undefined)
        onAct(action)
      }}
      onClose={onClose}
      busy={busy}
      renderLabel={({action,label})=>{
        const dungeon=action.type==='dive'?content.dungeons.find(d=>d.id===action.dungeon):undefined
        const floor=action.type==='dive'&&action.top?1:dungeon?startFloor(life,world,dungeon.id)+1:1
        const foe=dungeon?encounter(content.regions,dungeon,floor,life.age,life):undefined
        const danger=dungeon?floorDanger(dungeon,floor,world?worldDangerMod(life,world,content,dungeon.kingdom):1)+(foe?.danger??0):0
        const warning=dungeon?.id===STAIR?diveWarning(life,content,dungeon,floor):undefined
        const name=action.type==='hunt'?label.split(' · ')[0]:action.type==='duel'?content.duelists.find(d=>d.id===action.duelist)?.name:foe?.name
        const art=action.type==='hunt'?action.target:action.type==='duel'?action.duelist:foe?.id
        return <>{dungeon&&<DungeonLandscape id={dungeon.id}/>}{name&&<Monster name={name} art={art} kingdom={foe?.kingdom??dungeon?.kingdom??life.kingdom}/>}{rich(label)}{dungeon && floor<=dungeon.floors && <small> · {rich('Threat '+threatRank(danger))}</small>}{foe&&<small> · {foe.name}</small>}{warning && <small className="reason"> · {warning}</small>}</>
      }}
      header={
        <>
          <p className="sheet-note">Power {power}</p>
          <details className="sheet-group">
            <summary>Bestiary</summary>
            <p>Dungeon creatures change each year. Mythical encounters are tougher and pay extra gold. Hunt world bosses in their home kingdom once per life. A failed hunt can be fatal.</p>
            {content.regions.map(area => (
              <details key={area.kingdom} className="sheet-group">
                <summary>{content.kingdoms.find(k => k.id === area.kingdom)?.name}
                  {area.kingdom === life.kingdom && ' · Here'}</summary>
                <h3>Regular</h3>
                <p>{area.common.map(c => c.name).join(' · ')}</p>
                <h3>Mythical</h3>
                <p>{area.mythical.map(c => c.name).join(' · ')}</p>
                <h3>World bosses</h3>
                {area.giants.map(b => <p key={b.id}>{b.name} · Power {b.power}{life.flags['slain_' + b.id] && ' · Slain'}</p>)}
                {content.dungeons.filter(d => d.kingdom === area.kingdom).map(d => (
                  <details key={d.id}>
                    <summary>{d.name} · Rank {d.minRank}</summary>
                    <p>{d.text}</p>
                    {Object.entries(d.bosses).map(([floor, name]) => <p key={floor}>Floor {floor} · {name}</p>)}
                  </details>
                ))}
              </details>
            ))}
          </details>
          {results.length > 0 && fought && <CastArt id={fought} />}
          {results.length > 0 && (
            <p className="result" role="status" aria-live="polite">
              {rich(results.join(' '))}
            </p>
          )}
        </>
      }
    />
  )
}
