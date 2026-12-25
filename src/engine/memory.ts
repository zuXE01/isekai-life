import { rankIndex, rankLabel } from './guild'
import type { Content, Ending, Life } from './types'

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

const isSentence = (text: string) => /[.!?]$/.test(text)

/** The chronicle line for a new memory. Memories are either short phrases or whole sentences. */
export function memoryLog(text: string): string {
  return isSentence(text) ? `You will remember this. “${text}”` : `You will remember ${text}.`
}

/** Retell a memory about the dead character: quote "I", turn "you" into "they", and frame short phrases. */
function retell(text: string, template: string, life: Life): string {
  if (!isSentence(text)) return fill(template, life, { memory: text })
  if (/\b(?:I|me|my|we|our)\b/i.test(text)) return `In their own words, “${text}”`
  return text.replace(/\bYour\b/g, 'Their').replace(/\byour\b/g, 'their').replace(/\bYou\b/g, 'They').replace(/\byou\b/g, 'they')
}

function list(names: string[]): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

/** The biggest guild or dungeon achievement, read from the finished life so older saves have it too. */
function greatestFeat(life: Life, content: Content): string | undefined {
  const conquered = content.dungeons.filter((dungeon) => life.flags[`conquered_${dungeon.id}`])
  const guild = life.guild && content.guilds.find((entry) => entry.id === life.guild!.guildId)
  const rank = life.guild ? rankIndex(life.guild.rank) : -1
  const guildLine = guild && `They rose to rank ${rankLabel(life.guild!.rank)} in ${guild.name}.`
  if (rank >= rankIndex('S')) return guildLine
  if (conquered.length) return `They conquered ${list(conquered.map((dungeon) => dungeon.name))}.`
  return rank >= rankIndex('B') ? guildLine : undefined
}

function family(life: Life): string | undefined {
  const spouses = life.people.filter((person) => person.role === 'spouse').map((person) => person.name)
  const children = life.people.filter((person) => person.role === 'child').map((person) => person.name)
  const parts = [
    ...(spouses.length ? [`married ${list(spouses)}`] : []),
    ...(children.length ? [`raised ${children.length > 3 ? `${children.length} children` : list(children)}`] : []),
  ]
  return parts.length ? `They ${parts.join(' and ')}.` : undefined
}

/** Generates the same short epitaph for the same completed life every time. */
export function epitaph(life: Life, content: Content, ending?: Ending): string {
  const { openers, closers, memory: templates } = content.epitaphs
  // A form earned by evolving says the most. Otherwise use where the character started, not where they ended.
  const form = life.evolution.form ? openers[life.evolution.form] : undefined
  const background = [...(life.origin.class ? openers[life.origin.class] ?? [] : []), ...(openers[life.raceId] ?? [])]
  const opener = choose(form ?? (background.length ? background : openers.fallback), `${life.id}:open`)
    ?? `${life.name} crossed into legend.`
  const closer = choose(closers[ending?.id ?? ''] ?? closers[life.deathCause ?? ''] ?? closers.fallback, `${life.id}:close`)
    ?? 'The last page turned.'

  const offset = stableIndex(`${life.id}:memory`, templates.length)
  const memories = life.memories
    .filter((memory) => memory.weight >= 2 && !memory.inherited)
    .sort((a, b) => b.weight - a.weight || a.age - b.age || a.id.localeCompare(b.id))
    .filter((memory, index, all) => all.findIndex((other) => other.text === memory.text) === index)
    .slice(0, 2)
    .map((memory, index) => retell(memory.text, templates[(offset + index) % templates.length]!, life))
  const middle = [greatestFeat(life, content), family(life), ...memories].filter((line) => line !== undefined).slice(0, 3)
  if (middle.length === 0) {
    const completed = life.arcs.find((arc) => arc.ended && arc.branch.outcome !== 'faded' && typeof arc.branch.outcome === 'string' &&
      (life.secret?.revealed || !content.arcs.find(a => a.id === arc.id)?.trigger.requires.secret))
    const arcTemplate = completed && choose(content.epitaphs.arc, `${life.id}:${completed.id}`)
    if (completed && arcTemplate) {
      middle.push(fill(arcTemplate, life, { arc: content.arcs.find((item) => item.id === completed.id)?.title ?? completed.id }))
    }
  }
  const values = {
    name: life.name, ending: ending?.title ?? 'their ending',
    kingdom: content.kingdoms.find((entry) => entry.id === life.origin.kingdom)?.name ?? 'a far country',
  }
  const openingLine = fill(opener, life, values)
  return [
    openingLine.includes(life.name) ? openingLine : `${life.name}. ${openingLine}`,
    ...middle,
    fill(closer, life, values),
  ].join(' ')
}
