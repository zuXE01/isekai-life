import {stepsFor} from './climb'

// Each route has a preferred class, a story hook and a distinct field of power.
const lines=[
 ['Swordmaster','swordsman','str','Blade Sovereign','Sword God','A chipped sword cuts clean through your anvil. Its owner asks you to repair it without a hammer.','duel'],
 ['Elementalist','mage','mag','Eternal Arcana','Arcane Deity','Rain stops above a burning village. You can move it with your hands.','expedition'],
 ['Tycoon','merchant','cha','Golden Dominion','God of Fortune','A hungry town offers you its last copper coin. What could it buy in ten years?','trade'],
 ['Assassin','scout','luk','Abyss','Veil Sovereign','Your next target is the child who once saved you. Someone has forged the order.','duel'],
 ['Healer','cleric','mag','Divine Grace','Celestial Saint','The last patient has no pulse. You hear a second heartbeat under the floor.','health'],
 ['Spirit Binder','tamer','cha','Wild Sovereign','Primordial Beast Lord','Every animal in the valley is walking north. One wolf waits for you.','expedition'],
 ['Devourer','brawler','str','Endless Evolution','World Devourer','A shard of the fallen moon stirs inside you. It is hungry.','power'],
 ['Dragoon','lancer','str','Sky Piercer','Storm Emperor','A spear falls from a clear sky. A map is carved into the shaft.','expedition'],
 ['Hawkeye','archer','luk','Falling Stars','Star Hunter','Your arrow comes back with a silver feather tied to it.','duel'],
 ['Runesmith','smith','str','Living Forge','Forge Eternal','A blade whispers the names of everyone it has failed to protect.','power'],
 ['Dreamweaver','bard','cha','Silent Choir','Voice of Creation','Halfway through your song, a hundred sleeping children sing the next verse.','trade'],
 ['Geomancer','farmer','mag','Deep Roots','Heart of the World','A tree grows through your roof overnight. The leaves show a city buried beneath the farm.','health'],
] as const
export const slug=(s:string)=>s.toLowerCase().replaceAll(' ','_')
const gifts={duel:'+14 duel power.',expedition:'+14 expedition power.',trade:'+40 gold per year.',health:'Recover 8 health per year.',power:'+9 combat power.'}
export const routes=lines.map(([name,base,stat,path,apex,hook,gift])=>({
  name,job:slug(name),base,stat,path,id:slug(path),apex,skill:slug(apex),hook,gift
}))
/** The four pathways that belong to no class. Any class can reach these final forms. */
export const openForms=([
  ['Chronicler','Scribe of Eternity','expedition'],
  ['Masked One','Master of Masquerades','duel'],
  ['Gambler','Hand of Destiny','trade'],
  ['Ember','Undying Sun','power'],
] as const).map(([path,apex,gift])=>({path,id:slug(path),apex,skill:slug(apex),gift}))
/** The one final form of every pathway. */
export const finalForms=[...routes,...openForms]
const extra=[['Ronin','swordsman','str'],['Warden','lancer','str'],['Valkyrie','cleric','str'],['Chronomancer','mage','mag'],['Illusionist','bard','mag']]
export const classes=[...routes.map(r=>[r.name,r.base,r.stat]),...extra].map(([name,base,primary])=>({
  id:slug(name),name,tier:'advanced',kind:'combat',primary,awakenable:false,maxLevel:10,caster:primary==='mag',
  minStats:{[primary]:35},requires:{minJobLevel:{[base]:4}}
}))
export const ascensions=finalForms.map(r=>({id:r.skill,name:r.apex,tier:'transcendent',text:gifts[r.gift],cheat:false}))
export const pathways=routes.map(r=>({
  id:r.id,name:r.path,stat:r.stat,text:r.name+' → '+r.apex+'. '+gifts[r.gift],
  steps:stepsFor(r.id)
}))
export const pathCards=routes.map(r=>({
  id:'power_legacy_'+r.id,title:r.path,text:r.hook,ageRange:[16,1000],once:true,weight:8,
  requires:{minJobLevel:{[r.job]:1},notFlag:['on_path','path_known_'+r.id],pathOpen:r.id},
  choices:[
    {label:'Follow the clue · closes all other pathways',requires:{pathOpen:r.id},outcomes:[{chance:1,log:'You found the first five formulas for '+r.path+'. Each one still needs its ingredients.',
      effects:{flag:{['path_known_'+r.id]:true,['ritual_'+r.id+'_5']:true,...Object.fromEntries([9,8,7,6,5].map(n=>['recipe_'+r.id+'_'+n,true]))}}}]},
    {label:'Pass the clue to another apprentice',outcomes:[{chance:1,log:'A young apprentice promises to remember your kindness.',effects:{kar:3}}]}
  ]
}))

export const guildFavour={
  id:'guild_night_shift',title:'The empty chair',ageRange:[15,100],weight:3,cooldown:6,tags:['guild'],
  requires:{inGuild:['lantern_guild','ninth_spire','quiet_hands','coinwright_league']},
  text:'The night clerk has fallen asleep at the desk. Her little boy waits by the door in his coat.',
  choices:[
    {label:'Cover her shift',outcomes:[{chance:1,log:'You fill in the forms until dawn. A week later the clerk puts your name up for a commendation.',effects:{reputation:6,health:-2,kar:1}}]},
    {label:'Walk them home',outcomes:[{chance:1,log:'The boy knows every shortcut. He shows you the quickest way back to the guild.',effects:{happiness:4,luk:1}}]}
  ]
}

// A discipline may have multiple teachers. Each chooses a different lesson.
const teachers=[
 ['Kael','sword','Heaven Splitter','An old man stops your sword with a spoon. “Try again. This time, watch my feet.”'],
 ['Reina','greatsword','Moonless Draw','A blindfolded woman asks you to cut the shadow of a falling leaf.'],
 ['Borin','axe','Mountain Breaker','Borin hands you a blunt axe. “Find the crack before you swing.”'],
 ['Sylva','bow','Thousand Arrows','An arrow pins your sleeve to a tree. The next one cuts you free.'],
 ['Darius','spear','Dragon Pierce','A retired guard offers to teach you the thrust that stopped a cavalry charge.'],
 ['Mira','dagger','Silent Execution','A voice behind you asks why your footsteps are so loud.'],
 ['Goran','gauntlets','Celestial Fist','Goran catches a falling beam with one hand. He offers you the other.'],
 ['Aldric','hammer','Absolute Fortress','A smith points to a cracked shield. “Stand behind it. I will show you why it held.”'],
 ['Vesper','scythe','Soul Harvest','At dusk a farmer cuts a ghost loose from the wheat.'],
 ['Thorne','axe','Earthshatter','Thorne wants help splitting the boulder that blocks the village well.'],
 ['Ignara','flame','Eternal Flame','A candle burns under the river. Ignara asks you to bring it back dry.'],
 ['Nerissa','tide','Ocean Dominion','Nerissa holds a wave still so a child can find a lost ring.'],
 ['Zephyr','gale','Heaven’s Tempest','A sailor knots a gust of wind into a rope.'],
 ['Terran','stone','Continental Shift','An old mason asks you to listen to the stone under your feet.'],
 ['Raiken','gale','Divine Thunder','Raiken counts the seconds between lightning strikes, then steps into the storm.'],
 ['Elowen','radiance','World Tree’s Blessing','A seed sprouts in your palm. Elowen asks whose shade it will become.'],
 ['Luciel','radiance','Sacred Resurrection','A healer brings a fallen sparrow back to its feet.'],
 ['Noctis','umbral','Abyssal Eclipse','Your shadow walks away. A stranger offers to help you catch it.'],
 ['Chrona','staff','Moment Reversal','A clockmaker spills a cup of tea. You watch the drops climb back into it.'],
 ['Aether','wand','Dimensional Severance','A door opens in the middle of a field. Aether steps out of it twice.'],
 ['Ottoline','crossbow','Patient Quarrel','A bolt hangs from a string above the inn door. Ottoline says it has not finished its flight.'],
 ['Ibbet','grimoire','Margin of Error','A librarian hands you a book that corrects you. She wrote the corrections.'],
 ['Corvane','whip','Borrowed Horizon','A drover cracks a whip once. Every cow in the valley turns left.'],
]
export const masters=teachers.map(([name,discipline,art,story],i)=>({
  name,discipline,art,story,id:'lesson_'+slug(name),years:3,
  bonus:3+i%4,focus:i%2||name==='Corvane'?'expedition':'duel',age:38+i*7%31
}))
export const visits=masters.map(m=>({
  id:'visit_'+m.id,chainOnly:true,ageRange:[10,10000],title:m.name+' · '+m.discipline,
  text:m.story+' “Give me three years and I’ll teach you '+m.art+'.”',once:true,weight:1,
  choices:[
    {label:'Become an apprentice · 3 years',outcomes:[{chance:1,log:'You train with '+m.name+'. Your lessons start next year.',effects:{flag:{apprentice:true,['study_'+m.id]:true}}}]},
    {label:'Ask for one lesson instead',outcomes:[{chance:1,log:m.name+' corrects a habit you never noticed. You leave with a new way to practice.',effects:{xp:60}}]},
    {label:'Challenge '+m.name,check:{stat:['flame','tide','gale','stone','radiance','umbral','staff','wand','grimoire'].includes(m.discipline)?'mag':'str',dc:50},
      success:{log:'You catch '+m.name+' off guard. “Good. Tomorrow you start as my apprentice.”',effects:{xp:80,flag:{apprentice:true,['study_'+m.id]:true}}},
      failure:{log:'You hit the ground hard. '+m.name+' helps you up, then walks on.',effects:{health:-8,xp:20}}},
    {label:'Keep your own style',outcomes:[{chance:1,log:'You part as equals. The road ahead is yours.',effects:{happiness:4}}]}
  ]
}))
export const lessons=masters.map(m=>({id:m.id,name:m.art,tier:'mythical',cheat:false,text:m.name+'’s secret. +'+m.bonus+' '+m.focus+' power. '+(m.name==='Luciel'?'Survive one fatal blow.':m.name==='Chrona'?'Gain one extra annual AP.':m.name==='Nerissa'?'Recover 4 health a year.':m.name==='Elowen'?'Rest restores 5 extra health.':m.name==='Ignara'?'Spells cost 1 less mana.':'+2 power with '+m.discipline+' training.')}))
