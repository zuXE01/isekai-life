# Isekai Life — Plan 9B: Story Arcs, Memory, Living People & a World with History

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A life reads like a story that happened to *you*:
- **Threads:** storylines run for years and branch.
- **Memory:** what you did is remembered and comes back, sometimes decades later or in your heir's life.
- **People:** they have traits and ambitions of their own.
- **The world:** it has wars, plagues and festivals, plus a history your bloodline helped write.
- **The goddess** is a character.
- **Your Earth past** is a power that fades.
- **Hard choices** cost people you love.
- **Secrets** wait to be found.
- **Death** leaves an epitaph and echoes in your heir's first years.

**Architecture:**
- **New pure engine modules:** `memory.ts` (memories, epitaph), `arcs.ts` (threads), `seeds.ts` (delayed consequences), `lives.ts` (people's traits, ambitions, news), `world.ts` extended (world timeline, deeds, seasons, festivals), `goddess.ts`, `earth.ts` (Earth ideas), `secrets.ts`.
- **Hooks:** they plug into `advanceYear` (one new "story step" after people and economy) and into `resolve` (new effects).
- **Cards:** they gain a `kind` that the UI frames differently.
- **Saves:** go to the next version after Plan 6A's (v9 if 5B is v7 and 6A is v8).

**Tech Stack:** unchanged.

**Spec:** `docs/specs/2026-12-21-story-driven-lives-design.md` sections 6–18. Plans 9A, 5B and 6A describe the code you are extending (kingdoms come from 6A).

## Global Constraints

- **Earlier plans still hold.** Originality is strict: every arc, character, idea and festival is ours. Real-world Earth ideas (soap, the printing press) are fine as ideas.
- **Pacing (protects the BitLife feel):**
  - Per tap, at most **1 arc beat**, **1 seed** firing, **1 epilogue** card, **1 festival** card and **2 news lines**.
  - Random cards still fill the remaining slots of the tap's normal card count. Story cards never push the total above the existing count plus 1.
- **Memory:**
  - `life.memories: { id, age, text, tags, weight 1..3 }[]`, capped at 30; on overflow the oldest weight-1 memory is dropped.
  - The effect `remember: { id, text, tags, weight }` adds one.
  - The Requires key `memory: id[]`, and the placeholder `{memory:<id>}` (the memory's text).
  - The heir gets the parent's 3 heaviest memories as `inherited: true` with weight 1.
- **Epitaph:** `epitaph(life, content): string`, 2–4 sentences from templates in `epitaphs.json`:
  - 1 opener by race, class or form
  - 1–2 lines from the heaviest memories or arc outcomes
  - 1 closer by ending
  - Deterministic for a given life. Shown on the Death screen and stored on the ancestor entry (`bloodline.ancestors[].epitaph`).
- **Arcs:**
  - **Content** `arcs.json`: `{ id, title, kind: 'shared' | 'race' | 'mystery', raceId?, trigger: { requires, chance }, beats: [{ event, gap: [min, max] }], maxActive? }`.
  - **State:** `life.arcs: { id, beat, nextAt, branch: Record<string, string|number|boolean>, ended? }[]`.
  - **Starting:** at most 2 active; each tap, triggers are checked in content order with their chance. The race arc for the life's race is checked first.
  - **Beats:** a beat card is queued when `age ≥ nextAt` and the event is eligible. A beat that is not eligible within 10 years ends the arc with its `<arc>_fade` card (or silently if none).
  - **Effects:**
    - `arc: { advance: id }`: next beat, gap rolled
    - `arc: { branch: id, key, value }`
    - `arc: { end: id, outcome }`: logs the outcome and may `remember`
  - **Requires:** `arcBranch: { id, key, value }` and `arcActive: id`.
  - **The mystery arc** stores progress on `bloodline.mystery: { chapter }` and continues across heirs.
- **Seeds:**
  - **The effect:** `seed: { id, event, inYears: [min, max], carry: 'life' | 'bloodline' }`. `state.seeds: { id, event, from, to, carry, plantedBy }[]`.
  - **Firing:** a seed fires its chain-only event at the first tap where `age ≥ from` (or `world.year ≥ from` for bloodline seeds) and the event is eligible.
  - **Expiry:** at `to + 10`, silently.
  - **Inheritance:** bloodline seeds survive `continueAsHeir` (a placeholder `{ancestor}` names who planted it). Life seeds are dropped.
- **People's lives:**
  - **Person gains:**
    - `traits: string[]` (1–2 from `TRAITS = ['proud','greedy','loyal','reckless','kind','jealous','ambitious','timid','pious','cunning','honest','restless']`)
    - `ambition: { kind, progress, outcome? } | null`
    - `remembers: string[]` (memory ids)
    - `debt: -3..3`
    - `regard: -100..100` (their private view, starting at affinity)
  - **The yearly people step:**
    - Each living adult with an ambition gains `rng.int(3, 8) + floor(power/30)` (+3 if `ambitious`) progress per year.
    - At ≥ 100 it succeeds. With chance 0.02 per year (0.05 if `reckless`) it fails.
    - Both produce a news line from `ambitions.json` text, and success may change the person's power, affinity or role (e.g. a knight's power +20).
  - **How traits change reactions:**
    - `loyal` halves affinity loss.
    - `jealous` loses 5 regard when you rise in class or rank.
    - `proud` loses double on insults.
    - `kind` gains double from gifts.
  - **Regard:** it drifts toward affinity by 2 per year unless they are `cunning` (no drift). Cards with `requires.secretEnemy` (a person whose regard < affinity − 40) reveal it.
  - **New Requires:** `personTrait: { role?, trait }`, `personRemembers: id`.
  - **New placeholders:** `{traitPerson}`, `{debtor}`.
- **World:**
  - **State:** `state.world = { year, events: { id, kingdom?, start, end }[], deeds: { id, text, by, generation, year }[], flags: Record<string, boolean>, festivalsSeen: Record<string, number> }`. `world.year` +1 per year of each tap step.
  - **World events** `worldEvents.json` (≥ 8): `{ id, name, kingdoms: 'one' | 'two' | 'all', chance, duration: [min, max], priceMod?, dangerMod?, startNews, endNews }`. At most 2 at once, rolled each year.
    - The kingdom is drawn by rng.
    - `priceMod` multiplies Plan 6A prices in affected kingdoms.
    - `dangerMod` multiplies dungeon danger in those kingdoms.
    - Requires `worldEvent: id` (active in your kingdom).
  - **Deeds:** the effect `deed: { id, text, flags }` records a deed with the player's name and generation, and sets world flags. Requires `worldFlag: id[]` and `notWorldFlag`.
  - **Seasons:** `seasonOf(year) = ['spring','summer','autumn','winter'][year % 4]`. Requires `season`, placeholder `{season}` gives a seasonal opener line from `seasons.json` per kingdom.
  - **Festivals** (in `kingdoms.json`, 1–2 per kingdom, each `{ id, name, season, cards: eventId[] }`): in that season, while living in that kingdom, one festival card has chance 0.6, at most once per festival every 3 world years.
- **Goddess:**
  - **State:** `life.goddess = { favour: -50..50, boonUsed: boolean }`; heirs start at `trunc(favour/2)`.
  - **Actions** (Train sheet, group "Faith", 1 action point, each once per year):
    - **`pray`:** favour +3, or +5 if any `pious` trait applies to you via a flag `pious`.
    - **`defy`:** favour −5, opens `requires.maxFavour` cards.
    - **`bargain`:** once per life, at favour ≥ 10 or ≤ −10. It queues `goddess_bargain`, whose choices name boon and price:
      - boons: a late awakening, a cure (health 100), or a fight won (flag `goddess_fight` consumed by the next deadly result)
      - prices: −10 years of lifespan (flag `shortened`, which `checkDeath` adds as 10 to age), losing a memory, or a person's affinity −40
  - **Requires:** `minFavour` / `maxFavour`.
  - **Story hooks:** mystery chapters read favour for their branches. A goddess-whisper late awakening (9A) needs favour ≥ 20.
- **Earth ideas:**
  - **Content** `earthIdeas.json` (10): `{ id, name, steps: [eventId, eventId, eventId?], reward, risk }`.
  - **Who knows them:** `life.earth = { strength: 1 | 0.5 | 0.25 | 0, introduced: string[] }`. The first life has strength 1, and each heir halves it (0 from generation 4).
  - **Strength gates:** the idea cards need `requires.earthStrength ≥` their value (1 for advanced ideas, 0.5 for simple ones).
  - **At 0:** `earth_myth` cards appear instead (grandmother's stories).
  - **Introducing an idea** records a deed (`introduced_<id>`), and later cards in the world can mention it.
- **Dilemmas:**
  - **The effect:** `harm: { who: role | 'top' | personId, affinity, regard?, health?, death?, text }` names and hurts the person who pays. Its text is filled by `fillNames`.
  - **Checker rule:** every card tagged `dilemma` has ≥ 2 choices and every choice has at least one negative effect (stat, gold, health, happiness, affinity, harm, standing, classShift).
- **Secrets:**
  - **Who gets one:** at birth, `rng.chance(raceFamily === 'monstrous' ? 0.03 : 0.06)` picks a secret from `secrets.json` (5), stored as `life.secret = { id, revealed: false }`.
  - **The reveal arc:** each secret's arc (`kind 'shared'` with `requires.secret: id`) reveals it.
  - **The effect** `revealSecret` sets `revealed`, logs the secret's reveal line, and applies its effects (e.g. the royal bastard can `classShift` to royal, the only path to royal).
  - **Display:** unrevealed secrets appear nowhere in the UI.
- **Card kinds:**
  - `GameEvent.kind: 'card' | 'letter' | 'rumour' | 'diary' | 'dream'` (default `card`).
  - **Dreams:** `requires.dreamOf: arcId | seedId` lets a dream foreshadow an active arc's next beat or a seed due within 3 years.
  - **News** is not a card: `state.news: { year, text }[]`, the last 12 kept.
- **After death:**
  - **Epilogue cards:** `continueAsHeir` queues 1–3 epilogue cards (`epilogue_will`, `epilogue_grave`, `epilogue_letter`, `epilogue_ghost`) as chains at ages 1–6 of the heir. They read the parent's ancestor entry (`{parent}`, `{parentMemory}`, `{parentArc}`).
  - **The ghost thread:** `epilogue_ghost` is queued only if the parent died with an active arc. It starts the shared arc `the_restless_parent`.
- **Versions:** next version after Plan 6A's. Migration:
  - `memories []`, `arcs []`, `seeds []`
  - `world { year: 0, events: [], deeds: [], flags: {}, festivalsSeen: {} }`
  - `goddess { favour 0, boonUsed false }`
  - `earth { strength: generation ≥ 4 ? 0 : 1 / 2^(generation−1), introduced: [] }`
  - `news []`
  - people gain `traits` (seeded from their id), `ambition null`, `remembers []`, `debt 0`, `regard = affinity`
  - no secret for lives already in progress

## Review Focus

1. **A tap where an arc beat, a ripe seed, a festival, an epilogue and a dream are all due:** the tap shows at most the pacing limits, the rest wait for later taps, and nothing is lost or duplicated. *(Task 3 test)*
2. **An arc whose key person dies mid-arc:** the next beat is ineligible, so the arc ends with its fade card within 10 years, and a parent dying with it active triggers the ghost thread in the heir. *(Task 3 and Task 8 tests)*
3. **A bloodline seed planted in generation 1 that ripens in generation 3:** it fires in the grandchild's life with `{ancestor}` filled; a life seed planted the same day is gone. *(Task 4 test)*
4. **Ten generations:** memories stay ≤ 30, news ≤ 12, deeds and world events do not grow without bound (deeds cap 50, oldest dropped from display but flags kept), and the save stays under 200 KB. *(Task 11 test)*
5. **The goddess's bargain price "a memory" when the life has no memories, or "a person's affinity" with no one alive:** that price choice is disabled with a reason; at least one price is always payable, or the bargain is not offered. *(Task 7 test)*

---

### Task 1: Schemas and the save version

**Files:** Modify `src/schemas/content.ts` (ArcSchema, WorldEventSchema, EarthIdeaSchema, SecretSchema, AmbitionText, EpitaphTemplates, Kingdom `festivals`, Event `kind`; Requires `memory`, `arcBranch`, `arcActive`, `personTrait`, `personRemembers`, `secretEnemy`, `worldEvent`, `worldFlag`, `notWorldFlag`, `season`, `minFavour`, `maxFavour`, `earthStrength`, `secret`, `dreamOf`; Effects `remember`, `arc`, `seed`, `deed`, `harm`, `revealSecret`, `favour`, `introduceIdea`), `src/schemas/state.ts`, `src/platform/save.ts`, `src/content/index.ts`, fixtures; Create the content files empty; Test `tests/schemas.test.ts`, `tests/platform/save.test.ts`

- [ ] **Step 1: Tests:**
  - schema bounds (favour, debt, regard, earth strength)
  - an arc with no beats fails
  - the migration of a generation-3 save gives earth strength 0.25 and people with traits
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(schemas): story state and save version`.

### Task 2: Memory, placeholders and the epitaph

**Files:** Create `src/engine/memory.ts`; Modify `src/engine/effects.ts`, `src/engine/conditions.ts`, `src/engine/people.ts` (`fillNames` gains the new placeholders), `src/engine/death.ts` (epitaph on ancestor), `src/engine/heir.ts`; Test `tests/engine/memory.test.ts`

- [ ] **Step 1: Tests:**
  - remember, cap and drop order
  - `{memory:x}` fills
  - the epitaph is deterministic and 2–4 sentences
  - the heir inherits the 3 heaviest memories as weight 1
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): memories and epitaphs`.

### Task 3: Arcs and pacing

**Files:** Create `src/engine/arcs.ts`, `src/engine/story.ts` (`storyStep(state, content, rng)`, which applies the pacing limits and builds the tap's story queue); Modify `src/engine/year.ts`, `src/engine/resolve.ts`, `src/engine/events.ts` (random card count reduced by story cards); Test `tests/engine/arcs.test.ts`, `tests/engine/pacing.test.ts`

- [ ] **Step 1: Tests:**
  - trigger order (race arc first) and the 2-active cap
  - beats are queued at `nextAt`
  - advance, branch and end effects
  - fade after 10 ineligible years
  - the mystery chapter persists to the heir
  - Review Focus 1
  - Review Focus 2 (first half)
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): story arcs with pacing`.

### Task 4: Seeds

**Files:** Create `src/engine/seeds.ts`; Modify `story.ts`, `heir.ts`; Test `tests/engine/seeds.test.ts`

- [ ] **Step 1: Tests:**
  - fires at the first eligible tap in its window
  - waits while ineligible
  - expires at `to + 10`
  - Review Focus 3
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): choices that come back`.

### Task 5: People with their own lives

**Files:** Create `src/engine/lives.ts` (`peopleStep`, trait reactions, `secretEnemies`); Modify `src/engine/people.ts` (makePerson rolls traits and ambition), `src/engine/effects.ts` (affinity changes pass through traits; rises trigger jealousy), `story.ts` (news cap); Test `tests/engine/lives.test.ts`

- [ ] **Step 1: Tests:**
  - ambition progress formula and both outcomes with news
  - each trait reaction
  - regard drift, except for the cunning
  - the secret-enemy requirement
  - the news cap of 2 per tap and 12 total
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): people with traits and ambitions`.

### Task 6: World history, seasons and festivals

**Files:** Modify `src/engine/world.ts` (timeline, deeds, `seasonOf`, festivals), `src/engine/year.ts`, `src/engine/combat.ts` (dangerMod), Plan 6A price helper (priceMod), `heir.ts` (world carried); Test `tests/engine/worldtime.test.ts`

- [ ] **Step 1: Tests:**
  - at most 2 world events, with durations and start/end news
  - priceMod and dangerMod apply only in affected kingdoms
  - a deed sets flags and survives two heirs
  - `seasonOf` cycles
  - a festival fires only in its season and kingdom, not again within 3 years
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): a world with history, seasons and festivals`.

### Task 7: The goddess, Earth ideas and secrets

**Files:** Create `src/engine/goddess.ts`, `src/engine/earth.ts`, `src/engine/secrets.ts`; Modify `src/engine/actions.ts` (`pray`, `defy`, `bargain`), `src/engine/life.ts` (secret roll), `death.ts` (`shortened`), `heir.ts` (favour, earth strength); Test `tests/engine/goddess.test.ts`, `tests/engine/earth.test.ts`, `tests/engine/secrets.test.ts`

- [ ] **Step 1: Tests:**
  - favour changes and the once-a-year limits
  - bargain eligibility, each boon and price
  - Review Focus 5
  - earth strength halving and 0 from generation 4
  - `earth_myth` at 0
  - introducing an idea records a deed
  - the secret roll rate over 10,000 births is within ±1 point
  - `revealSecret` effects, including the royal path
  - unrevealed secrets are absent from any UI-facing helper
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): the goddess, earth ideas and secrets`.

### Task 8: Dilemmas, card kinds, dreams and after death

**Files:** Modify `src/engine/effects.ts` (`harm`), `src/engine/conditions.ts` (`dreamOf`), `heir.ts` (epilogue queue, ghost thread); Test `tests/engine/epilogue.test.ts`, `tests/engine/harm.test.ts`

- [ ] **Step 1: Tests:**
  - `harm` targets each `who` form and fills the name
  - a dream is eligible only with its arc beat or seed due
  - the heir gets 1–3 epilogue cards at ages 1–6
  - ghost only with an active arc at death (Review Focus 2, second half)
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): dilemmas, dreams and epilogues`.

### Task 9: Content

**Files:** Write `src/content/arcs.json`, `worldEvents.json`, `earthIdeas.json`, `secrets.json`, `ambitions.json`, `epitaphs.json`, `seasons.json`, and events `src/content/events/arc_*.json`, `dilemma.json`, `letters.json`, `rumours.json`, `diary.json`, `dreams.json`, `festival.json`, `epilogue.json`, `goddess.json`, `earth.json`, `secret.json`; Modify `src/content/kingdoms.json` (festivals), `endings.json`

All original, in the established voice. Each line of letters, rumours and diaries sounds like its writer.

| content | count |
|---|---|
| shared arcs | 6 (the rival, the cursed heirloom, the missing sibling, the cult that wants your gift, the debt that grows, the restless parent), 4–8 beats each, each beat with ≥ 2 branches, each arc with ≥ 2 outcomes and a fade card |
| race arcs | 7, one per race, matching the spec's table |
| mystery arc | chapters 1–2 (later chapters in Plan 6B) |
| world events | ≥ 8 |
| Earth ideas | 10 |
| secrets | 5 |
| ambition kinds | 8, with success and failure news lines |
| dilemmas | ≥ 25 |
| letters / rumours / diary / dreams | ≥ 15 / 15 / 10 / 12 |
| festivals | 2 per kingdom, 3–5 cards each |
| epilogue cards | 4 kinds × 2 variants |
| goddess cards | ≥ 8 |
| Earth myth cards | ≥ 4 |
| endings (+5) | `the_one_who_was_remembered` (a deed recorded), `the_goddess_s_chosen` (favour 50), `the_heretic_who_was_right` (favour −50, mystery chapter 2), `the_inventor_from_elsewhere` (3 ideas introduced), `crowned_by_a_secret` (royal by secret) |

- [ ] **Step 1: Tests:** the counts in the table.
- [ ] **Step 2:** FAIL. **Step 3:** Write.
- [ ] **Step 4:** PASS. **Step 5: Commit** `feat(content): arcs, world, goddess, ideas, secrets and voices`.

### Task 10: Checker rules

**Files:** Modify `tools/content-check.ts`; Test `tests/content.test.ts`

- **Rules:**
  - every arc beat event exists, is `chainOnly` and is reachable after its previous beat's ages
  - every arc has a fade card or `maxActive` note
  - every seed event exists and is `chainOnly`
  - the dilemma rule
  - every festival card exists and requires its season
  - every placeholder used is filled by `fillNames`
  - every `worldFlag` required is set by some `deed`
  - every secret has a reveal arc
  - every card `kind` other than `card` is used ≥ the content target
- [ ] **Step 1: Tests:** the checker catches each violation in a fixture.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS, and `npm run content:check` reports `content OK`. **Step 5: Commit** `feat(tools): story content rules`.

### Task 11: Simulator

**Files:** Modify `tools/sim.ts`; Test `tests/sim.test.ts`, `tests/engine/longline.test.ts` (Review Focus 4: 10 generations, size ≤ 200 KB)

- **Report:** `story: { arcFinishedPct, twoArcsPct, seedsFiredPerLife, ambitionsResolvedPerLife, worldEventsPerCentury, deedsPerBloodline, favourMedian, ideasIntroducedPct, secretRevealedPct, epitaphUniquePct }`.

- [ ] **Step 1: Tests (500 lives):** `arcFinishedPct ≥ 40` (the 60% target is Plan 6B's), `seedsFiredPerLife > 0.5`, `epitaphUniquePct ≥ 80`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS; record the 10,000-life line. **Step 5: Commit** `feat(sim): story measures`.

### Task 12: On screen

**Files:** Create `src/ui/components/Threads.tsx` (active arcs as `"Thread: <title> — <beat hint>"`), `src/ui/components/NewsStrip.tsx`; Modify `EventCard.tsx` (frames per kind: a letter's signature line, a rumour's "they say", a diary's first person in italics, a dream's soft frame), `TrainSheet.tsx` (Faith group), `DeathScreen.tsx` (epitaph), `LifeScreen.tsx` (threads and news under the chronicle); Test `tests/ui/story.test.tsx`

- [ ] **Step 1: Tests:**
  - threads show each active arc
  - news shows the last lines
  - each kind renders its frame with an accessible label (`"Letter from <name>"`)
  - the epitaph appears on the Death screen
  - Faith actions appear with their limits
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Browser check** at 375×812 with the save backup (`isekai-life/save.bak-plan9b`):
  - play a life until an arc starts, branches and ends
  - see news
  - pray
  - die and read the epitaph
  - continue as heir and get an epilogue card and an inherited memory callback
- [ ] **Step 6: Commit** `feat(ui): threads, news, card kinds and epitaphs`.

---

## Not in this plan

- the remaining 6 shared arcs and mystery chapters 3+ (Plan 6B's content pass)
- the visual design of threads, news and card kinds (Plan 7)
- sound
- AI-written text (ruled out)
