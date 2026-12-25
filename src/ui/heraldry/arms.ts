import type { Life, Bloodline, Content } from '../../engine/types'
import { rankIndex } from '../../engine/guild'
import { sovereignOrHigher } from '../../engine/tiers'
import { jobCharges } from './charges'
import type { Crest } from '../../schemas/heraldry'

export type Arms = Crest
export type Charge = Arms['charges'][number]

export function raceField(id:string,content:Content){
  return ({
    kin:'azure', beastblood:'vert', monstrous:'purpure',
  } as const)[content.races.find(r=>r.id===id)?.family ?? 'kin']
}

export function armsFor(life:Life, bloodline:Bloodline, content:Content): Arms {
  const field = (id:string)=>raceField(id,content)
  const spouse = life.people.find(p=>p.alive && p.role==='spouse')
  const rank = rankIndex(life.guild?.rank ?? 'F')
  const exalted = !!(life.flags.ascended_hero || life.flags.saint || life.flags.demon_sovereign ||
    life.skills.some(s=>sovereignOrHigher(s.tier)))
  const ids:string[] = []
  const job = life.vocation?.line[0] ?? life.jobs[0]?.jobId
  if(job) ids.push(jobCharges[job] ?? job)
  if(life.class==='merchant') ids.push('coin')
  if(life.class==='noble') ids.push('helm')
  for(const kind of ['magic','martial']){
    const best = content.schools.filter(s=>s.kind===kind)
      .sort((a,b)=>(life.mastery[b.id]?.rank ?? 0)-(life.mastery[a.id]?.rank ?? 0))[0]
    if(best && (life.mastery[best.id]?.rank ?? 0)>=3) ids.push(best.id)
  }
  if(life.home) ids.push('tower')
  if(life.inventory.some(i=>i.soulName)) ids.push('sword')
  if(exalted) ids.push('star')
  // Older saves have no acquisition dates. Use stable milestone order for ties.
  const recent = ids.filter((id,i)=>ids.lastIndexOf(id)===i).slice(-6)
  return {
    field:field(life.raceId), division:spouse?'per_pale':'plain',
    spouseField:spouse && field(spouse.raceId),
    charges:recent.map((id,place)=>({id,place,tincture:'argent'})),
    bordure:rank>=rankIndex('C')?'or':undefined,
    ordinary:rank>=rankIndex('A')?'chief':undefined,
    crown:exalted || life.class==='royal',
    label:bloodline.generation>1?bloodline.generation:undefined,
  }
}
