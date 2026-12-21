import fs from 'node:fs'
import path from 'node:path'

const root = path.join('src', 'content')
const eventsDir = path.join(root, 'events')
const save = (file, value) => fs.writeFileSync(path.join(root, file), `${JSON.stringify(value, null, 2)}\n`)
const saveEvents = (file, value) => fs.writeFileSync(path.join(eventsDir, file), `${JSON.stringify(value, null, 2)}\n`)
const choose = (label, effects = {}) => ({ label, outcomes: [{ chance: 1, effects }] })
const arcs = []
const arcCards = []

function addArc(id, title, kind, summary, options = {}) {
  const beats = []
  for (let index = 1; index <= (options.beats ?? 4); index++) {
    const eventId = `arc_${id}_beat_${index}`
    const final = index === (options.beats ?? 4)
    beats.push({ event: eventId, gap: index === 1 ? [0, 1] : [1, 3] })
    const effectsFor = (value) => ({
      arc: final
        ? { branch: id, key: 'choice', value, end: id, outcome: value }
        : { branch: id, key: 'choice', value, advance: id },
      ...(final && options.reveal ? { revealSecret: true } : {}),
      ...(final && id === 'mystery_chapter_1' ? {
        deed: { id: 'mystery_clue', text: 'Found a clue beneath the lantern hill.', flags: ['mystery_clue'] },
      } : {}),
      ...(final && id === 'the_rival' ? {
        deed: { id: 'remembered_deed', text: 'Ended a rivalry with respect instead of spite.', flags: ['remembered_deed'] },
      } : {}),
    })
    const choices = [
      choose('Follow the careful answer', effectsFor('careful')),
      choose('Take the riskier answer', effectsFor('bold')),
    ]
    if (final && id === 'mystery_chapter_2') {
      choices.splice(1, 0,
        { label: 'Trust the goddess', requires: { minFavour: 20 }, outcomes: [{ chance: 1, effects: effectsFor('faithful') }] },
        { label: 'Defy the goddess', requires: { maxFavour: -20 }, outcomes: [{ chance: 1, effects: effectsFor('defiant') }] },
      )
    }
    arcCards.push({
      id: eventId,
      title: `${title}: ${['A Small Sign', 'The Other Account', 'A Door Opens', 'What Remains'][Math.min(index - 1, 3)]}`,
      text: `${summary} This time, the detail you missed is impossible to ignore.`,
      ageRange: [0, 1000],
      weight: 0,
      chainOnly: true,
      tags: ['arc'],
      requires: { arcActive: id, ...(options.secret ? { secret: options.secret } : {}) },
      choices,
    })
  }
  arcCards.push({
    id: `${id}_fade`,
    title: `${title}: A Thread Goes Quiet`,
    text: 'The years pulled the loose end out of reach. You never learned the whole story.',
    ageRange: [0, 1000],
    weight: 0,
    chainOnly: true,
    kind: 'diary',
    tags: ['arc', 'diary'],
    choices: [choose('Keep the fragment', {
      remember: { id: `${id}_fade`, text: `The unfinished story of ${title}.`, tags: ['arc', 'unfinished'], weight: 1 },
    })],
  })
  arcs.push({
    id,
    title,
    kind,
    ...(options.raceId ? { raceId: options.raceId } : {}),
    trigger: {
      requires: { ...(options.requires ?? {}), ...(options.secret ? { secret: options.secret } : {}) },
      chance: options.chance ?? 0.1,
    },
    beats,
    maxActive: 2,
  })
}

for (const [id, title, summary] of [
  ['the_rival', "A Rival's Shadow", 'Two people keep arriving at the same finish line. One brought snacks.'],
  ['the_cursed_heirloom', 'The Borrowed Bell', 'An old bell rings only when someone is about to make a poor decision.'],
  ['the_missing_sibling', 'The Missing Sibling', 'A family name disappears from a letter, then from a map.'],
  ['the_gifted_cult', 'A Cup for the Gifted', 'A polite society has unsettlingly specific questions about your magic.'],
  ['the_growing_debt', 'Debt in the Margins', 'A small loan grows legs, learns arithmetic and follows you.'],
  ['the_restless_parent', "A Parent's Unquiet Letter", 'A message from the family refuses to stay in the past.'],
]) addArc(id, title, 'shared', summary, { chance: 0.11, beats: 4 })

for (const [raceId, title] of [
  ['human', 'The Unfinished Map'], ['elf', 'The Long Orchard'], ['dwarf', 'The Quiet Forge'],
  ['wolfkin', 'The Moonlit Trail'], ['catkin', 'The Stolen Ribbon'],
  ['slime', 'The Second Ripple'], ['goblin', 'The Empty Drum'],
]) addArc(`race_${raceId}`, title, 'race', `A custom from ${raceId} childhood returns with a new meaning.`, {
  raceId, requires: { race: [raceId] }, chance: 0.24, beats: 3,
})

addArc('mystery_chapter_1', 'The Lantern Under the Hill', 'mystery', 'A lantern burns beneath a hill that has no caves.', {
  requires: { mysteryChapter: 0 }, chance: 0.14, beats: 3,
})
addArc('mystery_chapter_2', 'The Name Behind the Lantern', 'mystery', 'The second clue points toward a name the world refuses to say.', {
  requires: { mysteryChapter: 1, worldFlag: ['mystery_clue'] }, chance: 0.2, beats: 3,
})

const secrets = [
  { id: 'royal_blood', name: 'A Crown in the Cradle', revealArc: 'secret_royal_blood', revealText: 'The old seal bears your birth name. You were born to the royal line.', effects: { classSet: 'royal', flag: { secret_royal_revealed: true } } },
  { id: 'borrowed_name', name: 'The Borrowed Name', revealArc: 'secret_borrowed_name', revealText: 'Your name was chosen to hide someone else’s mistake.' },
  { id: 'quiet_heir', name: 'The Quiet Heir', revealArc: 'secret_quiet_heir', revealText: 'A sibling was promised a life that should have been yours.' },
  { id: 'sealed_gift', name: 'The Sealed Gift', revealArc: 'secret_sealed_gift', revealText: 'Your cheat skill was not an accident.' },
  { id: 'old_debt', name: 'The Old Debt', revealArc: 'secret_old_debt', revealText: 'Someone paid for your first breath, and kept the receipt.' },
]
for (const secret of secrets) addArc(secret.revealArc, secret.name, 'shared',
  'A stranger recognizes the mark you were told not to ask about.',
  { secret: secret.id, chance: 0.5, beats: 3, reveal: true })
save('arcs.json', arcs)
save('secrets.json', secrets)
saveEvents('arcs.json', arcCards)

save('ambitions.json', [
  ['earn a guild pin', 'finally earned a guild pin. It came with paperwork.', 'gave up on the guild pin and kept the paperwork.'],
  ['open a shop', 'opened a shop with a door that works.', 'abandoned the shop plan; the door was still difficult.'],
  ['become a local hero', 'became a local hero. The local geese remain unconvinced.', 'stopped chasing heroics and took a sensible nap.'],
  ['master a craft', 'mastered a craft and made it look easy. It was not.', 'set the tools down and kept their fingers.'],
  ['write a book', 'finished a book. It has a specific chapter about soup.', 'left the book unfinished, but the soup chapter survives.'],
  ['win a title', 'won a title and immediately misplaced the sash.', 'declined the title chase. The sash is relieved.'],
  ['find a family', 'found a place among people who save them a seat.', 'chose a quieter road and made peace with it.'],
  ['settle an old score', 'settled an old score without starting a new one.', 'stopped keeping score. The ledger was getting heavy.'],
].map(([kind, success, failure]) => ({
  kind, success: [`{person} ${success}`], failure: [`{person} ${failure}`],
})))

save('worldEvents.json', [
  ['verdant_fever', 'The Verdant Fever', 'one', 0.025, [2, 5], 1.08, 1.15, 'A fever passes through the farms. Healers have run out of quiet rooms.', 'The fever eases, leaving fields tired but green.'],
  ['roadwardens', 'The Roadwardens’ Campaign', 'two', 0.03, [3, 7], 1.04, 0.8, 'Roadwardens patrol the main roads in pairs and very large hats.', 'The campaign ends; the hats return to storage.'],
  ['ash_siege', 'The Ashmoor Border War', 'one', 0.018, [3, 8], 1.12, 1.25, 'Ashmoor closes its border after a disputed watchtower changes hands.', 'The border quiets. Both sides claim the watchtower.'],
  ['salt_trade', 'The Saltwind Trade Boom', 'one', 0.04, [2, 4], 0.88, null, 'Ships arrive heavy with salt and light on patience.', 'The trade rush ebbs; the docks can hear themselves think.'],
  ['moon_bloom', 'The Moonbloom', 'all', 0.035, [1, 3], 0.96, null, 'Moonbloom flowers open across the kingdoms. Bees behave unusually well.', 'The petals close, and the bees return to their old opinions.'],
  ['wolf_migration', 'The Grey Migration', 'two', 0.025, [2, 5], null, 0.9, 'Wolfkin families cross the northern roads in a careful, singing procession.', 'The Grey Migration reaches its new home.'],
  ['guild_strike', 'The Guild Hall Strike', 'one', 0.02, [1, 4], 1.05, 1.08, 'Guild clerks stop work after discovering the “temporary” forms are permanent.', 'Guild halls reopen. The forms remain, somehow.'],
  ['long_rain', 'The Long Rain', 'all', 0.04, [1, 3], null, 1.1, 'A warm rain settles over the world and makes every road a thoughtful stream.', 'The Long Rain lifts. Everyone checks their boots.'],
].map(([id, name, kingdoms, chance, duration, priceMod, dangerMod, startNews, endNews]) => ({
  id, name, kingdoms, chance, duration,
  ...(priceMod ? { priceMod } : {}), ...(dangerMod ? { dangerMod } : {}),
  startNews, endNews,
})))

const earthIdeas = []
const earthEvents = []
for (const [index, [id, name]] of [
  ['soap', 'Soap'], ['paper', 'Paper'], ['printing', 'The Printing Press'], ['compass', 'A Reliable Compass'],
  ['crop_rotation', 'Crop Rotation'], ['semaphore', 'Semaphore'], ['preservation', 'Food Preservation'],
  ['irrigation', 'Irrigation'], ['lens', 'A Reading Lens'], ['windmill', 'The Windmill'],
].entries()) {
  const count = index < 4 ? 3 : 2
  earthIdeas.push({
    id, name, steps: Array.from({ length: count }, (_, n) => `earth_idea_${id}_${n + 1}`),
    reward: `People can use ${name.toLowerCase()} to solve a problem.`,
    risk: 'The first attempt attracts curious neighbors and one very confident goat.',
  })
  for (let n = 1; n <= count; n++) {
    const last = n === count
    const effects = last
      ? {
          introduceIdea: id,
          remember: { id: `idea_${id}`, text: `You introduced ${name.toLowerCase()} to this world.`, tags: ['earth', 'invention'], weight: 2 },
          deed: { id: `introduced_${id}`, text: `Introduced ${name.toLowerCase()} to the people of {kingdom}.`, flags: [`introduced_${id}`] },
        }
      : { flag: { [`idea_${id}_step_${n}`]: true } }
    earthEvents.push({
      id: `earth_idea_${id}_${n}`, title: `A Thought from Earth: ${name}`,
      text: 'You sketch a familiar idea in the margin of a local ledger. Here, even the simplest invention needs explaining.',
      ageRange: [8, 1000], weight: 0.45,
      requires: { earthStrength: index < 4 ? 1 : 0.5, ...(n > 1 ? { flag: [`idea_${id}_step_${n - 1}`] } : { notFlag: [`introduced_${id}`] }) },
      choices: [choose('Explain it patiently', effects), choose('Try the first version yourself', { ...effects, health: -1 })],
    })
  }
}
for (const [index, text] of [
  'A grandmother tells a story about a thing that cleans without sand. Nobody knows why it matters.',
  'A tale describes pages made so quickly that a village can share one thought.',
  'A child remembers a compass that never asks where north is from.',
  'The old story ends with a windmill, a loaf of bread and an argument about flour.',
].entries()) earthEvents.push({
  id: `earth_myth_${index + 1}`, title: 'Grandmother’s Story from Another World', text,
  ageRange: [0, 1000], weight: 0.35,
  requires: { earthStrengthMax: 0 },
  choices: [choose('Remember the whole tale', { remember: { id: `earth_myth_${index + 1}`, text: 'A grandmother’s half-remembered Earth story.', tags: ['earth', 'myth'], weight: 1 } })],
})
save('earthIdeas.json', earthIdeas)
saveEvents('earth.json', earthEvents)

const dilemmaText = [
  'A bridge toll keeper has lost the ledger and found your name in the mud.', 'Two families ask you to choose which roof gets the last timber.',
  'A caravan can be saved, but someone must stay with the stubborn mule.', 'A healer offers one dose for two patients and refuses to choose.',
  'Your friend’s mistake is about to become a public announcement.', 'A guild clerk asks you to sign a form that is definitely not a confession.',
  'A stranger offers a shortcut through a field full of warning bells.', 'A flood divides the road and the village argues over the only boat.',
  'A rival needs help, but insists on calling it a tactical alliance.', 'A merchant’s scales are wrong by exactly the amount you owe.',
  'A child has taken a dragon-shaped pastry from a very small dragon.', 'A guard asks you to keep a secret that belongs to someone else.',
  'A storm is coming and the inn has one dry bed left.', 'A debt collector has mistaken your name for your neighbor’s name.',
  'A local spirit wants an apology from the person who broke its fence.', 'A festival committee asks who should lose the final lantern.',
  'A job offer pays well and requires you to stop asking questions.', 'A friend asks for the truth, but the truth has poor timing.',
  'A lost heirloom appears in your bag, still warm from being stolen.', 'A shopkeeper has one loaf, two customers and a persuasive cat.',
  'The guild wants a culprit before the rain washes away the tracks.', 'A neighbor’s boat is tied to a post you need for your own crossing.',
  'A healer asks you to carry medicine through a guarded pass.', 'Your ally wants a promise you cannot safely keep.',
  'A town can be warned tonight, or its stores can be saved tonight.',
]
saveEvents('dilemmas.json', dilemmaText.map((text, index) => ({
  id: `dilemma_${String(index + 1).padStart(2, '0')}`,
  title: ['The Cost of a Choice', 'A Poorly Timed Question', 'Two Needs, One Answer'][index % 3],
  text, ageRange: [12, 1000], weight: 0.28, tags: ['dilemma'],
  choices: [
    choose('Take the burden yourself', {
      happiness: -5, health: -2,
      ...(index % 4 === 0 ? { harm: { who: 'top', affinity: -8, text: '{name} will remember this.' } } : {}),
    }),
    choose('Refuse, and accept the fallout', { gold: -5, health: -3, ...(index % 5 === 0 ? { standing: -3 } : {}) }),
  ],
})))

function flavored(kind, count, options) {
  return Array.from({ length: count }, (_, index) => {
    const [title, text, speaker] = options[index % options.length]
    return {
      id: `${kind}_${String(index + 1).padStart(2, '0')}`, title, text, speaker,
      ageRange: [0, 1000], weight: 0.16, kind,
      requires: { hasRole: [speaker.match(/\{(\w+)\}/)?.[1] ?? 'friend'] },
      choices: [choose('Keep the note', kind === 'diary'
        ? { remember: { id: `diary_${index + 1}`, text, tags: ['diary'], weight: 1 } }
        : {})],
    }
  })
}
const letters = flavored('letter', 15, [
  ['A Letter Folded Twice', 'Dear {friend}, the east gate still squeaks. I have decided this is a feature.', '{friend}'],
  ['A Note from the Road', 'I saw a cart with three wheels and a great deal of confidence.', '{sibling}'],
  ['The Envelope with Flour', 'The bakery says the flour is haunted. The baker says the haunting pays rent.', '{parent}'],
  ['A Familiar Hand', 'I found your old ribbon. It had been guarding a button.', '{lover}'],
  ['A Postcard from Home', 'The weather has changed. The roof has not. We are both coping.', '{parent}'],
])
letters[1].choices[0].outcomes[0].effects.seed = { id: 'promise_return', event: 'seed_promise_return', inYears: [3, 6], carry: 'bloodline' }
const rumours = flavored('rumour', 15, [
  ['They Say the Well Sings', 'They say the old well sings after rain. The tune is mostly complaints about buckets.', '{friend}'],
  ['Rumour at the Guild Desk', 'They say the guild has a secret room. It is probably where they keep the forms.', '{rival}'],
  ['The Market Whisper', 'They say a merchant is selling luck by the handful. The price is suspiciously exact.', '{sibling}'],
  ['A Story in the Ferry Queue', 'They say the coast wind can carry a person’s name three towns over.', '{friend}'],
  ['A Useful Warning', 'They say a certain road is safe, which is how you know to ask for details.', '{parent}'],
])
rumours[2].choices[0].outcomes[0].effects.seed = { id: 'rumour_old_debt', event: 'seed_old_debt_echo', inYears: [2, 4], carry: 'life' }
const diaries = flavored('diary', 10, [
  ['From a Traveling Cook’s Diary', 'I invented a pot that does not burn soup. The pot disputes my account.', '{friend}'],
  ['A Guard’s Private Page', 'Night watch was quiet. A moth challenged my authority. The moth won.', '{parent}'],
  ['A Healer’s Margin', 'Patient recovered. Patient’s boots did not. This is not a medical note.', '{sibling}'],
  ['A Child’s Drawing', 'Today I drew a dragon. It has six legs because the page was already crowded.', '{child}'],
])
const dreams = Array.from({ length: 12 }, (_, index) => ({
  id: `dream_${String(index + 1).padStart(2, '0')}`,
  title: ['A Door in the Dark', 'The Familiar Lantern', 'A Voice in the Rain'][index % 3],
  text: [
    'You dream of a road that ends one turn before the map. Something waits just beyond the ink.',
    'A lantern hangs beneath the hill. Its light looks almost like a name.',
    'In the dream, a letter arrives from someone you have not met yet.',
  ][index % 3],
  ageRange: [0, 1000], weight: 0.03, kind: 'dream',
  requires: { dreamOf: index % 2 === 0 ? 'the_rival' : 'promise_return' },
  choices: [choose('Remember the dream', { remember: { id: `dream_${index + 1}`, text: 'A dream that seemed to know the future.', tags: ['dream'], weight: 1 } })],
}))
saveEvents('letters.json', letters)
saveEvents('rumours.json', rumours)
saveEvents('diaries.json', diaries)
saveEvents('dreams.json', dreams)

const kingdoms = JSON.parse(fs.readFileSync(path.join(root, 'kingdoms.json'), 'utf8'))
const festivalCards = []
const seasons = ['spring', 'summer', 'autumn', 'winter']
for (const [kingdomIndex, kingdom] of kingdoms.entries()) {
  kingdom.festivals = []
  for (let festivalIndex = 0; festivalIndex < 2; festivalIndex++) {
    const season = seasons[(kingdomIndex + festivalIndex * 2) % 4]
    const id = `${kingdom.id}_festival_${festivalIndex + 1}`
    const name = `${kingdom.name} ${festivalIndex ? 'Harvest Bell' : 'Lanternwake'}`
    const cards = []
    for (let cardIndex = 1; cardIndex <= 3; cardIndex++) {
      const eventId = `festival_${kingdom.id}_${festivalIndex + 1}_${cardIndex}`
      cards.push(eventId)
      festivalCards.push({
        id: eventId, title: `${name}: ${['The First Light', 'A Friendly Contest', 'The Last Plate'][cardIndex - 1]}`,
        text: `${name} fills the street with warm lamps, patient musicians and one extremely competitive pie table.`,
        ageRange: [0, 1000], weight: 0, kind: 'card',
        requires: { season, inKingdom: [kingdom.id] },
        choices: [choose(['Join the procession', 'Enter the contest', 'Share the last plate'][cardIndex - 1], {
          happiness: 5,
          ...(cardIndex === 2 ? { remember: { id: `${id}_contest`, text: `You joined ${name}.`, tags: ['festival'], weight: 1 } } : {}),
        })],
      })
    }
    kingdom.festivals.push({ id, name, season, cards })
  }
}
save('kingdoms.json', kingdoms)
saveEvents('festivals.json', festivalCards)

const epilogues = []
for (const kind of ['will', 'grave', 'letter', 'ghost']) {
  for (let variant = 1; variant <= 2; variant++) {
    const id = variant === 1 ? `epilogue_${kind}` : `epilogue_${kind}_2`
    const ghost = kind === 'ghost'
    const text = kind === 'will'
      ? '{parent} left a small parcel with your name on it. Inside is a memory, folded carefully.'
      : kind === 'grave'
        ? 'At the family grave, you find a note: “{parentMemory}”'
        : kind === 'letter'
          ? 'A letter signed by {parent} arrives. It says the unfinished thread was called {parentArc}.'
          : 'Something knocks from the other side of a family story. The unfinished thread was {parentArc}.'
    epilogues.push({
      id, title: ['A Note for the Heir', 'The Family Keepsake', 'A Letter from Before', 'The Unquiet Thread'][['will', 'grave', 'letter', 'ghost'].indexOf(kind)],
      text, ageRange: [0, 1000], weight: 0, chainOnly: true, kind: 'letter', speaker: '{parent}',
      tags: ['epilogue'],
      choices: [choose('Keep the words', {
        remember: { id: `${id}_memory`, text: 'A message from {parent}.', tags: ['inheritance', 'family'], weight: 2 },
        ...(ghost ? { arc: { start: 'the_restless_parent' } } : {}),
      })],
    })
  }
}
saveEvents('epilogues.json', epilogues)

const goddessText = [
  ['The Candle That Stayed Lit', 'A candle burns without a wick. The goddess calls it a small administrative miracle.'],
  ['The Quiet Answer', 'A prayer returns as the sound of rain on a roof that does not leak.'],
  ['The Goddess at the Gate', 'A traveler asks whether you met a woman with very patient eyes.'],
  ['A Favor Returned', 'A stranger leaves a coin at the shrine and says it was already yours.'],
  ['The Unusual Offering', 'Someone has left the goddess a pie. The shrine smells like cinnamon and prophecy.'],
  ['The Honest Prayer', 'The goddess listens while you explain that you are not sure what you believe.'],
  ['A Divine Footnote', 'A note appears under the candle: “Please stop asking if I control the weather.”'],
  ['The Small Miracle', 'A broken cup mends itself. It still holds exactly one sip.'],
]
const goddess = goddessText.map(([title, text], index) => ({
  id: `goddess_story_${index + 1}`, title, text, ageRange: [0, 1000], weight: 0.08,
  requires: index === 6 ? { maxFavour: -10 } : {},
  choices: [choose('Leave an offering', { favour: 1, happiness: 2 }), choose('Go on with your day')],
}))
goddess.push({
  id: 'goddess_bargain', title: 'A Bargain with the Goddess',
  text: '“I can change one thing,” she says. “The cost is yours to choose. Do read the small print.”',
  ageRange: [0, 1000], weight: 0, chainOnly: true,
  choices: [
    { label: 'Awaken your magic; lose ten years', requires: { minFavour: 20, awakened: false }, outcomes: [{ chance: 1, effects: { awaken: true, flag: { shortened: true } } }] },
    { label: 'Awaken your magic; surrender a memory', requires: { minFavour: 20, awakened: false, minMemoryCount: 1 }, outcomes: [{ chance: 1, effects: { awaken: true, forget: 'oldest' } }] },
    { label: 'Awaken your magic; hurt someone close', requires: { minFavour: 20, awakened: false, hasLivingPerson: true }, outcomes: [{ chance: 1, effects: { awaken: true, harm: { who: 'top', affinity: -40, text: '{name} paid for a miracle they never asked for.' } } }] },
    { label: 'Be cured; lose ten years', outcomes: [{ chance: 1, effects: { health: 100, flag: { shortened: true } } }] },
    { label: 'Be cured; surrender a memory', requires: { minMemoryCount: 1 }, outcomes: [{ chance: 1, effects: { health: 100, forget: 'oldest' } }] },
    { label: 'Win your next deadly fight; lose ten years', outcomes: [{ chance: 1, effects: { flag: { goddess_fight: true, shortened: true } } }] },
    { label: 'Win your next deadly fight; surrender a memory', requires: { minMemoryCount: 1 }, outcomes: [{ chance: 1, effects: { flag: { goddess_fight: true }, forget: 'oldest' } }] },
    { label: 'Win your next deadly fight; hurt someone close', requires: { hasLivingPerson: true }, outcomes: [{ chance: 1, effects: { flag: { goddess_fight: true }, harm: { who: 'top', affinity: -40, text: '{name} paid for a miracle they never asked for.' } } }] },
  ],
})
goddess.push({
  id: 'goddess_defied', title: 'The Shrine Goes Quiet',
  text: 'The shrine offers no answer. Somewhere, a divine clerk makes a note.',
  ageRange: [0, 1000], weight: 0.04, requires: { maxFavour: -10 },
  choices: [choose('Leave the shrine', { happiness: 1 })],
})
saveEvents('goddess.json', goddess)

saveEvents('secrets.json', secrets.map((secret) => ({
  id: `secret_hint_${secret.id}`, title: 'A Name You Were Not Told',
  text: `A sealed note carries the mark of ${secret.name.toLowerCase()}. It feels familiar in the way a locked door does.`,
  ageRange: [0, 1000], weight: 0.04, requires: { secret: secret.id },
  choices: [choose('Keep the note', {
    remember: { id: `secret_hint_${secret.id}`, text: `A sealed note marked ${secret.name.toLowerCase()}.`, tags: ['secret'], weight: 2 },
  })],
})))

const seedEvents = [
  {
    id: 'seed_promise_return', title: 'A Promise Returns',
    text: 'A promise made years ago finds its way back to you. {ancestor} kept their part of it.',
    ageRange: [0, 1000], weight: 0, chainOnly: true, kind: 'letter', speaker: '{ancestor}',
    choices: [
      choose('Honor the promise', {
        remember: { id: 'promise_kept', text: 'You honored a promise planted by an ancestor.', tags: ['bloodline', 'promise'], weight: 3 },
        deed: { id: 'promise_kept', text: 'Kept an old promise for {ancestor}.', flags: ['promise_kept'] },
      }),
      choose('Let the promise rest', { happiness: -2 }),
    ],
  },
  {
    id: 'seed_old_debt_echo', title: 'The Old Debt Knocks',
    text: 'A collector has arrived for a debt you never made. They have very convincing handwriting.',
    ageRange: [0, 1000], weight: 0, chainOnly: true, kind: 'rumour',
    choices: [choose('Pay a little to be rid of it', { gold: -10 }), choose('Ask who signed', {
      remember: { id: 'debt_echo', text: 'A debt from an old rumor returned.', tags: ['debt'], weight: 1 },
    })],
  },
]
saveEvents('earth.json', [...earthEvents, ...seedEvents])

save('epitaphs.json', {
  openers: {
    human: ['{name}, once a child of Verdane, became a story people told.'],
    elf: ['{name} walked the long years and left the road kinder.'],
    dwarf: ['{name} built a life sturdy enough to outlast the stone.'],
    wolfkin: ['{name} followed the moonlit trail farther than most.'],
    catkin: ['{name} slipped through trouble and left it waving.'],
    slime: ['{name} changed shape, but never lost their own name.'],
    goblin: ['{name} beat the drum until the valley answered.'],
    commoner: ['{name} began with little and made it matter.'],
    merchant: ['{name} knew the worth of a promise and a good price.'],
    noble: ['{name} carried a title without letting it carry them.'],
    royal: ['{name} wore a crown lightly, and a life fully.'],
    fallback: ['{name} crossed into a world that did not know what to expect.'],
  },
  memory: ['The world remembers {memory}.'],
  arc: ['The thread of {arc} found its ending.'],
  closers: {
    the_one_who_was_remembered: ['Their name stayed in the telling.'],
    the_goddess_s_chosen: ['The goddess kept a candle burning for them.'],
    the_heretic_who_was_right: ['Even the shrine had to admit they were right.'],
    the_inventor_from_elsewhere: ['Their ideas outlived their first explanation.'],
    crowned_by_a_secret: ['The truth changed the crown, not the person.'],
    fallback: ['The last page turned, but the story did not vanish.'],
  },
  fallback: ['A life was lived, and it left its mark.'],
})
save('seasons.json', {
  spring: ['Spring returned, muddy and hopeful.', 'The first warm wind smelled of wet earth.'],
  summer: ['Summer laid a bright hand across the land.', 'The long days made even the road seem patient.'],
  autumn: ['Autumn counted what the year had gathered.', 'Leaves turned gold beside the old road.'],
  winter: ['Winter made every hearth feel earned.', 'Snow softened the rooftops and the arguments.'],
})

const endingsFile = path.join(root, 'endings.json')
const endings = JSON.parse(fs.readFileSync(endingsFile, 'utf8'))
const addEnding = (id, title, text, priority, requires) => {
  if (!endings.some((ending) => ending.id === id)) endings.push({ id, title, text, priority, requires })
}
addEnding('the_one_who_was_remembered', 'The One Who Was Remembered', 'Your deeds kept your name alive in the world’s telling.', 80, { worldFlag: ['remembered_deed'] })
addEnding('the_goddess_s_chosen', 'The Goddess’s Chosen', 'At the last, the goddess remembered every prayer.', 70, { minFavour: 50 })
addEnding('the_heretic_who_was_right', 'The Heretic Who Was Right', 'The second mystery chapter proved that your doubts had teeth.', 75, { maxFavour: -50, mysteryChapter: 2 })
addEnding('the_inventor_from_elsewhere', 'The Inventor from Elsewhere', 'Three ideas from another world became part of this one.', 72, { minIdeas: 3 })
addEnding('crowned_by_a_secret', 'Crowned by a Secret', 'A hidden birthright changed the shape of the court.', 90, { flag: ['secret_royal_revealed'], minClass: 'royal' })
fs.writeFileSync(endingsFile, `${JSON.stringify(endings, null, 2)}\n`)
console.log(`Generated ${arcs.length} arcs, ${arcCards.length} arc cards, and ${festivalCards.length} festival cards.`)
