# Isekai Life — Plan 4: People, Party & Heirs

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every life is surrounded by people. You're born to parents and siblings, you meet friends and rivals, you fall in love, marry and raise children, and you bring up to three companions into dungeons, where one may die holding the line for you. Affinity fades unless you keep it up, and people grow old and die. When you die, a living child can carry the family name on as your heir, with a small inherited edge.

**Architecture:**
- **Engine:** the pure engine gains `people.ts` (people, ages, affinity drift, deaths, party bonus, name placeholders) and `heir.ts` (continuing the line).
- **State:** `Life` gets a `people` list. `GameState` gets a `bloodline` (spec §5) with a family name, a generation, an inherited stat bonus and ancestors. Saves go to version 4.
- **Actions:** the action set grows with relationship and party actions. A dive adds the party's power and can cost a companion's life instead of yours.
- **Content:** `events/people.json`, new endings, surnames, and `{role}` placeholders that fill in real names.
- **UI:** a People sheet, the family name in the header, the party's power in the Dive panel, and heir choice on the Death screen. Visual polish stays in Plan 7.

**Tech Stack:** unchanged — TypeScript (strict), React 19, Zustand, Zod 4, Vitest, tsx.

**Specs:** `docs/specs/2026-12-19-systems-design.md` §5 (Relationship, Bloodline), §6 (activity menus), §12 (`partyBonus`, party sacrifice in the death check), §13 (relationships, death, heirs, `inheritedBonus`), §18 (Relationships screen, heir select); `docs/specs/2026-12-19-power-systems.md` §10 (`partyBonus` term in combat power). Plan 3 (`docs/superpowers/plans/2026-12-20-plan3-guilds-dungeons-duels.md`) describes the code you are extending.

## Global Constraints

- **Earlier plans still hold.** Every Plan 1–3 constraint applies:
  - engine purity: no React, Zustand, `window`, `localStorage`, `Math.random` or `Date.now` under `src/engine/**`
  - every random draw goes through `Rng`, with `rngState` written back
  - stat clamps and the level budget ≤ 100
  - `ACTION_POINTS_PER_YEAR = 3`
  - during a dive only Go deeper and Retreat exist, and `advanceYear` throws
  - every name and line of text is original (nothing from BitLife or the reference series)
- **Roles:** `ROLES = ['parent','sibling','friend','rival','lover','spouse','child']`. Being in the party is a flag on a person (`inParty`), not a role.
- **Person** `{ id, name, sex, raceId, role, bornAt, affinity, alive, power, inParty, diedAt? }`:
  - `id = 'p' + (people.length + 1)`. People are never removed, so ids stay unique.
  - `bornAt` is the player's age when the person was born (negative for older people). A person's age is `life.age − bornAt`.
  - `affinity` is an int −100..100. `power` is an int 0..150.
- **Birth:**
  - Two parents (one `m`, one `f`), of the player's race. `bornAt = −rng.int(20, 35)`, affinity `rng.int(40, 80)`.
  - `rng.int(0, 2)` older siblings, of the player's race. `bornAt = −rng.int(1, 8)`, affinity `rng.int(20, 60)`.
  - Everyone gets power `rng.int(10, 50)`.
  - Names come from `names.given[sex]`. Never use the player's name or a living person's name if another pick is possible (up to 5 re-draws).
- **New acquaintances** (Meet someone, or an `addPerson` effect):
  - Age `max(0, life.age + rng.int(−3, 3))`.
  - Race: the player's race with chance 0.7, otherwise a race picked by content weight.
  - Sex 50/50, power `rng.int(10, 50)`.
  - Affinity: friend 30, rival −30, lover 50.
- **Affinity drift:** at each `advanceYear` (step = the years the tap advances), every living person's affinity moves toward 0 by `step`, and never past 0.
- **A rival becomes a friend** when their affinity reaches ≥ 20. Log `"<name> is no longer your rival."`.
- **People's deaths:**
  - At each `advanceYear`, every living person except the player dies with chance `oldAgeChance(personAge, race.lifespan)` (the Plan 1 function; ageless races never die).
  - Log `"<name>, your <role>, died."`.
  - Happiness −15 for a parent, spouse or child; −5 for anyone else.
  - A dead person leaves the party and gets `diedAt = life.age`.
- **Relationship actions** (1 action point unless noted; not during a dive):
  - **`meet`:** age ≥ 6 and fewer than 12 living friends, rivals and lovers. Adds a friend; log `"You met <name>."`.
  - **`talk {person}`:** affinity `+rng.int(3, 8)`.
  - **`gift {person}`:** costs 20 gold (reason `"Not enough gold"`); affinity `+rng.int(8, 15)`.
  - **`confess {person}`:**
    - Needs a friend, both aged ≥ 16, affinity ≥ 50, and no living lover or spouse.
    - Check `{ stat: 'cha', dc: 40 − floor(affinity / 5) }`.
    - Success: role → lover, affinity +10, log `"<name> said yes."`.
    - Failure: affinity −15, log `"<name> let you down gently."`.
  - **`marry {person}`:**
    - Needs a lover, both aged ≥ 18, affinity ≥ 70 and 100 gold.
    - Role → spouse, affinity +10, gold −100, flag `married`, log `"You married <name>."`.
  - **`family`** ("Start a family"):
    - Needs a living spouse, both aged 18..`fertileMax`, and fewer than 6 living children.
    - `fertileMax = floor(0.6 × lifespan)`, or 300 for an ageless race.
    - With chance 0.5: a child joins with `bornAt = life.age` and affinity 60. Their race is the player's or the spouse's (50/50), their name follows the birth rules, and the log reads `"A child joined your family: <name>."`.
    - Otherwise log `"Not this year."`.
  - **`invite {person}`:** needs a living person aged ≥ 15 who is not a rival, affinity ≥ 40, player aged ≥ 15 and fewer than 3 party members. Sets `inParty`.
  - **`dismiss {person}`:** costs 0 action points. Clears `inParty`.
- **Party bonus and the dive:**
  - `partyBonus(life) = Σ floor(member.power / 4)` over living members in the party.
  - Floors resolve with `power = combatPower(life) + partyBonus(life)`. Duels and quests do not use the party.
  - Each floor cleared gives every party member affinity +2 and power +1 (capped 150).
- **Party sacrifice:** in the `< 10` band, if Second Wind does not save the player and the party is not empty, the member with the highest affinity dies instead (ties go to the first in the list):
  - The player survives at health 10, happiness −20.
  - The dive ends banked.
  - Log `"<name> fell holding the line so you could escape."`.
  - The death of the player from forced-retreat health loss stays as in Plan 3.
- **Bloodline:** `{ name, generation, inheritedBonus, ancestors[] }`.
  - `newGame` starts a new line: a surname from `names.surnames`, generation 1, `inheritedBonus = {}` and no ancestors.
  - The header shows `"<given> <surname>"`, or just the given name when the surname is empty.
- **Heir** (`continueAsHeir`): only from a dead, finished life (`endingId` set), and only with one of its living children.
  - **The heir life:**
    - Name, sex and race come from the child. Age is the child's age.
    - `origin.earthDeath` is `''` and `flags` is `{ heir: true }`; heirs were born here and are not reincarnated.
    - The parent's `cheatSkill` is inherited as the only skill: "the gift runs in the blood".
    - Gold is `floor(parent.gold / 2)`.
    - Stats are rolled as in `newGame`, plus `inheritedBonus`.
    - Everything else uses `newGame` defaults.
  - **Inheritance:** the parent's top stat among `str, mag, cha, luk` (ties in that order) adds `min(10, floor(stat / 10))` to `inheritedBonus[stat]`, with each stat capped at 20 in total.
  - **The heir's people:** shift everyone's `bornAt` by `−child.bornAt`.
    - The dead player becomes a dead `parent` (`diedAt` = the heir's age, affinity = the child's affinity).
    - The living spouse becomes a `parent`.
    - The other living children become `sibling`s.
    - Everyone else is dropped. Nobody is in the party.
  - **The heir's first log:** `"You are <name> <surname>, child of <parent>. The <surname> line continues."`.
  - **The bloodline:** generation + 1, and `ancestors` gains `{ name, raceId, age, endingId }`. `meta` is kept as it is, and pending, chains and `endingId` are cleared.
- **Placeholders:** `{parent}`, `{sibling}`, `{friend}`, `{rival}`, `{lover}`, `{spouse}`, `{child}` in event titles, text, choice labels and logs, and in ending text, become the name of the living person with that role and the highest affinity. If there is none, they become `someone`. The content checker requires every placeholder's role in that event's or ending's `requires.hasRole`.
- **New `Requires` keys:**
  - `hasRole: Role[]`: a living person of every listed role. Reason `"Needs a <role>"`.
  - `minChildren: n`: living children. Reason `"Needs <n> children"`.
  - `minBonds: n`: living people with affinity ≥ 60. Reason `"Needs <n> close bonds"`.
- **New `Effects` keys:**
  - `addPerson: { role: 'friend'|'rival'|'lover' }`.
  - `affinity: { role, delta }`: applies to every living person of that role, rounded and clamped.
- **Versions:** `GameState.version` becomes `4`, and `CURRENT_VERSION = 4`. The v3→v4 migration adds `life.people = []` and `bloodline = { name: '', generation: 1, inheritedBonus: {}, ancestors: [] }`.

## Review Focus

1. **A version 3 save from Plan 3:** it loads as version 4 with no people and no surname, the header shows the given name only, the People sheet opens empty with only "Meet someone", and play goes on. *(Task 1 + Task 9 tests)*
2. **Continuing as an heir after a reload:** a dead life reloaded from the save still offers its living children on the Death screen. The heir life is consistent:
   - the right age
   - the dead parent recorded
   - siblings and the surviving parent with correct ages
   - generation 2, the inheritance bonus capped
   - no dive, no guild, no pending events
   - endings kept

   A dead child is never offered. *(Task 6 + Task 9 tests)*
3. **A companion dies for you mid-dive:** the dive ends banked at health 10. The dead companion leaves the party, cannot be invited again and stops adding power. Second Wind, when still available, is used first and nobody dies. *(Task 5 test)*
4. **10-year taps for long-lived races:**
   - Drift is 10 per tap.
   - Parents age 10 years per tap and die on schedule.
   - A child born at 120 is 10 at the next tap.
   - The fertile window uses the race's lifespan.
   - An ageless race's people of other races still die, while its ageless people do not. *(Task 3 test)*
5. **Losing a spouse:** "Start a family" disappears, `{spouse}` events stop firing (`hasRole` fails), and the player can confess to and marry someone new. *(Task 4 test)*

---

## File Structure

```
src/
  schemas/content.ts    + Role; Requires.hasRole/minChildren/minBonds; Effects.addPerson/affinity; names.surnames
  schemas/state.ts      Person; Life.people; Bloodline; GameState.bloodline; version 4
  platform/save.ts      CURRENT_VERSION 4; migrateV3
  engine/people.ts      NEW: makePerson, personAge, birthFamily, driftAffinity, agePeople, partyBonus, fillNames, ROLES
  engine/heir.ts        NEW: continueAsHeir, inheritBonus
  engine/life.ts        family + bloodline at birth
  engine/year.ts        drift + people's deaths each tap
  engine/conditions.ts  + hasRole, minChildren, minBonds (+ reasons)
  engine/effects.ts     + addPerson, affinity
  engine/resolve.ts     logs pass through fillNames
  engine/actions.ts     + meet, talk, gift, confess, marry, family, invite, dismiss; party in dives
  engine/combat.ts      resolveFloor adds partyBonus
  content/names.json    + surnames (≥ 30)
  content/events/people.json   NEW (≥ 12 events)
  content/endings.json  + 3 endings
  store/game.ts         + continueAs(childId)
  ui/components/PeopleSheet.tsx NEW; EventCard, DivePanel, DeathScreen, LifeScreen updated
tools/content-check.ts  + role, placeholder, addPerson rules
tools/sim.ts            social third of the bot; heirs; report
```

### Task 1: Schemas, version 4 and fixtures

**Files:** Modify `src/schemas/content.ts`, `src/schemas/state.ts`, `src/engine/types.ts`, `src/platform/save.ts`, `src/engine/life.ts` (version and bloodline shape only), `src/content/names.json` (add `"surnames": []` for now), `tests/helpers/fixtures.ts`; Tests `tests/schemas.test.ts`, `tests/platform/save.test.ts`

**Interfaces:**
- Produces:
  - Types `Role`, `Person`, `Bloodline`. `Life.people: Person[]`, `GameState.bloodline: Bloodline`, `version: z.literal(4)`.
  - The `Requires` and `Effects` keys from Global Constraints.
  - `NameLists.surnames: string[]`.
  - `migrateV3`.
- Fixtures:
  - `makeLife` has `people: []`; `makeState` has version 4 and bloodline `{ name: 'Testwood', generation: 1, inheritedBonus: {}, ancestors: [] }`.
  - New helper `makePerson(overrides)`, defaults `{ id: 'p1', name: 'Pal', sex: 'f', raceId: 'human', role: 'friend', bornAt: 0, affinity: 50, alive: true, power: 20, inParty: false }`.
  - Fixture content `names.surnames = ['Testwood', 'Oakrow']`.

- [ ] **Step 1: Tests:**
  - a v3 save migrates to v4 with `people: []` and the empty bloodline
  - a v1 save reaches v4
  - the schema rejects affinity 101, power 151, an unknown role, and a `bornAt` that is not an integer
  - it accepts a dead person with `diedAt`
  - `Effects.affinity` with an unknown role is rejected
  - `newGame` returns version 4
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS (full suite).
- [ ] **Step 5: Commit** `feat(schemas): people, bloodline and save version 4`.

### Task 2: People engine and the family at birth

**Files:** Create `src/engine/people.ts`; Modify `src/engine/life.ts`; Tests `tests/engine/people.test.ts`, `tests/engine/life.test.ts`

**Interfaces:**
- Consumes: Task 1 types, `Rng`, `oldAgeChance`.
- Produces:
  ```ts
  export const ROLES: readonly Role[]
  export function personAge(life: Life, p: Person): number
  export function makePerson(life: Life, content: Content, rng: Rng, role: Role, opts?: { age?: number; raceId?: string; affinity?: number }): Person
  export function birthFamily(life: Life, content: Content, rng: Rng): Person[]
  export function partyBonus(life: Life): number
  export function fillNames(text: string, life: Life): string
  export function livingWithRole(life: Life, role: Role): Person[]   // highest affinity first
  ```
  `newGame` gives the family from `birthFamily` and starts a bloodline with a surname from `names.surnames`. Fixture content with an empty `surnames` list gives `''`.

- [ ] **Step 1: Tests (seeded):**
  - a newborn has exactly two parents (`m` and `f`, the player's race, aged 20–35) and 0–2 older siblings
  - no living person shares the player's name when the name list allows it
  - ids are `p1`, `p2`, …
  - `personAge` for `bornAt −25` at life age 10 is 35
  - `partyBonus`: members with power 40 and 23 give 15, and a dead or non-party person adds 0
  - `fillNames('{spouse} smiled', life)` uses the highest-affinity living spouse, and gives `'someone smiled'` without one
  - `newGame` sets a surname from the list and generation 1
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS (full suite).
- [ ] **Step 5: Commit** `feat(engine): people and the family you are born into`.

### Task 3: People in the year loop, conditions and effects

**Files:** Modify `src/engine/people.ts`, `src/engine/year.ts`, `src/engine/conditions.ts`, `src/engine/effects.ts`, `src/engine/resolve.ts`; Tests `tests/engine/people.test.ts`, `tests/engine/year.test.ts`, `tests/engine/conditions.test.ts`, `tests/engine/effects.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export function driftAffinity(people: Person[], years: number): Person[]
  export function agePeople(life: Life, content: Content, rng: Rng): { life: Life; logs: string[] }
  ```
  - `advanceYear` runs drift, then `agePeople`, after aging the player and before milestones.
  - `meetsRequires` and `choiceBlockReason` handle the three new keys.
  - `applyEffects` gains an optional 4th parameter `rng?: Rng` and handles `addPerson` (through `makePerson`; throws if `rng` is missing) and `affinity`. `resolveChoice` passes its rng.
  - The rival→friend rule runs inside `affinity` changes and in the Task 4 actions.
  - `resolveChoice` passes every log line through `fillNames`.

- [ ] **Step 1: Tests:**
  - drift: affinity 5 with years 10 becomes 0 and does not overshoot; −30 with years 1 becomes −29
  - a stub rng that always kills makes a parent die: log `"Ama, your parent, died."`, happiness −15, `diedAt` set, party cleared
  - an ageless person never dies
  - an elf player (fixture race, lifespan 400) at age 20 taps to 30; a parent with `bornAt −30` is then 60 and drift was 10; a child born at 120 is 10 after the next tap
  - a slime player (ageless) keeps an ageless friend forever, while a human friend can still die (stub rng)
  - `hasRole ['spouse']` fails with only a dead spouse; reason `"Needs a spouse"`
  - `minChildren 2` counts living children only
  - `minBonds 1` counts affinity ≥ 60
  - `addPerson {role:'rival'}` adds a rival at −30
  - `affinity {role:'rival', delta: 60}` turns a −30 rival into a friend at 30 with the log
  - a choice log `"{friend} laughed"` resolves to the friend's name
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS (full suite).
- [ ] **Step 5: Commit** `feat(engine): people age, drift and die; relationship conditions and effects`.

### Task 4: Relationship actions

**Files:** Modify `src/engine/actions.ts`; Tests `tests/engine/people-actions.test.ts`, `tests/engine/actions.test.ts` (menu order)

**Interfaces:**
- Produces: `Action` gains
  ```ts
  | { type: 'meet' } | { type: 'talk'; person: string } | { type: 'gift'; person: string }
  | { type: 'confess'; person: string } | { type: 'marry'; person: string } | { type: 'family' }
  | { type: 'invite'; person: string } | { type: 'dismiss'; person: string }
  ```
- `availableActions` lists them after the Plan 3 actions, in this order:
  1. Meet
  2. one Talk per living person
  3. one Gift per living person
  4. Confess, for eligible friends only
  5. Marry, for lovers only
  6. Start a family, only with a living spouse
  7. Invite, for living people aged ≥ 15 who are not rivals and not already in the party
  8. Dismiss, for party members
- Labels:
  - `"Meet someone"`
  - `"Talk with <name> (<role>, <affinity>)"`
  - `"Give <name> a gift (20 gold)"`
  - `"Confess to <name>"`
  - `"Marry <name> (100 gold)"`
  - `"Start a family"`
  - `"Invite <name> to your party"`
  - `"Dismiss <name> from your party"`
- Reasons:
  - `"Too young"`
  - `"Not enough gold"`
  - `"Not close enough"` (affinity below a threshold)
  - `"Party is full"`
  - `"Too old"` (Start a family outside the fertile window)
  - `"Too many friends to keep up with"` (Meet at 12)
  - plus the shared Plan 2 blocks
- `dismiss` costs 0 action points, every other new action 1.

- [ ] **Step 1: Tests (seeded where random):**
  - Meet at age 5 is disabled "Too young"; at 6 it adds friend `p<n>` near the player's age and spends 1 action point
  - Talk and Gift raise affinity within their ranges; Gift costs 20 and is disabled at 19 gold
  - Confess:
    - absent for a lover
    - disabled at affinity 49
    - success makes a lover; failure costs 15
    - no second Confess while a lover lives
  - Marry:
    - needs 100 gold and affinity 70
    - sets role spouse and flag `married`
  - Losing a spouse:
    - when the spouse dies, "Start a family" disappears
    - Confess is offered for a friend again
    - a new marriage works
  - Start a family:
    - with a stub rng (pass), a child appears with `bornAt = life.age` and race from the player or the spouse
    - disabled outside the fertile window (human, lifespan 75: age 46 → "Too old")
  - Invite and dismiss:
    - Invite needs affinity 40 and age 15 and stops at 3 members ("Party is full")
    - Dismiss costs 0
  - during a dive none of these actions exist
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS (full suite).
- [ ] **Step 5: Commit** `feat(engine): meet, talk, gift, romance, family and party actions`.

### Task 5: The party in dungeons

**Files:** Modify `src/engine/combat.ts`, `src/engine/actions.ts`; Tests `tests/engine/combat.test.ts`, `tests/engine/dive.test.ts`

**Interfaces:**
- Consumes: `partyBonus` (Task 2).
- Produces: `resolveFloor` uses `combatPower + partyBonus`. `diveFloor` applies the per-floor party growth and the sacrifice rule from Global Constraints. The Go deeper label is unchanged.

- [ ] **Step 1: Tests (stub rng):**
  - for a fixed roll, a party of power 40 changes a forced retreat into a clear
  - a cleared floor gives each member affinity +2 and power +1, with power capped at 150
  - a deadly roll with Second Wind available uses Second Wind and nobody dies
  - with Second Wind used and a party of two (affinity 70 and 55), the affinity-70 member dies:
    - `inParty` is false and `diedAt` is set
    - the player is at health 10, happiness −20, with the dive banked and the log line
  - a deadly roll with no party kills the player (cause `dungeon`)
  - a dead member adds 0 power and is not offered in Invite
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS (full suite).
- [ ] **Step 5: Commit** `feat(engine): companions fight beside you and can fall for you`.

### Task 6: Heirs and the bloodline

**Files:** Create `src/engine/heir.ts`; Modify `src/store/game.ts`; Tests `tests/engine/heir.test.ts`, `tests/store/game.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export function inheritBonus(parent: Life, current: Partial<Record<StatKey, number>>): Partial<Record<StatKey, number>>
  export function heirCandidates(state: GameState): Person[]       // living children of a finished life
  export function continueAsHeir(state: GameState, childId: string, content: Content): GameState
  ```
  - The store gains `continueAs(childId: string): Promise<void>`, which only works when the status is `dead`. A bad id leaves the state unchanged.
  - `newLife()` still starts a new bloodline.

- [ ] **Step 1: Tests:**
  - `continueAsHeir` throws for a living life, an unfinished one (no `endingId`), a dead child and an unknown id
  - the parent is 60 with 200 gold and a spouse; children are A (alive, `bornAt 30`) and B (alive, `bornAt 34`). The heir A:
    - is age 30, with gold 100 and the parent's cheat skill as the only skill
    - has flags `{ heir: true }` and earthDeath `''`
    - has the dead parent with `bornAt −30`, aged 60 now and `diedAt 30`
    - has the spouse as a living parent with ages shifted
    - has B as a sibling aged 26
    - has no one in the party, no guild, no dive and no pending events
  - the bloodline is generation 2, ancestors hold the parent, and `meta.endingsUnlocked` is kept
  - `inheritBonus`: top stat mag 73 gives `mag +7`; an existing 17 plus 7 caps at 20; ties pick `str` first
  - the heir's stats include the bonus, clamped at 100
  - store: a dead life saved and loaded again still lists its living child in `heirCandidates`; `continueAs` starts the heir with status `playing`
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS (full suite).
- [ ] **Step 5: Commit** `feat(engine): continue the line as your heir`.

### Task 7: Content, endings and checker

**Files:** Modify `src/content/names.json` (≥ 30 original surnames), `src/content/endings.json`, `src/content/index.ts`, `tools/content-check.ts`; Create `src/content/events/people.json`; Tests `tests/content.test.ts`

- [ ] **Step 1: Tests:**
  - `checkContent(loadContent())` returns `[]`
  - ≥ 30 surnames, ≥ 87 events (75 today + 12), ≥ 18 endings
  - ≥ 12 events with ids starting `people_`
  - at least 4 of them use `hasRole`
  - at least 2 use `addPerson`
  - at least 3 use placeholders
  - the checker reports an event using `{spouse}` without `hasRole: ['spouse']`
  - the checker reports `hasRole: ['cousin']`
  - the checker reports an ending with a placeholder whose role is missing
  - the borrowed-titles guard from Plan 3 also scans surnames
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Write the content:**
  - **Events** (`events/people.json`, all names and text original):
    - childhood: a sibling squabble, a parent's lesson
    - teen: first crush (`addPerson` lover), a schoolyard rival (`addPerson` rival)
    - adult: a friend in trouble (`{friend}`), the spouse's dream (`{spouse}`), the child's first word or first steps (`{child}`), a parent growing frail (`{parent}`, age 25–90), a rival's challenge (`{rival}`)
    - any age: a festival where you meet someone (`addPerson` friend), an old friend's letter (`minBonds 1`)
    - a spouse argument with a reconcile check
    - every event has ≥ 1 open choice
  - **Endings:**
    - `married_till_the_end` (`hasRole ['spouse']`, `deathCause ['old_age']`, priority 50; text uses `{spouse}`)
    - `a_full_house` (`minChildren 4`, priority 30)
    - `remembered_by_many` (`minBonds 5`, priority 28)
  - **Checker rules:**
    - `hasRole` roles are in `ROLES`
    - `addPerson` roles are friend, rival or lover
    - `affinity` roles are in `ROLES`
    - placeholder roles are in the event's or ending's `requires.hasRole`
- [ ] **Step 4:** PASS, `npm run content:check` → `content OK`, full suite.
- [ ] **Step 5: Commit** `feat(content): people events, family endings and surnames`.

### Task 8: Simulator with people and heirs

**Files:** Modify `tools/sim.ts`; Tests `tests/sim.test.ts`

- **Bot picks:** a third each for training, adventure (as Plan 3, health ≥ 70) and people actions (`meet` … `dismiss`). An empty pool falls through to the others.
- **Heirs:** when a life ends with living children, the bot continues as the first child with chance 0.5. These count as lives.
- **Report adds:** `people: { marriedPct, medianChildren, companionDeaths, heirPct, maxGeneration }`.

- [ ] **Step 1: Tests (200 lives, seed 1):**
  - no life stuck
  - taps max ≤ 120
  - `marriedPct > 10`
  - `medianChildren ≥ 0`
  - `heirPct > 0`
  - `maxGeneration ≥ 2`
  - deterministic for a seed
  - the Plan 2 and 3 assertions still pass
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. Run `npx tsx tools/sim.ts --lives 10000 --seed 1` and put the death causes and people numbers in the commit message.
- [ ] **Step 5: Commit** `feat(tools): sim makes friends, families and heirs`.

### Task 9: People sheet, heir choice and names on screen

**Files:** Create `src/ui/components/PeopleSheet.tsx`; Modify `src/ui/screens/LifeScreen.tsx`, `src/ui/screens/DeathScreen.tsx`, `src/ui/components/EventCard.tsx`, `src/ui/components/DivePanel.tsx`, `src/ui/App.tsx`, `src/ui/base.css`; Tests `tests/ui/people.test.tsx`, `tests/ui/death.test.tsx`

- **Header:** `"<given> <surname>"`.
- **Footer:** Train, Adventure, **People**, Age +1. People is disabled when busy (an event or a dive).
- **People sheet:**
  - A dialog named "People", using `ActionSheet` with groups:
    - Meet (`meet`)
    - Talk (`talk`)
    - Gifts (`gift`)
    - Romance and family (`confess`, `marry`, `family`)
    - Party (`invite`, `dismiss`)
  - Its header is a roster list (`role="list"`) of living people, each as `"<name> · <role> · age <n> · affinity <a>"`, with party members marked `"· in party"`.
  - It shows the Plan 3 result line after an action.
- **EventCard:** passes the title, text and labels through `fillNames`.
- **Dive panel:** shows `"Power <p> (+<b> party)"` when the party bonus is > 0.
- **Death screen:**
  - the ending text passes through `fillNames`
  - a line `"Generation <g> of the <surname> line"` (left out when the surname is empty)
  - one button `"Continue as <name> (age <n>)"` per heir candidate
  - then `"New Life"`

- [ ] **Step 1: Tests:**
  - the header shows the surname, and a migrated save with no surname shows the given name only
  - People is disabled during a dive
  - the sheet lists the roster; Talk spends a point and shows a result line
  - an empty-people life sees only "Meet someone"
  - an event with `{friend}` shows the friend's name
  - the Death screen of a life with a living child shows "Continue as …", and clicking it shows the heir's life screen with the heir's first log line
  - a dead child gets no button
  - the dive panel shows the party bonus
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS (full suite).
- [ ] **Step 5: Browser check** at 375×812. Back up the live save under `isekai-life/save.bak-plan4` and restore it afterwards. Check:
  - the People sheet
  - a marriage
  - a child
  - a dive with a companion
  - a death, then continuing as the heir
- [ ] **Step 6: Commit** `feat(ui): people sheet, family names and heir choice`.

---

## Not in this plan

These are left out:
- gear and `weaponPower`, and scripted bosses (Plan 5)
- heirlooms and soul-forged gear passing down (Plan 5, needs items)
- Path Essence inheritance (Plan 5)
- divorce, affairs and adoption as their own systems (Plan 6 content pass; "Start a family" already covers any couple without explaining how)
- a bloodline tree screen (Plan 7)
- party members in duels and quests
- companions dying from forced-retreat health loss (a Plan 6 balance question, together with Second Wind's scope)
- the Plan 3 deferred minors
- the visual design of these screens (Plan 7, the heraldic look already chosen)
