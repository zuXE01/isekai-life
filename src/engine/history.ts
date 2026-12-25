import type {GameState,Content} from './types'
import {masters} from '../content/destiny'
type World=GameState['world']
export function record(world:World,title:string,text:string,icon:string):World{
  return {...world,history:[...(world.history??[]),{year:world.year,title,text,icon}].slice(-100)}
}
export function historyStep(world:World,state:GameState,c:Content):World{
  const {year}=world
  const flags={...world.flags}
  let next=world
  const note=(title:string,text:string,icon:string)=>{next=record(next,title,text,icon)}
  if(state.life.flags.last_teacher)for(const m of masters){
    const age=state.life.flags['met_age_'+m.id]
    const death='farewell_'+state.life.id+m.id
    if(typeof age==='number'&&!flags[death]&&m.age+state.life.age-age>=82){
      flags[death]=true
      note('Farewell to '+m.name,'The old teacher died at 82. The pupils meet for one last lesson.','relationships')
    }
  }
  if(year%5===0 && c.kingdoms.length>1){
    const turn=Math.floor(year/5)
    const n=(Math.abs(state.seed)+turn*7+Math.floor(turn/6)+world.deeds.length+world.events.length)%c.kingdoms.length
    const k=c.kingdoms[n],other=c.kingdoms[(n+1)%c.kingdoms.length]
    const here=k.id
    for(const zone of c.kingdoms){
      if(flags['rift_'+zone.id]){
        note('The gate closes',zone.name+' seals its Broken Gate. The road is safe again.','dungeon')
        flags['rift_'+zone.id]=false
      }
    }
    if(turn%2===1){
      for(const z of c.kingdoms)flags['migration_'+z.id]=false
      flags['migration_'+other.id]=true
      note('Across the pass','Creatures from '+k.name+' have moved into '+other.name+' for ten years.','travel')
      flags['rift_'+here]=true
      note('The Broken Gate',k.name+' has a new four-floor dungeon. It will close in five years.','dungeon')
    }
    switch(turn%6){
      case 1:
        flags['city_'+here]=!flags['city_'+here]
        note(flags['city_'+here]?'A market town grows':'The market moves',k.name+(flags['city_'+here]?' opens a city market. Shop prices fall by 10%.':' loses its market discount.'),'shop')
        break
      case 2:
        flags['war_'+here]=true
        flags['war_'+other.id]=true
        note('The border war',k.name+' and '+other.name+' go to war. Dungeon danger rises by 20%. Guild contracts pay 25% more.','guild')
        break
      case 3:{
        const border=c.kingdoms.find(z=>flags['war_'+z.id])
        for(const zone of c.kingdoms)flags['war_'+zone.id]=false
        if(border){
          flags['annexed_'+border.id]=!flags['annexed_'+border.id]
          note('The treaty',border.name+' redraws its border. '+(flags['annexed_'+border.id]?'A new customs post adds 10% to prices.':'The customs post is gone.'),'travel')
        }
        break
      }
      case 4:
        flags['guild_'+here]=!flags['guild_'+here]
        note('A guild changes hands',k.name+(flags['guild_'+here]?' hires patrols. Dungeon danger falls by 15%.':' loses its patrols.'),'guild')
        break
      case 5:
        flags['lord_'+here]=true
        note('A new demon lord','A missing adventurer returns to '+k.name+' with an army. Dungeon danger rises by 25%.','magicStudy')
        break
      case 0:
        for(const zone of c.kingdoms)flags['lord_'+zone.id]=false
        note('The last stand','The demon lord falls at dawn. Merchants return to the roads.','train')
    }
  }
  return {...next,flags}
}
