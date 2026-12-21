import { useId, useRef, useEffect, type ComponentProps, type ReactNode } from 'react'

type Children = { children: ReactNode }
export function Plate({className='', ...props}: ComponentProps<'button'>) {
  return <button type="button" {...props} className={'plate ' + className}/>
}
export function TabRow({labels,active,pick}: {labels:string[],active:number,pick:(i:number)=>void}) {
  return <div role="tablist" className="tab-row">{labels.map((label,i)=>
    <button key={label} role="tab" type="button" aria-selected={active===i} tabIndex={active===i?0:-1}
      onClick={()=>pick(i)} onKeyDown={e=>{
        const n=labels.length
        const next=({ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1} as Record<string,number>)[e.key]
        if(next===undefined) return
        e.preventDefault()
        e.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus()
        pick(next)
      }}>{label}</button>)}</div>
}
export function Sheet({title,children,close}: Children & {title:string,close:()=>void}) {
  const id=useId()
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const dialog=ref.current!
    if(dialog.showModal) dialog.showModal()
    else dialog.setAttribute('open','')
    return ()=>dialog.close?.()
  },[])
  return <dialog className="sheet" ref={ref} aria-labelledby={id} onCancel={close}>
    <header className="sheet-head"><h2 id={id}>{title}</h2><button className="sheet-close" onClick={close}>Close</button></header>
    {children}
  </dialog>
}
export function Card({children}: Children) { return <article className="story-card">{children}</article> }
export function Seal({children}: Children) { return <span className="seal">{children}</span> }
export function Ledger({caption,rows}: {caption:string,rows:[string,ReactNode][]}) {
  return <table className="ledger"><caption>{caption}</caption><tbody>{rows.map(([k,v])=>
    <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody></table>
}
export function Pips({value,max=3}: {value:number,max?:number}) {
  return <span role="img" aria-label={`Action points: ${value} of ${max}`}>
    {Array.from({length:max},(_,i)=>i<value?'◆':'◇').join(' ')}</span>
}
export function FieldFill({label,value,max=100}: {label:string,value:number,max?:number}) {
  return <meter className="field-fill" aria-label={label} min={0} max={max} value={value}>{value}/{max}</meter>
}
