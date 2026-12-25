import {routes} from '../content/destiny'
import { rankIn } from './training'
import { FINAL_AT } from '../content/vocations'
import { jobLevelOf as jobLevel } from './vocation'
import type { Content, Life } from './types'

export function higherCallings(l:Life,c:Content) {
  const rank=(id:string)=>rankIn(l,id)
  const sword=l.weaponPractice?.sword
  const routes:[string,string,string,boolean][]=[
    ['sword_saint','Sword Saint','Sword mastery SS and Strength 70',!!sword && sword.drills+sword.fights>=50 && l.stats.str>=70],
    ['archmage','Archmage','Magic 80 and a rank 7 magic school',l.stats.mag>=80 && c.schools.some(s=>s.kind==='magic'&&rank(s.id)>=7)],
    ['martial_emperor','Martial Emperor','Strength 80 and a martial graduation',l.stats.str>=80 && c.schools.some(s=>s.kind==='martial'&&rank(s.id)>=5)],
    ['dragon_sovereign','Dragon Sovereign','Conquer Cinderdeep and hold Dragonbone',!!l.flags.conquered_cinderdeep&&l.inventory.some(i=>i.itemId==='dragonbone_piece')],
    ['divine_merchant','Divine Merchant',l.vocation?'Merchant 15 and 5,000 gold':'Grand Merchant and 5,000 gold',
      (l.vocation?jobLevel(l,'merchant')>=15:jobLevel(l,'grand_merchant')>=1)&&l.gold>=5000],
    ['shadow_monarch','Shadow Monarch','Umbral 7 and karma at most −50',rank('umbral')>=7&&l.stats.kar<=-50],
    ['true_immortal','True Immortal','Step 0 and full digestion',l.path?.step===0&&l.path.digestion===100],
  ]
  return routes.map(([id,name,requirement,ready])=>({id,name,requirement,ready})).concat(destinyCallings(l))
}

function destinyCallings(l:Life){
  const need=l.vocation?FINAL_AT:8
  return routes.map(r=>({
    id:r.skill,name:r.apex,requirement:r.name+' '+need+' · '+r.path+' Step 0 · full digestion',
    ready:jobLevel(l,r.job)>=need && l.path?.pathId===r.id && l.path.step===0 && l.path.digestion===100
  }))
}

export function ascensionOfferEvents(life: Life, content: Content): string[] {
  const events: string[] = []
  const master = life.vocation ? 20 : 10
  if (!life.flags.apex_hero_offered && jobLevel(life, 'paladin') >= master) events.push('power_apex_hero_paladin')
  if (!life.flags.apex_hero_offered && life.stats.kar >= 50 && jobLevel(life, 'spellblade') >= master) {
    events.push('power_apex_hero_spellblade')
  }
  const hasMastery = content.schools.some((school) =>
    school.kind === 'magic' && rankIn(life, school.id) >= 5,
  )
  if (!life.flags.apex_sage_offered && jobLevel(life, 'mage') >= (life.vocation ? 20 : 15) && hasMastery) {
    events.push('power_apex_sage')
  }
  return events
}

export function eligibleAscensionEvents(life: Life, content: Content): string[] {
  const events: string[] = []
  if (
    !life.flags.ascended_hero && life.stats.kar >= 70 &&
    jobLevel(life, 'hero') >= 0 && life.flags.slew_calamity
  ) events.push('ascend_heros_calling')
  if (
    !life.flags.demon_sovereign && life.stats.kar <= -70 &&
    ['mossgrave_hollow', 'drowned_archive', 'cinderdeep'].every((id) => life.flags[`conquered_${id}`])
  ) events.push('ascend_crowning')
  if (
    !life.flags.saint && life.stats.kar >= 60 && life.age >= 40 &&
    content.schools.some((school) => school.id === 'radiance' && rankIn(life, school.id) >= 6)
  ) events.push('ascend_saint')
  return events
}
