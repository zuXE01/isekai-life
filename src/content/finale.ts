import type { Choice, Effects, GameEvent, Requires } from '../schemas/content'

const say = (label: string, log: string, effects: Effects = {}, requires?: Requires): Choice =>
  ({ label, ...(requires ? { requires } : {}), outcomes: [{ chance: 1, log, effects }] })
const below = (id: string, title: string, text: string, choices: Choice[]): GameEvent =>
  ({ id, title, text, ageRange: [16, 9999], weight: 0, chainOnly: true, tags: ['void'], choices })

/** Wendell Oake, the One True Hero. What they say first depends on how the mystery ended. */
const first = (id: string, words: string) => {
  const met: Effects = { deed: { id: 'hero_met', text: 'Found the One True Hero, still holding the door.', flags: ['hero_met'] } }
  return below(`hero_first_${id}`, 'The One True Hero',
    `They are sitting with their back against the door and their boots braced on the kerb. They look very tired and very pleased. "${words}"`, [
      say('Sit down beside them', 'You put your back against the door as well. It pushes. "Wendell Oake," they say. "I only popped down for the evening."', { happiness: 8, ...met }),
      say('Ask if they need anything', '"Company," says Wendell Oake, after some thought. "And a different sandwich. But company would do."', { kar: 3, ...met }),
    ])
}

const held: Requires = { notWorldFlag: ['door_held', 'tenant_loose', 'tomorrow_came'] }
const heldByYou: Requires = { worldFlag: ['door_held'], notWorldFlag: ['tenant_loose', 'tomorrow_came'] }
const loose: Requires = { worldFlag: ['tenant_loose'], notWorldFlag: ['tomorrow_came'] }

/** Free whoever is there, take over from them, or let the Tenant past. */
const waysOut = (now: Requires, free: string, freed: string, relieved: string): Choice[] => [
  say(free, freed, {
    happiness: 20, flag: { freed_the_hero: true },
    deed: { id: 'tomorrow_came', text: 'Wedged the door open with three lost hours, and it was Wednesday.', flags: ['tomorrow_came'] },
  }, { ...now, minHours: 3 }),
  say('Take their place · This life ends here', relieved, {
    death: { cause: 'the_door' },
    deed: { id: 'door_held', text: 'Took over at the door, so somebody else could go home.', flags: ['door_held'] },
  }, now),
  say('{if:flag.tenant_key=true|Give the Tenant your key}{if:flag.tenant_key=false|Let the Tenant out}',
    '"How kind," says the Tenant, and goes up the stairs in their slippers. They leave three hundred gold on the step, stacked by size. It is suddenly very quiet, further up than it ought to be.', {
      gold: 300, flag: { let_tenant_out: true },
      deed: { id: 'tenant_loose', text: 'Let the Tenant out of the Void. Days have been going missing.', flags: ['tenant_loose'] },
    }, now),
  say('Not today', '"Right you are," they say, and shift their shoulders against the wood. "I\'m not going anywhere."'),
]

const putBack = (label: string, stat: 'cha' | 'mag', good: string, bad: string): Choice => ({
  label, requires: loose, check: { stat, dc: 60 },
  success: { log: good, effects: {
    happiness: 10, kar: 5, flag: { let_tenant_out: false },
    deed: { id: 'day_put_back', text: 'Put the missing days back, and the Tenant with them.', flags: [], clears: ['tenant_loose'] },
  } },
  failure: { log: bad, effects: { happiness: -4 } },
})

/** All the Void holds once tomorrow has come. */
export const MORNING = 'void_morning'

export const finaleEvents: GameEvent[] = [
  first('names', "You wrote the names down. I heard them through the door. I've been learning them."),
  first('blank', "You left the page blank. I've been trying to think what I'd put."),
  first('record', 'She signed it? Actually signed it? She never signed for me.'),
  first('none', 'Oh. Hello. Is it still Tuesday?'),
  below('hero_talk', 'A Long Evening',
    '{if:flag.sat_with_mayor=true|"You sat with our old mayor," says Wendell. "At the end. Thank you. He worried about the gutters."}{if:flag.sat_with_mayor=false|"I\'m out of practice at this," says Wendell. "You say something, and then I do. Is that still how it goes?"} The door shoves. They shove back without looking.', [
      say('Ask about the sandwiches', '"Cheese and pickle. I ate the last one, oh, centuries ago. I\'ve been saving the crumbs." They look at the crumbs. "I have not been saving them well."', { happiness: 6 }),
      say('Ask about the town', '"The goddess shut the evening in here to keep them safe. Somebody has to stop it getting out, and stop the Tenant getting comfortable. It was my turn to do the door."', { mag: 1 }),
      say('Ask why they stayed', '"I kept thinking somebody would be along in a minute." They look at you for a while. "And there you are."', { kar: 4 }),
    ]),
  below('finale_held', 'The Door',
    'On the far side is tomorrow, pushing. On this side is Wendell Oake, pushing back so the frame does not split. "Three hours would wedge it," they say. "Proper lost ones. Or somebody else could lean. Or there\'s them." The Tenant waves, politely, from across the road.',
    waysOut(held, 'Free the Hero',
      'You set the three hours under the frame, a dawn, a lunch and a dusk, and Wendell stands up. Their knees go off like fireworks. The door swings wide. It is raining, and it is Wednesday.',
      'You lean. It is heavier than it looks, and then it is only heavy. Wendell goes up the stairs one at a time, and stops at the bend to wave. Somebody will be along in a minute.')),
  below('finale_held_by_you', 'Somebody You Used to Be',
    'Someone is leaning on the door. You know the way they stand. You know it from the inside. "Took you long enough," says {holder}, and budges up. "Three hours would wedge it. Or you could lean. Or there\'s them." Across the road, the Tenant waves.',
    waysOut(heldByYou, 'Free {holder}',
      'You set the three hours under the frame, a dawn, a lunch and a dusk, and {holder} stands up. For a moment you both reach for the same scarf. The door swings wide. It is raining, and it is Wednesday.',
      'You lean, and your back remembers how. {holder} goes up the stairs one at a time, and stops at the bend to wave. You know exactly what they are thinking.')),
  below('finale_loose', 'Gone Out',
    'The slippers are gone from the step. A note on the door says BACK NEVER. Behind you, one at a time, days are being folded up and put away.', [
      putBack('Talk them back downstairs', 'cha',
        'You find the Tenant on a park bench, hating the birds. You mention that nobody has dusted. They are down the stairs before you are.',
        'You find the Tenant on a park bench. They have a very good point about the noise. You are halfway home before you think of the answer.'),
      putBack('Wind the clock back', 'mag',
        'You wind until it is the minute before they left. The Tenant looks up from their milk. "I had the most dreadful dream," they say. "There were pigeons."',
        'You wind it the wrong way and get your own breakfast again. It was not a very good breakfast.'),
      say('Leave it for now', 'You straighten the note. It seems the least you can do, and it is.'),
    ]),
  below(MORNING, 'Morning',
    'There is a queue at the corner shop. Somebody has stepped in every puddle. The slates in the school all say something after "Tomorrow:" now, mostly "bring boots".', [
      say('Buy an apple', 'It tastes of the moment after you bite it.', { health: 8, happiness: 4 }),
      say('Say good morning to people', 'You say it eleven times. It is true every time.', { happiness: 8 }),
    ]),
]

const wendell = (id: string, title: string, text: string, ...choices: Choice[]): GameEvent => ({
  id, title, text, ageRange: [16, 9999], weight: 6, once: true, tags: ['wendell'], requires: { worldFlag: ['tomorrow_came'] }, choices,
})
/** Wendell Oake, retired. */
export const wendellEvents: GameEvent[] = [
  wendell('wendell_fishing', 'Terrible at Fishing',
    'Wendell Oake is on the riverbank with a rod held shut in both arms, like a door. "They keep getting in," they say.',
    say('Show them how it works', 'You explain that the fish are meant to get in. Wendell thinks about it all afternoon. "That\'s a completely different job," they say.', { happiness: 6, kar: 2 }),
    say('Sit and say nothing', 'You both watch the river go somewhere. Wendell cannot get over it.', { happiness: 8 })),
  wendell('wendell_door', 'Holding the Door',
    'There is a queue halfway down the street. At the front of it is Wendell Oake, holding the bakery door for everybody. They have been there since Monday.',
    say('Hold it for a while instead', '"You\'re sure?" says Wendell. They go in. They come out with a bun, and look at it as if it might be taken back.', { kar: 4, happiness: 4 }),
    say('Prop it with a chair', 'Wendell looks at the chair. They look at it for a long time. "Well," they say. "Nobody told me about chairs."', { happiness: 8 })),
  wendell('wendell_sandwich', 'A Second Sandwich',
    'Wendell Oake has saved you half a sandwich. It is wrapped in a page from a calendar. The page says WEDNESDAY.',
    say('Eat it together', 'It is cheese and pickle. It is not a very good sandwich. Neither of you leaves a crumb.', { health: 5, happiness: 8 }),
    say('Keep the page', 'You fold it up small. Wendell eats your half, to be helpful.',
      { happiness: 4, remember: { id: 'wendell_page', text: 'A calendar page that says WEDNESDAY, with a little pickle on it.', tags: ['wendell'], weight: 2 } })),
]
