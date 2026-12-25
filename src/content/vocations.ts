import { routes, slug } from './destiny'
import type { Requires } from '../schemas/content'

/** What a class does for its owner. Every trait along the line adds up. */
export interface Trait {
  duel?: number
  expedition?: number
  power?: number
  /** Extra power on expeditions while someone is in your party. */
  party?: number
  /** Less health lost from each wound. */
  guard?: number
  /** Health recovered each year. */
  heal?: number
  /** Gold earned each year. */
  gold?: number
  /** Percent more class XP. */
  xp?: number
  /** Mana saved on every spell. */
  mana?: number
  str?: number
  mag?: number
  cha?: number
  luk?: number
  /** Slip away from a deadly floor once every ten years. */
  escape?: number
  /** Percent more from paid work and salary. */
  wage?: number
  /** Percent more from businesses. */
  trade?: number
  /** Happiness gained each year. */
  joy?: number
  /** Extra affinity from each visit or gift. */
  bond?: number
  /** Percent more from each study session. */
  study?: number
}
type Stat = 'str' | 'mag' | 'cha' | 'luk'
export interface ClassNode { stage: 1 | 2 | 3; from: string[]; name: string; primary: Stat; text: string; trait: Trait; needs?: Requires; caster?: boolean; /** Earns its keep away from battle. */ peaceful?: boolean }

/** Class level that opens the first evolution, and the final one. */
export const EVOLVE_AT = 10
export const FINAL_AT = 25
export const CAPS = { 1: 15, 2: 35, 3: 60 } as const

const says: Record<keyof Trait, (n: number) => string> = {
  duel: n => `+${n} power in duels`,
  expedition: n => `+${n} power on expeditions`,
  power: n => `+${n} power`,
  party: n => `+${n} power on expeditions with a companion`,
  guard: n => `Lose ${n} less health from each wound`,
  heal: n => `Recover ${n} health a year until old age`,
  gold: n => `Earn ${n} gold a year`,
  xp: n => `+${n}% class XP`,
  mana: n => `Spells cost ${n} less mana`,
  str: n => `+${n} to Strength checks`,
  mag: n => `+${n} to Magic checks`,
  cha: n => `+${n} to Charm checks`,
  luk: n => `+${n} to Luck checks`,
  escape: () => 'Escape a deadly floor once every ten years',
  wage: n => `Work pays ${n}% more`,
  trade: n => `Businesses earn ${n}% more`,
  joy: n => `+${n} happiness a year`,
  bond: n => `Visits and gifts build ${n} more affinity`,
  study: n => `Study sessions teach ${n}% more`,
}
export const describeTrait = (t: Trait) =>
  (Object.keys(t) as (keyof Trait)[]).map(k => says[k](t[k]!) + '.').join(' ')

/** What a skill adds, on top of the class. Each monster form grants one of these. */
export const skillTraits: Record<string, Trait> = {
  elastic_hide: { guard: 2 },
  soft_glow: { joy: 2 },
  rooted_form: { guard: 3, heal: 1 },
  scrap_guard: { guard: 2 },
  moss_step: { luk: 3 },
  prism_skin: { cha: 5 },
  echo_heart: { mag: 5 },
  undertow: { power: 5 },
  living_shelter: { party: 6 },
  borrowed_face: { cha: 5 },
  hearth_oath: { party: 5 },
  shared_breath: { heal: 3, bond: 2 },
  clan_banner: { party: 8 },
  nightpath: { expedition: 6 },
  monster_whisperer: { expedition: 4 },
}

const starts: [string, Stat, string, Trait][] = [
  ['Swordsman', 'str', 'A steady blade and an honest stance.', { duel: 4 }],
  ['Lancer', 'str', 'Reach keeps trouble at arm’s length.', { guard: 3 }],
  ['Archer', 'luk', 'The fight is half over before anyone sees you.', { expedition: 4 }],
  ['Brawler', 'str', 'No weapon to lose, nothing to sharpen.', { power: 2 }],
  ['Mage', 'mag', 'You ask the world a question and it answers in fire.', { mana: 1, mag: 3 }],
  ['Cleric', 'mag', 'Your hands are warm, and wounds seem to know it.', { heal: 3 }],
  ['Scout', 'luk', 'You always know where the door is.', { escape: 1 }],
  ['Tamer', 'cha', 'Wild things sit down next to you.', { party: 5 }],
]

const stat = (key: Stat, n: number): Requires => ({ minStat: { [key]: n } })

// name, grows from, main stat, how you qualify, trait, line
const forms: [string, string, Stat, Requires, Trait, string][] = [
  ['Swordmaster', 'swordsman', 'str', stat('str', 40), { duel: 6 }, 'One cut, and only when it is needed.'],
  ['Paladin', 'swordsman', 'cha', { minStat: { cha: 35, kar: 20 } }, { guard: 3, heal: 2 }, 'You swore an oath out loud, and people heard it.'],
  ['Spellblade', 'swordsman', 'str', { minStat: { mag: 35 }, awakened: true }, { expedition: 4, mana: 1 }, 'The edge glows because you told it to.'],
  ['Ronin', 'swordsman', 'str', { minStat: { str: 35 }, maxStat: { kar: 0 } }, { duel: 4, luk: 4 }, 'No master, no banner, no debts you admit to.'],

  ['Dragoon', 'lancer', 'str', stat('str', 40), { expedition: 6 }, 'You fight from above, even with no dragon.'],
  ['Warden', 'lancer', 'str', { minStat: { str: 35, kar: 10 } }, { guard: 5 }, 'The gate holds because you are standing in it.'],
  ['Valkyrie', 'lancer', 'str', { minStat: { mag: 30 }, awakened: true }, { duel: 3, heal: 3 }, 'You choose who gets back up.'],
  ['Vanguard', 'lancer', 'str', { minStat: { cha: 30 } }, { party: 7 }, 'First through the breach, with friends behind you.'],

  ['Hawkeye', 'archer', 'luk', stat('luk', 40), { duel: 6 }, 'You stopped missing some time ago.'],
  ['Ranger', 'archer', 'luk', { minStat: { str: 30 } }, { expedition: 4, guard: 2 }, 'The road is home. The weather is a neighbour.'],
  ['Arcane Archer', 'archer', 'luk', { minStat: { mag: 30 }, awakened: true }, { power: 3, mana: 1 }, 'Your arrows remember where you were looking.'],
  ['Trapper', 'archer', 'luk', { minStat: { luk: 30, cha: 25 } }, { gold: 15, luk: 4 }, 'Patience, rope and a good hiding place.'],

  ['Devourer', 'brawler', 'str', { minStat: { str: 40 }, maxStat: { kar: -10 } }, { power: 4 }, 'You eat what tried to eat you.'],
  ['Runesmith', 'brawler', 'str', { minStat: { mag: 25 }, awakened: true }, { power: 2, gold: 10 }, 'You punch the rune into the steel yourself.'],
  ['Monk', 'brawler', 'str', stat('str', 40), { duel: 3, heal: 3 }, 'Breathe in. Breathe out. Break the boulder.'],
  ['Berserker', 'brawler', 'str', { minStat: { str: 45 } }, { expedition: 7 }, 'You feel it all later.'],

  ['Elementalist', 'mage', 'mag', stat('mag', 40), { expedition: 6 }, 'Storms take your suggestions.'],
  ['Geomancer', 'mage', 'mag', { minStat: { str: 30 } }, { guard: 4, expedition: 2 }, 'The ground is on your side.'],
  ['Chronomancer', 'mage', 'mag', { minStat: { mag: 40, luk: 25 } }, { xp: 20 }, 'You found an extra hour in the day and kept it.'],
  ['Illusionist', 'mage', 'mag', { minStat: { cha: 30 } }, { cha: 5, duel: 4 }, 'Three of you walk in. One of you is real.'],
  ['Necromancer', 'mage', 'mag', { minStat: { mag: 35 }, maxStat: { kar: -15 } }, { power: 4 }, 'The dead are good listeners.'],

  ['Healer', 'cleric', 'mag', stat('mag', 40), { heal: 5 }, 'People come in on stretchers and leave on foot.'],
  ['Battle Priest', 'cleric', 'mag', { minStat: { str: 30 } }, { power: 3, guard: 1 }, 'You pray with your sleeves rolled up.'],
  ['Oracle', 'cleric', 'mag', { minStat: { luk: 30 } }, { luk: 6, mag: 3 }, 'You already know how this sentence ends.'],
  ['Exorcist', 'cleric', 'mag', { minStat: { mag: 35, kar: 20 } }, { expedition: 6 }, 'Things that should not be here leave when you ask.'],

  ['Assassin', 'scout', 'luk', { minStat: { luk: 35 }, maxStat: { kar: -10 } }, { duel: 7 }, 'Nobody remembers your face. That is the job.'],
  ['Tycoon', 'scout', 'cha', { minStat: { cha: 30 }, minGold: 500 }, { gold: 30 }, 'You used to find exits. Now you find openings.'],
  ['Shadowdancer', 'scout', 'luk', stat('luk', 40), { duel: 3, guard: 3 }, 'You are never quite where the blow lands.'],
  ['Relic Hunter', 'scout', 'luk', { inGuild: ['lantern_guild', 'ninth_spire', 'quiet_hands', 'coinwright_league'] }, { expedition: 5, gold: 5 }, 'It belongs in a museum, or at least in your bag.'],

  ['Spirit Binder', 'tamer', 'cha', stat('cha', 40), { expedition: 6 }, 'You speak to the river and it speaks back.'],
  ['Beastlord', 'tamer', 'cha', { minStat: { str: 30 } }, { power: 3, party: 2 }, 'The pack moves when you move.'],
  ['Dreamweaver', 'tamer', 'cha', { minStat: { mag: 30 }, awakened: true }, { cha: 5, heal: 3 }, 'You walk through sleeping minds and tidy up.'],
  ['Wyrm Rider', 'tamer', 'cha', { minStat: { cha: 35, luk: 30 } }, { duel: 3, expedition: 3 }, 'It let you climb on. Once was all it took.'],
]

const offered = (id: string): Requires => ({ flag: [`apex_${id}_offered`] })
const mages = ['elementalist', 'geomancer', 'chronomancer', 'illusionist', 'necromancer']
// name, grows from, main stat, how you qualify, trait, line
const finals: [string, string[], Stat, Requires, Trait, string][] = [
  ['Hero', ['paladin', 'spellblade'], 'str', offered('hero'), { power: 6, guard: 3 }, 'Children act out your fights with sticks.'],
  ['Sage', mages, 'mag', { ...offered('sage'), awakened: true }, { mana: 2, mag: 10, power: 4 }, 'The empty chair was yours all along.'],
  ['Holy Champion', ['paladin'], 'cha', { minStat: { kar: 50, cha: 55 } }, { guard: 4, heal: 4 }, 'The oath holds you up now.'],
  ['Mystic Knight', ['spellblade'], 'str', { minStat: { str: 55, mag: 50 } }, { power: 5, mana: 1 }, 'Blade and spell finally arrive together.'],
  ['Nameless Blade', ['ronin'], 'str', stat('str', 60), { duel: 12 }, 'They tell the story and leave a gap where your name goes.'],
  ['Eternal Bulwark', ['warden'], 'str', stat('str', 60), { guard: 8 }, 'Sieges end when you sit down in front of them.'],
  ['War Angel', ['valkyrie'], 'str', { minStat: { str: 50, mag: 45 } }, { duel: 6, heal: 5 }, 'Both armies look up.'],
  ['Warlord', ['vanguard'], 'str', { minStat: { str: 50, cha: 50 } }, { party: 12, power: 2 }, 'You raise a hand and a thousand boots stop.'],
  ['Wildwood Legend', ['ranger'], 'luk', { minStat: { luk: 55, str: 45 } }, { expedition: 8, guard: 3 }, 'The forest closes its paths behind you.'],
  ['Starbow', ['arcane_archer'], 'luk', { minStat: { luk: 50, mag: 45 } }, { power: 7, mana: 1 }, 'You aim at the sky and it does the rest.'],
  ['Master of the Hunt', ['trapper'], 'luk', { minStat: { luk: 60 } }, { gold: 40, expedition: 7 }, 'The prey sends its regards.'],
  ['Enlightened Fist', ['monk'], 'str', { minStat: { str: 60, kar: 10 } }, { duel: 8, heal: 5 }, 'The mountain moved first.'],
  ['Blood Titan', ['berserker'], 'str', stat('str', 65), { expedition: 13 }, 'You stopped counting the scars at forty.'],
  ['Timeless One', ['chronomancer'], 'mag', stat('mag', 65), { xp: 40, power: 5 }, 'Clocks look at you to check.'],
  ['Grand Deceiver', ['illusionist'], 'mag', { minStat: { mag: 50, cha: 50 } }, { duel: 10, cha: 8 }, 'Even your shadow has an alibi.'],
  ['Lich Monarch', ['necromancer'], 'mag', { minStat: { mag: 60 }, maxStat: { kar: -30 } }, { power: 8 }, 'You kept your crown and lost your pulse.'],
  ['War Saint', ['battle_priest'], 'mag', { minStat: { mag: 50, str: 45 } }, { power: 6, heal: 3 }, 'The sermon was short. The gate is open.'],
  ['Voice of Fate', ['oracle'], 'mag', { minStat: { mag: 50, luk: 50 } }, { luk: 12, power: 4 }, 'You say it, then it happens.'],
  ['Demon’s Bane', ['exorcist'], 'mag', { minStat: { mag: 55, kar: 40 } }, { expedition: 12 }, 'Hell has your portrait up, with a warning.'],
  ['Phantom', ['shadowdancer'], 'luk', stat('luk', 60), { duel: 7, guard: 5 }, 'There were footprints. Then there were not.'],
  ['Vault Breaker', ['relic_hunter'], 'luk', { minStat: { luk: 50 }, flag: ['conquered_any'] }, { expedition: 10, gold: 20 }, 'You have been to the bottom, and you brought it back.'],
  ['Beast Emperor', ['beastlord'], 'cha', { minStat: { cha: 55, str: 45 } }, { power: 5, party: 6 }, 'Every howl in the valley is a report.'],
  ['Dragon Lord', ['wyrm_rider'], 'cha', { minStat: { cha: 60, luk: 40 } }, { duel: 6, expedition: 6 }, 'It bows. You bow back.'],
]

const quietStarts: typeof starts = [
  ['Artisan', 'str', 'You fix the chair before you sit on it.', { wage: 25 }],
  ['Herbalist', 'luk', 'Something always grows where you walk.', { heal: 2, joy: 1 }],
  ['Envoy', 'cha', 'People tell you things. You remember them kindly.', { cha: 5 }],
  ['Performer', 'cha', 'Any crate is a stage.', { joy: 2 }],
  ['Scholar', 'mag', 'You read the footnotes first.', { study: 25 }],
]
const quietForms: typeof forms = [
  ['Architect', 'artisan', 'str', stat('str', 40), { trade: 30 }, 'You see the house in the empty field.'],
  ['Jeweler', 'artisan', 'str', { minStat: { luk: 30 } }, { gold: 25 }, 'You can hear a flaw in a stone.'],
  ['Toymaker', 'artisan', 'str', { minStat: { cha: 30, kar: 10 } }, { joy: 3, bond: 2 }, 'Your best customers pay in drawings.'],
  ['Inventor', 'artisan', 'str', { minStat: { luk: 35 } }, { gold: 15, xp: 15 }, 'It was not supposed to do that. It is better now.'],

  ['Alchemist', 'herbalist', 'luk', stat('luk', 40), { gold: 20, heal: 2 }, 'Your eyebrows grew back eventually.'],
  ['Brewmaster', 'herbalist', 'luk', { minStat: { cha: 30 } }, { trade: 20, joy: 3 }, 'The secret is patience, and one more week.'],
  ['Gardener', 'herbalist', 'luk', { minStat: { kar: 15 } }, { heal: 4, joy: 2 }, 'You talk to the roses. They have opinions.'],
  ['Royal Chef', 'herbalist', 'luk', { minStat: { str: 30 } }, { wage: 30, bond: 2 }, 'Wars have paused for your soup.'],

  ['Diplomat', 'envoy', 'cha', stat('cha', 40), { cha: 5, gold: 15 }, 'Both sides leave thinking they won.'],
  ['Guildmaster', 'envoy', 'cha', { inGuild: ['lantern_guild', 'ninth_spire', 'quiet_hands', 'coinwright_league'] }, { wage: 40 }, 'You know everyone’s name and what they owe.'],
  ['Matchmaker', 'envoy', 'cha', { minBonds: 2 }, { bond: 4, joy: 2 }, 'You sat them next to each other on purpose.'],
  ['Spymaster', 'envoy', 'cha', { minStat: { cha: 35 }, maxStat: { kar: -10 } }, { gold: 30, luk: 4 }, 'You never ask. You already heard.'],

  ['Virtuoso', 'performer', 'cha', stat('cha', 40), { gold: 25, joy: 1 }, 'The last note stays in the room for a while.'],
  ['Playwright', 'performer', 'cha', { minStat: { luk: 30 } }, { xp: 20, joy: 2 }, 'The villain is based on someone. You will not say who.'],
  ['Dancer', 'performer', 'cha', { minStat: { str: 30 } }, { heal: 2, cha: 5 }, 'The floor seems to help you.'],
  ['Trickster', 'performer', 'cha', { minStat: { luk: 35 }, maxStat: { kar: 0 } }, { luk: 8 }, 'Pick a card. No, the other one you were thinking of.'],

  ['Teacher', 'scholar', 'mag', { minStat: { cha: 30 } }, { study: 30, bond: 2 }, 'They will quote you wrongly for the rest of their lives.'],
  ['Astronomer', 'scholar', 'mag', stat('mag', 40), { luk: 6, xp: 10 }, 'You are late to dinner because of a comet.'],
  ['Historian', 'scholar', 'mag', { minStat: { luk: 30 } }, { xp: 20 }, 'You were there for none of it and correct about all of it.'],
  ['Physician', 'scholar', 'mag', { minStat: { kar: 15 } }, { heal: 5 }, 'You wash your hands. It is a revolution.'],
]
const quietFinals: typeof finals = [
  ['Worldbuilder', ['architect'], 'str', { minStat: { str: 50 }, ownsProperty: true }, { trade: 60, gold: 40 }, 'Cities are named after your sketches.'],
  ['Crown Jeweler', ['jeweler'], 'str', { minStat: { luk: 50 } }, { gold: 90 }, 'Monarchs wait in your shop like everyone else.'],
  ['Grand Toymaker', ['toymaker'], 'str', { minStat: { kar: 40 } }, { joy: 6, bond: 4 }, 'Somewhere, right now, a child is hugging your work.'],
  ['Wonder Maker', ['inventor'], 'str', { minStat: { luk: 55 } }, { gold: 50, xp: 30 }, 'It flies. You are as surprised as anyone.'],
  ['Master of Elixirs', ['alchemist'], 'luk', stat('luk', 60), { heal: 5, gold: 50 }, 'You solved lead. Next is Tuesday.'],
  ['Legendary Brewer', ['brewmaster'], 'luk', { minBusinessLevel: 3 }, { trade: 80, joy: 4 }, 'Songs are written about the second barrel.'],
  ['Voice of Spring', ['gardener'], 'luk', { minStat: { kar: 40 } }, { heal: 8, joy: 4 }, 'Winter leaves early when you ask.'],
  ['Banquet Legend', ['royal_chef'], 'luk', { minStat: { cha: 45 } }, { wage: 60, bond: 4 }, 'Enemies ask to be seated together.'],
  ['Peacemaker', ['diplomat'], 'cha', { minStat: { cha: 60, kar: 30 } }, { cha: 12, gold: 40 }, 'Two armies went home because you made a good point.'],
  ['Master of Guilds', ['guildmaster'], 'cha', { minGuildRank: 'B' }, { wage: 100, gold: 30 }, 'Every door in the city has your knock.'],
  ['Weaver of Hearts', ['matchmaker'], 'cha', { minBonds: 4 }, { bond: 8, joy: 5 }, 'You are godparent to half the province.'],
  ['Hidden Hand', ['spymaster'], 'cha', { minStat: { cha: 55 }, maxStat: { kar: -30 } }, { gold: 90, luk: 8 }, 'The king has good ideas. They are yours.'],
  ['Living Legend', ['virtuoso'], 'cha', stat('cha', 60), { gold: 70, joy: 4 }, 'They clap before you begin.'],
  ['Voice of the Age', ['playwright'], 'cha', { minStat: { cha: 50, luk: 45 } }, { xp: 40, joy: 4 }, 'People fall in love using your lines.'],
  ['Star of the Court', ['dancer'], 'cha', { minStat: { cha: 55, str: 45 } }, { cha: 10, heal: 4 }, 'The orchestra follows you.'],
  ['Monarch of Fools', ['trickster'], 'cha', { minStat: { luk: 60 } }, { luk: 15, joy: 4 }, 'The only person allowed to laugh at the throne.'],
  ['Grand Professor', ['teacher'], 'mag', { minStat: { cha: 55 } }, { study: 60, bond: 4 }, 'Your students have students.'],
  ['Stargazer', ['astronomer'], 'mag', stat('mag', 60), { luk: 12, xp: 30 }, 'One of the stars has your name. It is a small one.'],
  ['Chronicle Master', ['historian'], 'mag', { minStat: { luk: 50 } }, { xp: 50, gold: 30 }, 'If you did not write it down, did it happen?'],
  ['Miracle Doctor', ['physician'], 'mag', { minStat: { kar: 40 } }, { heal: 10, cha: 6 }, 'Death crosses the street when it sees your bag.'],
]

const id = (name: string) => slug(name).replaceAll('’', '').replaceAll('-', '_')
export const tree: Record<string, ClassNode> = Object.fromEntries([
  ...starts.map(([name, primary, text, trait]) => [id(name), { stage: 1, from: [], name, primary, text, trait, caster: primary === 'mag' }]),
  ...forms.map(([name, from, primary, needs, trait, text]) => [id(name), { stage: 2, from: [from], name, primary, text, trait, needs, caster: primary === 'mag' || !!needs.awakened }]),
  ...finals.map(([name, from, primary, needs, trait, text]) => [id(name), { stage: 3, from, name, primary, text, trait, needs, caster: primary === 'mag' || !!needs.awakened }]),
  ...quietStarts.map(([name, primary, text, trait]) => [id(name), { stage: 1, from: [], name, primary, text, trait, peaceful: true }]),
  ...quietForms.map(([name, from, primary, needs, trait, text]) => [id(name), { stage: 2, from: [from], name, primary, text, trait, needs, peaceful: true }]),
  ...quietFinals.map(([name, from, primary, needs, trait, text]) => [id(name), { stage: 3, from, name, primary, text, trait, needs, peaceful: true }]),
  // A pathway class ends in its ascension. The ascension skill already carries the gift.
  ...routes.map(r => [r.skill, {
    stage: 3, from: [r.job], name: r.apex, primary: forms.find(f => f[0] === r.name)![2], text: `The end of ${r.path}.`, trait: {}, caster: r.stat === 'mag',
  }]),
] as [string, ClassNode][])

/** The pathway that turns this class into its ascension, if it has one. */
export const ascensionOf = (classId: string) => routes.find(r => r.skill === classId)

const STATS = { str: 'Strength', mag: 'Magic', cha: 'Charm', luk: 'Luck', kar: 'karma' }
/** Everything a form asks for besides the class level. Empty for a starting class. */
export function describeNeeds(classId: string): string {
  const { needs, stage } = tree[classId], route = ascensionOf(classId)
  if (stage === 1) return ''
  if (route) return `Needs ${route.path} at Step 0, fully digested`
  const list = [
    ...Object.entries(needs?.minStat ?? {}).map(([k, n]) => `${STATS[k as Stat]} ${n}`),
    ...Object.entries(needs?.maxStat ?? {}).map(([k, n]) => `${STATS[k as Stat]} ${String(n).replace('-', '−')} or lower`),
    needs?.minGold && `${needs.minGold} gold`,
    needs?.minBonds && `${needs.minBonds} close bonds`,
    needs?.ownsProperty && 'a property',
    needs?.minBusinessLevel && `a business at level ${needs.minBusinessLevel}`,
    needs?.minGuildRank && `guild rank ${needs.minGuildRank}`,
    needs?.inGuild && 'a guild',
    needs?.flag?.includes('conquered_any') && 'a conquered dungeon',
    needs?.flag?.includes('apex_hero_offered') && 'an invitation at class level 20 (a Spellblade also needs karma 50)',
    needs?.flag?.includes('apex_sage_offered') && 'an invitation at class level 20 with a rank 5 magic school',
    needs?.awakened && 'awakened magic',
  ]
  return 'Needs ' + list.filter(Boolean).join(', ')
}

/** Job records for the forms that did not exist before the tree. */
export const vocationJobs = Object.entries(tree).filter(([key]) => !['swordsman', 'lancer', 'archer', 'brawler', 'mage', 'cleric', 'scout', 'tamer'].includes(key))
  .map(([key, n]) => ({
    id: key, name: n.name, text: n.text, kind: 'combat' as const, primary: n.primary, awakenable: n.stage === 1, caster: n.caster,
    tier: (['base', 'advanced', 'apex'] as const)[n.stage - 1], maxLevel: [15, 10, 5][n.stage - 1],
    minStats: { [n.primary]: [25, 45, 70][n.stage - 1] }, vocation: true,
  }))

const scene = (classId: string, title: string, text: string, brave: [string, 'str' | 'mag' | 'cha' | 'luk', string, object, string, object], calm: [string, string, object]) => ({
  id: 'teen_' + classId, title, text, ageRange: [12, 17], weight: 15, once: true, tags: [classId], requires: { job: [classId] },
  choices: [
    { label: brave[0], check: { stat: brave[1], dc: 30 }, success: { log: brave[2], effects: brave[3] }, failure: { log: brave[4], effects: brave[5] } },
    { label: calm[0], outcomes: [{ chance: 1, log: calm[1], effects: calm[2] }] },
  ],
})
/** A first youth story for each peaceful class. The battle classes have theirs in teen.json. */
export const classScenes = [
  scene('artisan', 'The Crooked Bridge', 'The village bridge leans a little more every week. Everyone has agreed not to mention it.',
    ['Fix it yourself, at night', 'str', 'By morning it stands straight. Nobody admits they noticed, but someone left you a pie.', { str: 2, xp: 40, happiness: 4 }, 'It now leans the other way.', { xp: 15, happiness: -2 }],
    ['Draw up a plan for the elder', 'The elder keeps your drawing on the wall and pays you for it.', { gold: 12, xp: 20 }]),
  scene('herbalist', 'The Blue Mushroom', 'A blue mushroom grows behind the well. The goat ate one yesterday and has been staring at the moon since.',
    ['Brew a careful cup', 'luk', 'It tastes like rain and cures your cough. The goat approves.', { luk: 2, xp: 40, health: 5 }, 'You and the goat watch the moon together for two days.', { xp: 15, health: -5 }],
    ['Plant a row of them', 'By autumn the whole path glows. People take the long way home to see it.', { happiness: 5, xp: 20 }]),
  scene('envoy', 'The Fence War', 'Two farmers have not spoken for nine years because of a fence. Both have asked you to carry a rude message.',
    ['Deliver kinder words instead', 'cha', 'By evening they are sharing a bench and blaming the fence.', { cha: 2, xp: 40, kar: 3 }, 'They compare notes. Now neither is speaking to you.', { xp: 15, happiness: -3 }],
    ['Deliver exactly what they said', 'They respect your honesty, and tip well.', { gold: 10, xp: 20 }]),
  scene('performer', 'Market Day', 'The travelling players are one actor short. The missing part is a tree, but it is a tree with a line.',
    ['Give the tree everything', 'cha', 'The crowd weeps for the tree. The hero of the play does not.', { cha: 2, xp: 40, gold: 8 }, 'You forget the line. The silence is called a bold choice.', { xp: 15, happiness: -2 }],
    ['Sell seats instead', 'You sell every seat, and three that do not exist.', { gold: 14, xp: 20 }]),
  scene('scholar', 'The Wrong Book', 'The only history book in the village has a mistake on page nine. The author lives two houses away.',
    ['Knock on the door', 'mag', 'The old author laughs until they cough, then hands you the pen.', { mag: 2, xp: 40, happiness: 3 }, 'It was not a mistake. You read four more books as an apology.', { xp: 25, happiness: -2 }],
    ['Write a polite note in the margin', 'Next month someone has answered it. You write back.', { xp: 25, happiness: 2 }]),
]
