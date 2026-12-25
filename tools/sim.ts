import { blade, disciplines, thresholds, type Discipline } from '../src/engine/adaptation'
import { yearsPerTap } from '../src/engine/year'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadContent } from '../src/content/index'
import { finishLife } from '../src/engine/death'
import { newGame } from '../src/engine/life'
import { rollOrigin } from '../src/engine/origin'
import { resolveChoice } from '../src/engine/resolve'
import { createRng } from '../src/engine/rng'
import { advanceYear } from '../src/engine/year'
import { continueAsHeir, heirCandidates } from '../src/engine/heir'
import type { Content, GameState, Life, Meta, Rank } from '../src/engine/types'
import { choiceBlockReason } from '../src/engine/conditions'
import { chooseAvailable, type Action, type ActionOption } from '../src/engine/actions'
import { bossAhead } from '../src/engine/boss'
import { combatPower, nearlyHopeless } from '../src/engine/combat'
import { effectiveStat, itemOf, weaponPower } from '../src/engine/gear'
import { characterLevel } from '../src/engine/effects'
import { partyBonus } from '../src/engine/people'
import { rankIndex } from '../src/engine/guild'
import { price } from '../src/engine/world'

function growthSample() {
  return {eligible:0,bound:0,firstAgeTotal:0,study:0,field:0,stage1:0,stage2:0,
    studyAwards:0,fieldAwards:0,changed:0,ready:0,sources:{} as Record<string,number>}
}
type GrowthSample = ReturnType<typeof growthSample>
export interface SimReport {
  evolution: Record<string,GrowthSample>
  lives: {
    count: number
    neverAwakenedPct: number
    classChangePct: number
    monsterStage2Pct: number
    monsterStage3Pct: number
    raceSpecificShareFirst15: Record<string, number>
  }
  medianAge: number
  taps: { median: number; max: number }
  byRace: Record<string, number>
  byJob: Record<string, number>
  endings: Record<string, number>
  deathCauses: Record<string, number>
  eventLives: Record<string, number>
  neverSeen: string[]
  mastery: { medianTopRank: number; reachedRank3Pct: number }
  medianManaMax: number
  guild: { joinedPct: number; rankCounts: Partial<Record<Rank, number>> }
  dungeons: { medianDeepest: number; conqueredPct: number }
  people: { marriedPct: number; medianChildren: number; companionDeaths: number; heirPct: number; maxGeneration: number }
  gear: { equippedPct: number; medianWeaponPower: number; soulForgedPct: number; bossesBeaten: number }
  deep: {
    advancedJobPct: number
    apexPct: number
    sovereignPct: number
    ascendedPct: number
    pathPct: number
    lostControlPct: number
    ascensionEndingsPct: number
  }
  economy: { homeOwnerPct: number; businessPct: number; travelledPct: number; repossessedPct: number; medianPeakGold: number }
  story: {
    arcFinishedPct: number
    twoArcsPct: number
    keeperMetPct: number
    seedsFiredPerLife: number
    ambitionsResolvedPerLife: number
    worldEventsPerCentury: number
    deedsPerBloodline: number
    favourMedian: number
    ideasIntroducedPct: number
    secretRevealedPct: number
    epitaphUniquePct: number
  }
}

const TRAINING = new Set(['train_mana', 'train_stat', 'weapon_drill', 'theory', 'awaken','research','source_material', 'study', 'drill', 'trial', 'level_job', 'learn_job', 'brew', 'embody', 'rest'])
const PEOPLE = new Set(['meet', 'talk', 'gift', 'confess', 'marry', 'family', 'invite', 'dismiss', 'bud', 'soul_bond'])
const ROMANCE = new Set(['confess', 'marry', 'family'])
const HOLDINGS = new Set(['travel', 'buy_property', 'upgrade', 'move_in', 'sell_property', 'start_business', 'manage', 'sell_business'])
const SHOP_ACTIONS = new Set(['buy', 'sell', 'equip', 'unequip', 'use_item'])

/**
 * The bot plays like a cautious player: in a dive it pushes on above 50 health; when hurt (below 50) it rests;
 * it only adventures at 70+ health; otherwise weights training 40, adventure 25, people 35 (none before 16;
 * an empty pool drops out),
 * and people actions are picked by kind first, romance and family 3× as often as the rest;
 * talk and gifts mostly go to the closest friend or lover.
 */
function botPick(enabled: ActionOption[], life: Life, rng: ReturnType<typeof createRng>, content: Content): ActionOption | undefined {
  const { health, age } = life
  // Reserve deliberate purchases for adventurers before training consumes their turn.
  if (life.guild && !life.dive && !life.equipped.weapon) {
    const owned=life.inventory.find(i=>itemOf(i,content)?.slot==='weapon')
    if(owned){
      const equip=enabled.find(o=>o.action.type==='equip'&&o.action.uid===owned.uid)
      if(equip)return equip
    }else{
      const weapon=enabled.find(o=>o.action.type==='buy'&&content.items.find(i=>o.action.type==='buy'&&i.id===o.action.item)?.slot==='weapon')
      if(weapon)return weapon
    }
  }
  const enroll=enabled.find(o=>o.action.type==='enroll')
  if(enroll)return enroll
  const trial=enabled.find(o=>o.action.type==='trial')
  if(trial && life.actionPoints===3)return trial
  // Save enough mana for a full turn of three basic field drills plus a reserve.
  if (life.magic.awakened && life.manaMax < 12 && life.actionPoints === 3) {
    const mana = enabled.find(o=>o.action.type === 'train_mana')
    if (mana) return mana
  }
  if (!life.path && life.actionPoints > 0) {
    // Follow discovered entry recipes using the same stock and ingredient checks as players.
    const vial = enabled.find(o=>o.action.type==='drink' && life.inventory.some(item =>
      o.action.type==='drink' && item.uid===o.action.uid && item.arcane?.step===9))
    if (vial) return vial
    const brew = enabled.find(o=>o.action.type==='brew')
    if (brew) return brew
    const recipe = content.paths.find(path=>life.flags['recipe_'+path.id+'_9'])
    if (recipe) {
      const needed = recipe.steps.find(s=>s.step===9)?.ingredients.filter(id=>!life.inventory.some(i=>i.itemId===id))
      const buy = enabled.find(o=>(o.action.type==='buy'||o.action.type==='source_material') && needed?.includes(o.action.item))
      if (buy) return buy
    }
  }
  // Keep career preferences stable across actions without consuming game RNG.
  const goal=Number(life.id.split('-')[1])%12
  const guildChoice=(pool:ActionOption[])=>{
    const offers=pool.filter(o=>o.action.type==='join_guild')
    return offers.length ? offers[goal%offers.length] : undefined
  }
  // A dungeon specialist recruits early and trains the primary stat before pushing deep floors.
  if(goal===6 && !life.dive && age>=15 && life.actionPoints>0){
    if(!life.guild){
      const join=guildChoice(enabled)
      if(join)return join
    }
    const primary=content.jobs.find(j=>j.id===(life.career?.combat??life.focusJob))?.primary??'str'
    if(life.stats[primary]<88 && life.actionPoints===2){
      const lesson=enabled.find(o=>o.action.type==='train_stat' && o.action.stat===primary)
      if(lesson)return lesson
    }
    if(health<65){
      const rest=enabled.find(o=>o.action.type==='rest')
      if(rest)return rest
    }
    if(life.actionPoints===1 && health>=65){
      const ally=enabled.find(o=>o.action.type==='invite')
      if(ally)return ally
      const work=enabled.find(o=>o.action.type==='train_class'||o.action.type==='level_job')
      if(work)return work
    }
  }
  const apex=enabled.find(o=>o.action.type==='learn_job' && ['hero','sage'].includes(o.action.job))
  if(apex) return apex
  // A small group of specialists plans from childhood for the full XP budget.
  // Use only enabled actions. Lack of funds or an awakening delays the career.
  const track=Number(life.id.split('-')[1])%24
  if((track===1 || track===2 || track===3) && life.actionPoints>0 && !life.dive){
    const spellblade=track===1
    const scholar=track===2
    const train=(stat:string)=>enabled.find(o=>o.action.type==='train_stat' && o.action.stat===stat)
    const work=enabled.find(o=>o.action.type==='level_job')
    if(health<38){
      const rest=enabled.find(o=>o.action.type==='rest')
      if(rest)return rest
    }
    if(age<12){
      const stat=scholar?'mag':life.stats.mag<25?'mag':!spellblade && life.stats.cha<45?'cha':'str'
      const lesson=train(stat)
      if(lesson)return lesson
    }
    if(life.jobs.length && life.magic.awakened){
      const career:[string,number][]=scholar ? [['mage',15]]
        : spellblade ? [['swordsman',10],['mage',5],['spellblade',10]]
        : [['swordsman',10],['cleric',5],['paladin',10]]
      const next=career.find(([id,target])=>(life.jobs.find(j=>j.jobId===id)?.level??-1)<target)
      if(scholar && life.stats.mag<83 && train('mag'))return train('mag')
      if(scholar && (!next || life.actionPoints===1 && age<32)){
        const subject=life.magic.knownSchools.find(id=>content.schools.some(s=>s.id===id && s.kind==='magic'))
        if(subject && (life.mastery[subject]?.rank??0)<5){
          const lesson=enabled.find(o=>(o.action.type==='study'||o.action.type==='trial') && o.action.school===subject)
          if(lesson)return lesson
        }
      }
      if(next){
        const [id]=next
        const learn=enabled.find(o=>o.action.type==='learn_job' && o.action.job===id)
        if(learn)return learn
        const focus=enabled.find(o=>o.action.type==='focus_job' && o.action.job===id)
        if(focus)return focus
        const job=content.jobs.find(j=>j.id===id)
        const stat=Object.entries(job?.minStats??{}).find(([key,min])=>life.stats[key as keyof Life['stats']]<min)?.[0]
        if(stat && train(stat))return train(stat)
        if(work && (life.focusJob===id || life.gold<(id==='paladin'?200:50)))return work
      }
    }
  }
  // Make time for exploration before work and study consume all three actions.
  if (!life.guild && age >= 15 && health >= 70 && life.actionPoints === 3 && rng.chance(0.065)) {
    const join = guildChoice(enabled)
    if (join) return join
  }
  if (life.guild && health >= 75 && life.actionPoints === 3 && ((goal===6 || goal===7) && combatPower(life,content)>75 || rng.chance(0.16))) {
    const target = content.dungeons.find(d => rankIndex(d.minRank) <= rankIndex(life.guild!.rank) &&
      (life.deepestFloor[d.id] ?? 0) < d.floors)
    if (target) {
      const trip = enabled.find(o => o.action.type === 'dive' && o.action.dungeon === target.id ||
        o.action.type === 'travel' && o.action.kingdom === target.kingdom && life.kingdom !== target.kingdom)
      if (trip) return trip
    }
  }
  // Dedicated guild members spend a second action on a contract when healthy.
  const guildSpecialist = goal === 4 || goal === 5 || goal === 10 || life.guild?.rank === 'B'
  // Prefer reliable contracts when building reputation. Reserve time for other pursuits.
  if (life.guild && health >= 70 && ((guildSpecialist && life.actionPoints === 3) ||
    (life.actionPoints === 2 && rng.chance(rankIndex(life.guild.rank) >= 2 ? 0.9 : 0.65)))) {
    const contract = enabled.filter(o => o.action.type === 'quest').sort((a, b) => {
      const score = (o: ActionOption) => {
        if (o.action.type !== 'quest') return 0
        const q = life.questBoard[o.action.slot]
        const template = content.quests.find(t => t.id === q.templateId)
        return template ? effectiveStat(life,template.stat,content) - 10 * rankIndex(q.rank) : 0
      }
      return score(b) - score(a)
    })[0]
    if (contract) return contract
  }
  const promotion = enabled.find(o => o.action.type === 'rank_trial')
  if (promotion && health >= 50) return promotion
  if (life.actionPoints === 1 && goal === 6 && blade(life,content) && health >= 80 && (life.growth?.sword?.stage ?? 0) < 2) {
    const duel = enabled.find(o => o.action.type === 'duel')
    if (duel) return duel
  }
  if (life.actionPoints === 1 && (goal === 7 || goal === 8)) {
    const drill = enabled.find(o=>o.action.type === 'drill')
    if (drill) return drill
  }
  // Use the first action of some years for family goals before career training.
  if (age >= 16 && health >= 50 && life.actionPoints === 3 && rng.chance(0.35)) {
    const milestone = enabled.find(o => ROMANCE.has(o.action.type))
    if (milestone && !life.people.some(p => p.alive && p.role === 'child')) return milestone
    if (!life.people.some(p => p.alive && p.role === 'spouse')) {
      const partner = life.people.filter(p => p.alive && (p.role === 'lover' || p.role === 'friend'))
        .sort((a, b) => Number(b.role === 'lover') - Number(a.role === 'lover') || b.affinity - a.affinity)[0]
      const visit = partner
        ? enabled.find(o => o.action.type === 'talk' && o.action.person === partner.id)
        : enabled.find(o => o.action.type === 'meet')
      if (visit) return visit
    }
  }
  if (life.businesses.length < 3 && life.age >= 16) {
    // A prospective owner can learn a trade before starting a business.
    if (!life.businesses.length && !content.businesses.some(b => life.jobs.some(j => j.jobId === b.job))) {
      const trade = content.businesses.filter(b => life.gold >= b.startCost * 2)
        .sort((a, b) => a.startCost - b.startCost)
        .find(b => enabled.some(o => o.action.type === 'learn_job' && o.action.job === b.job))
      if (trade) return enabled.find(o => o.action.type === 'learn_job' && o.action.job === trade.job)
    }
    const business = content.businesses
      .filter((entry) => !life.businesses.some((owned) => owned.businessId === entry.id))
      .sort((a, b) => a.startCost - b.startCost)
      .find((entry) =>
        life.jobs.some((job) => job.jobId === entry.job) &&
        life.gold >= 2 * entry.startCost &&
        enabled.some((option) => option.action.type === 'start_business' && option.action.business === entry.id),
      )
    if (business && life.focusJob !== business.job && life.actionPoints > 0) {
      const focus = enabled.find((option) => option.action.type === 'focus_job' && option.action.job === business.job)
      if (focus) return focus
    }
    if (business && life.focusJob === business.job) {
      const start = enabled.find((option) => option.action.type === 'start_business' && option.action.business === business.id)
      if (start) return start
    }
  }
  if (!life.home && life.age >= 18) {
    const home = content.properties
      .filter((property) => property.kingdom === life.kingdom)
      .sort((a, b) => price(life, a, content) - price(life, b, content))
      .find((property) => life.gold >= 3 * price(life, property, content))
    const buyHome = home && enabled.find((option) => option.action.type === 'buy_property' && option.action.property === home.id)
    if (buyHome) return buyHome
  }
  if (age >= 12 && life.actionPoints === 2 && life.magic.awakened && rng.chance(0.35)) {
    const study = enabled.find(o => o.action.type === 'trial') ?? enabled.find(o => o.action.type === 'study')
    if (study) return study
  }
  // Some characters commit to a school instead of always studying the first entry.
  if(life.magic.awakened && goal<=2 && life.actionPoints===1){
    const subject=life.magic.knownSchools.includes('radiance')?'radiance':
      life.magic.knownSchools.find(id=>content.schools.some(s=>s.id===id&&s.kind==='magic'))
    const lesson=enabled.find(o=>(o.action.type==='trial'||o.action.type==='study') && o.action.school===subject)
    if(lesson){
      const train=enabled.find(o=>o.action.type==='train_stat'&&o.action.stat==='mag')
      if(train && life.stats.mag<60 && rng.chance(.35))return train
      return lesson
    }
  }
  if(goal===2 && life.jobs.some(j=>j.jobId==='mage'&&j.level<15) && life.actionPoints>=2){
    const focus=enabled.find(o=>o.action.type==='focus_job' && o.action.job==='mage')
    if(life.focusJob!=='mage' && focus)return focus
    const work=enabled.find(o=>o.action.type==='level_job')
    if(life.focusJob==='mage' && work)return work
  }
  const advanced = life.jobs.find((entry) => content.jobs.find((job) => job.id === entry.jobId)?.tier === 'advanced')
  if (life.businesses.length === 0 && life.actionPoints > 0 && advanced && life.focusJob !== advanced.jobId) {
    const focus = enabled.find((option) => option.action.type === 'focus_job' && option.action.job === advanced.jobId)
    if (focus) return focus
  }
  const learnAdvanced = enabled
    .filter((option): option is ActionOption & { action: Extract<Action, { type: 'learn_job' }> } => option.action.type === 'learn_job')
    .find((option) => content.jobs.find((job) => job.id === option.action.job)?.tier === 'advanced')
  if (!advanced && learnAdvanced) return learnAdvanced
  const knownJobs = new Map(life.jobs.map((entry) => [entry.jobId, entry.level]))
  const advancedGoal = content.jobs
    .filter((job) => job.tier === 'advanced' && job.requires?.minJobLevel && !job.requires.minClass)
    .map((job) => {
      const requirements = Object.entries(job.requires!.minJobLevel!)
      const known = requirements.filter(([id]) => knownJobs.has(id))
      const missing = requirements.length - known.length
      return { job, requirements, known, missing }
    })
    .filter((goal) => goal.known.length > 0)
    .sort((a, b) => (goal===3 ? Number(b.job.id==='paladin')-Number(a.job.id==='paladin'):0) || a.missing - b.missing || a.requirements.length - b.requirements.length)[0]
  if (!advanced && advancedGoal && life.actionPoints > 0) {
    const missingJob = advancedGoal.requirements.find(([id]) => !knownJobs.has(id))?.[0]
    if (missingJob) {
      const learn = enabled.find((option) => option.action.type === 'learn_job' && option.action.job === missingJob)
      if (learn) return learn
      const base = content.jobs.find((job) => job.id === missingJob)
      const statToTrain = Object.entries(base?.minStats ?? {}).find(([stat, value]) => life.stats[stat as keyof Life['stats']] < value)?.[0]
      const trainStat = enabled.find((option) => option.action.type === 'train_stat' && option.action.stat === statToTrain)
      if (trainStat) return trainStat
    }
    const priority = [...advancedGoal.requirements].sort((a, b) => b[1] - a[1])
    for (const [jobId, level] of priority) {
      const current = knownJobs.get(jobId)
      if (current === undefined || current >= level) continue
      if (life.focusJob !== jobId) {
        const focus = enabled.find((option) => option.action.type === 'focus_job' && option.action.job === jobId)
        if (focus) return focus
      }
      const work = enabled.find((option) => option.action.type === 'level_job')
      if (work) return work
    }
    for (const [stat, value] of Object.entries(advancedGoal.job.minStats)) {
      if (life.stats[stat as keyof Life['stats']] >= value) continue
      const trainStat = enabled.find((option) => option.action.type === 'train_stat' && option.action.stat === stat)
      if (trainStat) return trainStat
    }
  }
  const elixir = life.inventory.find((item) => item.itemId === 'elixir')
  if (elixir) {
    const drink = enabled.find((option) => option.action.type === 'drink' && option.action.uid === elixir.uid)
    if (drink) return drink
  }
  if (goal!==11 && life.path && life.path.digestion < 100) {
    const embody = enabled.find((option) => option.action.type === 'embody')
    if (embody) return embody
  }
  const brew = enabled.find((option) => option.action.type === 'brew')
  if (brew) return brew
  const race = content.races.find((entry) => entry.id === life.raceId)
  if (life.businesses.some((business) => business.level < 5) && life.actionPoints >= 2 && rng.chance(0.35)) {
    const manage = enabled.find((option) => {
      const action = option.action
      return action.type === 'manage' &&
        life.businesses.some((business) => business.uid === action.uid && business.level < 5)
    })
    if (manage) return manage
  }
  if (race?.family === 'monstrous' && life.jobs.length > 0) {
    const levelThreshold = content.evolutions
      .filter((form) => form.raceId === life.raceId && form.stage === life.evolution.stage + 1)
      .reduce((minimum, form) => Math.min(minimum, form.minLevel), Infinity)
    if (Number.isFinite(levelThreshold) && characterLevel(life) < levelThreshold) {
      const work = enabled.find((option) => option.action.type === 'level_job')
      if (work) return work
    }
  }
  const preferredSchoolAction = enabled.find((option) => option.action.type === 'trial') ??
    enabled.find((option) => option.action.type === 'study')
  if (life.magic.awakened && preferredSchoolAction && life.actionPoints === 1) return preferredSchoolAction
  if (life.evolution.stage >= 1 && !life.people.some((person) => person.bud)) {
    const bud = enabled.find((option) => option.action.type === 'bud')
    if (bud) return bud
  }
  const owned = life.inventory.map((item) => ({ owned: item, definition: itemOf(item, content) }))
  const buyable = enabled.flatMap((option) => {
    const action = option.action
    if (action.type !== 'buy') return []
    const item = content.items.find((candidate) => candidate.id === action.item)
    return item ? [{ option, item }] : []
  })
  const equippedWeapon = life.inventory.find((item) => item.uid === life.equipped.weapon)
  const currentWeaponPower = equippedWeapon ? itemOf(equippedWeapon, content)?.power ?? 0 : 0
  const weaponOwned = owned
    .filter((entry) => entry.definition?.slot === 'weapon' && (entry.definition.power ?? 0) > currentWeaponPower)
    .sort((a, b) => (b.definition?.power ?? 0) - (a.definition?.power ?? 0))[0]
  if (weaponOwned) {
    const equip = enabled.find((option) => option.action.type === 'equip' && option.action.uid === weaponOwned.owned.uid)
    if (equip) return equip
  }
  const bestWeaponBuy = buyable
    .filter((entry) => entry.item.slot === 'weapon' && entry.item.power! > currentWeaponPower && life.gold >= entry.item.price * 2 && !life.inventory.some((ownedItem) => ownedItem.itemId === entry.item.id))
    .sort((a, b) => (b.item.power ?? 0) - (a.item.power ?? 0))[0]
  if (bestWeaponBuy) return bestWeaponBuy.option

  const equippedArmor = life.inventory.find((item) => item.uid === life.equipped.armor)
  const currentGuard = equippedArmor ? itemOf(equippedArmor, content)?.guard ?? 0 : 0
  const armorOwned = owned
    .filter((entry) => entry.definition?.slot === 'armor' && (entry.definition.guard ?? 0) > currentGuard)
    .sort((a, b) => (b.definition?.guard ?? 0) - (a.definition?.guard ?? 0))[0]
  if (armorOwned) {
    const equip = enabled.find((option) => option.action.type === 'equip' && option.action.uid === armorOwned.owned.uid)
    if (equip) return equip
  }
  const bestArmorBuy = buyable
    .filter((entry) => entry.item.slot === 'armor' && entry.item.guard! > currentGuard && life.gold >= entry.item.price * 2 && !life.inventory.some((ownedItem) => ownedItem.itemId === entry.item.id))
    .sort((a, b) => (b.item.guard ?? 0) - (a.item.guard ?? 0))[0]
  if (bestArmorBuy) return bestArmorBuy.option

  const healing = content.items.find((item) => item.id === 'healing_draught')
  const healingOwned = life.inventory.filter((item) => item.itemId === 'healing_draught').length
  if (healing && healingOwned < 2 && life.gold >= healing.price * 2) {
    const buy = enabled.find((option) => option.action.type === 'buy' && option.action.item === healing.id)
    if (buy) return buy
  }
  const deeper = enabled.find((o) => o.action.type === 'dive_deeper')
  if (deeper || enabled.some((option) => option.action.type === 'boss_fight')) {
    if (health < 60) {
      const potion = enabled.find((option) => option.action.type === 'use_item' && option.label.includes('Healing Draught'))
      if (potion) return potion
    }
    const boss = bossAhead(life, content)
    if (boss) {
      if (combatPower(life, content, 'expedition') + partyBonus(life) >= boss.power + 10) {
        return enabled.find((option) => option.action.type === 'boss_fight')!
      }
      if (health > 40 && effectiveStat(life, boss.trick.stat, content) >= boss.trick.dc - 10) return enabled.find((option) => option.action.type === 'boss_trick')!
      return enabled.find((option) => option.action.type === 'dive_retreat')!
    }
    return health >= 50 ? deeper! : enabled.find((o) => o.action.type === 'dive_retreat')!
  }
  const rest = enabled.find((o) => o.action.type === 'rest')
  if (rest && health < 50) return rest
  const train = enabled.filter((o) => TRAINING.has(o.action.type) &&
    (!['research','source_material'].includes(o.action.type) || goal===8 || goal===9))
  const people = enabled.filter((o) => PEOPLE.has(o.action.type))
  const considerBargain = life.goddess.favour >= 20 || life.goddess.favour <= -20
  // Take the same safety margin on world hunts as on dungeon bosses.
  const safeHunt = (action: Action) => {
    if (action.type !== 'hunt') return true
    const target = content.regions.find(r => r.kingdom === life.kingdom)?.giants.find(b => b.id === action.target)
    return target && combatPower(life, content) + partyBonus(life) >= target.power + 10
  }
  const adventure = health >= 70 ? enabled.filter((o) =>
    safeHunt(o.action) &&
    (o.action.type !== 'bargain' || considerBargain) &&
    !TRAINING.has(o.action.type) && !PEOPLE.has(o.action.type) && !SHOP_ACTIONS.has(o.action.type) &&
    !HOLDINGS.has(o.action.type) && o.action.type !== 'focus_job',
  ) : []
  const pools = [
    { item: train, weight: 40 },
    { item: adventure, weight: 25 },
    { item: people, weight: age < 16 ? 0 : 35 },
  ].filter((p) => p.item.length > 0)
  const pool = rng.pickWeighted(pools)
  if (!pool) {
    const useful = enabled.filter((option) => !SHOP_ACTIONS.has(option.action.type) && !HOLDINGS.has(option.action.type) && option.action.type !== 'focus_job')
    return useful.length > 0 ? useful[rng.int(0, useful.length - 1)] : undefined
  }
  if (pool === adventure && !life.guild) {
    const guild = guildChoice(adventure)
    if (guild) return guild
  }
  if (pool === adventure && life.age >= 15 && life.guild) {
    const rank = rankIndex(life.guild.rank)
    const dungeon = content.dungeons
      .filter((entry) => rankIndex(entry.minRank) <= rank && (life.deepestFloor[entry.id] ?? 0) < entry.floors)
      .sort((a, b) => rankIndex(b.minRank) - rankIndex(a.minRank))[0]
    if (dungeon && dungeon.kingdom !== life.kingdom) {
      const travel = enabled.find((option) => option.action.type === 'travel' && option.action.kingdom === dungeon.kingdom)
      if (travel) return travel
    }
    const dive = enabled.find(o => o.action.type === 'dive' && o.action.dungeon === dungeon?.id)
    if (dive && rng.chance(0.5)) return dive
  }
  if (pool !== people) return pool[rng.int(0, pool.length - 1)]
  // People actions: pick the kind first, so romance and family are not drowned out by one Talk per person.
  const types = [...new Set(people.map((o) => o.action.type))]
  const type = rng.pickWeighted(types.map((t) => ({ item: t, weight: ROMANCE.has(t) ? 3 : 1 })))!
  const ofType = people.filter((o) => o.action.type === type)
  if (type === 'talk' || type === 'gift') {
    // Court the closest friend or lover, as a player chasing a family would.
    const target = life.people
      .filter((p) => p.alive && (p.role === 'friend' || p.role === 'lover'))
      .sort((a, b) => b.affinity - a.affinity)[0]
    const aimed = target && ofType.find((o) => 'person' in o.action && o.action.person === target.id)
    if (aimed && rng.chance(0.7)) return aimed
  }
  return ofType[rng.int(0, ofType.length - 1)]
}

const MAX_TAPS = 120

const bump = (m: Record<string, number>, k: string) => {
  m[k] = (m[k] ?? 0) + 1
}

function median(xs: number[]): number {
  if (xs.length === 0) return 0
  const s = [...xs].sort((a, b) => a - b)
  const mid = s.length >> 1
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

export function simulateLives(
  n: number,
  seed: number,
  content: Content,
  options: { maxTaps?: number, onFinish?: (state: GameState) => void } = {},
): SimReport {
  const maxTaps = options.maxTaps ?? MAX_TAPS
  const maxSteps = maxTaps * 20
  const rng = createRng(seed)
  let meta: Meta = { endingsUnlocked: [], recentEvents: [], totalLives: 0 }
  const ages: number[] = []
  const tapCounts: number[] = []
  const byRace: Record<string, number> = {}
  const byJob: Record<string, number> = {}
  const endings: Record<string, number> = {}
  const deathCauses: Record<string, number> = {}
  const eventLives: Record<string, number> = {}
  const seen = new Set<string>()
  const topRanks: number[] = []
  const manaMaxes: number[] = []
  let joined = 0
  const rankCounts: Partial<Record<Rank, number>> = {}
  const deepest: number[] = []
  let conquered = 0
  let married = 0
  let heirs = 0
  let companionDeaths = 0
  let maxGeneration = 1
  const childCounts: number[] = []
  const equipped: number[] = []
  const weaponPowers: number[] = []
  const soulForged: number[] = []
  let bossesBeaten = 0
  let carry: GameState | undefined
  let noMagicGift = 0
  let neverAwakened = 0
  let kinLives = 0
  let changedClass = 0
  let monsterLives = 0
  let monsterStage2 = 0
  let monsterStage3 = 0
  let advancedJobs = 0
  let apexJobs = 0
  let sovereign = 0
  let ascended = 0
  let pathLives = 0
  let lostControl = 0
  let ascensionEndings = 0
  let homeOwners = 0
  let businessOwners = 0
  let travellers = 0
  let repossessed = 0
  const peakGolds: number[] = []
  const first15Shares: Record<string, { specific: number; total: number }> = {}
  const seedEvents = new Set(content.events.flatMap((event) =>
    event.choices.flatMap((choice) => (choice.outcomes ?? []).flatMap((outcome) =>
      outcome.effects.seed ? [outcome.effects.seed.event] : [],
    )),
  ))
  let finishedArcs = 0
  let twoArcs = 0
  let keepersMet = 0
  let firedSeeds = 0
  let resolvedAmbitions = 0
  let worldEventStarts = 0
  let worldYears = 0
  const evolution: SimReport["evolution"] = {}
  let deedCount = 0
  let introducedIdeas = 0
  let secretsWithReveal = 0
  let secretsAssigned = 0
  const favours: number[] = []
  const epitaphs = new Set<string>()

  for (let i = 0; i < n; i++) {
    let state = carry ?? newGame(rng.int(0, 0x7fffffff), content, meta)
    carry = undefined
    let taps = 0
    let steps = 0
    let peakGold = state.life.gold
    let ownedHome = false
    let ownedBusiness = false
    // Model three deliberate activities per tap. Free management and dive turns don't count.
    let activities=0
    let everMarried = false
    let travelled = false
    let lifeSeedsFired = 0
    const eligible = new Set<Discipline>()
    const bound = new Set<Discipline>()
    const buckets = new Map<Discipline,GrowthSample>()
    const sample = (kind:Discipline,step:number) =>
      evolution[kind + '/' + step] ??= growthSample()
    const first15Events: string[] = []
    while (state.life.alive && taps < maxTaps && steps < maxSteps) {
      steps++
      const prior = state.life
      const step = yearsPerTap(prior,content)
      if (!eligible.has('skill') && prior.cheatSkill) eligible.add('skill')
      if (!eligible.has('sword') && blade(prior,content)) eligible.add('sword')
      if (prior.magic.awakened) for (const id of prior.magic.knownSchools) {
        if (!prior.mastery[id]?.rank) continue
        const school = content.schools.find(s=>s.id===id)
        if (school) eligible.add(school.kind)
      }
      for (const kind of eligible) if (!buckets.has(kind)) buckets.set(kind,sample(kind,step))
      ownedHome ||= Boolean(state.life.home && state.life.properties.some((property) => property.uid === state.life.home))
      ownedBusiness ||= state.life.businesses.length > 0
      everMarried ||= !!state.life.flags.married
      travelled ||= state.life.kingdom !== state.life.origin.kingdom
      if (state.pending.length > 0) {
        const ev = content.eventsById.get(state.pending[0])
        const life = state.life
        if (ev && life.age <= 15 && !ev.chainOnly && (ev.kind === undefined || ev.kind === 'card')) first15Events.push(ev.id)
        if (ev && seedEvents.has(ev.id)) lifeSeedsFired++
        const open = (ev?.choices ?? []).map((c, i) => (choiceBlockReason(life, c, content) === null && !(c.fight && nearlyHopeless(life, content, c.fight.power)) ? i : -1)).filter((i) => i >= 0)
        const findEffect = (choiceIndex: number, kind: 'learnSchool' | 'evolve') => {
          const choice = ev?.choices[choiceIndex]
          const effects = [choice?.success?.effects, choice?.failure?.effects, ...(choice?.outcomes ?? []).map((o) => o.effects)]
          return effects.find((entry) => entry?.[kind] !== undefined)?.[kind]
        }
        const schoolChoice = open.find((index) => findEffect(index, 'learnSchool') !== undefined)
        const evolveChoices = open.filter((index) => findEffect(index, 'evolve') !== undefined)
        const bestEvolution = evolveChoices.sort((a, b) => {
          const getScore = (index: number) => {
            const form = content.evolutions.find((item) => item.id === findEffect(index, 'evolve'))
            return Object.values(form?.statMods ?? {}).reduce((sum, amount) => sum + Math.abs(amount), 0)
          }
          return getScore(b) - getScore(a)
        })[0]
        const losingControl = ev?.id === 'path_losing_control'
          ? ev.choices.findIndex((choice) => choice.label === 'Hold on to your name')
          : -1
        // Roleplay a minority of consistently kind or ruthless characters.
        const temperament=state.seed%12
        const values=open.map(i=>{
          const c=ev!.choices[i]
          const karma=c.success?.effects?.kar ?? c.outcomes?.[0]?.effects.kar ?? 0
          return {i,score:temperament===11?-karma:karma}
        })
        const moral=temperament<=3||temperament===11?values.filter(v=>v.score>0).sort((a,b)=>b.score-a.score)[0]?.i:undefined
        const pick = losingControl >= 0 ? losingControl : schoolChoice ?? bestEvolution ?? moral ?? (open.length > 0 ? open[rng.int(0, open.length - 1)] : 0)
        state = resolveChoice(state, content, pick).state
      } else {
        const remaining=Math.min(3-activities,state.life.actionPoints)
        const result=remaining<=0&&!state.life.dive?undefined:chooseAvailable(state,content,enabled=>{
          const selected=enabled.length?botPick(enabled,{...state.life,actionPoints:remaining},rng,content):undefined
          if(!selected)return
          // A dual-role specialist trains the selected combat class separately from paid work.
          const focusedClass = state.life.career?.combat === state.life.focusJob && state.life.career?.profession
          const lesson = focusedClass && selected.action.type === 'level_job' && state.life.gold >= 50
            ? enabled.find(o=>o.action.type==='train_class') : undefined
          return lesson??selected
        })
        if(result){
          state=result.state
          if(state.life.actionPoints<prior.actionPoints)activities++
        } else {
          activities=0
          const beforeYear = state.world.year
          const beforeEvents = new Set(state.world.events.map((event) => `${event.id}:${event.start}`))
          state = advanceYear(state, content)
          worldYears += state.world.year - beforeYear
          worldEventStarts += state.world.events.filter((event) => !beforeEvents.has(`${event.id}:${event.start}`)).length
          taps++
        }
      }
      for (const kind of disciplines) {
        const p = state.life.growth?.[kind]
        if (!p) continue
        if (!buckets.has(kind)) buckets.set(kind,sample(kind,step))
        const counter = buckets.get(kind)!
        if (!bound.has(kind)) {
          bound.add(kind)
          counter.bound++
          counter.firstAgeTotal += state.life.age
          counter.sources[p.source] = (counter.sources[p.source] ?? 0) + 1
        }
        const prev = prior.growth?.[kind]
        if (p.stage > (prev?.stage ?? 0)) {
          if (p.stage === 1) counter.stage1++
          else counter.stage2++
          if (p.branch === 'field') counter.fieldAwards++
          else counter.studyAwards++
          if (prev?.stage && prev.branch !== p.branch) counter.changed++
        }
      }
      peakGold = Math.max(peakGold, state.life.gold)
    }
    for (const [kind,counter] of buckets) {
      counter.eligible++
      const p = state.life.growth?.[kind]
      if (!p) continue
      counter.study += p.study
      counter.field += p.field
      if (p.stage < 2 && p.study+p.field >= thresholds[p.stage+1]!) counter.ready++
    }
    if (ownedHome) homeOwners++
    if (ownedBusiness) businessOwners++
    if (travelled) travellers++
    if (state.life.log.some((entry) => entry.text.includes('was taken for unpaid upkeep'))) repossessed++
    peakGolds.push(peakGold)
    const stuck = state.life.alive
    if (stuck) console.warn("Simulation limit", {seed:state.seed, taps, steps, age:state.life.age, race:state.life.raceId, health:state.life.health, pending:state.pending[0]})
    const finished = finishLife(state, content)
    options.onFinish?.(finished)
    if (finished.life.arcs.some((arc) => arc.ended && arc.branch.outcome !== 'faded')) finishedArcs++
    if (finished.life.arcs.length >= 2) twoArcs++
    if (finished.life.flags.keeper_met) keepersMet++
    firedSeeds += lifeSeedsFired
    resolvedAmbitions += finished.life.people.filter((person) => person.ambition?.outcome !== undefined).length
    deedCount += finished.world.deeds.length
    if (finished.life.earth.introduced.length > 0) introducedIdeas++
    if (finished.life.secret) {
      secretsAssigned++
      if (finished.life.secret.revealed) secretsWithReveal++
    }
    favours.push(finished.life.goddess.favour)
    if (finished.life.epitaph) epitaphs.add(finished.life.epitaph)
    meta = finished.meta
    if (finished.life.jobs.some((entry) => content.jobs.find((job) => job.id === entry.jobId)?.tier === 'advanced')) advancedJobs++
    if (finished.life.jobs.some((entry) => content.jobs.find((job) => job.id === entry.jobId)?.tier === 'apex')) apexJobs++
    if (finished.life.skills.some((entry) => entry.tier === 'sovereign')) sovereign++
    if (finished.life.flags.ascended_hero || finished.life.flags.demon_sovereign || finished.life.flags.saint) ascended++
    if (finished.life.path) pathLives++
    if (finished.life.deathCause === 'lost_control') lostControl++
    if (['the_hero_who_answered', 'the_demon_sovereign', 'the_saint_of_small_mercies'].includes(finished.endingId ?? '')) {
      ascensionEndings++
    }
    const pathRace = content.races.find((entry) => entry.id === finished.life.raceId)
    if (pathRace?.family === 'kin') {
      kinLives++
      if (finished.life.flags.class_rose || finished.life.flags.class_fell) changedClass++
    }
    if (pathRace?.family === 'monstrous') {
      monsterLives++
      if (finished.life.evolution.stage >= 2) monsterStage2++
      if (finished.life.evolution.stage >= 3) monsterStage3++
    }
    const hasMagicGift = finished.life.skills.some((skill) => content.skills.find((entry) => entry.id === skill.skillId)?.magicGift)
    if (!hasMagicGift) {
      noMagicGift++
      if (!finished.life.magic.awakened) neverAwakened++
    }
    const share = first15Shares[finished.life.raceId] ?? { specific: 0, total: 0 }
    share.total += first15Events.length
    share.specific += first15Events.filter((id) => content.eventsById.get(id)?.requires?.race?.includes(finished.life.raceId)).length
    first15Shares[finished.life.raceId] = share
    ages.push(finished.life.age)
    tapCounts.push(taps)
    bump(byRace, finished.life.raceId)
    bump(byJob, finished.life.jobs[0]?.jobId ?? 'none')
    bump(endings, finished.endingId ?? 'none')
    bump(deathCauses, stuck ? 'stuck' : (finished.life.deathCause ?? 'unknown'))
    for (const id of new Set(finished.life.seenEvents)) {
      seen.add(id)
      bump(eventLives, id)
    }
    topRanks.push(Object.values(finished.life.mastery).reduce((m, x) => Math.max(m, x.rank), 0))
    manaMaxes.push(finished.life.manaMax)
    if (finished.life.guild) {
      joined++
      rankCounts[finished.life.guild.rank] = (rankCounts[finished.life.guild.rank] ?? 0) + 1
    }
    deepest.push(Object.values(finished.life.deepestFloor).reduce((m, x) => Math.max(m, x), 0))
    if (finished.life.flags.conquered_any) conquered++
    if (everMarried || finished.life.flags.married) married++
    if (finished.life.flags.heir) heirs++
    childCounts.push(finished.life.people.filter((p) => p.role === 'child').length)
    companionDeaths += finished.life.log.filter((l) => l.text.includes('fell holding the line')).length
    maxGeneration = Math.max(maxGeneration, finished.bloodline.generation)
    equipped.push(finished.life.equipped.weapon || finished.life.equipped.armor || finished.life.equipped.accessory ? 1 : 0)
    weaponPowers.push(weaponPower(finished.life, content))
    soulForged.push(finished.life.inventory.some((item) => !!item.soulName) ? 1 : 0)
    bossesBeaten += Object.keys(finished.life.flags).filter((key) => key.startsWith('boss_') && finished.life.flags[key] === true).length
    const kids = heirCandidates(finished)
    if (!stuck && kids.length > 0 && rng.chance(finished.bloodline.generation > 1 ? 0.55 : 0.15)) carry = continueAsHeir(finished, kids[0].id, content)
    // Most players keep exploring the same world until its mystery is resolved.
    else if (!stuck && (finished.bloodline.mystery?.chapter ?? 0) < 5 && rng.chance(0.9)) {
      carry = rollOrigin(rng.int(0, 0x7fffffff), content, meta, finished).game
    }
  }

  return {
    evolution,
    lives: {
      count: n,
      neverAwakenedPct: noMagicGift > 0 ? (neverAwakened / noMagicGift) * 100 : 0,
      classChangePct: kinLives > 0 ? (changedClass / kinLives) * 100 : 0,
      monsterStage2Pct: monsterLives > 0 ? (monsterStage2 / monsterLives) * 100 : 0,
      monsterStage3Pct: monsterLives > 0 ? (monsterStage3 / monsterLives) * 100 : 0,
      raceSpecificShareFirst15: Object.fromEntries(
        Object.entries(first15Shares).map(([raceId, counts]) => [raceId, counts.total > 0 ? counts.specific / counts.total : 0]),
      ),
    },
    medianAge: median(ages),
    taps: { median: median(tapCounts), max: tapCounts.reduce((a, b) => Math.max(a, b), 0) },
    byRace,
    byJob,
    endings,
    deathCauses,
    eventLives,
    neverSeen: content.events.map((e) => e.id).filter((id) => !seen.has(id)),
    mastery: {
      medianTopRank: median(topRanks),
      reachedRank3Pct: n > 0 ? (topRanks.filter((r) => r >= 3).length / n) * 100 : 0,
    },
    medianManaMax: median(manaMaxes),
    guild: { joinedPct: n > 0 ? (joined / n) * 100 : 0, rankCounts },
    dungeons: { medianDeepest: median(deepest), conqueredPct: n > 0 ? (conquered / n) * 100 : 0 },
    people: {
      marriedPct: n > 0 ? (married / n) * 100 : 0,
      medianChildren: median(childCounts),
      companionDeaths,
      heirPct: n > 0 ? (heirs / n) * 100 : 0,
      maxGeneration,
    },
    gear: {
      equippedPct: n > 0 ? (equipped.reduce((a, b) => a + b, 0) / n) * 100 : 0,
      medianWeaponPower: median(weaponPowers),
      soulForgedPct: n > 0 ? (soulForged.reduce((a, b) => a + b, 0) / n) * 100 : 0,
      bossesBeaten,
    },
    deep: {
      advancedJobPct: n > 0 ? (advancedJobs / n) * 100 : 0,
      apexPct: n > 0 ? (apexJobs / n) * 100 : 0,
      sovereignPct: n > 0 ? (sovereign / n) * 100 : 0,
      ascendedPct: n > 0 ? (ascended / n) * 100 : 0,
      pathPct: n > 0 ? (pathLives / n) * 100 : 0,
      lostControlPct: n > 0 ? (lostControl / n) * 100 : 0,
      ascensionEndingsPct: n > 0 ? (ascensionEndings / n) * 100 : 0,
    },
    economy: {
      homeOwnerPct: n > 0 ? (homeOwners / n) * 100 : 0,
      businessPct: n > 0 ? (businessOwners / n) * 100 : 0,
      travelledPct: n > 0 ? (travellers / n) * 100 : 0,
      repossessedPct: n > 0 ? (repossessed / n) * 100 : 0,
      medianPeakGold: median(peakGolds),
    },
    story: {
      arcFinishedPct: n > 0 ? (finishedArcs / n) * 100 : 0,
      twoArcsPct: n > 0 ? (twoArcs / n) * 100 : 0,
      keeperMetPct: n > 0 ? (keepersMet / n) * 100 : 0,
      seedsFiredPerLife: n > 0 ? firedSeeds / n : 0,
      ambitionsResolvedPerLife: n > 0 ? resolvedAmbitions / n : 0,
      worldEventsPerCentury: worldYears > 0 ? (worldEventStarts / worldYears) * 100 : 0,
      deedsPerBloodline: n > 0 ? deedCount / n : 0,
      favourMedian: median(favours),
      ideasIntroducedPct: n > 0 ? (introducedIdeas / n) * 100 : 0,
      secretRevealedPct: secretsAssigned > 0 ? (secretsWithReveal / secretsAssigned) * 100 : 0,
      epitaphUniquePct: n > 0 ? (epitaphs.size / n) * 100 : 0,
    },
  }
}

function printCounts(title: string, m: Record<string, number>, total: number) {
  console.log(`\n${title}`)
  for (const [k, v] of Object.entries(m).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${k.padEnd(28)} ${String(v).padStart(7)}  ${((v / total) * 100).toFixed(1).padStart(5)}%`)
  }
}

function arg(name: string, fallback: number): number {
  const i = process.argv.indexOf(`--${name}`)
  const v = i >= 0 ? Number(process.argv[i + 1]) : fallback
  return Number.isFinite(v) ? v : fallback
}

const isEntry = process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))
if (isEntry) {
  const lives = arg('lives', 1000)
  const seed = arg('seed', 1)
  const r = simulateLives(lives, seed, loadContent())
  console.log(`lives ${r.lives.count}  seed ${seed}`)
  console.log(`median age at death ${r.medianAge}`)
  console.log(`taps median ${r.taps.median}  max ${r.taps.max}`)
  printCounts('races', r.byRace, r.lives.count)
  printCounts('first jobs', r.byJob, r.lives.count)
  printCounts('endings', r.endings, r.lives.count)
  printCounts('death causes', r.deathCauses, r.lives.count)
  console.log(`race paths: never awakened (no magic gift) ${r.lives.neverAwakenedPct.toFixed(1)}%, class change (Kin) ${r.lives.classChangePct.toFixed(1)}%, stage 2+ ${r.lives.monsterStage2Pct.toFixed(1)}%, stage 3 ${r.lives.monsterStage3Pct.toFixed(1)}%`)
  console.log(`race-specific youth share: ${JSON.stringify(r.lives.raceSpecificShareFirst15)}`)
  console.log(`\nmastery: median top rank ${r.mastery.medianTopRank}, reached rank 3+ ${r.mastery.reachedRank3Pct.toFixed(1)}%`)
  console.log(`median manaMax ${r.medianManaMax}`)
  console.log(`guild: joined ${r.guild.joinedPct.toFixed(1)}%  final ranks ${JSON.stringify(r.guild.rankCounts)}`)
  console.log(`people: married ${r.people.marriedPct.toFixed(1)}%, median children ${r.people.medianChildren}, companion deaths ${r.people.companionDeaths}, heirs ${r.people.heirPct.toFixed(1)}%, max generation ${r.people.maxGeneration}`)
  console.log(`gear: equipped ${r.gear.equippedPct.toFixed(1)}%, median weapon power ${r.gear.medianWeaponPower}, soul-forged ${r.gear.soulForgedPct.toFixed(1)}%, bosses beaten ${r.gear.bossesBeaten}`)
  console.log(`deep: ${JSON.stringify(r.deep)}`)
  console.log(`dungeons: median deepest floor ${r.dungeons.medianDeepest}, conquered ${r.dungeons.conqueredPct.toFixed(1)}%`)
  console.log(`economy: ${JSON.stringify(r.economy)}`)
  console.log(`evolution: ${JSON.stringify(r.evolution)}`)
  console.log(`story: ${JSON.stringify(r.story)}`)
  console.log(`\nneverSeen (${r.neverSeen.length}): ${r.neverSeen.join(', ') || '-'}`)
}
