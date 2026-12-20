# Isekai Life — Plan 9A: Race Paths, Class, Evolution, Discovered Magic & Jobs by Stats

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every race lives a different life:
- **Humanoids** are born into a class that shapes them.
- **Monsters** have no class. They survive, earn acceptance, and evolve through branching forms. Slimes bud and goblins raise tribe children to continue the line.
- **Magic** is hidden until it awakens, which may never happen, and each school must be found.
- **Stats** open the doors to jobs.

**Architecture:**
- **New pure engine modules:**
  - `society.ts`: class and standing
  - `magic.ts`: awakening, known schools
  - `evolution.ts`: forms, guise, budding
  - `callings.ts`: best-fit Calling, jobs by stats
- **Content:** `racePaths.json` defines each race's start and youth. Existing events are re-gated so most early cards are race-specific.
- **State:** `Life` gains `class`, `standing`, `magic`, `evolution` and `tribeRank`. Saves go to version 6.

**Tech Stack:** unchanged.

**Spec:** `docs/specs/2026-12-21-story-driven-lives-design.md` (this plan builds sections 1–5 and "Monster heirs"). Read with `docs/specs/2026-12-19-power-systems.md` §1–§3. Plan 5A describes the code you are extending.

## Global Constraints

- **Earlier plans still hold:**
  - engine purity, with every random draw going through `Rng`
  - clamps, the level budget ≤ 100, 3 action points, dive-only actions
  - originality: genre tropes are fine; no names, forms or plots from BitLife, Overlord, Mushoku Tensei, Tensura or Lord of the Mysteries
- **Class (Kin and Beastblood only):**
  - `life.class: 'commoner' | 'merchant' | 'noble' | 'royal'`. It replaces `origin.familyTier` (peasant → commoner), keeping the tier weights and starting gold.
  - Monsters have no `class` field.
  - `CLASS_RANK = { commoner: 0, merchant: 1, noble: 2, royal: 3 }`.
  - **New effect `classShift: 1 | -1`.** It is clamped between commoner and noble, so royal is only by birth or a secret. It logs `"You rose to the <class> class."` / `"You fell to the <class> class."` and sets flags `class_rose` / `class_fell`.
  - **New Requires keys:**
    - `minClass`: reason `"Needs <class> standing"`
    - `maxClass`
    - `hasClass: boolean`, which is false for monsters
- **Standing (everyone):**
  - `life.standing: -100..100`, meaning how the place you live treats your kind. Plan 6A turns it into a per-kingdom map.
  - **Start values:** Kin 40, Beastblood 10, Monstrous −60. Monsters in guise count as `max(standing, 40)` for gates.
  - **Tiers:** `feared < -20 ≤ tolerated < 40 ≤ accepted`.
  - **Changes:** the new effect `standing: delta`, and the new Requires `minStanding` / `maxStanding` (reasons `"People here fear you"` and `"You are not accepted here"`).
  - **Gates:**
    - shops, guild, quests and property need *tolerated*
    - school, marriage outside your race family, and businesses need *accepted*
  - These gates are checked in `availableActions` with those reasons. Goblins may always marry within the tribe.
- **Discovered magic:**
  - **State:** `life.magic = { awakened: boolean, knownSchools: string[], awakenRolls: number }`.
  - **Hidden until awakened:** with `awakened` false, `mana` and `manaMax` are 0 and every magic action is hidden: not disabled, absent. Those actions are `train_mana`, study, trial and techniques.
  - **The childhood roll:** in `advanceYear`, for each year of the step while `age` is in 5..15 and not awakened, roll `rng.chance(min(0.25, AWAKEN_BASE[race] × (1 + mag / 50)))`.
    - `AWAKEN_BASE = { human: 0.035, elf: 0.08, dwarf: 0.012, wolfkin: 0.02, catkin: 0.03, slime: 0.07, goblin: 0.02 }` (starting values; the sim tunes them, ledgered).
    - On success the chain-only card `magic_mana_stirs` is queued (its race-flavoured text comes from `{raceStir}`), and its effect `awaken: true` sets `awakened`, `manaMax 10` and `mana 10`.
  - **Late chances:** 5 chain-only or rare cards from age 16 carry `awaken: true`:
    - a near-death card, queued when health falls ≤ 10 and you survive
    - a mana-spring floor, with dungeon floor chance 0.02
    - an elder's blessing
    - a goddess's whisper (Plan 9B wires favour)
    - a cheat-skill flare
  - **A magic cheat skill** (`silent_casting`, or any skill with `magicGift: true`) queues `magic_mana_stirs` at age 6 if it has not happened yet.
  - **Finding schools:**
    - The new effect `learnSchool: id` adds to `knownSchools`, logging `"You learned the ways of <School>."`.
    - Elves learn one race school (`gale`) on awakening.
    - Study lists only known schools.
    - The new Requires `awakened: boolean` and `knowsSchool: id`.
  - **Techniques:** the new effect `learnTechnique: id` adds a technique if its school is known and its circle ≤ the school's rank. Otherwise it logs `"You could not hold it yet."`.
  - **Target:** 15–25% of lives *without* a magic cheat skill end never awakened (the sim checks it).
- **Jobs by stats:**
  - **`minStats`:** jobs gain `minStats: Partial<Record<Stat, n>>`. Base jobs need their primary ≥ 25 (starting value). The checker requires every job to have `minStats`.
  - **`jobFit(life, job) = Σ over minStats of (effectiveStat − min)`.** A job qualifies only if every term ≥ 0.
  - **The Calling at 12:**
    - Picks the qualifying base job with the highest `jobFit`, with ties broken by `rng.pickWeighted` over equal fits.
    - If none qualifies: the base job of the highest primary-stat match, with log `"Your Calling is faint, but it is there: <Job>."`.
    - Only `awakenable` jobs that the race path allows (`racePath.callings`) are offered.
    - It runs for Kin and Beastblood whether or not awakened. Caster jobs still require `awakened` to *use* techniques, not to be called.
  - **`jobsOpen(life, content): { job, missing: Partial<Record<Stat, n>> }[]`** is the helper Plan 5B's `learn_job` will use. Each missing entry is shown as `"Needs <Stat> <n>"`.
  - **Monsters:** they get no ceremony. At their first evolution check, the chain-only card `<race>_instinct` gives their calling from `racePath.callings`.
- **Race paths:**
  - `racePaths.json`, one per race: `{ raceId, rebirthLine, birthFamily: 'family' | 'tribe' | 'none', youth: 'school' | 'tutoring' | 'apprentice' | 'trials' | 'raids' | 'feeding', callings: jobId[], stirText }`.
  - `newGame` uses `rebirthLine` (placeholders `{race}`, `{kingdom}`, `{class}`) for the first log line.
  - `birthFamily`:
    - `family`: as today
    - `tribe`: 2–4 `kin` people with the tribe surname, no parents marked; People role labels show "Tribe"
    - `none`: no people
  - **Gating:**
    - Existing events that assume a humanoid upbringing (parents, school, first words, a family dinner) gain `requires.raceFamily: ['kin', 'beastblood']`, or `requires.race` where narrower.
    - `tools/content-check.ts` reports any event whose text mentions parents, school or family without a race gate (word list in the checker), so it cannot regress.
- **Evolution (monstrous races):**
  - **State:** `life.evolution = { stage: 0..3, form: string | null, guise: boolean }`.
  - **Content:** `evolutions.json`: `{ id, raceId, stage 1..3, name, text, minLevel, minStats?, requiresFlags?, raceLevels: 5, statMods, skill, guise?: boolean, lifespanMult?: number }`, with 2–3 forms per stage per race.
  - **Offering forms:** when any form of the next stage has `minLevel ≤ characterLevel`, the chain-only card `evolve_<race>` is queued once per tap. It offers every next-stage form as a choice.
    - Qualifying forms are enabled. The others are disabled with their reason (`"Needs Magic 40"`, `"Needs: you have eaten a mage"`).
    - A "Not yet" choice always exists.
  - **Choosing a form:**
    - applies race levels (checking the budget, reason `"No room in your level budget"`), the skill and the stat mods
    - sets `form`, plus `guise` if the form has it
    - logs `"You evolved into a <name>."`
    - sets the flag `soul_shaken` (used by Plan 5B)
  - **Guise:** a guise form may be *unmasked* by events. The effect `unmask: true` sets `guise false` and standing −30.
  - **Soul bond route:** forms with `requiresFlags: ['soul_bonded']` need a person with affinity ≥ 80 and the action `soul_bond {person}` (1 action point, monsters only) that sets the flag and `person.bonded`.
  - **Display:** the header shows the form name instead of the race name once evolved (`raceName`).
- **Monster heirs:**
  - **Goblins:** `family` actions work inside the tribe: a tribe lover or spouse; children are goblins.
  - **Slimes** gain `bud` (1 action point, stage ≥ 1, cooldown 5 years, ≤ 6 buds alive). It adds a child person of race slime, aged 0, with the log `"A small piece of you broke away and looked back at you. A bud."`.
  - **Heirs:**
    - A slime or goblin heir carries the parent's `tribeRank` (goblin) or nothing.
    - Its standing is half the parent's.
    - Its evolution starts at stage 0.
    - A bud heir gets the flag `bud_memory`, which enables the card `slime_bud_memory`.
- **Tribe rank (goblins):** `life.tribeRank: 0..5` (runt, scrounger, raider, boss, chief, highlord), changed by the effect `tribeRank: delta`, and by the new Requires `minTribeRank`. It is separate from standing.
- **Versions:** `GameState.version` becomes `6`. `migrateV5`:
  - `familyTier` → `class` (peasant → commoner); monsters get no class
  - `standing` from race family
  - `magic.awakened = manaMax > 0 || any magic mastery > 0`, and `knownSchools` = schools with mastery > 0
  - `evolution { stage 0, form null, guise false }`
  - goblin `tribeRank 1`
  - Old monster lives keep their existing people (grandfathered).

## Review Focus

1. **A slime life from birth to stage 3 and a bud heir:** it never sees a parent, school or first-words card; the Train sheet has no magic before awakening; an unqualified form shows its reason; the bud heir starts at stage 0 with half standing. *(Task 8 integration test)*
2. **A human who never awakens:** no magic action ever appears, all non-magic jobs whose minStats are met can be learned, and the death screen still offers the full heir flow. *(Task 3 and Task 4 tests)*
3. **A v5 save of an existing slime with parents and mana:** loads as v6, keeps its parents, counts as awakened with its studied schools known, and has standing −60. *(Task 1 test)*
4. **The level budget at evolution:** a form that would push the total past 100 is disabled with the budget reason, and nothing ever exceeds 100. *(Task 5 test)*
5. **A monster at feared standing:** shop, guild, property and marriage are refused with their reasons, but dungeon diving (wild places) and tribe marriage still work. *(Task 2 test)*

---

### Task 1: Schemas, race paths, save version 6

**Files:** Modify `src/schemas/content.ts` (Job `minStats`; `RacePathSchema`; `EvolutionSchema`; Requires `minClass`, `maxClass`, `hasClass`, `minStanding`, `maxStanding`, `awakened`, `knowsSchool`, `minTribeRank`, `evolutionStage`, `form`; Effects `classShift`, `standing`, `awaken`, `learnSchool`, `learnTechnique`, `unmask`, `tribeRank`; Skill `magicGift`), `src/schemas/state.ts`, `src/platform/save.ts`, `src/content/index.ts`, `tests/helpers/fixtures.ts`; Create `src/content/racePaths.json`, `src/content/evolutions.json` (`[]`); Test `tests/schemas.test.ts`, `tests/platform/save.test.ts`

- [ ] **Step 1: Tests:**
  - schema bounds (standing, tribeRank 0..5, stage 0..3)
  - a monster life with a `class` fails
  - a Kin life without one fails
  - Review Focus 3
  - a v5 human noble migrates to `class 'noble'`
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS (full suite). **Step 5: Commit** `feat(schemas): class, standing, magic and evolution state; save version 6`.

### Task 2: Class and standing

**Files:** Create `src/engine/society.ts` (`standingTier`, `classOf`, `effectiveStanding` (guise)); Modify `src/engine/conditions.ts`, `src/engine/effects.ts`, `src/engine/actions.ts` (gates), `src/engine/life.ts`, `src/engine/heir.ts` (class and standing inheritance); Test `tests/engine/society.test.ts`

- [ ] **Step 1: Tests:**
  - `classShift` up from commoner gives merchant with the log; up from noble stays noble
  - each Requires key with its reason
  - Review Focus 5
  - guise counts as accepted
  - a Kin heir inherits class; a monster heir has none and half standing
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): class and standing`.

### Task 3: Discovered magic

**Files:** Create `src/engine/magic.ts` (`AWAKEN_BASE`, `awakenChance`, `rollAwakening`); Modify `src/engine/year.ts`, `src/engine/actions.ts` (hide magic actions; Study lists `knownSchools`), `src/engine/effects.ts`, `src/engine/combat.ts` (near-death late chance hook), `src/engine/life.ts` (magic cheat skill at 6); Test `tests/engine/magic.test.ts`

- [ ] **Step 1: Tests:**
  - an unawakened life has no `train_mana`, study, trial or technique options at any age
  - with a stub rng, the roll at age 7 queues `magic_mana_stirs`, and resolving it awakens with mana 10
  - no roll before 5 or after 15
  - an elf learns Gale on awakening
  - `learnSchool` adds once
  - `learnTechnique` refuses above rank with the log
  - a magic cheat skill awakens by 6
  - surviving at health ≤ 10 queues the near-death card once per life
  - the chance formula matches `min(0.25, base × (1 + mag/50))`
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS (update Plan 2 training tests to awaken their fixture life first; ledger it). **Step 5: Commit** `feat(engine): magic must awaken and schools must be found`.

### Task 4: Jobs by stats and the Calling

**Files:** Create `src/engine/callings.ts` (`jobFit`, `pickCalling`, `jobsOpen`); Modify `src/engine/year.ts` (`runMilestones` uses `pickCalling`; monsters skip), `src/content/jobs.json` (`minStats` on all 12); Test `tests/engine/callings.test.ts`

- [ ] **Step 1: Tests:**
  - str 60 / mag 20 gets a str job
  - mag 60 gets mage even when unawakened
  - an exact tie is decided by the seeded rng and is stable for a seed
  - no qualifying job gives the faint-calling log
  - `jobsOpen` lists missing stats
  - a goblin never gets the ceremony
  - `racePath.callings` limits the choice (a dwarf fixture allowing only smith/brawler)
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): callings and jobs opened by stats`.

### Task 5: Evolution and soul bonds

**Files:** Create `src/engine/evolution.ts` (`nextForms(life, content): { form, reason? }[]`, `evolve(life, formId, content)`, `raceName`); Modify `src/engine/year.ts` (queue `evolve_<race>`), `src/engine/resolve.ts` (evolution choice handled by an effect `evolve: formId`), `src/engine/actions.ts` (`soul_bond`); Test `tests/engine/evolution.test.ts`

- [ ] **Step 1: Tests:**
  - the card is queued when level is reached, at most once per tap
  - choices list all next-stage forms with reasons
  - "Not yet" defers to the next tap
  - evolving adds race levels, skill, stat mods and the log, and sets `soul_shaken`
  - Review Focus 4
  - a guise form sets `guise`; `unmask` clears it and drops standing 30
  - `soul_bond` needs affinity 80 and opens its form
  - `raceName` shows the form
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): branching monster evolution`.

### Task 6: Race paths at birth, tribes, budding and monster heirs

**Files:** Modify `src/engine/life.ts` (rebirth line, `birthFamily`), `src/engine/people.ts` (tribe family), `src/engine/actions.ts` (`bud`; family actions inside the tribe), `src/engine/heir.ts`; Test `tests/engine/racepaths.test.ts`

- [ ] **Step 1: Tests:**
  - a slime starts with no people and its rebirth line
  - a goblin starts with 2–4 tribe people sharing a surname
  - a human starts as today
  - `bud` rules (stage, cooldown, cap of 6) and log
  - a goblin marries a tribe lover at feared standing
  - a bud heir gets `bud_memory`, stage 0 and half standing
  - a goblin heir keeps tribe rank
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): race starts, tribes, budding and monster heirs`.

### Task 7: Content and checker

**Files:** Write `src/content/racePaths.json`, `src/content/evolutions.json`, `src/content/events/race_*.json` (one file per race), `src/content/events/magic.json`, `src/content/events/society.json`; Modify existing event files (race gates), `src/content/jobs.json`, `src/content/skills.json` (racial evolution skills, `magicGift`), `src/content/endings.json`, `tools/content-check.ts`; Test `tests/content.test.ts`

All content is original, in the established voice:
- **Race paths:** 7, as the spec's table.
- **Race youth cards before age 15:** human 8, elf 8, dwarf 8, wolfkin 8, catkin 8, goblin 12, slime 12.
  - **Slime themes:** eating, the first word learned from an adventurer, hiding from hunters, first sight of a town.
  - **Goblin themes:** raids, the chief's temper, the first trade with a human.
- **Evolution forms:** slime 3 stages (2, 3, 2 forms) and goblin 3 stages (2, 3, 2 forms). At least one guise form per race at stage 2 or 3, and one soul-bond form per race. All form names are ours.
- **Magic:** `magic_mana_stirs` with race-flavoured text, 5 late-chance cards, and ≥ 12 school-finding cards (a teacher, tome or ruin for each of the 6 schools, plus the noble academy offering 3).
- **Society (≥ 12 cards):**
  - class rise: knighthood, marrying up, a bought title (gold ≥ 2,000)
  - class fall: scandal, debt, a crime
  - the academy scholarship trial
  - court treating you by class
  - a monster's first acceptance
  - a guise unmasking
  - a tribe challenge for rank
- **Endings (+4):** `the_slime_who_became_someone` (an accepted slime with a name), `goblin_highlord`, `from_dirt_to_crown_court` (commoner to noble), `never_touched_magic_never_needed_it` (old age, never awakened, any job level 10).
- **Checker:**
  - every job has `minStats`
  - every race path's `callings` exist
  - every evolution `requiresFlags` flag is set by some effect
  - each race has its youth-card count
  - the parents/school/family word check (spec section 1)
  - every school is findable (some `learnSchool` effect per school)

- [ ] **Step 1: Tests:** counts; the checker catches an ungated "parents" card, a school no card teaches, and a form flag no card sets.
- [ ] **Step 2:** FAIL. **Step 3:** Write. **Step 4:** PASS, `content OK`. **Step 5: Commit** `feat(content): race paths, evolutions, magic discovery and society`.

### Task 8: Simulator and balance check

**Files:** Modify `tools/sim.ts`; Test `tests/sim.test.ts`, `tests/engine/slime-life.test.ts` (Review Focus 1, a seeded whole-life run)

- **Bot:**
  - picks the qualifying form with the most stat mods
  - buds once at stage ≥ 1
  - always takes school-finding choices
- **Report:** `lives: { neverAwakenedPct (no magic cheat), classChangePct (Kin), monsterStage2Pct, monsterStage3Pct, raceSpecificShareFirst15 per race }`.

- [ ] **Step 1: Tests (500 lives, seed 1):**
  - `neverAwakenedPct` between 10 and 30 (the tight 15–25% band is checked by Plan 6B's balance script)
  - `raceSpecificShareFirst15.slime ≥ 0.5`
  - Review Focus 1
- [ ] **Step 2:** FAIL. **Step 3:** Implement; tune `AWAKEN_BASE` if needed (ledgered). **Step 4:** PASS; record the 10,000-life line. **Step 5: Commit** `feat(sim): race paths, awakening and evolution in the report`.

### Task 9: On screen

**Files:** Modify `src/ui/screens/LifeScreen.tsx` (header: `"<name> · <Class or Form> · <race>"`, standing word for monsters), `src/ui/components/TrainSheet.tsx` (no Magic group until awakened; Study lists known schools), `src/ui/components/EventCard.tsx` (disabled choices already show reasons; evolution choices show form text), `src/ui/components/PeopleSheet.tsx` (Bud; "Tribe" labels); Test `tests/ui/lives.test.tsx`

- [ ] **Step 1: Tests:**
  - an unawakened life's Train sheet has no Mana or Study
  - the header shows class for a human and the form for an evolved slime
  - the evolve card shows a disabled form with its reason
  - Bud appears for a stage-1 slime
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Browser check** at 375×812 with the save backup (`isekai-life/save.bak-plan9a`):
  - a human commoner's youth
  - load a slime life (a scratchpad script loops `newGame(seed)` until `raceId === 'slime'` and prints `serialize(state)`; paste it into the save key) and play to its first evolution
  - a goblin's tribe start
  - a late awakening
- [ ] **Step 6: Commit** `feat(ui): class, forms, hidden magic and budding`.

---

## Not in this plan

- story arcs, memory, people's ambitions, seeds, world history, the goddess, Earth ideas, secrets, card kinds, festivals, epilogues (Plan 9B)
- per-kingdom standing (Plan 6A)
- new races or Revenant/Drakeling/Wisp (later)
- learning extra jobs (`learn_job`, Plan 5B, using `jobsOpen`)
