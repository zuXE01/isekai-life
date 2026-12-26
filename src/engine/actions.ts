import { learnCombination } from './resonance'
import { practiceWeapon, weaponStyle } from './weapons'
import { callingOffer, deferCalling, eligibleAscensionEvents, higherCallings } from './ascension'
import { focusRole, roles } from './career'
import { ascensionOf } from '../content/vocations'
import { classId, evolveClass, isPeaceful, keepClass, levelCap, needsMagic, nextClasses, rerollClass, traitsOf, withWage } from './vocation'
import { shopStock } from './shop'
export { shopStock } from './shop'
import { encounter } from '../content/bestiary'
import { STAIR } from '../content/stair'
import { doorFlags } from './finale'
import { diveWarning } from './risk'
import { nextVoidCard } from './void'
import { checkpoint, reachFloor, startFloor } from './stair'
export { checkpoint } from './stair'
import { partyBonus } from './people'
import { observeAction } from './adaptation'
import { secondDawn } from './dawn'
import { revive } from './rescue'
import { rollCheck } from './checks'
import { combatPower, floorDanger, resolveDuel, resolveFloor, threatRank } from './combat'
import { deathless } from './ageing'
import { dropStale, meetsRequires } from './conditions'
import { characterLevel, clamp, gainXp } from './effects'
import {
  canRequestPromotion, nextRank, promotionDc, questNumbers, rankIndex, rollQuestBoard,
} from './guild'
import { dungeonRankReason } from './evolution'
import { makePerson, personAge, withAffinity } from './people'
import { rngFromState, type Rng } from './rng'
import { addItem, effectiveStat, itemName, itemOf, reduceLoss, INVENTORY_MAX } from './gear'
import { bossAhead, resolveBossFight, resolveBossTrick } from './boss'
import { businessBar, CLASS_RANK, standingReason, standingTierValue } from './society'
import { jobBlockReason, jobCost } from './jobs'
import { brewPath, brewReason, climbCard, drinkReason, drinkSanityCost, drinkVial, embody, losesControl, nextElixir, pathKnown, pathOpen, pathStep, queueLosingControl } from './paths'
import { adjustGold, adjustManaCost, hasSkill, shake } from './skills'
import { price, worldDangerMod } from './world'
import { bargainPriceOptions, canBargain, changeFavour } from './goddess'
import { reactToRise } from './lives'
import {
  businessOf, businessSaleGold, propertyBuyPrice, propertyOf, propertySaleGold,
  propertyUpgradeCost, runManage, updateHoldingFlags,
} from './holdings'
import {
  learnTechniques, manaTrainGain, masteryTitle, statTrainGain, studyGain, trialDc,
} from './training'
import type { Boss, Content, GameState, Life, Person, Role, School } from './types'

export type TrainStat = 'str' | 'mag' | 'cha' | 'luk'

import { counts } from './appearance'
import {routineLabels, type Routine} from './ap'
export type Action =
  | { type:'routine'; entries:Routine[] }
  | { type:'customize'; look:number[] }
  | { type: 'train_mana' }
  | { type: 'enroll'; school:string }
  | { type: 'weapon_drill' }
  | { type: 'theory' }
  | { type: 'awaken' }
  | { type: 'research'; pathId:string }
  | { type: 'source_material'; item:string }
  | { type: 'transcend'; id:string }
  | { type: 'defer_calling' }
  | { type: 'ascend'; event:string }
  | { type: 'train_stat'; stat: TrainStat }
  | { type: 'study'; school: string }
  | { type: 'drill'; school: string }
  | { type: 'trial'; school: string }
  | { type: 'level_job' }
  | { type: 'train_class' }
  | { type: 'choose_class'; job: string }
  | { type: 'keep_class' }
  | { type: 'reroll_class' }
  | { type: 'evolve_class'; job: string }
  | { type: 'learn_job'; job: string }
  | { type: 'focus_job'; job: string }
  | { type: 'brew'; pathId: string }
  | { type: 'drink'; uid: string }
  | { type: 'embody' }
  | { type: 'rest' }
  | { type: 'join_guild'; guild: string }
  | { type: 'quest'; slot: 0 | 1 | 2 }
  | { type: 'rank_trial' }
  | { type: 'hunt'; target: string }
  | { type: 'duel'; duelist: string }
  | { type: 'dive'; dungeon: string; top?: true }
  | { type: 'dive_deeper' }
  | { type: 'visit_void' }
  | { type: 'dive_retreat' }
  | { type: 'meet' }
  | { type: 'talk'; person: string }
  | { type: 'gift'; person: string }
  | { type: 'confess'; person: string }
  | { type: 'marry'; person: string }
  | { type: 'family' }
  | { type: 'bud' }
  | { type: 'soul_bond'; person: string }
  | { type: 'invite'; person: string }
  | { type: 'dismiss'; person: string }
  | { type: 'buy'; item: string }
  | { type: 'sell'; uid: string }
  | { type: 'equip'; uid: string }
  | { type: 'unequip'; slot: 'weapon' | 'armor' | 'accessory' }
  | { type: 'use_item'; uid: string }
  | { type: 'boss_fight' }
  | { type: 'boss_trick' }
  | { type: 'travel'; kingdom: string }
  | { type: 'buy_property'; property: string }
  | { type: 'upgrade'; uid: string }
  | { type: 'move_in'; uid: string }
  | { type: 'sell_property'; uid: string }
  | { type: 'start_business'; business: string }
  | { type: 'manage'; uid: string }
  | { type: 'sell_business'; uid: string }
  | { type: 'pray' }
  | { type: 'defy' }
  | { type: 'bargain' }
  | { type: 'depart' }

export interface ActionOption {
  action: Action
  label: string
  enabled: boolean
  reason?: string
}

export const AP_COST: Partial<Record<Action['type'], number>> = {
  buy_property:0, start_business:0, routine:0, customize:0, quest:2, brew:2, train_class:2, dive:3, hunt:3, duel:3, visit_void:2,
  dive_deeper: 0, dive_retreat: 0, dismiss: 0, buy: 0, sell: 0, equip: 0, unequip: 0, focus_job: 0, enroll:0, ascend:0, transcend:0, defer_calling:0, choose_class: 0, keep_class: 0, reroll_class: 0, evolve_class: 0,
  move_in: 0, sell_property: 0, sell_business: 0,
  use_item: 0, boss_fight: 0, boss_trick: 0,
}

const STAT_NAMES: Record<TrainStat, string> = { str: 'Strength', mag: 'Magic', cha: 'Charm', luk: 'Luck' }
const MIN_AGE = { train_mana: 1, train_stat: 4, magic: 5, martial: 6, adventure: 15 } as const

function progressOf(life: Life, school: School) {
  return life.mastery[school.id] ?? { rank: 0, progress: 0 }
}

/** The Train menu, in display order, with a reason on every disabled option. */
export function availableActions(state: GameState, content: Content): ActionOption[] {
  const { life } = state
  if (life.alive && life.dive) {
    const d = content.dungeons.find((x) => x.id === life.dive!.dungeonId)
    const next = life.dive.floor + 1
    const foe = d && encounter(content.regions, d, next, life.age,life)
    const warning = d?.id === STAIR ? diveWarning(life, content, d, next) : undefined
    const threat = d ? threatRank(floorDanger(d, next, worldDangerMod(life, state.world, content, d.kingdom)) + (foe?.danger ?? 0)) : '?'
    const boss = bossAhead(life, content)
    const actions: ActionOption[] = boss
      ? [
          { action: { type: 'boss_fight' }, label: `Fight ${boss.name} (threat ${threatRank(boss.power)})`, enabled: true },
          { action: { type: 'boss_trick' }, label: boss.trick.label, enabled: true },
          { action: { type: 'dive_retreat' }, label: `Retreat with ${life.dive.loot} gold`, enabled: true },
        ]
      : [
          { action: { type: 'dive_deeper' }, label: `Go deeper (floor ${next}, threat ${threat})` +
            (foe ? ` · ${foe.mythical ? 'Mythical ' : ''}${foe.name}` : '') +
            (warning ? ` · ${warning}` : ''), enabled: true },
          { action: { type: 'dive_retreat' }, label: `Retreat with ${life.dive.loot} gold`, enabled: true },
        ]
    actions.push(...useItemOptions(life, content))
    return actions
  }
  const blocked = !life.alive
    ? 'Life is over'
    : state.pending.length > 0
      ? 'Finish the event first'
      : undefined
  const noPoints = life.actionPoints <= 0 ? 'No action points left' : undefined
  const opt = (action: Action, label: string, reason?: string, free = false): ActionOption => {
    const cost = AP_COST[action.type] ?? (free ? 0 : 1)
    const r = blocked ?? (life.actionPoints < cost ? noPoints ?? 'Needs '+cost+' AP' : undefined) ?? reason
    return r === undefined ? { action, label, enabled: true } : { action, label, enabled: false, reason: r }
  }
  const tooYoung = (min: number) => (life.age < min ? `Too young · from age ${min}` : undefined)

  const out: ActionOption[] = []
  // The ceremony comes before anything else, story cards included.
  if (life.alive && life.vocation?.ceremony) {
    out.push({ action: { type: 'keep_class' }, label: 'Accept your class', enabled: true })
    if (!life.vocation.rerolled) out.push({ action: { type: 'reroll_class' }, label: 'Ask the crystal again · once per life', enabled: true })
  }
  const style=weaponStyle(life,content)
  if(style) out.push(opt({type:'weapon_drill'},'Practice '+style.type+' · '+style.grade+' · '+style.name,tooYoung(6) ?? (style.next ? undefined : 'Mastered')))
  if(!life.magic.awakened){
    out.push(opt({type:'theory'},'Study magical theory · '+(life.theory??0)+'/5',tooYoung(5) ?? ((life.theory??0)>=5?'Theory complete':undefined)))
    out.push(opt({type:'awaken'},'Attempt awakening · 20% chance',tooYoung(6) ?? ((life.theory??0)<5?'Study theory five times':life.flags.awakening_year===life.age?'Try again next year':undefined)))
  }
  if(!life.flags.higher_calling && life.age>=16)for(const route of higherCallings(life,content)){
    if(route.ready)out.push(opt({type:'transcend',id:route.id},'Ascend as '+route.name+' · permanent'))
  }
  if(callingOffer(life,content).length)out.push(opt({type:'defer_calling'},'Answer the calling later'))
  for(const event of eligibleAscensionEvents(life,content)){
    out.push(opt({type:'ascend',event},'Begin '+content.eventsById.get(event)?.title,undefined,true))
  }
  if (life.magic.awakened) out.push(opt({ type: 'train_mana' }, 'Train Mana', tooYoung(MIN_AGE.train_mana) ?? (life.manaMax >= 999 ? 'Maximum reached · 999/999' : undefined)))
  for (const stat of Object.keys(STAT_NAMES) as TrainStat[]) {
    out.push(opt({ type: 'train_stat', stat }, `Train ${STAT_NAMES[stat]}`, tooYoung(MIN_AGE.train_stat) ?? (stat==='mag' && !life.magic.awakened?'Awaken mana first':life.stats[stat]>=100?'Maximum reached · 100/100':undefined)))
  }
  for (const school of content.schools.filter((entry) => life.magic.awakened && life.magic.knownSchools.includes(entry.id))) {
    const m = progressOf(life, school)
    if(life.enrollment!==school.id){
      if(m.rank<school.maxRank) out.push(opt({type:'enroll',school:school.id},'Enroll in '+school.name,tooYoung(MIN_AGE[school.kind]) ?? (life.enrollment?'Graduate from '+content.schools.find(s=>s.id===life.enrollment)?.name+' first':undefined),true))
      continue
    }
    const reason =
      tooYoung(MIN_AGE[school.kind]) ??
      (m.rank >= school.maxRank ? 'Already at the top rank' : m.progress >= 100 ? 'Take the trial first' : undefined)
    out.push(opt({ type: 'study', school: school.id }, `Study ${school.name}`, reason))
  }
  for (const school of content.schools.filter((entry) => life.magic.awakened && life.magic.knownSchools.includes(entry.id))) {
    const m = progressOf(life, school)
    if (life.enrollment!==school.id || m.progress < 100 || m.rank >= school.maxRank) continue
    out.push(opt({ type: 'trial', school: school.id }, `${school.name} trial: ${masteryTitle(school, m.rank + 1)}`))
  }
  for (const school of content.schools) {
    if (!life.magic.awakened || !life.magic.knownSchools.includes(school.id) || !life.mastery[school.id]?.rank) continue
    const track = life.growth?.[school.kind]
    const unavailable = track && track.source !== school.id
      ? `Specialized in ${content.schools.find(s => s.id === track.source)?.name ?? track.source}`
      : track && track.study + track.field >= 10 ? 'Practice complete' : undefined
    const move = content.techniques.find(t => t.school === school.id && life.techniques.includes(t.id))
    if (!move) continue
    const cost = adjustManaCost(life, move.manaCost)
    out.push(opt({ type: 'drill', school: school.id }, `Practice ${move.name} · 1 AP${cost ? ' · ' + cost + ' mana' : ''}`,
      unavailable ?? tooYoung(MIN_AGE[school.kind]) ?? (cost > life.mana ? 'Not enough mana' : undefined)))
  }
  const active = roles(life, content)
  const work = active.profession ?? active.combat
  const limit = (id?: string) => {
    const entry = life.jobs.find(j => j.jobId === id)
    const job = content.jobs.find(j => j.id === id)
    if (!entry || !job) return 'No job yet'
    if (id===work && active.profession) return
    if (entry.level >= levelCap(life, job.id, content)) return nextClasses(life, content).length && id === classId(life) ? 'Evolve to go further' : 'Max level'
    if (characterLevel(life) >= 100) return 'Level budget full'
  }
  const job = content.jobs.find(j => j.id === work)
  out.push(opt({type:'level_job'}, job ? (active.profession ? 'Work as ' : isPeaceful(life) ? 'Take a commission · ' : 'Guild contract · ') + job.name : 'No paid work yet', limit(work)))
  const combat = content.jobs.find(j => j.id === active.combat)
  if (combat) out.push(opt({type:'train_class'}, 'Train as ' + combat.name + ' · 2 AP · no wages', limit(combat.id)))
  if (life.jobs.length > 0) {
    // One free declaration at the Calling. Leaving it open defers the decision.
    if (life.flags.class_offer && !life.flags.class_chosen) {
      for (const c of content.jobs.filter(j => j.kind === 'combat' && j.tier === 'base' && !j.vocation)) {
        const known = life.jobs.some(j => j.jobId === c.id)
        if (!known && jobBlockReason({...life,gold:Math.max(life.gold,50)}, c, content)) continue
        out.push(opt({type:'choose_class',job:c.id}, 'Declare ' + c.name + ' · free once', undefined, true))
      }
    }
    for (const { job: form, reason } of life.vocation?.ceremony ? [] : nextClasses(life, content)) {
      // A ready ascension is already offered above.
      if (ascensionOf(form.id) && !reason) continue
      out.push(opt({ type: 'evolve_class', job: form.id }, 'Evolve into ' + form.name + ' · permanent', reason, true))
    }
    for (const candidate of content.jobs) {
      if (life.vocation ? candidate.kind !== 'life' || candidate.tier !== 'base' : candidate.vocation) continue
      if (candidate.tier === 'apex' && !life.flags[`apex_${candidate.id}_offered`]) continue
      out.push(opt(
        { type: 'learn_job', job: candidate.id },
        `Learn ${candidate.name} (${jobCost(candidate)} gold)`,
        jobBlockReason(life, candidate, content),
      ))
    }
    for (const known of life.jobs) {
      const focusedJob = content.jobs.find((entry) => entry.id === known.jobId)
      if (!focusedJob || known.jobId === classId(life)) continue
      out.push(opt(
        { type: 'focus_job', job: known.jobId },
        `${life.vocation ? 'Work as' : 'Focus on'} ${focusedJob.name} (Lv ${known.level}/${focusedJob.maxLevel})`,
        (life.vocation ? active.profession : life.focusJob) === known.jobId ? 'Already focused' : undefined,
        true,
      ))
    }
  }
  if (life.path) {
    out.push(opt({ type: 'embody' }, 'Embody', life.path.digestion >= 100 ? 'Fully digested' : undefined))
  }
  for (const path of content.paths) {
    if (!pathOpen(life, path.id)) continue
    const step=path.steps.find(s=>s.step===(life.path?life.path.step-1:9))
    if(!step)continue
    const known=pathKnown(life,path.id)
    const recipe=life.flags['recipe_'+path.id+'_'+step.step]
    if(life.age>=16 && (!known || !recipe || (step.ritual && !life.flags['ritual_'+path.id+'_'+step.step])))
      out.push(opt({type:'research',pathId:path.id},(known?'Research ':'Discover ')+path.name+' · Step '+step.step+' · 25 gold'+(known||life.path?'':' · closes all other paths'),life.gold<25?'Needs 25 gold':undefined))
    if (!known) continue
    if(recipe && life.age>=16 && !nextElixir(life,path.id))for(const id of step.ingredients){
      const item=content.items.find(i=>i.id===id)!
      if(!life.inventory.some(i=>i.itemId===id) && !out.some(o=>o.action.type==='source_material'&&o.action.item===id))
        out.push(opt({type:'source_material',item:id},'Commission '+item.name+' · '+item.price*2+' gold',life.inventory.length>=INVENTORY_MAX?'Your bags are full':life.gold<item.price*2?'Not enough gold':undefined))
    }
    out.push(opt({ type: 'brew', pathId: path.id }, `Brew ${path.name} elixir`, brewReason(life, path, content)))
  }
  for (const owned of life.inventory) {
    if (itemOf(owned, content)?.slot !== 'vial') continue
    const cost = owned.arcane ? drinkSanityCost(life, owned.arcane.step) : 0
    out.push(opt({ type: 'drink', uid: owned.uid }, `Drink ${itemName(owned, content)}${cost ? ` · −${cost} sanity` : ''}${losesControl(life, cost) ? ' · This could kill you' : ''}`, drinkReason(life, owned.uid, content)))
  }
  out.push(opt({ type: 'rest' }, 'Rest', life.health >= 100 && life.happiness >= 100 ? 'You are already well rested' : undefined))

  const faithUsed = life.flags.faith_year === state.world.year
  const faithReason = faithUsed ? 'Once per year' : undefined
  out.push(opt({ type: 'pray' }, `Pray (+${life.flags.pious ? 5 : 3} favour)`, faithReason))
  out.push(opt({ type: 'defy' }, 'Defy the goddess (−5 favour)', faithReason))
  const bargainReason = tooYoung(12) ?? (life.goddess.boonUsed ? 'Already bargained in this life'
    : Math.abs(life.goddess.favour) < 10 ? 'Needs favour of 10 or −10' : undefined)
  out.push(opt({ type: 'bargain' }, 'Bargain with the goddess', bargainReason))
  if (deathless(life)) out.push(opt({ type: 'depart' }, 'Walk out of the story · This life ends here', undefined, true))

  const young = tooYoung(MIN_AGE.adventure)
  if (!life.guild) {
    for (const g of content.guilds) {
      const reason = young ?? standingReason(life, -20) ??
        (meetsRequires(life, g.requires, content) ? undefined : 'Requirements not met')
      out.push(opt({ type: 'join_guild', guild: g.id }, `Join ${g.name}`, reason))
    }
  }
  life.questBoard.forEach((q, i) => {
    const t = content.quests.find((x) => x.id === q.templateId)
    out.push(opt({ type: 'quest', slot: i as 0 | 1 | 2 }, `Quest (${q.rank}): ${t?.title ?? q.templateId}${state.world.flags['war_'+life.kingdom]?' · Border contract +25% gold':''}`, young ?? standingReason(life, -20)))
  })
  if (life.guild && canRequestPromotion(life.guild)) {
    out.push(opt({ type: 'rank_trial' }, `Promotion trial: rank ${nextRank(life.guild.rank)}`, young ??
      (life.guild.rank === 'S' && !life.flags.legend_named ? 'Earn a legend name after two boss victories' : undefined)))
  }
  const myRank = life.guild ? rankIndex(life.guild.rank) : 0
  for (const d of content.duelists) {
    if (rankIndex(d.rank) > myRank + 1) continue
    out.push(opt({ type: 'duel', duelist: d.id }, `Duel ${d.name}, ${d.title}`, young))
  }
  const huntingPower = combatPower(life, content, 'expedition') + partyBonus(life)
  for (const boss of content.regions.find(r => r.kingdom === life.kingdom)?.giants ?? []) {
    out.push(opt({ type: 'hunt', target: boss.id }, `Hunt ${boss.name} · Power ${boss.power} · ${boss.power * 3} gold`,
      young ?? (life.flags['slain_' + boss.id] ? 'Already slain'
        : huntingPower + 100 < boss.power + 50 ? `Needs party power ${boss.power - 50}` : undefined)))
  }
  if (state.world.flags.void_open) {
    out.push(opt({ type: 'visit_void' }, 'Visit the Void', life.age < 16 ? 'From age 16'
      : life.flags.void_year === life.age ? 'Once a year' : undefined))
  }
  for (const d of content.dungeons) {
    if(d.id.startsWith('rift_')&&!state.world.flags[d.id])continue
    const deepest = life.deepestFloor[d.id] ?? 0
    if (d.id === STAIR) {
      if (state.world.flags.stair_known) {
        const from = startFloor(life, state.world, STAIR)
        const early = life.age < 16 ? 'From age 16' : undefined
        out.push(opt({ type: 'dive', dungeon: STAIR }, `Go down the Endless Stair (from floor ${from + 1})`, early))
        if (from > 0) out.push(opt({ type: 'dive', dungeon: STAIR, top: true }, 'Go down the Endless Stair (from the top)', early))
      }
      continue
    }
    const reason = young ??
      dungeonRankReason(life, d, content) ??
      (deepest >= d.floors
        ? 'Already conquered'
        : life.kingdom !== d.kingdom
          ? `In ${content.kingdoms.find((kingdom) => kingdom.id === d.kingdom)?.name ?? d.kingdom}: travel there first`
          : undefined)
    out.push(opt({ type: 'dive', dungeon: d.id }, `Enter ${d.name} (floor ${checkpoint(deepest) + 1}${deepest > 0 ? ` · best ${deepest}` : ''})`, reason))
  }
  out.push(...peopleOptions(life, content, opt, blocked))
  const tooYoungForShop = tooYoung(6)
  for (const item of shopStock(life, content)) {
    const cost = price(life, item, content, state.world)
    out.push(opt({ type: 'buy', item: item.id }, `Buy ${item.name} (${cost} gold)`,
      tooYoungForShop ?? standingReason(life, -20) ??
        (life.gold < cost ? 'Not enough gold' : life.inventory.length >= INVENTORY_MAX ? 'Your bags are full' : undefined), true))
  }
  for (const owned of life.inventory) {
    const item = itemOf(owned, content)
    if (!item) continue
    const sale = adjustGold(life, Math.floor(item.price / 2))
    const reason = owned.soulName ? 'It would not forgive you' : tooYoungForShop
    out.push(opt({ type: 'sell', uid: owned.uid }, `Sell ${itemName(owned, content)} (${sale} gold)`, reason, true))
  }
  for (const owned of life.inventory) {
    const item = itemOf(owned, content)
    if (!item || !['weapon', 'armor', 'accessory'].includes(item.slot)) continue
    const slot = item.slot as 'weapon' | 'armor' | 'accessory'
    if (life.equipped[slot] !== owned.uid) out.push(opt({ type: 'equip', uid: owned.uid }, `Equip ${item.name}`, tooYoungForShop, true))
  }
  for (const slot of ['weapon', 'armor', 'accessory'] as const) {
    if (life.equipped[slot]) out.push(opt({ type: 'unequip', slot }, `Put away ${slot === 'armor' ? 'armour' : slot}`, tooYoungForShop, true))
  }
  out.push(...useItemOptions(life, content, opt, tooYoungForShop))
  for (const kingdom of content.kingdoms) {
    if (kingdom.id === life.kingdom) continue
    out.push(opt(
      { type: 'travel', kingdom: kingdom.id },
      `Travel to ${kingdom.name} (${kingdom.travelCost} gold)`,
      tooYoung(12) ?? (life.gold < kingdom.travelCost ? 'Not enough gold' : undefined),
    ))
  }
  for (const property of content.properties) {
    const cost = propertyBuyPrice(life, property, content, state.world)
    const realm = content.kingdoms.find((entry) => entry.id === property.kingdom)
    const reason = tooYoung(18) ??
      (life.kingdom !== property.kingdom ? `In ${realm?.name ?? property.kingdom}: travel there first` : undefined) ??
      standingReason(life, -20) ??
      (property.minClass && (!life.class || CLASS_RANK[life.class] < CLASS_RANK[property.minClass])
        ? `Needs ${property.minClass} class` : undefined) ??
      (life.properties.length >= 5 ? 'You already own five properties' : undefined) ??
      (life.gold < cost ? 'Not enough gold' : undefined)
    out.push(opt({ type: 'buy_property', property: property.id }, `Buy ${property.name} (${cost} gold)`, reason))
  }
  for (const owned of life.properties) {
    const property = propertyOf(owned, content)
    if (!property) continue
    if (owned.level < 3) {
      const cost = propertyUpgradeCost(property, owned.level)
      const realm = content.kingdoms.find((entry) => entry.id === property.kingdom)
      out.push(opt(
        { type: 'upgrade', uid: owned.uid },
        `${property.upgrades[owned.level]} at ${property.name} (${cost} gold)`,
        (life.kingdom !== property.kingdom ? `In ${realm?.name ?? property.kingdom}: travel there first` : undefined) ??
          (life.gold < cost ? 'Not enough gold' : undefined),
      ))
    }
    if (life.home !== owned.uid) out.push(opt({ type: 'move_in', uid: owned.uid }, `Move into ${property.name}`, undefined, true))
    out.push(opt({ type: 'sell_property', uid: owned.uid }, `Sell ${property.name} (${propertySaleGold(life, owned, content)} gold)`, undefined, true))
  }
  for (const business of content.businesses) {
    const reason = tooYoung(16) ??
      standingReason(life, businessBar(life, content)) ??
      (life.businesses.length >= 3 ? 'You already own three businesses' : undefined) ??
      (life.gold < business.startCost ? 'Not enough gold' : undefined)
    out.push(opt({ type: 'start_business', business: business.id }, `Open ${business.name} (${business.startCost} gold)`, reason))
  }
  for (const owned of life.businesses) {
    const business = businessOf(owned, content)
    if (!business) continue
    out.push(opt(
      { type: 'manage', uid: owned.uid },
      `Manage ${business.name} (level ${owned.level})`,
      owned.level >= 5 ? 'Already at level 5' : undefined,
    ))
    out.push(opt({ type: 'sell_business', uid: owned.uid }, `Sell ${business.name} (${businessSaleGold(life, owned, content)} gold)`, undefined, true))
  }
  if (life.raceId === 'slime') {
    const budCount = life.people.filter((person) => person.alive && person.bud).length
    const reason = life.evolution.stage < 1 ? 'Needs evolution stage 1' :
      (life.cooldowns.bud ?? 0) > life.age ? `Available at age ${life.cooldowns.bud}` :
        budCount >= 6 ? 'You already have six living buds' : undefined
    out.push(opt({ type: 'bud' }, 'Bud', reason))
  }
  if (content.races.find((race) => race.id === life.raceId)?.family === 'monstrous' && !life.flags.soul_bonded) {
    for (const person of life.people.filter((entry) => entry.alive)) {
      out.push(opt({ type: 'soul_bond', person: person.id }, `Form a soul bond with ${person.name}`,
        person.affinity < 80 ? 'Needs affinity 80' : undefined))
    }
  }
  return out
}


function useItemOptions(
  life: Life,
  content: Content,
  opt?: (action: Action, label: string, reason?: string, free?: boolean) => ActionOption,
  reason?: string,
): ActionOption[] {
  return life.inventory.flatMap((owned) => {
    const item = itemOf(owned, content)
    if (!item || item.slot !== 'consumable') return []
    return [opt
      ? opt({ type: 'use_item', uid: owned.uid }, `Use ${item.name}`, reason, true)
      : { action: { type: 'use_item', uid: owned.uid }, label: `Use ${item.name}`, enabled: life.alive }]
  })
}

const GIFT_COST = 20
const WEDDING_COST = 100
const MAX_ACQUAINTANCES = 12
const MAX_PARTY = 3
const MAX_CHILDREN = 6
const SOCIAL: Role[] = ['friend', 'rival', 'lover']

/** The oldest age at which someone of this race starts a family (ageless races: 300). */
export function fertileMax(raceId: string, content: Content): number {
  const lifespan = content.races.find((r) => r.id === raceId)?.lifespan ?? 75
  // Short-lived races still get a fair stretch of adulthood.
  return lifespan === 0 ? 300 : Math.max(35, Math.floor(0.6 * lifespan))
}

/** The People menu: meet, talk, gifts, romance, family and party, in display order. */
function peopleOptions(
  life: Life,
  content: Content,
  opt: (action: Action, label: string, reason?: string) => ActionOption,
  freeBlock: string | undefined,
): ActionOption[] {
  const out: ActionOption[] = []
  const living = life.people.filter((p) => p.alive)
  const young = (min: number, ...ages: number[]) => ([life.age, ...ages].some((a) => a < min) ? `Too young · from age ${min}` : undefined)
  const acquaintances = living.filter((p) => SOCIAL.includes(p.role)).length
  const giftCost = hasSkill(life, 'infinite_pantry') ? 0 : GIFT_COST
  out.push(opt({ type: 'meet' }, 'Meet someone', young(6) ?? (acquaintances >= MAX_ACQUAINTANCES ? 'Too many friends to keep up with' : undefined)))
  for (const p of living) out.push(opt({ type: 'talk', person: p.id }, `Talk with ${p.name} (${p.role}, ${p.affinity})`, young(3)))
  for (const p of living) {
    out.push(opt({ type: 'gift', person: p.id }, `Give ${p.name} a gift (${giftCost} gold)`, young(3) ?? (life.gold < giftCost ? 'Not enough gold' : undefined)))
  }
  const partnered = living.some((p) => p.role === 'lover' || p.role === 'spouse')
  if (!partnered) {
    for (const p of living.filter((x) => x.role === 'friend')) {
      const stranger = life.raceId === 'goblin'
        ? !p.tribeMember
        : content.races.find((race) => race.id === p.raceId)?.family !== content.races.find((race) => race.id === life.raceId)?.family
      out.push(opt({ type: 'confess', person: p.id }, `Confess to ${p.name}`, young(16, personAge(life, p)) ??
        (stranger ? standingReason(life, 40) : undefined) ??
        (p.affinity < 50 ? 'Not close enough' : undefined)))
    }
  }
  const married = living.some((p) => p.role === 'spouse')
  for (const p of married ? [] : living.filter((x) => x.role === 'lover')) {
    const outsider = life.raceId === 'goblin'
      ? !p.tribeMember
      : content.races.find((race) => race.id === p.raceId)?.family !== content.races.find((race) => race.id === life.raceId)?.family
    const tribalMarriage = life.raceId === 'goblin' && p.tribeMember
    const reason = young(18, personAge(life, p)) ??
      (outsider && !tribalMarriage ? standingReason(life, 40) : undefined) ??
      (p.affinity < 70 ? 'Not close enough' : life.gold < WEDDING_COST ? 'Not enough gold' : undefined)
    out.push(opt({ type: 'marry', person: p.id }, `Marry ${p.name} (${WEDDING_COST} gold)`, reason))
  }
  const spouse = living.find((p) => p.role === 'spouse')
  if (spouse) {
    const spouseAge = personAge(life, spouse)
    const reason =
      young(18, spouseAge) ??
      (life.age > fertileMax(life.raceId, content) || spouseAge > fertileMax(spouse.raceId, content)
        ? 'Too old'
        : living.filter((p) => p.role === 'child').length >= MAX_CHILDREN
          ? 'Your home is full'
          : undefined)
    out.push(opt({ type: 'family' }, 'Start a family', reason))
  }
  const partySize = living.filter((p) => p.inParty).length
  for (const p of living) {
    if (p.inParty || p.role === 'rival' || personAge(life, p) < 15) continue
    const reason = young(15) ?? (p.affinity < 40 ? 'Not close enough' : partySize >= MAX_PARTY ? 'Party is full' : undefined)
    out.push(opt({ type: 'invite', person: p.id }, `Invite ${p.name} to your party`, reason))
  }
  for (const p of living.filter((x) => x.inParty)) {
    const o: ActionOption = { action: { type: 'dismiss', person: p.id }, label: `Dismiss ${p.name} from your party`, enabled: true }
    out.push(freeBlock === undefined ? o : { ...o, enabled: false, reason: freeBlock })
  }
  return out
}

const updatePerson = (life: Life, id: string, fn: (p: Person) => Person): Life => ({
  ...life,
  people: life.people.map((p) => (p.id === id ? fn(p) : p)),
})

/** End the dive, turning its loot and xp into gold and experience. */
function bankDive(life: Life, content: Content, logs: string[]): Life {
  const dive = life.dive!
  const d = content.dungeons.find((x) => x.id === dive.dungeonId)
  logs.push(`You left ${d?.name ?? dive.dungeonId} with ${dive.loot} gold.`)
  let banked: Life = { ...life, gold: life.gold + adjustGold(life, dive.loot), dive: undefined }
  for (const itemId of dive.items) {
    const item = content.items.find((candidate) => candidate.id === itemId)
    if (!item) continue
    const added = addItem(banked, itemId, content)
    if (added.added) banked = added.life
    else {
      const gold = Math.floor(item.price / 2)
      banked = { ...banked, gold: banked.gold + adjustGold(banked, gold) }
      logs.push(`Your bags were full, so you sold ${item.name} for ${gold} gold.`)
    }
  }
  const r = gainXp(banked, dive.xp, content)
  logs.push(...r.logs)
  return r.life
}

function deadlyDive(life: Life, content: Content, logs: string[]): Life {
  if (hasSkill(life, 'quiet_step')) {
    logs.push('Driven back, you escaped by a quiet side passage.')
    return bankDive(life, content, logs)
  }
  if (traitsOf(life).escape && life.age - Number(life.flags.slipped_away ?? -10) >= 10) {
    logs.push('You found the way out before the floor closed.')
    return bankDive({ ...life, flags: { ...life.flags, slipped_away: life.age } }, content, logs)
  }
  if (life.flags.goddess_fight) {
    logs.push('The goddess turned the deadly blow aside.')
    return bankDive({ ...life, health: Math.max(1, life.health), flags: { ...life.flags, goddess_fight: false } }, content, logs)
  }
  const saved = hasSkill(life, 'second_wind') && !life.flags.second_wind_used
  if (saved) {
    logs.push('Second Wind pulled you back from death.')
    return bankDive(shake({ ...life, health: 10, flags: { ...life.flags, second_wind_used: true } }), content, logs)
  }
  const party = life.people.filter((p) => p.alive && p.inParty)
  if (party.length === 0) return { ...life, health: 0 }
  const fallen = party.reduce((best, p) => (p.affinity > best.affinity ? p : best))
  logs.push(`${fallen.name} fell holding the line so you could escape.`)
  const spared: Life = {
    ...updatePerson(life, fallen.id, (p) => ({ ...p, alive: false, inParty: false, diedAt: life.age })),
    ...(fallen.role === 'spouse' ? { flags: { ...life.flags, married: false, widowed: true } } : {}),
    health: 10,
    happiness: clamp(life.happiness - 20, 0, 100),
  }
  return bankDive(shake(spared), content, logs)
}

function rollLoot(life: Life, content: Content, rng: Rng, floor: number, logs: string[]): Life {
  const dive = life.dive!
  const dungeon = content.dungeons.find((d) => d.id === dive.dungeonId)!
  if (dungeon.loot.length === 0 || !rng.chance(Math.min(0.3, 0.08 + 0.01 * floor))) return life
  const itemId = dungeon.loot[rng.int(0, dungeon.loot.length - 1)]
  const item = content.items.find((candidate) => candidate.id === itemId)
  if (!item) return life
  logs.push(`You found ${item.name}.`)
  return { ...life, dive: { ...dive, items: [...dive.items, itemId] } }
}

/** Resolve the next floor of the current dive. */
function diveFloor(life: Life, content: Content, rng: Rng, logs: string[], world: GameState['world']): Life {
  const dive = life.dive!
  const d = content.dungeons.find((x) => x.id === dive.dungeonId)!
  const floor = dive.floor + 1
  const foe = encounter(content.regions, d, floor, life.age,life)
  if(foe) life={...life,flags:{...life.flags,['seen_'+foe.id]:true}}
  if (foe) logs.push(`${foe.mythical ? 'Mythical encounter' : 'Encounter'}: ${foe.name}.`)
  const r = resolveFloor(life, content, d, floor, rng, worldDangerMod(life, world, content, d.kingdom))
  if (r.kind === 'deadly') return deadlyDive(life, content, logs)
  if (r.kind === 'retreat') {
    logs.push(`Floor ${floor}: you were driven back.`)
    const hurt = { ...life, health: clamp(life.health - reduceLoss(r.healthLoss, life, content), 0, 100) }
    return hurt.health <= 0 ? hurt : bankDive(hurt, content, logs)
  }
  const deeper = floor > (life.deepestFloor[d.id] ?? 0)
  // The Stair never closes, so each of its floors pays once in a life.
  const pays = deeper || d.id !== STAIR
  const gold = pays ? r.gold : 0
  let next: Life = {
    ...life,
    health: clamp(life.health - reduceLoss(r.healthLoss, life, content), 0, 100),
    dive: { ...dive, floor, loot: dive.loot + gold, xp: dive.xp + (pays ? r.xp : 0) },
    people: life.people.map((p) =>
      pays && p.alive && p.inParty ? { ...withAffinity(p, 2).person, power: Math.min(150, p.power + 1) } : p,
    ),
  }
  logs.push(`Floor ${floor} cleared (+${gold} gold).`)
  if (deeper) {
    next.deepestFloor = { ...next.deepestFloor, [d.id]: floor }
    if (next.guild && d.id !== STAIR) next.guild = { ...next.guild, reputation: next.guild.reputation + 5 * floor }
  }
  if (pays) next = rollLoot(next, content, rng, floor, logs)
  if (d.id !== STAIR && !next.magic.awakened && !next.flags.magic_spring_queued && rng.chance(0.02)) {
    next.flags = { ...next.flags, magic_spring_ready: true }
  }
  if (next.health <= 0) return next
  if (floor >= d.floors) {
    next.flags = { ...next.flags, [`conquered_${d.id}`]: true, conquered_any: true }
    logs.push(`You conquered ${d.name}!`)
    next = bankDive(next, content, logs)
  }
  return next
}

function winBoss(life: Life, content: Content, boss: Boss, rng: Rng, logs: string[]): Life {
  const dive = life.dive!
  const dungeon = content.dungeons.find((x) => x.id === dive.dungeonId)!
  const baseGold = dungeon.goldPerFloor * boss.floor
  let next: Life = {
    ...life,
    dive: {
      ...dive,
      floor: boss.floor,
      loot: dive.loot + baseGold + boss.gold,
      xp: dive.xp + 15 * boss.floor,
      items: boss.item ? [...dive.items, boss.item] : dive.items,
    },
    flags: {
      ...life.flags,
      [`boss_${boss.dungeon}_${boss.floor}`]: true,
      ...(threatRank(boss.power) === 'Calamity' || threatRank(boss.power) === 'Cataclysm' ? { slew_calamity: true } : {}),
    },
    people: life.people.map((p) => p.alive && p.inParty ? { ...withAffinity(p, 2).person, power: Math.min(150, p.power + 1) } : p),
  }
  logs.push(`You defeated ${boss.name} on floor ${boss.floor}!`)
  logs.push(`Floor ${boss.floor} cleared (+${baseGold} gold).`)
  if (boss.floor > (life.deepestFloor[dungeon.id] ?? 0)) {
    next.deepestFloor = { ...next.deepestFloor, [dungeon.id]: boss.floor }
    if (next.guild) next.guild = { ...next.guild, reputation: next.guild.reputation + 5 * boss.floor }
  }
  if (boss.item) {
    const item = content.items.find((candidate) => candidate.id === boss.item)
    if (item) logs.push(`You found ${item.name}.`)
    else next = { ...next, dive: { ...next.dive!, items: next.dive!.items.filter((id) => id !== boss.item) } }
  }
  next = rollLoot(next, content, rng, boss.floor, logs)
  if (boss.floor >= dungeon.floors) {
    next.flags = { ...next.flags, [`conquered_${dungeon.id}`]: true, conquered_any: true }
    logs.push(`You conquered ${dungeon.name}!`)
    next = bankDive(next, content, logs)
  }
  return next
}

function bossAction(life: Life, content: Content, boss: Boss, type: 'fight' | 'trick', rng: Rng, logs: string[]): Life {
  const result = type === 'fight'
    ? resolveBossFight(life, content, boss, rng)
    : resolveBossTrick(life, content, boss, rng)
  const resolvedLife = 'fateUsed' in result && result.fateUsed
    ? { ...life, flags: { ...life.flags, fates_favor_used: true } }
    : life
  if (result.kind === 'win') return winBoss(resolvedLife, content, boss, rng, logs)
  if (result.kind === 'deadly') return deadlyDive(resolvedLife, content, logs)
  logs.push(`You were driven back by ${boss.name}.`)
  const hurt = { ...resolvedLife, health: clamp(resolvedLife.health - reduceLoss(result.healthLoss, resolvedLife, content), 0, 100) }
  return bankDive(hurt, content, logs)
}

/** Health 0 after an action ends the life with this cause. */
const DEATH_CAUSE: Partial<Record<Action['type'], string>> = {
  hunt: 'quest',
  quest: 'quest', duel: 'duel', dive: 'dungeon', dive_deeper: 'dungeon', boss_fight: 'dungeon', boss_trick: 'dungeon',
}

const same = (a: Action, b: Action) => a.type===b.type && JSON.stringify(a) === JSON.stringify(b)

/** Spend the listed AP cost. Throws Error(reason) for an unavailable action. Pure. */
export function performAction(
  state: GameState,
  content: Content,
  action: Action,
): { state: GameState; logs: string[] } {
  if(action.type==='routine'){
    if(!state.life.alive || state.pending.length || state.life.dive || action.entries.length>15 ||
      action.entries.some(key=>!Object.hasOwn(routineLabels,key))) throw Error('Unavailable routine')
    return {state:{...state,life:{...state.life,routine:[...action.entries]}},logs:[]}
  }
  if(action.type==='customize'){
    if(!state.life.alive || state.pending.length || state.life.dive || action.look.length!==counts.length ||
      !counts.every((limit,i)=>Number.isInteger(action.look[i]) && action.look[i]>=0 && action.look[i]<limit))throw Error('Unavailable appearance')
    return {state:{...state,life:{...state.life,appearance:[...action.look]}},logs:[]}
  }
  const option = availableActions(state, content).find((o) => same(o.action, action))
  if (!option) throw new Error('Unknown action')
  return resolveAction(state,content,option)
}

/** Routines and simulations select from the current legal menu exactly once. */
export function chooseAvailable(state:GameState,content:Content,pick:(enabled:ActionOption[])=>ActionOption|undefined){
  const enabled=availableActions(state,content).filter(o=>o.enabled)
  const option=pick(enabled)
  if(!option)return
  if(!enabled.includes(option))throw Error('Unknown action')
  return resolveAction(state,content,option)
}

function resolveAction(state:GameState,content:Content,option:ActionOption){
  const {action}=option
  if (!option.enabled) throw new Error(option.reason)

  let life: Life = { ...state.life, stats: { ...state.life.stats }, mastery: { ...state.life.mastery } }
  let rngState = state.rngState
  const logs: string[] = []
  let pending = state.pending
  const school = 'school' in action ? content.schools.find((s) => s.id === action.school)! : undefined

  switch (action.type) {
    case 'enroll':
      life.enrollment=action.school
      life.enrolledAt=life.age
      logs.push('You enrolled in '+school!.name+'. Graduation at rank '+school!.maxRank+'.')
      break
    case 'theory':
      life.theory=(life.theory??0)+1
      logs.push('Magical theory '+life.theory+'/5. Your magic is still dormant.')
      break
    case 'awaken': {
      const rng=rngFromState(rngState)
      life.flags={...life.flags,awakening_year:life.age}
      if(rng.chance(0.2))pending=['magic_mana_stirs']
      logs.push(pending.length?'Mana stirred within you.':'The water stayed still. Try again next year.')
      rngState=rng.state()
      break
    }
    case 'weapon_drill': break
    case 'transcend': {
      const skill=content.skills.find(s=>s.id===action.id)!
      life.flags={...life.flags,higher_calling:skill.name,calling_waiting:false}
      life.skills=[...life.skills,{skillId:skill.id,tier:skill.tier}]
      life=evolveClass(life,skill.id,content)
      logs.push('You ascended as '+skill.name+'. '+skill.text)
      break
    }
    case 'defer_calling': life=deferCalling(life,content); break
    case 'ascend': pending=[action.event]; break
    case 'research': {
      const n=life.path?life.path.step-1:9
      life.gold-=25
      life.flags={...life.flags,['path_known_'+action.pathId]:true,['recipe_'+action.pathId+'_'+n]:true}
      if(n===5)life.flags['ritual_'+action.pathId+'_5']=true
      logs.push('A mentor taught you the Step '+n+' formula. Find the materials or commission them here.')
      break
    }
    case 'source_material': {
      const item=content.items.find(i=>i.id===action.item)!
      life=addItem(life,item.id,content).life
      life.gold-=item.price*2
      logs.push('Received '+item.name+'.')
      break
    }
    case 'learn_job': {
      const learned = content.jobs.find((entry) => entry.id === action.job)!
      life = {
        ...life,
        gold: Math.max(0, life.gold - jobCost(learned)),
        jobs: [...life.jobs, { jobId: learned.id, level: 0 }],
      }
      logs.push(`You began training as a ${learned.name}.`)
      break
    }
    case 'focus_job': {
      life = focusRole(life,content,action.job)
      if (life.vocation) life = focusRole(life,content,classId(life)!)
      logs.push((life.vocation ? 'You now work as a ' : 'Now focusing on ') + content.jobs.find(j => j.id === action.job)!.name + '.')
      break
    }
    case 'keep_class':
      life = keepClass(life)
      if (needsMagic(life) && !pending.includes('magic_mana_stirs')) pending = ['magic_mana_stirs', ...pending]
      logs.push('You are a ' + content.jobs.find(j => j.id === classId(life))!.name + ' for life.')
      break
    case 'reroll_class': {
      const rng = rngFromState(rngState)
      const result = rerollClass(life, content, rng)
      life = result.life
      logs.push(...result.logs)
      rngState = rng.state()
      break
    }
    case 'evolve_class': {
      const old = content.jobs.find(j => j.id === classId(life))!.name
      life = evolveClass(life, action.job, content)
      if (needsMagic(life)) pending = ['magic_mana_stirs', ...pending]
      logs.push(old + ' became ' + content.jobs.find(j => j.id === action.job)!.name + '.')
      // Levels earned while waiting at the old limit arrive now.
      const caught = gainXp(life, 0, content)
      life = caught.life
      logs.push(...caught.logs)
      break
    }
    case 'choose_class': {
      if (!life.jobs.some(j => j.jobId === action.job)) life.jobs = [...life.jobs,{jobId:action.job,level:0}]
      life = focusRole(life,content,action.job)
      life.flags = {...life.flags,class_chosen:true}
      logs.push('You declared your class — ' + content.jobs.find(j => j.id === action.job)!.name + '.')
      break
    }
    case 'brew': {
      const result = brewPath(life, action.pathId, content)
      life = result.life
      logs.push(...result.logs)
      break
    }
    case 'drink': {
      const result = drinkVial(life, action.uid, content)
      life = result.life
      const story = climbCard(life, content)
      if (story) pending = [...pending, story]
      logs.push(...result.logs)
      break
    }
    case 'embody': {
      life = embody(life)
      logs.push(`You practised your role: ${pathStep(life, content)?.role}. Digestion ${life.path!.digestion}%.`)
      break
    }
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
    case 'drill': {
      const move = content.techniques.find(t => t.school === action.school && life.techniques.includes(t.id))!
      life.mana -= adjustManaCost(life, move.manaCost)
      logs.push(`You practiced ${move.name} under field conditions.`)
      break
    }
    case 'study': {
      const m = progressOf(life, school!)
      const progress = Math.min(100, m.progress + studyGain(life, school!))
      life.mastery[school!.id] = { rank: m.rank, progress }
      if (progress === 100) life.flags = {...life.flags, bench_trial:true}
      logs.push(`You studied ${school!.name} (${progress}/100).`)
      break
    }
    case 'trial': {
      life.flags = {...life.flags,bench_trial:true}
      const m = progressOf(life, school!)
      const rng = rngFromState(rngState)
      const title = masteryTitle(school!, m.rank + 1)
      const check = rollCheck(life, { stat: school!.stat, dc: trialDc(m.rank) }, rng, content)
      if (check.fateUsed) life.flags = { ...life.flags, fates_favor_used: true }
      if (check.success) {
        life.mastery[school!.id] = { rank: m.rank + 1, progress: 0 }
        if(m.rank+1===school!.maxRank){
          life.enrollment=undefined
          life.enrolledAt=undefined
          logs.push('You graduated from '+school!.name+'. You can enroll again.')
        }
        logs.push(`You passed the trial: ${school!.name} ${title}!`)
      } else {
        life.mastery[school!.id] = { rank: m.rank, progress: hasSkill(life, 'ledger_mind') ? 75 : 50 }
        logs.push(`You failed the ${title} trial. Not this time.`)
      }
      rngState = rng.state()
      break
    }
    case 'train_class':
    case 'level_job': {
      const active = roles(life,content)
      const training = action.type === 'train_class'
      const id = training ? active.combat : active.profession ?? active.combat
      const job = content.jobs.find(j => j.id === id)!
      life = focusRole(life,content,job.id)
      // Two points of training beat two paid contracts. Work at a job pays its own XP in full.
      const base = 40 + Math.floor(effectiveStat(life, job.primary, content) / 2)
      const gain = training ? base * 2 : active.profession ? base : Math.floor(base / 2)
      const level = life.jobs.find(entry => entry.jobId === job.id)!.level
      const wages = training ? 0 : adjustGold(life, withWage(life, 6 + 2 * level + (hasSkill(life,'divine_merchant')?25:0)))
      life.gold += wages
      const r = level>=levelCap(life,job.id,content) || characterLevel(life)>=100 && !(life.vocation && active.profession===id) ? {life,logs:[],earned:0} : gainXp(life, gain, content)
      const earned = r.earned
      const activity = training ? 'You trained as a ' : active.profession ? 'You worked as a ' : isPeaceful(life) ? 'You finished a commission as a ' : 'You completed a contract as a '
      logs.push(activity + job.name + ' (+' + earned + ' XP' + (training ? '' : ', +' + wages + ' gold') + ').')
      life = r.life
      if (life.vocation) life = focusRole(life,content,classId(life)!)
      logs.push(...r.logs)
      // Everyday work is practice for a peaceful class.
      if (!training && active.profession && isPeaceful(life)) {
        const practice = gainXp(life, Math.floor(gain / 2), content)
        life = practice.life
        logs.push(...practice.logs)
      }
      break
    }
    case 'rest':
      life.health = clamp(life.health + (hasSkill(life,'lesson_elowen')?15:10), 0, 100)
      life.happiness = clamp(life.happiness + 5, 0, 100)
      logs.push('You rested.')
      break
    case 'pray': {
      life = changeFavour(life, life.flags.pious ? 5 : 3)
      life.flags = { ...life.flags, faith_year: state.world.year }
      logs.push(`You prayed. The goddess's favour is ${life.goddess.favour}.`)
      break
    }
    case 'defy': {
      life = changeFavour(life, -5)
      life.flags = { ...life.flags, faith_year: state.world.year }
      logs.push(`You defied the goddess. Her favour is ${life.goddess.favour}.`)
      break
    }
    case 'depart':
      life = { ...life, alive: false, deathCause: 'departed', finalMoment: 'The open road' }
      pending = []
      logs.push('You put down your name, neatly, where somebody would find it. Then you walked until nobody could say how far you had gone.')
      break
    case 'bargain': {
      if (!canBargain(life) || bargainPriceOptions(life).every((price) => !price.enabled)) throw new Error('No price can be paid')
      life = { ...life, goddess: { ...life.goddess, boonUsed: true } }
      pending = ['goddess_bargain', ...pending]
      logs.push('The goddess appeared, wearing a familiar face.')
      break
    }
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
      const check = rollCheck(life, { stat: t.stat, dc: n.dc }, rng, content)
      if (check.fateUsed) life.flags = { ...life.flags, fates_favor_used: true }
      if (check.success) {
        const reward = adjustGold(life, Math.round(n.gold * (1 + 0.1 * standingTierValue(life))*(state.world.flags['war_'+life.kingdom]?1.25:1)))
        life.gold += reward
        life.guild = { ...life.guild!, reputation: life.guild!.reputation + n.rep }
        logs.push(`Quest done: ${t.title} (+${reward} gold, +${n.rep} rep).`)
        const r = gainXp(life, n.xp, content)
        life = r.life
        logs.push(...r.logs)
      } else {
        life.health = clamp(life.health - reduceLoss(n.risk, life, content), 0, 100)
        logs.push(`Quest failed: ${t.title}.`)
      }
      rngState = rng.state()
      break
    }
    case 'rank_trial': {
      const guild = life.guild!
      const g = content.guilds.find((x) => x.id === guild.guildId)!
      const rng = rngFromState(rngState)
      const check = rollCheck(life, { stat: g.stat, dc: promotionDc(guild.rank) }, rng, content)
      if (check.fateUsed) life.flags = { ...life.flags, fates_favor_used: true }
      if (check.success) {
        life.shopRank ??= guild.rank
        life.guild = { ...guild, rank: nextRank(guild.rank) }
        life = reactToRise(life)
        logs.push(`Promoted to rank ${nextRank(guild.rank)}!`)
      } else {
        life.guild = { ...guild, reputation: Math.floor(guild.reputation * 0.9) }
        logs.push('The examiners were not convinced.')
      }
      rngState = rng.state()
      break
    }
    case 'hunt': {
      const boss = content.regions.flatMap(r => r.giants).find(b => b.id === action.target)!
      const rng = rngFromState(rngState)
      const score = rng.d100() + combatPower(life, content, 'expedition') + partyBonus(life) - boss.power
      if (score >= 50) {
        const gold = adjustGold(life, boss.power * 3)
        life.gold += gold
        life.flags = { ...life.flags, ['slain_' + boss.id]: true }
        logs.push(`You slew ${boss.name} (+${gold} gold).`)
      } else {
        const loss = reduceLoss(rng.int(25, 50), life, content)
        life.health = clamp(life.health - loss, 0, 100)
        logs.push(`${boss.name} drove you back (−${loss} health).`)
      }
      rngState = rng.state()
      break
    }
    case 'duel': {
      const d = content.duelists.find((x) => x.id === action.duelist)!
      const rng = rngFromState(rngState)
      const r = resolveDuel(life, content, d, rng)
      life.flags={...life.flags,lost_duels:r.won?0:Number(life.flags.lost_duels??0)+1}
      rngState = rng.state()
      if (r.won) {
        const purse = adjustGold(life, d.purse)
        life.gold += purse
        const flag = `beat_${d.id}`
        if (!life.flags[flag]) {
          life.flags = { ...life.flags, [flag]: true }
          if (life.guild) life.guild = { ...life.guild, reputation: life.guild.reputation + d.rep }
        }
        logs.push(`You beat ${d.name} in a duel (+${purse} gold).`)
      } else {
        life.health = clamp(life.health - reduceLoss(r.healthLoss, life, content), 0, 100)
        logs.push(`${d.name} beat you in a duel.`)
      }
      break
    }
    case 'dive': {
      const d = content.dungeons.find((x) => x.id === action.dungeon)!
      life.dive = { dungeonId: d.id, floor: action.top ? 0 : startFloor(life, state.world, d.id), loot: 0, xp: 0, items: [] }
      const rng = rngFromState(rngState)
      life = diveFloor(life, content, rng, logs, state.world)
      rngState = rng.state()
      break
    }
    case 'visit_void':
      life.flags = { ...life.flags, void_year: life.age, ...doorFlags(state.world, life) }
      pending = [nextVoidCard(state, content)]
      logs.push(state.world.flags.tomorrow_came ? 'You went down to see the town. It has a tomorrow now, and is using it.' : 'You went down to a day that has not happened yet.')
      break
    case 'dive_deeper': {
      const rng = rngFromState(rngState)
      life = diveFloor(life, content, rng, logs, state.world)
      rngState = rng.state()
      break
    }
    case 'dive_retreat':
      life = bankDive(life, content, logs)
      break
    case 'meet': {
      const rng = rngFromState(rngState)
      const p = makePerson(life, content, rng, 'friend')
      life.people = [...life.people, p]
      logs.push(`You met ${p.name}.`)
      rngState = rng.state()
      break
    }
    case 'talk':
    case 'gift': {
      const rng = rngFromState(rngState)
      const gain = (action.type === 'talk' ? rng.int(3, 8) : rng.int(8, 15)) * (hasSkill(life, 'kindred_heart') ? 2 : 1) + (traitsOf(life).bond ?? 0)
      if (action.type === 'gift') life.gold -= (hasSkill(life, 'infinite_pantry') ? 0 : GIFT_COST)
      life = updatePerson(life, action.person, (p) => {
        const r = withAffinity(p, gain, action.type === 'gift' ? 'gift' : 'normal')
        logs.push(action.type === 'talk' ? `You spent time with ${p.name}.` : `You gave ${p.name} a gift.`, ...r.logs)
        return r.person
      })
      rngState = rng.state()
      break
    }
    case 'confess': {
      const rng = rngFromState(rngState)
      const p = life.people.find((x) => x.id === action.person)!
      const check = rollCheck(life, { stat: 'cha', dc: 40 - Math.floor(p.affinity / 5) }, rng, content)
      const ok = check.success
      life = updatePerson(life, p.id, (x) =>
        ok ? { ...withAffinity(x, 10).person, role: 'lover' } : withAffinity(x, -15).person,
      )
      logs.push(ok ? `${p.name} said yes.` : `${p.name} let you down gently.`)
      if (check.fateUsed) life.flags = { ...life.flags, fates_favor_used: true }
      rngState = rng.state()
      break
    }
    case 'marry': {
      const p = life.people.find((x) => x.id === action.person)!
      life = updatePerson(life, p.id, (x) => ({ ...withAffinity(x, 10).person, role: 'spouse' }))
      life.gold -= WEDDING_COST
      life.flags = { ...life.flags, married: true }
      logs.push(`You married ${p.name}.`)
      break
    }
    case 'family': {
      const rng = rngFromState(rngState)
      if (rng.chance(0.5)) {
        const spouse = life.people.find((p) => p.alive && p.role === 'spouse')!
        const raceId = life.raceId === 'goblin' ? 'goblin' : rng.chance(0.5) ? life.raceId : spouse.raceId
        const child = makePerson(life, content, rng, 'child', {
          age: 0,
          raceId,
          affinity: 60,
          ...(life.raceId === 'goblin' ? { tribeMember: true } : {}),
        })
        life.people = [...life.people, child]
        logs.push(`A child joined your family: ${child.name}.`)
      } else {
        logs.push('Not this year.')
      }
      rngState = rng.state()
      break
    }
    case 'bud': {
      const rng = rngFromState(rngState)
      const bud = makePerson(life, content, rng, 'child', { age: 0, raceId: 'slime', affinity: 60 })
      life.people = [...life.people, { ...bud, bud: true }]
      life.cooldowns = { ...life.cooldowns, bud: life.age + 5 }
      logs.push('A small piece of you broke away and looked back at you. A bud.')
      rngState = rng.state()
      break
    }
    case 'soul_bond': {
      const person = life.people.find((entry) => entry.id === action.person)!
      life = updatePerson(life, person.id, (entry) => ({ ...entry, bonded: true }))
      life.flags = { ...life.flags, soul_bonded: true }
      logs.push(`You and ${person.name} formed a soul bond.`)
      break
    }
    case 'invite': {
      const p = life.people.find((x) => x.id === action.person)!
      life = updatePerson(life, p.id, (x) => ({ ...x, inParty: true }))
      logs.push(`${p.name} joined your party.`)
      break
    }
    case 'dismiss': {
      const p = life.people.find((x) => x.id === action.person)!
      life = updatePerson(life, p.id, (x) => ({ ...x, inParty: false }))
      logs.push(`${p.name} left your party.`)
      break
    }
    case 'buy': {
      const item = content.items.find((candidate) => candidate.id === action.item)!
      const cost = price(life, item, content, state.world)
      const added = addItem({ ...life, gold: life.gold - cost }, item.id, content)
      life = added.life
      logs.push(`You bought ${item.name}.`)
      break
    }
    case 'sell': {
      const owned = life.inventory.find((item) => item.uid === action.uid)!
      const item = itemOf(owned, content)!
      const equipped = { ...life.equipped }
      for (const slot of ['weapon', 'armor', 'accessory'] as const) if (equipped[slot] === owned.uid) delete equipped[slot]
      const gold = adjustGold(life, Math.floor(item.price / 2))
      life = { ...life, gold: life.gold + gold, equipped, inventory: life.inventory.filter((item) => item.uid !== owned.uid) }
      logs.push(`You sold ${item.name} for ${gold} gold.`)
      break
    }
    case 'equip': {
      const owned = life.inventory.find((item) => item.uid === action.uid)!
      const item = itemOf(owned, content)!
      const slot = item.slot as 'weapon' | 'armor' | 'accessory'
      life = { ...life, equipped: { ...life.equipped, [slot]: owned.uid } }
      logs.push(`You equipped ${item.name}.`)
      break
    }
    case 'unequip': {
      const equipped = { ...life.equipped }
      delete equipped[action.slot]
      life = { ...life, equipped }
      logs.push(`You put away ${action.slot}.`)
      break
    }
    case 'use_item': {
      const owned = life.inventory.find((item) => item.uid === action.uid)!
      const item = itemOf(owned, content)!
      const use = item.use!
      life = {
        ...life,
        health: clamp(life.health + (use.health ?? 0), 0, 100),
        mana: clamp(life.mana + (use.mana ?? 0), 0, life.manaMax),
        happiness: clamp(life.happiness + (use.happiness ?? 0), 0, 100),
        inventory: life.inventory.filter((entry) => entry.uid !== owned.uid),
      }
      logs.push(`You used ${item.name}.`)
      break
    }
    case 'boss_fight':
    case 'boss_trick': {
      const boss = bossAhead(life, content)!
      const rng = rngFromState(rngState)
      life = bossAction(life, content, boss, action.type === 'boss_fight' ? 'fight' : 'trick', rng, logs)
      rngState = rng.state()
      break
    }
    case 'travel': {
      const kingdom = content.kingdoms.find((entry) => entry.id === action.kingdom)!
      life = {
        ...life, kingdom: kingdom.id, gold: life.gold - kingdom.travelCost,
        flags: { ...life.flags, [`been_${life.kingdom}`]: true, [`been_${kingdom.id}`]: true },
      }
      logs.push(`You travelled to ${kingdom.name}.`)
      const arrival = content.eventsById.get(`world_arrive_${kingdom.id}`)
      if (arrival && !life.seenEvents.includes(arrival.id) && meetsRequires(life, arrival.requires, content)) {
        pending = [arrival.id]
      }
      break
    }
    case 'buy_property': {
      const property = content.properties.find((entry) => entry.id === action.property)!
      const cost = propertyBuyPrice(life, property, content, state.world)
      const owned = { uid: `h${life.nextHoldingUid}`, propertyId: property.id, level: 0, unpaid: 0, paid: cost }
      life = {
        ...life,
        gold: life.gold - cost,
        properties: [...life.properties, owned],
        home: life.properties.length === 0 ? owned.uid : life.home,
        nextHoldingUid: life.nextHoldingUid + 1,
      }
      life = updateHoldingFlags(life)
      logs.push(`You bought ${property.name}.`)
      break
    }
    case 'upgrade': {
      const owned = life.properties.find((entry) => entry.uid === action.uid)!
      const property = propertyOf(owned, content)!
      const cost = propertyUpgradeCost(property, owned.level)
      life = {
        ...life,
        gold: life.gold - cost,
        properties: life.properties.map((entry) => entry.uid === action.uid ? { ...entry, level: entry.level + 1 } : entry),
      }
      logs.push(`${property.upgrades[owned.level]} at ${property.name} is finished.`)
      break
    }
    case 'move_in': {
      const owned = life.properties.find((entry) => entry.uid === action.uid)!
      const property = propertyOf(owned, content)!
      life.home = owned.uid
      logs.push(`You moved into ${property.name}.`)
      break
    }
    case 'sell_property': {
      const owned = life.properties.find((entry) => entry.uid === action.uid)!
      const property = propertyOf(owned, content)!
      const gold = propertySaleGold(life, owned, content)
      life = {
        ...life,
        gold: life.gold + gold,
        properties: life.properties.filter((entry) => entry.uid !== owned.uid),
        home: life.home === owned.uid ? undefined : life.home,
      }
      logs.push(`You sold ${property.name} for ${gold} gold.`)
      break
    }
    case 'start_business': {
      const business = content.businesses.find((entry) => entry.id === action.business)!
      life = {
        ...life,
        gold: life.gold - business.startCost,
        businesses: [...life.businesses, { uid: `b${life.nextHoldingUid}`, businessId: business.id, level: 1, years: 0 }],
        nextHoldingUid: life.nextHoldingUid + 1,
      }
      logs.push(`You opened ${business.name}.`)
      break
    }
    case 'manage': {
      const rng = rngFromState(rngState)
      const result = runManage(life, action.uid, content, rng)
      life = result.life
      logs.push(...result.logs)
      rngState = rng.state()
      break
    }
    case 'sell_business': {
      const owned = life.businesses.find((entry) => entry.uid === action.uid)!
      const business = businessOf(owned, content)!
      const gold = businessSaleGold(life, owned, content)
      life = {
        ...life,
        gold: life.gold + gold,
        businesses: life.businesses.filter((entry) => entry.uid !== owned.uid),
      }
      logs.push(`You sold ${business.name} for ${gold} gold.`)
      break
    }
  }

  if (action.type === 'study' || action.type === 'trial' || action.type === 'level_job' || action.type === 'train_class') {
    const r = learnTechniques(life, content)
    life = r.life
    logs.push(...r.logs)
  }
  life.mana = clamp(life.mana, 0, life.manaMax)
  life.actionPoints = life.actionPoints - (AP_COST[action.type] ?? 1)
  const cleared = life.deepestFloor[STAIR] ?? 0
  let world = state.world
  if (cleared > (state.life.deepestFloor[STAIR] ?? 0)) {
    const reached = reachFloor(state, cleared)
    world = reached.world
    logs.push(...reached.logs)
  }
  const cause = DEATH_CAUSE[action.type]
  const revived = cause && life.health <= 0 ? revive(life) : undefined
  if (revived) {
    life = revived.life
    logs.push(revived.log)
    if (life.dive) life = bankDive(life, content, logs)
  }
  if (cause && life.health <= 0) {
    life.alive = false
    life.deathCause = cause
    const dungeon=action.type==='dive'?action.dungeon:state.life.dive?.dungeonId
    life.finalMoment=dungeon ? (content.dungeons.find(d=>d.id===dungeon)?.name??dungeon)+' · Floor '+(action.type==='dive'?(action.top?0:startFloor(state.life,state.world,dungeon))+1:(state.life.dive?.floor??0)+1) : option.label
    life.dive = undefined
    pending = []
    logs.push(`You died (${cause}).`)
  }
  if (life.alive && life.age >= 16 && !life.magic.awakened && life.health <= 10 && !life.flags.magic_near_death_queued) {
    life.flags = { ...life.flags, magic_near_death_queued: true }
    pending = ['magic_near_death', ...pending.filter((id) => id !== 'magic_near_death')]
  }
  if (life.alive && life.flags.magic_spring_ready && !life.flags.magic_spring_queued) {
    life.flags = { ...life.flags, magic_spring_ready: false, magic_spring_queued: true }
    pending = ['magic_spring', ...pending.filter((id) => id !== 'magic_spring')]
  }
  if(['weapon_drill','dive','duel','hunt','boss_fight','quest'].includes(action.type)){
    const before=weaponStyle(life,content)
    life=practiceWeapon(life,content,action.type==='weapon_drill')
    const after=weaponStyle(life,content)
    if(before && after && before.points!==after.points) logs.push(after.type+' · '+after.grade+' · '+after.name+' · '+after.points+' mastery')
  }
  life = learnCombination(observeAction(life, content, action),content)
  life.log = [...life.log, ...logs.map((text) => ({ age: life.age, text }))]
  return { state: secondDawn(queueLosingControl({ ...state, world, life, rngState, pending: dropStale(life, pending, content) }), content), logs }
}
