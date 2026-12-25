import {useState} from 'react'
import {forecast,routineLabels,type Routine} from '../../engine/ap'
import {AP_COST} from '../../engine/actions'
import type {Life} from '../../engine/types'
import {Sheet} from '../kit'

const cost=(key:Routine)=>key==='train_class'?AP_COST.train_class!:1
export default function RoutineSheet({life,years=1,busy,close,save}:{life:Life,years?:number,busy?:boolean,close:()=>void,save:(entries:Routine[])=>void}){
  const [entries,set]=useState<Routine[]>(life.routine??[])
  const planned=entries.reduce((n,k)=>n+cost(k),0)
  const b=forecast(life,years,planned)
  return <Sheet title="Annual routine" close={close}>
    <h3>Age {life.age+years} · {b.total} AP if you age now</h3>
    <p>{b.base} base + {b.bonus} bonus + {b.carry} carried · 15 maximum</p>
    <details><summary>How AP works</summary>
      <p>Base AP at ages 0, 5, 13, 18 and 60 is 3, 5, 7, 10 and 8. Carry up to 3 unused AP.</p>
      <p>Gain 1 each for stamina (90 health and 60 Strength), Iron Body or Second Wind, and 20 goddess favour. Ascension grants 2.</p>
    </details>
    <p>School XP and job salary are free. These extras run in order every year, including each year of a decade. Unavailable or unaffordable actions are skipped.</p>
    <h3>{planned} AP planned · {Math.max(0,b.total-planned)} left if all fit</h3>
    {entries.map((k,i)=><button key={i} className="choice" onClick={()=>set(entries.filter((_,j)=>j!==i))}>
      {i+1}. {routineLabels[k]} · {cost(k)} AP · Remove</button>)}
    <div className="routine-grid">
      <button className="big-button secondary" onClick={()=>set([])}>Clear</button>
      <button className="big-button" disabled={busy} onClick={()=>save(entries)}>Save routine</button>
    </div>
    <h3>Add activities</h3>
    <div className="routine-grid">{(Object.keys(routineLabels) as Routine[]).map(k=>
      <button key={k} className="choice" disabled={planned+cost(k)>15} onClick={()=>set([...entries,k])}>
        + {routineLabels[k]} · {cost(k)} AP</button>)}</div>
  </Sheet>
}
