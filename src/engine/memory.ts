import type { Content, Life } from './types'

export interface NewMemory {
  id: string
  text: string
  tags: string[]
  weight: number
  inherited?: boolean
}

export function addMemory(life: Life, memory: NewMemory): Life {
  const entry = { ...memory, age: life.age }
  const memories = [...life.memories.filter((item) => item.id !== memory.id), entry]
  if (memories.length > 30) {
    const light = memories
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => item.weight === 1 && !item.inherited)
      .sort((a, b) => a.item.age - b.item.age)[0]
    const drop = light?.index ?? memories.reduce((oldest, item, index) =>
      item.weight < memories[oldest]!.weight ||
      (item.weight === memories[oldest]!.weight && item.age < memories[oldest]!.age) ? index : oldest, 0)
    memories.splice(drop, 1)
  }
  return { ...life, memories }
}

export function memoryText(life: Life, id: string): string {
  return life.memories.find((memory) => memory.id === id)?.text ?? ''
}

function stableIndex(value: string, length: number): number {
  let hash = 2166136261
  for (const char of value) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0
  return length ? hash % length : 0
}

function choose<T>(values: T[] | undefined, seed: string): T | undefined {
  return values?.[stableIndex(seed, values.length)]
}

function fill(template: string, life: Life, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_whole, key: string) => values[key] ?? life.name)
}

/** Generates the same short epitaph for the same completed life every time. */
export function epitaph(life: Life, content: Content): string {
  const ending = content.endings.find((item) => life.flags[`ending_${item.id}`] === true)
  const openerKey = life.evolution.form ?? life.class ?? life.raceId
  const opener = choose(content.epitaphs.openers[openerKey] ?? content.epitaphs.openers.fallback, `${life.id}:open`)
    ?? `${life.name} crossed into legend.`
  const closer = choose(content.epitaphs.closers[ending?.id ?? 'fallback'] ?? content.epitaphs.closers.fallback, `${life.id}:close`)
    ?? 'The last page turned.'
  const middle: string[] = []
  const memories = [...life.memories].sort((a, b) => b.weight - a.weight || a.age - b.age || a.id.localeCompare(b.id)).slice(0, 2)
  const memoryTemplate = choose(content.epitaphs.memory, `${life.id}:memory`)
  for (const memory of memories) {
    if (!memoryTemplate) break
    middle.push(fill(memoryTemplate, life, { memory: memory.text, name: life.name }))
  }
  const completed = life.arcs.find((arc) => arc.ended && arc.branch.outcome !== 'faded' && typeof arc.branch.outcome === 'string' &&
    (life.secret?.revealed || !content.arcs.find(a => a.id === arc.id)?.trigger.requires.secret))
  if (completed) {
    const arc = content.arcs.find((item) => item.id === completed.id)
    const arcTemplate = choose(content.epitaphs.arc, `${life.id}:${completed.id}`)
    if (arcTemplate) middle.push(fill(arcTemplate, life, { arc: arc?.title ?? completed.id }))
  }
  const openingLine = fill(opener, life, { name: life.name, ending: ending?.title ?? 'their ending' })
  const lines = [openingLine.includes(life.name) ? openingLine : `${life.name}. ${openingLine}`, ...middle.slice(0, 2), fill(closer, life, { name: life.name, ending: ending?.title ?? 'their ending' })]
  if (lines.length < 2) lines.push(...content.epitaphs.fallback.slice(0, 2 - lines.length))
  return lines.slice(0, 4).join(' ')
}
