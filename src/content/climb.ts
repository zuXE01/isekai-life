import basePaths from './paths.json'

/** Step names (9 to 0), roles and matching tags for the class pathways: early, middle, then late steps. */
export const classSteps: Record<string, { titles: string[]; roles: [string, string[]][] }> = {
  blade_sovereign: {
    titles: ['Steady Hand', 'First Edge', 'Unbroken Guard', 'Quiet Draw', 'Oathblade', 'Ten-Pace Shadow', 'Cutter of Rain', 'Sword Without Sheath', 'The Last Duel', 'Edge of All Things'],
    roles: [['Student', ['protect', 'training']], ['Duelist', ['protect', 'travel']], ['Champion', ['protect', 'lead']]],
  },
  eternal_arcana: {
    titles: ['Candle Reader', 'Circle Drawer', 'Weather Borrower', 'Spell Without Words', 'Tower of One', 'Star Accountant', 'Mover of Tides', 'Rule Breaker', 'The Unwritten Law', 'First Word'],
    roles: [['Reader', ['study', 'record']], ['Lecturer', ['study', 'teach']], ['Archmage', ['study', 'debate']]],
  },
  golden_dominion: {
    titles: ['Honest Scale', 'Second Purse', 'Keeper of Debts', 'Silk Handshake', 'Golden Signature', 'Owner of Roads', 'Price of Rain', 'Harvest Banker', 'Lender to Kings', 'The Final Balance'],
    roles: [['Trader', ['travel', 'debate']], ['Investor', ['gamble', 'debate']], ['Magnate', ['lead', 'debate']]],
  },
  abyss: {
    titles: ['Soft Footstep', 'Unlit Lamp', 'Name on Paper', 'Knife in the Hymn', 'Door That Was Not There', 'Shadow With No Owner', 'Collector of Last Words', 'Midnight Shift', 'The Empty Coat', 'What the Dark Fears'],
    roles: [['Lookout', ['listen', 'deceive']], ['Infiltrator', ['deceive', 'travel']], ['Shade', ['deceive', 'listen']]],
  },
  divine_grace: {
    titles: ['Clean Bandage', 'Night Nurse', 'Warm Hands', 'Bearer of Fevers', 'Bell of Recovery', 'Second Heartbeat', 'Walker of Wards', 'Refuser of Graves', 'Mercy Itself', 'The First Breath'],
    roles: [['Nurse', ['aid', 'listen']], ['Physician', ['aid', 'teach']], ['Saint', ['aid', 'protect']]],
  },
  wild_sovereign: {
    titles: ['Open Palm', 'Friend of Strays', 'Pack Runner', 'Speaker to Antlers', 'Heart of the Herd', 'Wearer of Winters', 'Old Growl', 'Mother of Teeth', 'The Great Migration', 'First Animal'],
    roles: [['Tracker', ['travel', 'listen']], ['Pack Friend', ['protect', 'listen']], ['Alpha', ['lead', 'protect']]],
  },
  endless_evolution: {
    titles: ['Strange Appetite', 'Second Stomach', 'Borrowed Claws', 'Skin of Many', 'Hunger With Manners', 'Spare Heart', 'Eater of Storms', 'Shape of the Moment', 'The Long Meal', 'Everything, Eventually'],
    roles: [['Taster', ['travel', 'gamble']], ['Hunter', ['travel', 'craft']], ['Apex', ['travel', 'lead']]],
  },
  sky_piercer: {
    titles: ['Long Reach', 'Rooftop Runner', 'Wind at the Back', 'Falling Upward', 'Spear of the Weather', 'Cloud Breaker', 'Rider of Thunder', 'Horizon’s Point', 'The High Silence', 'Hole in the Sky'],
    roles: [['Climber', ['travel', 'training']], ['Vanguard', ['protect', 'travel']], ['Stormcaller', ['lead', 'travel']]],
  },
  falling_stars: {
    titles: ['Held Breath', 'Feather Counter', 'Far Eye', 'Arrow That Waits', 'Hunter of Lights', 'Moon Marksman', 'Thread the Comet', 'Night’s Archer', 'The One Shot', 'Where Stars Land'],
    roles: [['Watcher', ['listen', 'travel']], ['Stalker', ['travel', 'record']], ['Stargazer', ['record', 'listen']]],
  },
  living_forge: {
    titles: ['Warm Anvil', 'Rune Scratcher', 'Listener to Iron', 'Hammer Hymn', 'Maker of Names', 'Steel That Remembers', 'Bellows of the Deep', 'Smith of Seasons', 'The Unfinished Masterpiece', 'Maker of the First Tool'],
    roles: [['Apprentice', ['craft', 'study']], ['Rune Reader', ['craft', 'record']], ['Master Smith', ['craft', 'teach']]],
  },
  silent_choir: {
    titles: ['Humming Under Breath', 'Lullaby Thief', 'Song in the Walls', 'Dream Usher', 'Conductor of Sleep', 'Voice in Every Room', 'Chorus of One', 'Keeper of the Rest', 'The Held Note', 'Song Before Sound'],
    roles: [['Singer', ['perform', 'listen']], ['Dream Guide', ['perform', 'teach']], ['Conductor', ['perform', 'lead']]],
  },
  deep_roots: {
    titles: ['Dirt Under Nails', 'Seed Whisperer', 'Patient Stone', 'Furrow Reader', 'Orchard of Bones', 'Hill That Walks', 'River’s Landlord', 'Slow Thunder', 'The Buried City', 'Ground Beneath Everything'],
    roles: [['Grower', ['craft', 'aid']], ['Surveyor', ['listen', 'aid']], ['Groundskeeper', ['aid', 'protect']]],
  },
}

export function stepsFor(id: string) {
  const { titles, roles } = classSteps[id]!
  return basePaths[0]!.steps.map((step, index) => {
    const [role, roleTags] = roles[step.step >= 8 ? 0 : step.step >= 6 ? 1 : 2]!
    return { ...step, title: titles[index]!, role, roleTags }
  })
}

/** What happens after the drink, for Steps 4 to 0. */
const stories: Record<string, [string, string, string, string, string]> = {
  chronicler: [
    'You read a stranger’s name aloud and they stop walking. For a moment you could have kept it.',
    'You turn back a page and it is Tuesday again. The bread on the table is unbaked.',
    'Every witness to an old war has died. You remember it anyway, from both sides.',
    'You clear your throat in an empty library and ten thousand books lean closer.',
    'There is a blank page in front of you. Outside, the world has stopped to see what you write.',
  ],
  masked_one: [
    'You step into a mirror to fix your collar. It takes you an hour to find the way out.',
    'A whole street looks at you and sees someone they have been missing.',
    'You try on a new face in the morning and find the old one hanging next to it, still talking.',
    'A herald asks who to announce. You open your mouth and there is nothing there to say.',
    'You take off the last mask. The room is empty, and it has always been you.',
  ],
  gambler: [
    'A star falls and lands neatly in your cup. The table asks for a new cup.',
    'You deal a hand to a stranger and see her whole life in five cards. She asks if it is any good.',
    'You lift a merchant’s luck out of his pocket. It is warm, and it knows its way home.',
    'Someone you cannot see pushes everything they own to the middle of the table.',
    'The dice are in the air. They will stay there until you decide.',
  ],
  ember: [
    'The forge lights itself when you walk in. It has kept your breakfast warm.',
    'You burn down to nothing on a Sunday and wake up on the Monday, sweeping up.',
    'Dawn is late. Everyone in the street turns to look at you.',
    'A frozen village puts its hands out toward you, one after another, all night.',
    'You are the last fire. You could rest now. Far away, someone strikes a wet match and hopes.',
  ],
  blade_sovereign: [
    'You draw at ten paces and the candle goes out. Your hand never reached the hilt.',
    'You stand in a storm and stay dry. Behind you the rain falls in two neat halves.',
    'You leave your sword at an inn by mistake. Nobody you fight that week notices.',
    'An old rival has waited thirty years at the crossroads. She has brought lunch in case you were late.',
    'You see the line where everything comes apart. It runs through all of it, thin as a hair.',
  ],
  eternal_arcana: [
    'You count the stars and get one more than yesterday. It asks you not to tell.',
    'The sea follows you three streets inland before you remember to let go.',
    'You write that stones may float. Several do. A mason sends you the bill.',
    'You find the rule that says magic must cost something. It is only pencilled in.',
    'Before there was fire or water there was a word. You have it on the tip of your tongue.',
  ],
  golden_dominion: [
    'You buy a road, then the road it joins. By evening every journey in the realm pays you a penny.',
    'A dry valley asks what rain would cost. You know the price, and who else is bidding.',
    'Three harvests sit in your vault. The mice have formed a queue.',
    'A king borrows your chair, then your carriage, then his own crown.',
    'You open the last ledger. Everything that was ever owed is in it, and the pen is yours.',
  ],
  abyss: [
    'Your shadow comes home after you do. It wipes its feet.',
    'A dying man tells you his last words, then asks you to look after them.',
    'At midnight the dark clocks out, and you find you are expected to cover.',
    'Someone hangs up your coat. It goes on standing there, listening to the room.',
    'Something in the deep dark backs away from you. It asks, politely, if you would leave a light on.',
  ],
  divine_grace: [
    'You take a patient’s pulse and find yours is keeping time for both of you.',
    'You walk through the plague ward with the windows open. By morning they are asking for soup.',
    'A gravedigger waits by the bed with his hat in his hands. You send him home.',
    'The sick stop being afraid when you come in. You miss being argued with.',
    'Somewhere a baby has not cried yet. The whole world is holding still, and looking at you.',
  ],
  wild_sovereign: [
    'You sleep through the snow under a bear. Neither of you mentions it in spring.',
    'You clear your throat at supper and every dog in the city sits down.',
    'A wolf brings you her smallest cub, then the second smallest. She clearly needs the afternoon off.',
    'Every bird and beast is moving at once. They look back to see if you are coming.',
    'You remember being the first thing that ever ran. You remember what it was running toward.',
  ],
  endless_evolution: [
    'You feel a second heart start up. It is out of step, like a guest learning a dance.',
    'You breathe in and the thunder stops. You have hiccups until Thursday.',
    'You reach for a high shelf and your arm obliges. It forgets to go back until morning.',
    'You sit down to eat and look up to find the seasons have changed twice.',
    'You could finish it now, the whole table, stars and all. It would be very quiet afterwards.',
  ],
  sky_piercer: [
    'You throw your spear at a cloud and the sun comes through the hole. A washerwoman waves thanks.',
    'You land in the square with lightning still holding your sleeve.',
    'You point at the horizon and it moves back a little, out of respect.',
    'Up here there is no wind at all. You can hear one kettle boiling, far below.',
    'Your spear goes up and does not come down. Through the gap, something looks back at you.',
  ],
  falling_stars: [
    'You shoot the moon’s reflection out of a well. The tide is a little confused that night.',
    'Your arrow goes through a comet’s tail and brings back a thread of it.',
    'You close your eyes to aim now. The night opens hers.',
    'You have one arrow left and have carried it for years. The target has just looked up.',
    'You find the field where the fallen stars go. They have been keeping a place for you.',
  ],
  living_forge: [
    'A sword you made as a beginner is brought in for repair. It asks if you are eating properly.',
    'You pull the bellows and the mountain breathes out.',
    'You hammer a cold morning thin, and spring shows through.',
    'It has been on your bench for eleven years. It says it does not mind being unfinished.',
    'You hold a stone and a stick. Nobody has ever put them together before. You could show them.',
  ],
  silent_choir: [
    'You hum in the kitchen and hear it answered in every house on the street.',
    'You sing both halves of a duet. The other half takes a bow.',
    'You learn to play the quiet between notes. A crowd of thousands forgets to cough.',
    'You hold one note from dusk to dawn. Nobody in the city has a bad dream.',
    'Before there was sound there was a breath, drawn in. You realise that it is yours.',
  ],
  deep_roots: [
    'You sit down on a hill to rest. In the morning you and the hill are both somewhere else.',
    'The river comes to your door to ask about the rent.',
    'You say something under your breath and it reaches the coast three days later.',
    'The city under your field lights its lamps. Someone down there has been weeding the ceiling.',
    'Everything that has ever stood has stood on you. You could stretch, just once.',
  ],
}

const once = (effects: object, log: string) => [{ chance: 1, effects, log }]

function choices(step: number, stat: string) {
  switch (step) {
    case 4: return [
      { label: 'Use it tonight (−15 sanity)', outcomes: once({ [stat]: 3, sanity: -15 }, 'It came easily. That was the frightening part.') },
      { label: 'Sleep on it', outcomes: once({ sanity: 10, happiness: 3 }, 'You slept, and woke up mostly yourself.') },
    ]
    case 3: return [
      { label: 'Trade your oldest memory for it', outcomes: once({ digestion: 40, forget: 'oldest' }, 'Something small is gone. You keep checking your pockets for it.') },
      { label: 'Keep every memory', outcomes: once({ sanity: 5, happiness: 3 }, 'You counted your memories twice. All present.') },
    ]
    case 2: return [
      { label: 'Let them kneel (−15 sanity)', outcomes: once({ [stat]: 4, kar: -5, sanity: -15 }, 'They knelt. You waited for it to feel strange, and it did not.') },
      { label: 'Ask them to stand up', outcomes: once({ kar: 5, sanity: 10 }, 'They stood up. One of them told you your boots were untied.') },
    ]
    case 1: return [
      { label: 'Answer to the new name (−20 sanity)', outcomes: once({ [stat]: 5, sanity: -20 }, 'You answered. It fit better than you would have liked.') },
      { label: 'Answer to the old one', outcomes: once({ sanity: 15, happiness: 5 }, 'You said your own name out loud until it sounded like someone.') },
    ]
    default: return [
      { label: 'Take the throne (−25 sanity)', outcomes: once({ [stat]: 10, favour: -10, sanity: -25 }, 'It was a chair, in the end. It had been waiting a long time.') },
      { label: 'Leave the door open behind you', outcomes: once({ kar: 10, sanity: 20, happiness: 10 }, 'You propped it open with your shoe. Somebody else may need it.') },
    ]
  }
}

/** Queued by the drink itself, so the story always follows the step it belongs to. */
export function climbCards(paths: { id: string; stat: string; steps: { step: number; title: string }[] }[]) {
  return paths.flatMap((path) => stories[path.id]!.map((text, index) => {
    const step = 4 - index
    return {
      id: `climb_${path.id}_${step}`, title: path.steps.find((entry) => entry.step === step)!.title, text,
      ageRange: [16, 1000], weight: 0, once: true, chainOnly: true, choices: choices(step, path.stat),
    }
  }))
}
