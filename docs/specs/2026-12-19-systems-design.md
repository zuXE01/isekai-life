# Isekai Life — Systems Design (v1)

*Working title. Date: 2026-12-19. Status: draft for approval.*

## 1. What this is and why

A mobile life simulator in the BitLife genre (tap to age one year, react to event cards, live one whole life), set in an original anime-isekai fantasy world: you die on Earth, a goddess hands you a cheat skill, you're reborn in another world, awaken a class, join a guild, dive dungeons, build a family, and die — then your bloodline continues.

**Goals**
- A life takes 5–15 minutes and produces a story worth telling ("born a slime-tamer peasant, became S-rank, died on floor 47").
- Replayable: randomness + collectible endings + bloodline bonuses make "one more life" compelling.
- Content-driven: most of the game is data (events, classes, dungeons), so it grows by writing content, not code.
- Runs on phones first; ships to Google Play / App Store.

**Non-goals (v1)**
- Real-time combat, 3D, or animated battles. Dungeons resolve through choices and rolls.
- Multiplayer, online accounts, leaderboards.
- Voiced dialogue.

**Anti-goals (failure even if it works)**
- A copy of BitLife or of any specific anime: no borrowed names, characters, art, UI layout, or text. Genre tropes only.
- Repetitive event spam — seeing the same card three lives in a row.
- Pay-to-win: money must not buy stats or survival odds (see §15).

## 2. Approaches considered

| | Approach | Trade-off | Decision |
|---|---|---|---|
| **A** | TypeScript + React web app, wrapped with Capacitor | Fastest to build menus/logic, test in phone browser day one, content as JSON. Weak at flashy real-time effects. | **Chosen** — the genre is an event engine plus content. |
| B | Unity (C#) | Best mobile ads/IAP ecosystem; heavy for a menu game, slow UI iteration. | Rejected |
| C | Godot | Light and free; immature ads/IAP plugins. | Rejected |

## 3. Tech stack

| Concern | Choice |
|---|---|
| Language | TypeScript (strict) |
| UI | React 19 + Vite |
| State | Zustand (one store wrapping the engine's `GameState`) |
| Styling | CSS modules + design tokens (CSS variables) |
| Content validation | Zod schemas, checked at build time and in tests |
| Randomness | Seeded PRNG (mulberry32) — every life has a seed, so bugs and balance runs are reproducible |
| Saves | `@capacitor/preferences` on device, `localStorage` in browser, behind one `SaveStore` interface |
| Native wrap | Capacitor (Android + iOS) |
| Tests | Vitest (engine unit tests + headless simulation runs) |
| Later | AdMob + RevenueCat via Capacitor plugins (§15) |

## 4. Architecture

Four layers; dependencies point downward only.

```
┌──────────────────────────────────────────┐
│  UI (React)  screens, cards, stat bars   │  reads state, sends actions
├──────────────────────────────────────────┤
│  App store (Zustand)  actions → engine   │  autosave, screen routing
├──────────────────────────────────────────┤
│  Engine (pure TS, no React, no DOM)      │  rules, rolls, event picker
├──────────────────────────────────────────┤
│  Content (JSON + Zod)   Platform (save)  │  data in, persistence out
└──────────────────────────────────────────┘
```

**The key rule:** the engine is a pure function library. `advanceYear(state, rng) → { state, pendingEvents }` and `resolveChoice(state, eventId, choiceId, rng) → { state, log }`. No side effects, no `Math.random`. That makes it testable, lets us simulate thousands of lives headlessly for balancing, and keeps the UI dumb.

## 5. Game state model

```ts
GameState {
  version: number            // save schema version
  seed: number; rngState: number
  life: Life                 // the current character
  bloodline: Bloodline       // persists across lives in this lineage
  meta: Meta                 // persists forever: endings unlocked, settings
}

Life {
  id, name, sex, race, age, alive: boolean
  origin: { earthDeath, kingdom, familyTier }   // familyTier: peasant | merchant | noble | royal
  stats: { str, mag, cha, luk, kar }           // 0–100 each; kar = karma, −100..100
  health: 0–100; happiness: 0–100
  gold: number
  cheatSkill: SkillId
  // power systems — see 2026-12-19-power-systems.md
  raceFamily: 'kin'|'beastblood'|'monstrous'; raceLevels: number; ascensionStage: number
  jobs: { jobId, level }[]; focusJob: JobId; xp: number        // characterLevel = raceLevels + Σ job levels ≤ 100
  mana: number; manaMax: number
  mastery: Record<SchoolId, 0..7>                               // magic + martial schools
  skills: { skillId, tier: 'common'|'extra'|'unique'|'sovereign' }[]
  path?: { pathId, step: 9..0, digestion: 0..100, sanity: 0..100 }
  equipment: { weapon?, armor?, accessory? }                    // ItemInstance with grade, material, soulForged
  guild?: { guildId, rank: 'F'|'E'|'D'|'C'|'B'|'A'|'S', reputation }
  inventory: ItemStack[]
  relationships: Relationship[]
  flags: Record<string, number | boolean>   // story memory: 'met_dragon', 'betrayed_party'
  cooldowns: Record<EventId, number>         // age when event may fire again
  seenEvents: EventId[]                      // for once-per-life events
  log: LogEntry[]                            // "Age 17: You cleared floor 5 of the Ashen Hollow."
  deepestFloor: Record<DungeonId, number>
}

Relationship { id, name, role: parent|sibling|friend|rival|partner|spouse|child|party,
               affinity: −100..100, alive, traits[] }

Bloodline { name, generation, inheritedBonus: Partial<Stats>, heirloom?: ItemId, ancestors: LifeSummary[] }
Meta     { endingsUnlocked: EndingId[], skillsSeen: SkillId[], totalLives, settings }
```

## 6. The year loop

One tap on **Age +1** runs:

1. `age += 1`; apply aging (health decay after 50, stat growth from class/training).
2. Apply passive effects: job income, relationship drift, injuries healing, cheat-skill passives.
3. Fire **milestones** if the age matches (§9, §10): birth (0), school (6), awakening (12), adulthood/guild eligibility (15), etc.
4. **Pick 1–3 random events** from the eligible pool (§7).
5. Show events one at a time; the player picks a choice; outcomes apply; log lines append.
6. **Death check** (§13). If dead → ending screen.
7. Autosave.

Between taps the player can open **activity menus** (any number of times per year, each costing "action points"): Train, Guild Quests, Dungeon, Relationships, Shop, Magic Study, Travel. Default 3 action points per year (some cheat skills raise this). This is the main agency outside random events.

## 7. Event system (the core)

Events are JSON files grouped by theme (`childhood.json`, `guild.json`, `romance.json`…).

```json
{
  "id": "child_slime_pet",
  "title": "A Slime Follows You Home",
  "text": "A small blue slime has been trailing you since the river.",
  "ageRange": [5, 12],
  "weight": 10,
  "once": true,
  "requires": { "notFlag": "has_pet", "race": ["human", "beastkin"] },
  "choices": [
    {
      "label": "Keep it",
      "outcomes": [
        { "chance": 1, "effects": { "flag": { "has_pet": true }, "happiness": 10 },
          "log": "You named the slime Pudding." }
      ]
    },
    {
      "label": "Try to tame it properly",
      "check": { "stat": "mag", "dc": 30 },
      "success": { "effects": { "flag": { "has_pet": true, "tamer_affinity": 1 }, "mag": 2 } },
      "failure": { "effects": { "health": -5 }, "log": "It dissolved your sleeve." }
    }
  ]
}
```

**Picker:** filter all events by `ageRange`, `requires`, `once`/`seenEvents`, and `cooldowns`; then weighted random draw without replacement. Weight is multiplied by modifiers (e.g. ×2 for events tagged with the player's class). Recently seen events (last 3 lives, tracked in `meta`) get ×0.3 to fight repetition.

**Conditions (`requires`)** — a small, fixed vocabulary, not a scripting language: `minStat`, `maxStat`, `race`, `class`, `guildRank`, `flag`, `notFlag`, `familyTier`, `hasItem`, `hasRelationship`, `cheatSkill`. Extending it means adding one function in `engine/conditions.ts`.

**Effects** — also fixed: stat deltas, `health`, `happiness`, `gold`, `flag`, `addItem`, `removeItem`, `addRelationship`, `affinity`, `injury`, `chainEvent` (queue a follow-up event N years later), `death` (with cause), `unlockEnding`.

**Chains:** `chainEvent: { id, inYears }` gives multi-year storylines (meet a rival at 13 → duel at 16 → they join the Demon Army at 25).

## 8. Stats and checks

- Five stats 0–100: **Strength, Magic, Charm, Luck, Karma** (Karma −100..100, affects fate events and the goddess).
- **Check:** `roll = d100 + stat + bonuses`; succeed if `roll ≥ dc + 50`. With stat 50 vs dc 50 that's ~50%. Luck adds `luk / 10` to every check.
- Crits: natural 96–100 always succeeds with a bonus; 1–5 always fails.
- Growth: training gives diminishing returns `+max(1, round((100 − stat) / 15))`.

## 9. Reincarnation & cheat skills

**Opening sequence** (2–3 screens, skippable after first life):
1. Earth death — random from a list (truck, overwork, saving a cat, falling vending machine…). Sets one starting flag.
2. The goddess — offers a random cheat skill; one free reroll. Karma from the *previous* life in the bloodline shifts the rarity odds.
3. Rebirth — rolls race, kingdom, family tier, sex; the player names the child.

**Cheat skills** are data: `{ id, name, rarity: common|rare|epic|legendary, passives, unlocksEvents[], classAffinity[] }`. Examples (original): *Appraisal Eye* (see check odds before choosing), *Infinite Pantry* (no starvation, +cooking), *Second Wind* (survive one death per life), *Monster Whisperer* (tamer events ×3), *Shop Interface* (buy from "Earth" once a year).

## 10. Awakening and classes

> **Superseded by `2026-12-19-power-systems.md`** (races, stacked jobs with a level budget, magic circles, martial schools, skill tiers, Arcane Paths, gear grades). The awakening at 12 now grants the first base job (the *Calling*); the table below is kept only as the original sketch.

At age 12 the **Awakening Ceremony** milestone runs. Class is a weighted pick from classes whose `requires` the player meets; weights come from stats and cheat-skill affinity. Rare classes have hard gates.

| Tier | Examples | Gate |
|---|---|---|
| Common | Swordsman, Mage, Archer, Healer, Thief | none |
| Uncommon | Tamer, Alchemist, Paladin, Bard | one stat ≥ 40 |
| Rare | Spellblade, Necromancer, Summoner | two stats ≥ 50 or a skill affinity |
| Legendary | Hero, Sage, Demon Lord | special flags + karma extremes |

A class sets: primary stat(s), stat growth per year, unlocked activities, and event tags. Class level 1–50 from XP (quests, dungeons, training). A failed/missed awakening ("no class") is possible and has its own comedic path.

## 11. Guilds and ranks

- Eligible at 15. Guilds are data (Adventurers' Guild, Mages' Tower, Thieves' Den, Merchant Guild…), each with its own rank ladder flavor.
- Ranks **F → S**. Promotion needs `reputation ≥ threshold` **and** passing a promotion event (a check scaled to rank).
- **Quests** (an activity): board shows 3 quests rolled for the current rank: `{ rank, dc, stat, rewardGold, rewardRep, risk }`. Resolve with one check; failure can injure.
- Leaving, being expelled (karma/crime), or founding your own guild (A-rank+) are event paths.

## 12. Dungeons

Dungeons are data: `{ id, name, minRank, floors, theme, lootTable, bossFloors[] }`.

**A dive** (one action point): the player enters at floor 1 or their checkpoint (every 5th floor cleared, stored per dungeon) and goes one floor at a time. Each floor:

```
danger = floor × dungeon.dangerPerFloor
power  = classLevel × 2 + primaryStat + gearBonus + partyBonus
outcome roll (d100 + power − danger):
   ≥ 80  → clear + loot roll + xp
   40–79 → clear, minor injury (health −5..−15)
   10–39 → severe injury (health −20..−40), forced retreat
   < 10  → death check (Second Wind, party sacrifice, or die)
```

After each floor: **Go deeper** or **Retreat** (keep loot). Boss floors are scripted events. Depth records feed endings ("Conqueror of the Ashen Hollow"). This push-your-luck loop is the main risk/reward engine.

## 13. Relationships, death, bloodline, endings

**Relationships:** generated parents/siblings at birth; friends/rivals/party/romance from events and the Relationships menu (talk, gift, adventure together, confess, marry, have children). Affinity drifts toward 0 without interaction. Party members add `partyBonus` in dungeons and can die there.

**Death causes:** dungeon, old age (risk rises steeply after 60, race-adjusted — elves live to ~400 but age slowly), illness, events (duels, assassination, demon invasion), health reaching 0.

**On death:**
1. Pick the **ending** — evaluate ending rules in priority order (`{ id, title, requires, priority }`), e.g. "Hero Who Slew the Demon Lord", "Peaceful Tavern Keeper", "Eaten by a Slime on Floor 3". Unlock it in `meta`.
2. Show the **life summary** card (age, class, rank, deepest floor, ending).
3. **Continue as heir:** choose a living child; they start with `inheritedBonus` (10% of the parent's top stat, capped) and optionally an heirloom item. Or start a new bloodline (new goddess scene).

## 14. Economy & items

> Weapon types, materials, grades, soul-forged gear and relics: see `2026-12-19-power-systems.md` §7.

- One currency: **gold**. Income from jobs, quests, loot sales. Sinks: gear, training, housing, marriage, healing.
- Items are data: `{ id, name, slot: weapon|armor|accessory|consumable, bonuses, value, rarity }`. One slot each for weapon/armor/accessory; consumables are potions/scrolls used in dungeons.
- Keep it light: no crafting trees in v1.

## 15. Monetization (later, designed in now)

Hooks are interfaces in the engine, no-ops in v1:
- **Rewarded ad** → revive once per life at a dungeon death, or reroll the goddess skill a second time.
- **One-time purchase** → remove ads; cosmetic portrait frames; extra bloodline save slots.
- **No** paid stats, paid gold, or paid class rerolls (anti-goal §1). *(My call — confirm.)*

## 16. Saves

- Autosave after every year and every resolved event. One active life + meta.
- Save = JSON of `GameState` with `version`. `migrations/` holds `vN → vN+1` functions run on load.
- 3 bloodline slots (more via purchase later).

## 17. Content pipeline

- All content in `src/content/**/*.json`, each file validated by a Zod schema.
- `npm run content:check` validates schemas **and** cross-references: every `chainEvent`, `addItem`, `class`, `flag` used in a condition is defined somewhere; no event is unreachable.
- `npm run sim -- --lives 10000` runs headless lives with a random-choice bot and reports: median lifespan, class distribution, ending distribution, events never seen, death causes. Used for balancing.
- v1 content target: ~150 events, 15 classes, 12 cheat skills, 4 guilds, 3 dungeons, 30 items, 25 endings.

## 18. UI screens (functional list; visual design system is a separate doc)

1. Title / continue
2. Earth death → Goddess → Rebirth (onboarding flow)
3. **Main life screen:** portrait, name/age/class/rank, 5 stat bars + health/happiness, scrolling life log, big **Age +1** button, activity tab bar
4. Event card modal (title, text, choices; Appraisal Eye shows odds)
5. Activity screens: Train, Guild board, Dungeon dive, Relationships, Shop, Inventory
6. Death → life summary → heir select
7. Endings collection, bloodline tree, settings

## 19. Project layout

```
isekai-life/
  src/
    engine/        state.ts year.ts events.ts conditions.ts effects.ts
                   checks.ts dungeon.ts guild.ts awakening.ts death.ts rng.ts
    content/       events/*.json classes.json skills.json guilds.json
                   dungeons.json items.json endings.json names.json
    schemas/       zod schemas for every content type + GameState
    store/         zustand store, autosave
    platform/      SaveStore (prefs / localStorage), ads/iap stubs
    ui/            screens/, components/, tokens.css
  tools/           content-check.ts, sim.ts
  tests/           engine unit tests, sim smoke test
  migrations/
  capacitor.config.ts
```

## 20. Build order (milestones)

1. **Engine core** — state, RNG, year loop, event picker, conditions/effects, checks. Tested headless.
2. **Minimal UI** — main screen + event card + Age +1; 30 events; playable birth→death in browser.
3. **Systems** — awakening/classes, guilds/quests, dungeons, relationships, death/endings, heirs.
4. **Content pass** — reach v1 content targets; sim-driven balancing.
5. **Visual design system + polish** — portraits, theme, animations of cards.
6. **Mobile** — Capacitor Android build on a real phone, then iOS.
7. **Monetization hooks** live (optional before launch).

## 21. Calls I made (please check)

- 3 action points per year for activities, on top of random events.
- Five stats incl. Karma; d100 check formula in §8.
- Heir inheritance at 10% of top stat, capped — small, so new lives still feel fresh.
- No pay-to-win monetization.
- Elves/other races have different lifespans.
- Working title "Isekai Life" and world/guild names are placeholders.

## 22. Left to the builder

Exact numbers (dc tables, loot tables, aging curves) — tune with the sim. Component structure inside `ui/`. Name generator details.
