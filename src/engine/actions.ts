import { rollCheck } from './checks'
import { resolveDuel } from './combat'
import { meetsRequires } from './conditions'
import { characterLevel, clamp, gainXp } from './effects'
import {
  canRequestPromotion, nextRank, promotionDc, questNumbers, rankIndex, rollQuestBoard,
} from './guild'
import { rngFromState } from './rng'
import {
  ACTION_POINTS_PER_YEAR, learnTechniques, manaTrainGain, masteryTitle, statTrainGain, studyGain, trialDc,
} from './training'
import type { Content, GameState, Life, School } from './types'

export type TrainStat = 'str' | 'mag' | 'cha' | 'luk'

export type Action =
  | { type: 'train_mana' }
  | { type: 'train_stat'; stat: TrainStat }
  | { type: 'study'; school: string }
  | { type: 'trial'; school: string }
  | { type: 'level_job' }
  | { type: 'rest' }
  | { type: 'join_guild'; guild: string }
  | { type: 'quest'; slot: 0 | 1 | 2 }
  | { type: 'rank_trial' }
  | { type: 'duel'; duelist: string }

export interface ActionOption {
  action: Action
  label: string
  enabled: boolean
  reason?: string
}

const STAT_NAMES: Record<TrainStat, string> = { str: 'Strength', mag: 'Magic', cha: 'Charm', luk: 'Luck' }
const MIN_AGE = { train_mana: 1, train_stat: 4, magic: 5, martial: 6, adventure: 15 } as const

function progressOf(life: Life, school: School) {
  return life.mastery[school.id] ?? { rank: 0, progress: 0 }
}

/** The Train menu, in display order, with a reason on every disabled option. */
export function availableActions(state: GameState, content: Content): ActionOption[] {
  const { life } = state
  const blocked = !life.alive
    ? 'Life is over'
    : state.pending.length > 0
      ? 'Finish the event first'
      : life.actionPoints <= 0
        ? 'No action points left'
        : undefined
  const opt = (action: Action, label: string, reason?: string): ActionOption => {
    const r = blocked ?? reason
    return r === undefined ? { action, label, enabled: true } : { action, label, enabled: false, reason: r }
  }
  const tooYoung = (min: number) => (life.age < min ? 'Too young' : undefined)

  const out: ActionOption[] = [opt({ type: 'train_mana' }, 'Train Mana', tooYoung(MIN_AGE.train_mana))]
  for (const stat of Object.keys(STAT_NAMES) as TrainStat[]) {
    out.push(opt({ type: 'train_stat', stat }, `Train ${STAT_NAMES[stat]}`, tooYoung(MIN_AGE.train_stat)))
  }
  for (const school of content.schools) {
    const m = progressOf(life, school)
    const reason =
      tooYoung(MIN_AGE[school.kind]) ??
      (m.rank >= school.maxRank ? 'Already at the top rank' : m.progress >= 100 ? 'Take the trial first' : undefined)
    out.push(opt({ type: 'study', school: school.id }, `Study ${school.name}`, reason))
  }
  for (const school of content.schools) {
    const m = progressOf(life, school)
    if (m.progress < 100 || m.rank >= school.maxRank) continue
    out.push(opt({ type: 'trial', school: school.id }, `${school.name} trial: ${masteryTitle(school, m.rank + 1)}`))
  }
  const focus = life.jobs.find((j) => j.jobId === life.focusJob)
  const job = content.jobs.find((j) => j.id === life.focusJob)
  const jobReason = !focus || !job
    ? 'No job yet'
    : focus.level >= job.maxLevel || characterLevel(life) >= 100
      ? 'Max level'
      : undefined
  out.push(opt({ type: 'level_job' }, job ? `Work as ${job.name}` : 'Level Job', jobReason))
  out.push(opt({ type: 'rest' }, 'Rest'))

  const young = tooYoung(MIN_AGE.adventure)
  if (!life.guild) {
    for (const g of content.guilds) {
      const reason = young ?? (meetsRequires(life, g.requires, content) ? undefined : 'Requirements not met')
      out.push(opt({ type: 'join_guild', guild: g.id }, `Join ${g.name}`, reason))
    }
  }
  life.questBoard.forEach((q, i) => {
    const t = content.quests.find((x) => x.id === q.templateId)
    out.push(opt({ type: 'quest', slot: i as 0 | 1 | 2 }, `Quest (${q.rank}): ${t?.title ?? q.templateId}`, young))
  })
  if (life.guild && canRequestPromotion(life.guild)) {
    out.push(opt({ type: 'rank_trial' }, `Promotion trial: rank ${nextRank(life.guild.rank)}`, young))
  }
  const myRank = life.guild ? rankIndex(life.guild.rank) : 0
  for (const d of content.duelists) {
    if (rankIndex(d.rank) > myRank + 1) continue
    out.push(opt({ type: 'duel', duelist: d.id }, `Duel ${d.name}, ${d.title}`, young))
  }
  return out
}

/** Health 0 after an action ends the life with this cause. */
const DEATH_CAUSE: Partial<Record<Action['type'], string>> = { quest: 'quest', duel: 'duel' }

const same = (a: Action, b: Action) => JSON.stringify(a) === JSON.stringify(b)

/** Spend one action point. Throws Error(reason) for an unavailable action. Pure. */
export function performAction(
  state: GameState,
  content: Content,
  action: Action,
): { state: GameState; logs: string[] } {
  const option = availableActions(state, content).find((o) => same(o.action, action))
  if (!option) throw new Error('Unknown action')
  if (!option.enabled) throw new Error(option.reason)

  let life: Life = { ...state.life, stats: { ...state.life.stats }, mastery: { ...state.life.mastery } }
  let rngState = state.rngState
  const logs: string[] = []
  const school = 'school' in action ? content.schools.find((s) => s.id === action.school)! : undefined

  switch (action.type) {
    case 'train_mana': {
      const gain = manaTrainGain(life)
      life.manaMax = clamp(life.manaMax + gain, 0, 999)
      logs.push(`You trained your mana (+${gain} max).`)
      break
    }
    case 'train_stat': {
      const gain = statTrainGain(life.stats[action.stat])
      life.stats[action.stat] = clamp(life.stats[action.stat] + gain, 0, 100)
      logs.push(`You trained ${STAT_NAMES[action.stat]} (+${gain}).`)
      break
    }
    case 'study': {
      const m = progressOf(life, school!)
      const progress = Math.min(100, m.progress + studyGain(life, school!))
      life.mastery[school!.id] = { rank: m.rank, progress }
      logs.push(`You studied ${school!.name} (${progress}/100).`)
      break
    }
    case 'trial': {
      const m = progressOf(life, school!)
      const rng = rngFromState(rngState)
      const title = masteryTitle(school!, m.rank + 1)
      if (rollCheck(life, { stat: school!.stat, dc: trialDc(m.rank) }, rng).success) {
        life.mastery[school!.id] = { rank: m.rank + 1, progress: 0 }
        logs.push(`You passed the trial: ${school!.name} ${title}!`)
      } else {
        life.mastery[school!.id] = { rank: m.rank, progress: 50 }
        logs.push(`You failed the ${title} trial. Not this time.`)
      }
      rngState = rng.state()
      break
    }
    case 'level_job': {
      const job = content.jobs.find((j) => j.id === life.focusJob)!
      const gain = 40 + Math.floor(life.stats[job.primary] / 2)
      logs.push(`You worked as a ${job.name} (+${gain} xp).`)
      const r = gainXp(life, gain, content)
      life = r.life
      logs.push(...r.logs)
      break
    }
    case 'rest':
      life.health = clamp(life.health + 10, 0, 100)
      life.happiness = clamp(life.happiness + 5, 0, 100)
      logs.push('You rested.')
      break
    case 'join_guild': {
      const g = content.guilds.find((x) => x.id === action.guild)!
      life.guild = { guildId: g.id, rank: 'F', reputation: 0 }
      const rng = rngFromState(rngState)
      life.questBoard = rollQuestBoard(life, content, rng)
      rngState = rng.state()
      logs.push(`You registered with the ${g.name} at rank F.`)
      break
    }
    case 'quest': {
      const q = life.questBoard[action.slot]
      const t = content.quests.find((x) => x.id === q.templateId)!
      const n = questNumbers(q.rank, life.guild!.rank)
      const rng = rngFromState(rngState)
      life.questBoard = life.questBoard.filter((_, i) => i !== action.slot)
      if (rollCheck(life, { stat: t.stat, dc: n.dc }, rng).success) {
        life.gold += n.gold
        life.guild = { ...life.guild!, reputation: life.guild!.reputation + n.rep }
        logs.push(`Quest done: ${t.title} (+${n.gold} gold, +${n.rep} rep).`)
        const r = gainXp(life, n.xp, content)
        life = r.life
        logs.push(...r.logs)
      } else {
        life.health = clamp(life.health - n.risk, 0, 100)
        logs.push(`Quest failed: ${t.title}.`)
      }
      rngState = rng.state()
      break
    }
    case 'rank_trial': {
      const guild = life.guild!
      const g = content.guilds.find((x) => x.id === guild.guildId)!
      const rng = rngFromState(rngState)
      if (rollCheck(life, { stat: g.stat, dc: promotionDc(guild.rank) }, rng).success) {
        life.guild = { ...guild, rank: nextRank(guild.rank) }
        logs.push(`Promoted to rank ${life.guild.rank}!`)
      } else {
        life.guild = { ...guild, reputation: Math.floor(guild.reputation * 0.9) }
        logs.push('The examiners were not convinced.')
      }
      rngState = rng.state()
      break
    }
    case 'duel': {
      const d = content.duelists.find((x) => x.id === action.duelist)!
      const rng = rngFromState(rngState)
      const r = resolveDuel(life, content, d, rng)
      rngState = rng.state()
      if (r.won) {
        life.gold += d.purse
        const flag = `beat_${d.id}`
        if (!life.flags[flag]) {
          life.flags = { ...life.flags, [flag]: true }
          if (life.guild) life.guild = { ...life.guild, reputation: life.guild.reputation + d.rep }
        }
        logs.push(`You beat ${d.name} in a duel (+${d.purse} gold).`)
      } else {
        life.health = clamp(life.health - r.healthLoss, 0, 100)
        logs.push(`${d.name} beat you in a duel.`)
      }
      break
    }
  }

  if (action.type === 'study' || action.type === 'trial' || action.type === 'level_job') {
    const r = learnTechniques(life, content)
    life = r.life
    logs.push(...r.logs)
  }
  life.mana = clamp(life.mana, 0, life.manaMax)
  life.actionPoints = clamp(life.actionPoints - 1, 0, ACTION_POINTS_PER_YEAR)
  let pending = state.pending
  const cause = DEATH_CAUSE[action.type]
  if (cause && life.health <= 0) {
    life.alive = false
    life.deathCause = cause
    pending = []
    logs.push(`You died (${cause}).`)
  }
  life.log = [...life.log, ...logs.map((text) => ({ age: life.age, text }))]
  return { state: { ...state, life, rngState, pending }, logs }
}
