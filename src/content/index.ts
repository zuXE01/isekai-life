import { z } from 'zod'
import {
  BossSchema, ItemSchema, DuelistSchema, DungeonSchema, EndingSchema, GameEventSchema, GuildSchema, QuestTemplateSchema, JobSchema, NameListsSchema, RaceSchema, SchoolSchema, SkillSchema, TechniqueSchema,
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
import childhood from './events/childhood.json'
import teen from './events/teen.json'
import adult from './events/adult.json'
import elder from './events/elder.json'
import training from './events/training.json'
import guildEvents from './events/guild.json'
import peopleEvents from './events/people.json'
import gearEvents from './events/gear.json'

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
  }
}
