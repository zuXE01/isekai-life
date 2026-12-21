import type { Arms } from './arms'
import { tinctures } from '../kit/tincture'
import masks from './masks.json'

const symbols:Record<string,number[]> = masks
const missing = [0,504,1020,780,768,384,192,96,0,96,96,0]
function inside(x:number,y:number){
  return y>=1 && y<35 && Math.abs(x-15.5)<15-Math.round(Math.pow(Math.max(0,y-17)/18,2)*15)
}
export function blazon(a:Arms){
  const field=a.field[0].toUpperCase()+a.field.slice(1)
  return [a.spouseField ? field+' and '+a.spouseField+' per pale':field,
    ...a.charges.map(c=>'a '+c.id.replaceAll('_',' ')+' '+c.tincture),
    a.bordure && 'a bordure '+a.bordure,a.ordinary && 'a chief or',
    a.crown && 'a crown',a.label && 'generation '+a.label].filter(Boolean).join(', ')
}
export function ShieldView({arms:a,scale=6}:{arms:Arms,scale?:2|4|6}){
  // Merge adjacent pixels of the same colour so a roll of 40 arms stays small.
  const runs:{x:number,y:number,width:number,fill:string}[]=[]
  for(let y=1;y<35;y++) for(let x=1;x<31;x++){
    if(!inside(x,y)) continue
    const rim=!inside(x-1,y)||!inside(x+1,y)||!inside(x,y-1)||!inside(x,y+1)
    const field=x>=16 && a.spouseField ? a.spouseField:a.field
    const ink=rim ? a.bordure ?? 'argent' : a.ordinary && y<5 ? 'or':field
    const prev=runs.at(-1)
    if(prev && prev.y===y && prev.fill===tinctures[ink] && prev.x+prev.width===x) prev.width++
    else runs.push({x,y,width:1,fill:tinctures[ink]})
  }
  const count=a.charges.length
  const size=count===1?12:count<=4?9:7
  return <svg role="img" aria-label={blazon(a)} viewBox="0 0 32 36" width={32*scale} height={36*scale} shapeRendering="crispEdges">
    {runs.map(r=><rect key={r.y*32+r.x} {...r} height={1}/>)}
    {a.crown && <path fill={tinctures.or} stroke={tinctures.sable} strokeWidth={0.5} d="M10 0l3 3 3-3 3 3 3-3v5H10Z"/>}
    {a.label && <path fill={tinctures.argent} d="M10 6h12v2h-2V7h-3v1h-2V7h-3v1h-2Z"/>}
    {a.charges.map(({id,tincture,place})=>{
      const mask=Object.hasOwn(symbols,id)?symbols[id]:missing
      const row=Math.floor(place/2)
      const x=place===count-1 && count%2 ? 16-Math.ceil(size/2) : (place%2?17:15-size)
      const y=count<=2?9:8+row*size
      const dots=[]
      for(let j=0;j<size;j++) for(let i=0;i<size;i++){
        if(mask[Math.floor(j*12/size)] & (1<<Math.floor(i*12/size)))
          dots.push(<rect key={j*size+i} x={x+i} y={y+j} width={1} height={1}/>)
      }
      return <g className="charge" key={place+id} fill={tinctures[tincture]} data-missing={mask===missing?id:undefined}>{dots}</g>
    })}
  </svg>
}
export default ShieldView
