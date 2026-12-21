import type { CSSProperties } from 'react'

export default function LifeLine({age,lifespan}:{age:number,lifespan:number}) {
  const now = lifespan ? Math.min(100,100*age/lifespan) : 0
  return <div className="life-line" aria-label="Life line" role="group">
    Birth
    {lifespan ? <div role="progressbar" aria-label="Expected lifespan" aria-valuemin={0}
      aria-valuenow={Math.min(age,lifespan)} aria-valuemax={lifespan}
      style={{'--now':now+'%'} as CSSProperties}/> : <div className="open-ended"/>}
    <span>{lifespan ? lifespan+' yrs':'Ageless'}</span>
  </div>
}
