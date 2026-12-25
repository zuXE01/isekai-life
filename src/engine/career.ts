import type { Content, Life } from './types'

// Existing saves keep their original focus and partial XP until a role changes.
export function roles(life: Life, content: Content) {
  if (life.career) return life.career
  const job = content.jobs.find(j => j.id === life.focusJob)
  return {
    version: 1 as const,
    combat: job?.kind === 'combat' ? job.id : undefined,
    profession: job?.kind === 'life' ? job.id : undefined,
    bank: {} as Record<string, number>,
  }
}

export function focusRole(life: Life, content: Content, id: string): Life {
  const role = content.jobs.find(j => j.id === id)
  if (!role || !life.jobs.some(j => j.jobId === id)) return life
  const old = roles(life, content)
  const bank = {...old.bank}
  const xp = life.focusJob === id ? life.xp : bank[id] ?? 0
  if (life.focusJob) bank[life.focusJob] = life.xp
  delete bank[id]
  const key = role.kind === 'combat' ? 'combat' : 'profession'
  return {...life, focusJob:id, xp, career:{...old, [key]:id, bank}}
}

export function roleNames(life: Life, content: Content) {
  const active = roles(life,content)
  const name = (id?:string) => content.jobs.find(j => j.id === id)?.name
  return { combat:name(active.combat) ?? 'Undeclared', profession:name(active.profession) ?? 'None' }
}
