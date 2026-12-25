import {director,lessonYear} from './director'
import {annual} from './annual'
import { advanceGrowth } from './adaptation'
import { secondDawn } from './dawn'
import { checkDeath } from './death'
import { meetsRequires } from './conditions'
import { clamp } from './effects'
import { ageGear } from './gear'
import { pickEvents } from './events'
import { rollQuestBoard } from './guild'
import { agePeople, driftAffinity } from './people'
import { rngFromState, type Rng } from './rng'
import { keepClass, needsMagic, startCeremony } from './vocation'
import { rollAwakening } from './magic'
import { revive } from './rescue'
import { characterLevel, nextForms } from './evolution'

import { adjustHealthLoss, hasSkill, tryEvolve } from './skills'
import { tickPath } from './paths'
import { ascensionOfferEvents, eligibleAscensionEvents } from './ascension'
import { runEconomy } from './holdings'
import { standingTierValue } from './society'
import { peopleStep } from './lives'
import { advanceWorld } from './world'
import { storyStep } from './story'
import { keeperVisit } from './keepers'
import { hearOfStair } from './stair'
import { missingDay } from './finale'
import type { Content, GameState, Life } from './types'

/** Years one tap advances for a race of this lifespan at this age (lifespan 0 = ageless). */
export function tapStep(lifespan: number, age: number): number {
  const longLived = lifespan > 150 || lifespan === 0
  return longLived && age >= 20 ? 10 : 1
}

export function yearsPerTap(life: Life, content: Content): number {
  const race = content.races.find((r) => r.id === life.raceId)
  return race ? tapStep(race.lifespan, life.age) : 1
}

export function runMilestones(
  life: Life,
  content: Content,
  rng: Rng,
): { life: Life; logs: string[] } {
  if (life.age < 12 || life.jobs.length > 0) return { life, logs: [] }
  return startCeremony(life, content, rng)
}

function agingLoss(life: Life, lifespan: number): number {
  // Ageless: 5 per tap from 200, +5 more each century, so Rest cannot outpace it forever.
  if (lifespan === 0 || life.flags.demon_sovereign) {
    // Beyond a millennium, even Iron Body and three rests must fall behind.
    const centuries = Math.max(0, Math.floor(life.age / 100) - 1)
    return 5 * centuries + Math.max(0, life.age - 1000) * 5
  }
  const base = Math.max(0, life.age - 50) / 10
  return Math.round(lifespan <= 150 ? base : (base * 75) / lifespan)
}

export function advanceYear(state: GameState, content: Content): GameState {
  if (state.pending.length > 0) throw new Error('advanceYear: an event is still pending')
  if (!state.life.alive) throw new Error('advanceYear: life is over')
  if (state.life.dive) throw new Error('advanceYear: finish the dive first')


  const race = content.races.find((r) => r.id === state.life.raceId)
  const step = yearsPerTap(state.life, content)

  const {current,logs:annualLogs}=annual(state,content,step)
  const rng=rngFromState(current.rngState)
  let life: Life = {
    ...current.life,
    shopRank: undefined,
    flags: { ...current.life.flags, fates_favor_used: false },
  }
  if (
    hasSkill(life, 'unending_breath') &&
    Math.floor(state.life.age / 10) < Math.floor(life.age / 10)
  ) {
    life.flags = { ...life.flags, second_wind_used: false }
  }
  const education=lessonYear(life,content,step)
  life = tickPath(education.life)
  const awakeningEvents: string[] = []
  for (let age = state.life.age + 1; age <= life.age && !life.magic.awakened; age++) {
    const atAge = { ...life, age }
    if (!race) break
    const rolled = rollAwakening(atAge, race, rng)
    life = { ...life, magic: rolled.life.magic }
    if (rolled.awakened) {
      awakeningEvents.push('magic_mana_stirs')
      break
    }
  }
  const magicGift = life.skills.some((skill) => content.skills.find((entry) => entry.id === skill.skillId)?.magicGift)
  // Leaving the ceremony unanswered accepts the class.
  life = keepClass(life)
  if (needsMagic(life)) awakeningEvents.push('magic_mana_stirs')
  if (magicGift && !life.magic.awakened && life.age >= 6) awakeningEvents.push('magic_mana_stirs')
  if(!life.skills.some(s=>s.skillId==='true_immortal')) life.health = clamp(life.health - adjustHealthLoss(life, agingLoss(life, race?.lifespan ?? 75)), 0, 100)
  life = { ...life, people: driftAffinity(life.people, step) }
  const aged = agePeople(life, content, rng)
  life = aged.life
  const gear = ageGear(life, content, step, rng)
  life = gear.life
  const economy = runEconomy(life, content, rng, step)
  life = economy.life
  life.happiness = clamp(life.happiness + standingTierValue(life) * step, 0, 100)
  if (hasSkill(life, 'infinite_pantry') && life.properties.some((property) => property.unpaid > 0)) {
    life.happiness = Math.max(20, life.happiness)
  }

  const ms = runMilestones(life, content, rng)
  life = ms.life
  const evolvedSkill = tryEvolve(life, content, rng)
  const breakthrough = advanceGrowth(evolvedSkill.life, content)
  life = breakthrough.life
  if (life.guild) life = { ...life, questBoard: rollQuestBoard(life, content, rng) }
  const logs = [...annualLogs,...education.logs, ...aged.logs, ...gear.logs, ...economy.logs, ...ms.logs, ...evolvedSkill.logs, ...breakthrough.logs]

  let storyState: GameState = { ...state, life }
  storyState = peopleStep(storyState, content, rng, step)
  life = storyState.life
  const peopleNews = storyState.news.filter((entry) => entry.year > state.world.year && entry.year <= state.world.year + step).length
  storyState = advanceWorld(storyState, content, rng, step, Math.max(0, 2 - peopleNews))
  const heard = hearOfStair(storyState.world)
  if (heard !== storyState.world) logs.push('People are talking about the Endless Stair. It goes down past the cellar, past where the ground stops. Someone has swept it.')
  storyState = { ...storyState, world: heard }
  life = storyState.life

  // Due chains: eligible ones go to the front of pending, ineligible are dropped.
  const chained: string[] = []
  const remaining: GameState['chains'] = []
  for (const c of storyState.chains) {
    if (c.id.startsWith('epilogue_')) {
      // Only storyStep can spend the single epilogue slot.
      if (life.age <= c.atAge + 10) remaining.push(c)
      continue
    }
    if (c.atAge > life.age) {
      remaining.push(c)
      continue
    }
    const ev = content.eventsById.get(c.id)
    if (ev && meetsRequires(life, ev.requires, content, storyState) && !chained.includes(c.id)) {
      chained.push(c.id)
    }
  }

  const newPathEvents: string[] = []
  if (life.age >= 16 && !life.magic.awakened && life.health <= 10 && !life.flags.magic_near_death_queued) {
    newPathEvents.push('magic_near_death')
    life.flags = { ...life.flags, magic_near_death_queued: true }
  }
  const monstrous = race && race.family === 'monstrous'
  const forms = monstrous ? nextForms(life, content) : []
  if (forms.some(({ form }) => characterLevel(life) >= form.minLevel)) newPathEvents.push(`evolve_${life.raceId}`)
  if (!life.magic.awakened && life.age >= 16 && life.goddess.favour >= 20 && !life.flags.magic_goddess_queued && rng.chance(0.02)) {
    newPathEvents.push('magic_goddess_whisper')
    life.flags = { ...life.flags, magic_goddess_queued: true }
  }
  if (!life.magic.awakened && life.age >= 16 && !life.flags.magic_flare_queued &&
    !newPathEvents.includes('magic_goddess_whisper') && content.eventsById.has('magic_cheat_flare') && rng.chance(0.005)) {
    newPathEvents.push('magic_cheat_flare')
    life.flags = { ...life.flags, magic_flare_queued: true }
  }
  const controlEvent = life.path && (life.sanity ?? 100) <= 0 && !life.flags.path_losing_control_queued
    ? 'path_losing_control'
    : undefined
  if (controlEvent) life.flags = { ...life.flags, path_losing_control_queued: true }
  const visitor=director(life,content)
  const priorityEvents = [

    ...(economy.trouble ? ['business_trouble'] : []),
    ...(controlEvent ? [controlEvent] : []),
    ...awakeningEvents,
    ...newPathEvents,
    ...ascensionOfferEvents(life, content),
    ...eligibleAscensionEvents(life, content),
    ...(visitor?[visitor]:[]),
  ].filter((id, i, all) =>
    all.indexOf(id) === i && !state.pending.includes(id),
  )
  const basePending = [...new Set([...current.pending, ...priorityEvents, ...chained])]
  // A full year keeps the Keeper waiting rather than losing the one meeting.
  const keeper = basePending.length < 4 ? keeperVisit({ ...storyState, life }) : undefined
  if (keeper && content.eventsById.has(keeper)) {
    basePending.push(keeper)
    life.flags = { ...life.flags, keeper_met: true }
  }
  const draft: GameState = { ...storyState, life, chains: remaining, pending: basePending }
  const story = storyStep(draft, content, rng, Math.max(0, 4 - basePending.length))
  life = story.state.life
  const extra = Math.min(rng.int(1, 3), Math.max(0, 4 - basePending.length - story.cards.length))
  const picked = pickEvents(story.state, content, rng, extra)
    .filter((id) => !chained.includes(id) && !priorityEvents.includes(id) && !story.cards.includes(id))
  let pending = [...basePending, ...story.cards, ...picked]

  // Failing health is answered once a life, so a gift that renews cannot hold off old age forever.
  const revived = life.health <= 0 && !life.flags.outlived_health ? revive(life) : undefined
  if (revived) {
    life = { ...revived.life, flags: { ...revived.life.flags, outlived_health: true } }
    logs.push(revived.log)
  }
  const cause = checkDeath(life, content, rng, step)
  if (cause) {
    life = { ...life, alive: false, deathCause: cause }
    // Dying drops the card, so whoever comes back is still owed the meeting.
    if (keeper) life.flags = { ...life.flags, keeper_met: false }
    pending = []
    logs.push(`You died (${cause.replace('_', ' ')}).`)
    return secondDawn({
      ...story.state,
      // A family story that came due this year waits for the next of the line.
      seeds: [...story.state.seeds, ...storyState.seeds.filter((seed) => seed.carry === 'bloodline' && story.cards.includes(seed.event) && !story.state.seeds.includes(seed))],
      life: { ...life, log: [...life.log, ...logs.map((text) => ({ age: life.age, text }))] },
      chains: story.state.chains,
      pending,
      rngState: rng.state(),
    }, content)
  }

  if (pending.length === 0) logs.push('A quiet year passes.')
  life = { ...life, log: [...life.log, ...logs.map((text) => ({ age: life.age, text }))] }

  return missingDay({ ...story.state, life, chains: story.state.chains, pending, rngState: rng.state() }, step)
}
