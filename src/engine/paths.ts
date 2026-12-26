import { addItem, itemOf } from './gear'
import type { Choice, Content, GameEvent, GameState, Life, Path } from './types'

export function nextStep(life: Life): number {
  return life.path ? life.path.step - 1 : 9
}

/** One pathway per life: taking one closes the rest. Older saves may know several until their first drink. */
export function pathOpen(life: Life, pathId: string): boolean {
  if (life.path) return life.path.pathId === pathId
  if (life.flags[`path_known_${pathId}`]) return true
  return !Object.keys(life.flags).some((flag) => flag.startsWith('path_known_') && life.flags[flag])
}

/** An essence sets the path itself, and older saves drank it before the discovery flag was set. */
export function pathKnown(life: Life, pathId: string): boolean {
  return !!life.flags[`path_known_${pathId}`] || life.path?.pathId === pathId
}

/** The pathway a story card offers: one of its choices marks that pathway as found. */
export function pathOffered(event: GameEvent): string | undefined {
  for (const choice of event.choices) {
    for (const result of [...(choice.outcomes ?? []), choice.success, choice.failure]) {
      const flag = Object.keys(result?.effects.flag ?? {}).find((key) => key.startsWith('path_known_'))
      if (flag) return flag.slice('path_known_'.length)
    }
  }
  return undefined
}

export function pathStatus(life: Life, pathId: string): string {
  if (life.path?.pathId === pathId) return `Step ${life.path.step}`
  if (!pathOpen(life, pathId)) return 'Closed'
  return pathKnown(life, pathId) ? 'Known' : 'Undiscovered'
}

/** The elixir for the next step, if it is already in the bags. */
export function nextElixir(life: Life, pathId: string) {
  return life.inventory.find((owned) => owned.itemId === 'elixir' &&
    owned.arcane?.pathId === pathId && owned.arcane.step === nextStep(life))
}

/** A parent's essence carries an heir this far at most. The rest of the climb is their own. */
const ESSENCE_STEP = 6

/** What the next drink costs: a rushed step frays the mind, and Steps 4 to 0 always do. */
export function drinkSanityCost(life: Life, step: number): number {
  if (!life.path) return 0
  return Math.floor((100 - life.path.digestion) / 2) + (step < 5 ? 20 : 0)
}

/** Losing this much sanity would bring on the card that can end the life. */
export function losesControl(life: Life, loss: number): boolean {
  return !!life.path && loss > 0 && (life.sanity ?? 100) - loss <= 0
}

export function costsControl(life: Life, choice: Choice): boolean {
  const results = [...(choice.outcomes ?? []), choice.success, choice.failure]
  return results.some((result) => losesControl(life, -(result?.effects.sanity ?? 0)))
}

/** The story card that follows a late step. */
export function climbCard(life: Life, content: Content): string | undefined {
  const id = life.path && life.path.step < 5 ? `climb_${life.path.pathId}_${life.path.step}` : undefined
  return id && content.eventsById.has(id) ? id : undefined
}

export function pathBonus(life: Life): number {
  return life.path ? (10 - life.path.step) * 4 : 0
}

export function pathStep(life: Life, content: Content) {
  if (!life.path) return undefined
  const path = content.paths.find((entry) => entry.id === life.path!.pathId)
  return path?.steps.find((step) => step.step === life.path!.step)
}

export function pathStatBonus(life: Life, stat: string, content: Content): number {
  const path = life.path && content.paths.find((entry) => entry.id === life.path!.pathId)
  return path?.stat === stat ? pathBonus(life) : 0
}

export function brewReason(life: Life, path: Path, content: Content): string | undefined {
  const step = path.steps.find((entry) => entry.step === nextStep(life))
  if (!step) return 'No further step'
  if (step.step<5 && life.path?.digestion!==100) return 'Fully digest your current step first'
  if (!pathKnown(life, path.id)) return 'Path not discovered'
  if (nextElixir(life, path.id)) return 'Already brewed'
  if (!life.flags[`recipe_${path.id}_${step.step}`]) return 'Recipe unknown'
  for (const id of step.ingredients) {
    if (!life.inventory.some((entry) => entry.itemId === id)) {
      return `Needs ${content.items.find((item) => item.id === id)?.name ?? id}`
    }
  }
  return undefined
}

export function brewPath(life: Life, pathId: string, content: Content): { life: Life; logs: string[] } {
  const path = content.paths.find((entry) => entry.id === pathId)
  const step = path?.steps.find((entry) => entry.step === nextStep(life))
  if (!path || !step || brewReason(life, path, content)) throw new Error('Recipe unavailable')
  let inventory = [...life.inventory]
  for (const ingredient of step.ingredients) {
    const index = inventory.findIndex((entry) => entry.itemId === ingredient)
    if (index >= 0) inventory.splice(index, 1)
  }
  const owned = { uid: `i${life.nextItemUid}`, itemId: 'elixir', years: 0, arcane: { pathId, step: step.step } }
  return {
    life: { ...life, inventory: [...inventory, owned], nextItemUid: life.nextItemUid + 1 },
    logs: [`You brewed the ${step.title} elixir.`],
  }
}

export function drinkReason(life: Life, uid: string, content: Content): string | undefined {
  const owned = life.inventory.find((entry) => entry.uid === uid)
  const item = owned && itemOf(owned, content)
  if (!owned || !item || item.slot !== 'vial' || !owned.arcane) return 'Unknown vial'
  const { pathId, step } = owned.arcane
  const path = content.paths.find((entry) => entry.id === pathId)
  const stepData = path?.steps.find((entry) => entry.step === step)
  if (!path || !stepData) return 'Unknown path'
  if (item.id === 'essence') {
    if (life.path || !pathOpen(life, pathId)) return 'Your path will not mix'
    return life.age < 16 ? 'Needs age 16' : undefined
  }
  if (item.id !== 'elixir') return 'Unknown vial'
  if (!pathOpen(life, pathId)) return 'Your path will not mix'
  if (!life.path && step !== 9) return 'Needs Step 9'
  if (life.path && step !== nextStep(life)) return `Needs Step ${nextStep(life)}`
  if (step < 5 && life.path?.digestion !== 100) return 'Fully digest your current step first'
  if (stepData.ritual && !life.flags[`ritual_${pathId}_${step}`]) return 'Needs a ritual'
  return undefined
}

export function drinkVial(
  life: Life,
  uid: string,
  content: Content,
): { life: Life; logs: string[] } {
  const reason = drinkReason(life, uid, content)
  if (reason) throw new Error(reason)
  const owned = life.inventory.find((entry) => entry.uid === uid)!
  const item = itemOf(owned, content)!
  const pathId = owned.arcane!.pathId
  // Older saves may hold a stronger essence, so the limit applies here too.
  const step = item.id === 'essence' ? Math.max(ESSENCE_STEP, owned.arcane!.step) : owned.arcane!.step
  const path = content.paths.find((entry) => entry.id === pathId)!
  const stepData = path.steps.find((entry) => entry.step === step)!
  const inventory = life.inventory.filter((entry) => entry.uid !== uid)
  if (item.id === 'essence') {
    const next = {
      ...life,
      inventory,
      path: { pathId, step, digestion: 0 },
      sanity: 60,
      flags: { ...life.flags, on_path: true, [`path_known_${pathId}`]: true },
    }
    return { life: next, logs: [`You drank the essence. You are now ${stepData.title} of the ${path.name}.`] }
  }
  const firstStep = !life.path
  const sanity = firstStep ? 100 : Math.max(0, (life.sanity ?? 100) - drinkSanityCost(life, step))
  const next = {
    ...life,
    inventory,
    path: { pathId, step, digestion: 0 },
    sanity,
    flags: { ...life.flags, ...(firstStep ? { on_path: true } : {}) },
  }
  return { life: next, logs: [`You drank the elixir. You are now ${stepData.title} of the ${path.name}.`] }
}

export function embody(life: Life): Life {
  if (!life.path) throw new Error('Not on a path')
  return { ...life, path: { ...life.path, digestion: Math.min(100, life.path.digestion + 10) } }
}

export function digestEvent(life: Life, tags: string[] | undefined, content: Content): Life {
  if (!life.path || !tags?.length) return life
  const step = pathStep(life, content)
  if (!step || !tags.some((tag) => step.roleTags.includes(tag))) return life
  return { ...life, path: { ...life.path, digestion: Math.min(100, life.path.digestion + 15) } }
}

/** Sanity left to anyone who comes back from losing control. */
export const STEADY_SANITY = 30

/** Zero sanity always brings the card, however often it has been survived. */
export function queueLosingControl(state: GameState): GameState {
  const { life } = state
  if (!life.alive || !life.path || (life.sanity ?? 100) > 0 || state.pending.includes('path_losing_control')) return state
  // Older saves could live on at zero after surviving once. They start again from steadier ground.
  if (life.flags.path_losing_control_queued) {
    const { path_losing_control_queued: _survived, ...flags } = life.flags
    return { ...state, life: { ...life, sanity: STEADY_SANITY, flags } }
  }
  return { ...state, pending: ['path_losing_control', ...state.pending] }
}

export function tickPath(life: Life): Life {
  if (!life.path || life.path.digestion < 100) return life
  return { ...life, sanity: Math.min(100, (life.sanity ?? 100) + 5) }
}

export function inheritEssence(life: Life, pathId: string, parentStep: number): Life {
  const step = Math.max(ESSENCE_STEP, parentStep)
  const added = addItem(life, 'essence')
  if (!added.added) {
    const uid = `i${life.nextItemUid}`
    return { ...life, inventory: [...life.inventory, { uid, itemId: 'essence', years: 0, arcane: { pathId, step } }], nextItemUid: life.nextItemUid + 1 }
  }
  const entry = added.life.inventory[added.life.inventory.length - 1]
  return {
    ...added.life,
    inventory: added.life.inventory.map((item) => item.uid === entry.uid ? { ...item, arcane: { pathId, step } } : item),
  }
}
