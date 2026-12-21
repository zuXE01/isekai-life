import { clamp } from './effects'
import type { Life } from './types'

export function changeFavour(life: Life, amount: number): Life {
  return { ...life, goddess: { ...life.goddess, favour: clamp(life.goddess.favour + amount, -50, 50) } }
}

export function canBargain(life: Life): boolean {
  return !life.goddess.boonUsed && Math.abs(life.goddess.favour) >= 10
}

export function bargainPriceOptions(life: Life): { id: string; label: string; enabled: boolean; reason?: string }[] {
  const livingPeople = life.people.some((person) => person.alive)
  return [
    { id: 'shortened', label: 'Give ten years of your life', enabled: true },
    {
      id: 'memory', label: 'Give up a memory', enabled: life.memories.length > 0,
      ...(!life.memories.length ? { reason: 'You have no memories to surrender' } : {}),
    },
    {
      id: 'person', label: 'Harm someone who trusts you', enabled: livingPeople,
      ...(!livingPeople ? { reason: 'There is no one to pay the price' } : {}),
    },
  ]
}
