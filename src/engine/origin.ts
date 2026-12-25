import { newGame } from './life'
import { rngFromState } from './rng'
import type { Content, GameState, Meta } from './types'

export interface Origin {
  game: GameState
  offers: string[]
  rerolls: number
  rngState: number
}

function draw(origin: Origin, content: Content, reroll: boolean): Origin {
  const rng = rngFromState(origin.rngState)
  const offers = reroll ? [] : [origin.game.life.cheatSkill]
  const weights = { common: 50, rare: 30, epic: 15, legendary: 5 }
  while (offers.length < 3) {
    const pool = content.skills.filter(s => s.cheat && !offers.includes(s.id))
    const fresh = pool.filter(s => !origin.offers.includes(s.id))
    const id = rng.pickWeighted((fresh.length ? fresh : pool).map(s => ({
      item: s.id, weight: weights[s.rarity ?? 'common'],
    })))
    if (!id) throw new Error('Three distinct gifts required')
    offers.push(id)
  }
  return { ...origin, offers, rngState: rng.state(), rerolls: origin.rerolls + Number(reroll) }
}

export function rollOrigin(seed: number, content: Content, meta?: Meta, previous?: GameState): Origin {
  const game = newGame(seed, content, meta)
  if (previous) {
    game.world = previous.world
    if(!previous.life.alive){
      const last=previous.life
      const title=content.endings.find(e=>e.id===previous.endingId)?.title??last.raceId
      game.world={...game.world,history:[...(game.world.history??[]),{
        year:game.world.year,title:'Remembering '+last.name,text:title+' · '+last.age+' years. '+(last.finalMoment??last.log.at(-1)?.text??''),icon:'relationships'
      }].slice(-100)}
    }
    game.bloodline.mystery = previous.bloodline.mystery
    game.seeds = previous.seeds.filter(s => s.carry === 'bloodline')
  }
  return draw({ game, offers: [], rerolls: 0, rngState: game.rngState }, content, false)
}

export function rerollOffers(origin: Origin, content: Content, options:{extra?:boolean}={}) {
  if (origin.rerolls >= (options.extra ? 2 : 1)) throw new Error('No rerolls left')
  return draw(origin, content, true)
}

export function beginLife(origin: Origin, id: string, content: Content, meta = origin.game.meta): GameState {
  const skill = content.skills.find(s => s.id === id && s.cheat)
  if (!origin.offers.includes(id) || !skill) throw new Error('Gift not offered')
  const { game } = origin
  return { ...game, meta, life: { ...game.life, cheatSkill: id, skills: [{ skillId: id, tier: skill.tier }] } }
}
