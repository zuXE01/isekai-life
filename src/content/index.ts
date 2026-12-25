import {guildFavour,visits,classes,pathways,ascensions,lessons as masterSkills,pathCards} from './destiny'
import {classScenes,describeTrait,skillTraits,tree,vocationJobs} from './vocations'
import illness from './events/illness.json'
import { z } from 'zod'
import {
  AmbitionsSchema, ArcSchema, BossSchema, EarthIdeaSchema, EpitaphTemplatesSchema, EvolutionSchema, ItemSchema, DuelistSchema, DungeonSchema, EndingSchema, GameEventSchema, GuildSchema, QuestTemplateSchema, JobSchema, NameListsSchema, PathSchema, RacePathSchema, RaceSchema, SchoolSchema, SecretSchema, SeasonsSchema, SkillSchema, TechniqueSchema, WorldEventSchema, KingdomSchema, PropertySchema, BusinessSchema,
  type Content,
} from '../schemas/content'
import races from './races.json'
import jobs from './jobs.json'
import skills from './skills.json'
import endings from './endings.json'
import names from './names.json'
import schools from './schools.json'
import techniques from './techniques.json'
import guilds from './guilds.json'
import { regions } from './bestiary'
import dungeons from './dungeons.json'
import { stair } from './stair'
import { voidEvents } from './void'
import { finaleEvents, wendellEvents } from './finale'
import { tenantEvents, villainArcs, villainEvents } from './villains'
import quests from './quests.json'
import duelists from './duelists.json'
import items from './items.json'
import { regalia } from './regalia'
import { arsenal } from './arsenal'
import { keeperEvents } from './keepers'
import bosses from './bosses.json'
import racePaths from './racePaths.json'
import evolutions from './evolutions.json'
import paths from './paths.json'
import { climbCards } from './climb'
import kingdoms from './kingdoms.json'
import properties from './properties.json'
import businesses from './businesses.json'
import arcs from './arcs.json'
import worldHistory from './worldEvents.json'
import earthIdeas from './earthIdeas.json'
import secrets from './secrets.json'
import ambitions from './ambitions.json'
import epitaphs from './epitaphs.json'
import seasons from './seasons.json'
import {cardTags} from './tags'
import childhood from './events/childhood.json'
import teen from './events/teen.json'
import adult from './events/adult.json'
import elder from './events/elder.json'
import lessons from './events/lessons.json'
import training from './events/training.json'
import guildEvents from './events/guild.json'
import peopleEvents from './events/people.json'
import gearEvents from './events/gear.json'
import raceHuman from './events/race_human.json'
import raceElf from './events/race_elf.json'
import raceDwarf from './events/race_dwarf.json'
import raceWolfkin from './events/race_wolfkin.json'
import raceCatkin from './events/race_catkin.json'
import raceSlime from './events/race_slime.json'
import raceGoblin from './events/race_goblin.json'
import magicEvents from './events/magic.json'
import societyEvents from './events/society.json'
import powerEvents from './events/power.json'
import worldCardEvents from './events/world.json'
import arcEvents from './events/arcs.json'
import dilemmaEvents from './events/dilemmas.json'
import letterEvents from './events/letters.json'
import rumourEvents from './events/rumours.json'
import diaryEvents from './events/diaries.json'
import dreamEvents from './events/dreams.json'
import festivalEvents from './events/festivals.json'
import epilogueEvents from './events/epilogues.json'
import goddessEvents from './events/goddess.json'
import earthEvents from './events/earth.json'
import secretEvents from './events/secrets.json'

function parse<T>(file: string, schema: z.ZodType<T>, data: unknown): T {
  const r = schema.safeParse(data)
  if (!r.success) {
    const detail = r.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`).join('; ')
    throw new Error(`content/${file}: ${detail}`)
  }
  return r.data
}

const knownJobs = [...jobs, ...classes].map(j => ({ ...j, text: tree[j.id]?.text }))
const everyJob = [...knownJobs, ...vocationJobs.filter(j => !knownJobs.some(k => k.id === j.id))]

export function loadContent(): Content {
  const parsedEvents = [
    ...parse('destiny',z.array(GameEventSchema),[...pathCards,...visits,guildFavour]),
    ...parse('vocations', z.array(GameEventSchema), classScenes),
    ...parse('climb', z.array(GameEventSchema), climbCards([...paths, ...pathways])),
    ...parse('events/childhood.json', z.array(GameEventSchema), childhood),
    ...parse('events/teen.json', z.array(GameEventSchema), teen),
    ...parse('events/illness.json', z.array(GameEventSchema), illness),
    ...parse('events/adult.json', z.array(GameEventSchema), adult),
    ...parse('events/elder.json', z.array(GameEventSchema), elder),
    ...parse('events/lessons.json', z.array(GameEventSchema), lessons),
    ...parse('events/training.json', z.array(GameEventSchema), training),
    ...parse('events/guild.json', z.array(GameEventSchema), guildEvents),
    ...parse('events/people.json', z.array(GameEventSchema), peopleEvents),
    ...parse('events/gear.json', z.array(GameEventSchema), gearEvents),
    ...parse('events/race_human.json', z.array(GameEventSchema), raceHuman),
    ...parse('events/race_elf.json', z.array(GameEventSchema), raceElf),
    ...parse('events/race_dwarf.json', z.array(GameEventSchema), raceDwarf),
    ...parse('events/race_wolfkin.json', z.array(GameEventSchema), raceWolfkin),
    ...parse('events/race_catkin.json', z.array(GameEventSchema), raceCatkin),
    ...parse('events/race_slime.json', z.array(GameEventSchema), raceSlime),
    ...parse('events/race_goblin.json', z.array(GameEventSchema), raceGoblin),
    ...parse('events/magic.json', z.array(GameEventSchema), magicEvents),
    ...parse('events/society.json', z.array(GameEventSchema), societyEvents),
    ...parse('events/power.json', z.array(GameEventSchema), powerEvents),
    ...parse('events/world.json', z.array(GameEventSchema), worldCardEvents),
    ...parse('events/arcs.json', z.array(GameEventSchema), arcEvents),
    ...parse('events/dilemmas.json', z.array(GameEventSchema), dilemmaEvents),
    ...parse('events/letters.json', z.array(GameEventSchema), letterEvents),
    ...parse('events/rumours.json', z.array(GameEventSchema), rumourEvents),
    ...parse('events/diaries.json', z.array(GameEventSchema), diaryEvents),
    ...parse('events/dreams.json', z.array(GameEventSchema), dreamEvents),
    ...parse('events/festivals.json', z.array(GameEventSchema), festivalEvents),
    ...parse('events/epilogues.json', z.array(GameEventSchema), epilogueEvents),
    ...parse('events/goddess.json', z.array(GameEventSchema), goddessEvents),
    ...parse('events/earth.json', z.array(GameEventSchema), earthEvents),
    ...parse('events/secrets.json', z.array(GameEventSchema), secretEvents),
    ...parse('keepers.ts', z.array(GameEventSchema), keeperEvents),
    ...parse('villains.ts', z.array(GameEventSchema), villainEvents),
    ...parse('void.ts', z.array(GameEventSchema), [...voidEvents, ...tenantEvents]),
    ...parse('finale.ts', z.array(GameEventSchema), [...finaleEvents, ...wendellEvents]),
  ]
  const events = parsedEvents.map((event) => ({
    ...event,
    tags: event.tags ?? cardTags[event.id],
    choices: event.choices.map((choice, index) => ({ ...choice, id: choice.id ?? `${event.id}_${index + 1}` })),
  }))
  return {
    regions,
    events,
    eventsById: new Map(events.map((e) => [e.id, e])),
    races: parse('races.json', z.array(RaceSchema), races),
    jobs: parse('jobs.json', z.array(JobSchema), everyJob),
    skills: parse('skills.json', z.array(SkillSchema), [...skills.map(s => skillTraits[s.id] ? { ...s, text: `${s.text} ${describeTrait(skillTraits[s.id])}` } : s),...ascensions,...masterSkills]),
    endings: parse('endings.json', z.array(EndingSchema), endings),
    names: parse('names.json', NameListsSchema, names),
    schools: parse('schools.json', z.array(SchoolSchema), schools),
    techniques: parse('techniques.json', z.array(TechniqueSchema), techniques),
    guilds: parse('guilds.json', z.array(GuildSchema), guilds),
    dungeons: parse('dungeons.json', z.array(DungeonSchema), [...dungeons,...kingdoms.map(k=>({
      id:'rift_'+k.id,name:k.name+' · Broken Gate',kingdom:k.id,minRank:'F',floors:4,dangerPerFloor:12,goldPerFloor:14,
      text:'A temporary passage into a ruined city. Reach the fourth floor before the gate shuts.',
      loot:['iron_ore','steel_ingot','silversteel_shard','healing_draught'],bosses:{}
    })),stair]),
    quests: parse('quests.json', z.array(QuestTemplateSchema), quests),
    duelists: parse('duelists.json', z.array(DuelistSchema), duelists),
    items: parse('items.json', z.array(ItemSchema), items).concat(parse('arsenal.ts', z.array(ItemSchema), arsenal), parse('regalia.ts', z.array(ItemSchema), regalia)),
    bosses: parse('bosses.json', z.array(BossSchema), bosses),
    racePaths: parse('racePaths.json', z.array(RacePathSchema), racePaths),
    evolutions: parse('evolutions.json', z.array(EvolutionSchema), evolutions),
    paths: parse('paths.json', z.array(PathSchema), [...paths,...pathways]),
    kingdoms: parse('kingdoms.json', z.array(KingdomSchema), kingdoms),
    properties: parse('properties.json', z.array(PropertySchema), properties),
    businesses: parse('businesses.json', z.array(BusinessSchema), businesses),
    arcs: parse('arcs.json', z.array(ArcSchema), [...arcs, ...villainArcs]),
    worldEvents: parse('worldEvents.json', z.array(WorldEventSchema), worldHistory),
    earthIdeas: parse('earthIdeas.json', z.array(EarthIdeaSchema), earthIdeas),
    secrets: parse('secrets.json', z.array(SecretSchema), secrets),
    ambitions: parse('ambitions.json', AmbitionsSchema, ambitions),
    epitaphs: parse('epitaphs.json', EpitaphTemplatesSchema, epitaphs),
    seasons: parse('seasons.json', SeasonsSchema, seasons),
  }
}

