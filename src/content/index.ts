import { z } from 'zod'
import {
  BossSchema, EvolutionSchema, ItemSchema, DuelistSchema, DungeonSchema, EndingSchema, GameEventSchema, GuildSchema, QuestTemplateSchema, JobSchema, NameListsSchema, PathSchema, RacePathSchema, RaceSchema, SchoolSchema, SkillSchema, TechniqueSchema,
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
import dungeons from './dungeons.json'
import quests from './quests.json'
import duelists from './duelists.json'
import items from './items.json'
import bosses from './bosses.json'
import racePaths from './racePaths.json'
import evolutions from './evolutions.json'
import paths from './paths.json'
import childhood from './events/childhood.json'
import teen from './events/teen.json'
import adult from './events/adult.json'
import elder from './events/elder.json'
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

function parse<T>(file: string, schema: z.ZodType<T>, data: unknown): T {
  const r = schema.safeParse(data)
  if (!r.success) {
    const detail = r.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`).join('; ')
    throw new Error(`content/${file}: ${detail}`)
  }
  return r.data
}

export function loadContent(): Content {
  const parsedEvents = [
    ...parse('events/childhood.json', z.array(GameEventSchema), childhood),
    ...parse('events/teen.json', z.array(GameEventSchema), teen),
    ...parse('events/adult.json', z.array(GameEventSchema), adult),
    ...parse('events/elder.json', z.array(GameEventSchema), elder),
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
  ]
  const events = parsedEvents.map((event) => ({
    ...event,
    choices: event.choices.map((choice, index) => ({ ...choice, id: choice.id ?? `${event.id}_${index + 1}` })),
  }))
  return {
    events,
    eventsById: new Map(events.map((e) => [e.id, e])),
    races: parse('races.json', z.array(RaceSchema), races),
    jobs: parse('jobs.json', z.array(JobSchema), jobs),
    skills: parse('skills.json', z.array(SkillSchema), skills),
    endings: parse('endings.json', z.array(EndingSchema), endings),
    names: parse('names.json', NameListsSchema, names),
    schools: parse('schools.json', z.array(SchoolSchema), schools),
    techniques: parse('techniques.json', z.array(TechniqueSchema), techniques),
    guilds: parse('guilds.json', z.array(GuildSchema), guilds),
    dungeons: parse('dungeons.json', z.array(DungeonSchema), dungeons),
    quests: parse('quests.json', z.array(QuestTemplateSchema), quests),
    duelists: parse('duelists.json', z.array(DuelistSchema), duelists),
    items: parse('items.json', z.array(ItemSchema), items),
    bosses: parse('bosses.json', z.array(BossSchema), bosses),
    racePaths: parse('racePaths.json', z.array(RacePathSchema), racePaths),
    evolutions: parse('evolutions.json', z.array(EvolutionSchema), evolutions),
    paths: parse('paths.json', z.array(PathSchema), paths),
  }
}
