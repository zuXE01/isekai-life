import { useState } from 'react'
import {stylePixels} from '../../engine/appearance'

const races=['human','elf','dwarf','wolfkin','catkin','slime','goblin']
export default function Portrait({race,sex,size=48,look,age=20}:{race:string,sex:'m'|'f',size?:48|96,look?:number[],age?:number}) {
  const [missing,setMissing]=useState('')
  const id=race+'_'+sex
  if(look && races.includes(race) && missing!==id){
    return <img className="kin-portrait" key={id+look.join('-')+(age>=60?'old':'young')} alt={race+' portrait'} width={size} height={size}
      src={import.meta.env.BASE_URL+'art/portraits/'+id+'.png'} onError={()=>setMissing(id)}
      onLoad={event=>{
        const image=event.currentTarget
        if(image.src.startsWith('data:'))return
        const canvas=document.createElement('canvas')
        canvas.width=canvas.height=image.naturalWidth
        const ctx=canvas.getContext('2d')
        if(!ctx)return
        ctx.drawImage(image,0,0)
        const pixels=ctx.getImageData(0,0,canvas.width,canvas.height)
        stylePixels(pixels.data,look,id,age)
        ctx.putImageData(pixels,0,0)
        image.src=canvas.toDataURL()
      }}/>
  }
  if(races.includes(race) && missing!==id) return <img className="kin-portrait" alt={race+' portrait'}
    src={import.meta.env.BASE_URL+'art/portraits/'+id+'.png'} width={size} height={size} onError={()=>setMissing(id)}/>
  return <span role="img" className="portrait" aria-label={race+' '+sex+' portrait placeholder'}>?</span>
}

