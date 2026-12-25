# Story-Driven Lives — Design

Date: 2026-12-21. Status: draft for the user's approval. Becomes **Plans 9A and 9B** (see "Build order"); Plans 5B, 6A and 6B are rewritten to fit them. The user asked for all ten story-depth ideas to be part of Plan 9.

## Intent and why

The user played the game and found it reads like "a pile of random cards" the same for everyone:
- A slime is born to parents, says its first words and goes to school like a human.
- Any race can click Train Mana from age 1 and study any magic school from age 5.
- Humanoids have no felt society. Family tier (peasant, merchant, noble, royal) only changes starting gold and two events.
- Jobs are not tied to what your stats say you are good at.

They want a **story-driven life sim in the BitLife genre**: still a life told one year at a time in short cards, but:
- each race lives a *different* life with its own plot
- society and class shape a humanoid's life; monsters grow by evolving
- magic is something you discover, or miss
- what you did comes back later, so a life reads like a story that happened to *you*

## Goals

1. **Race paths.** Each of the 7 races has its own start, youth, social world and plot. A slime life and a human life should share almost no opening cards.
2. **Class for humanoids** (Kin races): commoner, merchant, noble and royal blood. It decides schooling, marriage, how authorities treat you and what you inherit. It can rise or fall.
3. **Beastblood standing:** wolfkin and catkin live in clans, half-welcome in Kin cities. They have a class inside Kin society only once they earn it.
4. **Monsters evolve instead of having a class.** Branching evolution in 3 stages, opened by stats and deeds. Late forms can take a humanoid guise that opens towns, schooling and marriage. Until then a monster's standing per kingdom (feared, tolerated, accepted) gates society.
5. **Magic is discovered.** There is no mana and no magic until an awakening. Each school must be found separately, and techniques come from teachers, scrolls and finds. A life can miss magic entirely, but late second chances exist.
6. **Stats open doors.** The Calling is chosen from your best stats. Every other job lists stat minimums, and you can learn any job whose minimums you meet; others show what is missing.
7. **Story arcs.** About 12 shared arcs plus one plot per race, 1–2 running at a time beside the random yearly cards, each with branches and its own outcome. They are shown as threads in the chronicle. One mystery runs across generations: *why did the goddess send you?*
8. **Memory.** The big things you did are recorded and come back in later cards and from people you know. Every death gets a short written epitaph built from those memories.

## Non-goals

- AI-generated text at runtime (it needs a network, costs money per tap, and can't be tested or kept consistent; ruled out with the user).
- Sound and music (a separate later plan if wanted).
- New races beyond the current 7.
- Replacing the card-and-choice format. It stays BitLife-like: short cards, 2–4 choices.

## Anti-goals (would make it a failure even if it works)

- Arcs that take over a life so the random cards disappear. Random life must still happen around the plot.
- A life decided by one roll at age 6, e.g. "no magic, nothing to do". Missing magic must leave good paths open (sword, trade, craft, faith, leadership).
- Monster lives that are just humanoid lives with a "you are a slime" line pasted in.
- Text or names borrowed from BitLife, Overlord, Mushoku Tensei, Tensura, Lord of the Mysteries or any other work. Genre tropes (evolving slimes, noble academies) are fine; their specific names, forms and plots are not.

## Approaches considered

- **A. A world that remembers (callbacks only):** memory plus callbacks plus kingdom flavour. Cheap, but no plot.
- **B. Story arcs plus memory (chosen):** authored arcs with branches and endings, on top of memory. This is what makes it story-driven, and it costs a lot of writing.
- **C. AI-written stories on the fly:** ruled out (offline mobile, cost, consistency).

The user then widened B with race paths, class, monster evolution, discovered magic and stat-gated jobs. Those are part of this design.

## Decisions made with the user

- **Jobs — "stats open doors":**
  - The Calling at the Awakening Ceremony is chosen from your best stats. It is the base job whose primary stat (and secondary stat, if the job has one) best fits you; ties go to a seeded pick.
  - Every job has `minStats`. Learning needs them met; unmet jobs show `"Needs <Stat> <n>"`.
- **Magic — "can be missed, with late chances":**
  - **No awakening, no magic:** before awakening there is no mana bar and no magic action.
  - **Childhood chance:** awakening is a chance-based event in childhood. The chance rises with Magic and varies by race (high for elves and slimes, low for dwarves).
  - **Late chances:** a life that has not awakened gets rarer later chances (a near-death moment, a dungeon's mana spring, an elder's blessing).
  - **Target:** about 1 life in 5 ends with no magic.
- **Monsters have no class but they evolve:**
  - 3 stages with 2–3 branching forms each.
  - Each form needs a character level and a stat or deed requirement.
  - Each gives race levels, a racial skill and a new look.
  - Late forms can take a humanoid guise.
  - A Soul Bond with a person is one route to a special form.
  - This replaces Plan 5B's single-line ascension.

## Design

### 1. Race paths

Each race gets a **path**: a content file naming its life stages and the event pools that open in each.

| Race | Start | Youth | Society | Own plot (one arc) |
|---|---|---|---|---|
| Human | born into a class | schooling depends on class | class matters most | rise or fall in rank |
| Elf | forest enclave, an old house | long tutoring, slow years | old houses, grudges, exile | exile or homecoming |
| Dwarf | a clan hall | apprenticeship (no school) | clan honour and debts | reclaim a lost hold |
| Wolfkin / Catkin | a clan, half-welcome in towns | hunts and trials (no school) | outsiders in Kin cities | earn a place, or turn wild |
| Goblin | a warren tribe | raids and chores | tribe pecking order | lead the tribe, or leave it |
| Slime | spawns alone in a dungeon pool | no parents, no school; learns by eating | none; feared by people | become a person: a name, a voice, a home |

**Rules:**
- **Gating:** the existing event pools (childhood, teen, adult, elder, people, guild, training) are gated by race family or by race where the card assumes a humanoid upbringing. Cards that fit everyone stay shared.
- **Monster lives have no birth family:**
  - No parents or siblings at start.
  - A slime meets people only through events.
  - A goblin starts with tribe members (People role `kin` reused as "tribe"; a new role is allowed if cleaner).
- **Openings differ by race:** a slime's rebirth line is not "born to a family". The opening screen text in Plan 6B comes from the race path.
- **Coverage target:** every race sees mostly race-specific cards in its first 15 years. At least 8 race-only cards per race before age 15, and 12 for slime and goblin.

### 2. Class (Kin) and standing (everyone)

**Class:**
- `life.class`: `commoner | merchant | noble | royal`. This replaces `origin.familyTier`, keeping its weights and starting gold (peasant → commoner).
- **Class gates:**
  - the noble academy (nobles and royals, or a commoner who passes a scholarship trial)
  - court and guard events, which treat you better or worse by class
  - whom you can marry: a cross-class marriage is possible but has costs and consequences
  - inheritance size
- **Rising:** knighthood (guild rank B+, or a war or deed arc), marrying up, wealth (Plan 6A property and businesses past a threshold buy a minor title), or an arc reward.
- **Falling:** scandal, crime, debt, or exile by arc outcome.
- **Heirs** inherit the parent's class at the parent's death.
- **Beastblood** are `commoner` inside Kin cities by default, with a clan rank of their own in clan cards.
- **Monsters** have no class (`life.class` absent).

**Standing:** `standing` per kingdom (Plan 6A's race-family standing becomes the *starting* value) moves with deeds. For monsters it gates:
- entering towns (shops, guild, property): from *tolerated*
- school, marriage and businesses: from *accepted*

### 3. Monster evolution

Content `evolutions.json` per monstrous race:
- 3 stages, each with 2–3 forms.
- Each form has `{ minLevel, minStats?, requiresFlags? (deeds), raceLevels: 5, skill, statMods, guise?: true }`.

**Rules:**
- When a stage's options become available, an evolution card offers the forms you qualify for. Forms you don't qualify for show what they need.
- **Deeds that open forms:** flags set by how you lived. Eating mages, a Soul Bond, leading a raid and surviving a boss are examples.
- **Guise forms** let a monster pass as humanoid. Passing counts as *accepted* standing for gates, but discovery risks exist: events can unmask you.
- **Lifespan:** evolution may raise a goblin's lifespan. A slime stays ageless.
- **Names:** all form names are original.

### 4. Discovered magic

- **No awakening, no magic:**
  - `life.magic.awakened: boolean` starts false; `mana` and `manaMax` are absent or 0 until awakening.
  - Train Mana, Study, Trial and techniques are hidden until awakening.
- **The awakening card:**
  - Eligible from age 5 to 15 each tap.
  - Chance `base(race) × (1 + mag/50)`. Elves and slimes are high, dwarves low, humans middling.
  - Late chances are separate rare cards from 16 on (near death, a mana spring floor in a dungeon, an elder's blessing, a cheat skill moment).
  - Target: about 20% of lives never awaken (checked by the sim).
- **Schools are found** (`life.magic.knownSchools`):
  - teachers met through events
  - tomes and ruins
  - the noble academy (offers 3 at once)
  - race traditions (elves start knowing one school once awakened)
  - Study lists only known schools.
- **Techniques** are learned from teachers, scrolls and dungeon finds, plus rank milestones as now. A school's rank caps what you can use.
- **Silent Casting and other magic cheat skills:** when given to a life that never awakens, the goddess's gift *is* the awakening. A magic cheat skill guarantees awakening in childhood.

### 5. Jobs by stats

- **Requirements:** jobs gain `minStats` (base jobs: their primary ≥ 30 or so; advanced jobs higher; values tuned by the sim). Plan 5B's job-level requirements stay, *plus* `minStats`.
- **The Calling:** at 12 it is the best-fitting base job by stats, from those the race allows. Monsters have racial callings (e.g. a goblin can be a scout, brawler or tamer; a slime has its own monster jobs or none until a guise).
- **Learning jobs:** after the Calling, Learn Job lists every job you qualify for; others show their missing stats.

### 6. Story arcs

Content `arcs.json`: each arc has:
- an id and title
- a trigger (Requires plus a chance)
- 4–8 beats, each an event id with gaps of N years
- branch flags
- outcomes, each with an ending flag or a memory

**Rules:**
- **Running:** at most 2 arcs at once. A beat card has priority in its year but never more than one beat per tap, so random cards keep coming.
- **Counts:** 12 shared arcs, 7 race arcs (one per race path) and 1 bloodline mystery arc.
  - The mystery arc spans generations: each life can uncover one piece, and an heir continues it.
- **In the chronicle:** an active arc shows as a thread line, e.g. `"Thread: The Rival — Kessa is in the city"`.
- **Ending:** an arc can end early (a person dies, you move kingdom) with a fitting closing card.

### 7. Memory and epitaph

- **Memories:** `life.memories: { id, age, text, tags }[]` (cap about 30), recorded by event effects `remember: { id, text, tags }` on big choices.
- **Callbacks:** later cards can require a memory (`requires.memory`). Text can name one (`{memory:<id>}` placeholder). People's talk cards can bring up a shared memory.
- **Epitaph:** on death, 2–4 sentences built from the strongest memories, the arc outcomes, class or form, and the ending. Shown on the Death screen and in the Bloodline list.

## Story depth additions (all ten added by the user)

### 9. People with their own lives

- **Traits:** each Person gains `traits` (1–2 from a list of about 12: proud, greedy, loyal, reckless, kind, jealous, ambitious, timid, pious, cunning, honest, restless). Traits weight which cards involve them, and change how they react to your choices; e.g. a loyal friend loses less affinity when you fail them, a jealous one gains a grudge when you rise.
- **Ambition:** each Person gains `ambition: { kind, progress 0..100, outcome? }`. Kinds include knight, shop, marriage, revenge, scholar, wander, power and faith.
  - A yearly people step advances ambitions (seeded, faster with the person's power and traits).
  - At 100 the ambition succeeds; a failure roll can end it badly.
  - Either way the outcome is logged as news (`"Mira opened her bakery."`), at most 2 news lines per tap.
- **Memory of you:** each Person records `remembers: memory ids` and a `debt` (−3..3: they owe you, or you owe them). Cards can require a person who remembers a given memory, and talk cards bring it up by name.
- **Your feelings can be wrong:** affinity stays yours, but a person's private view (`regard`) can differ, and it is revealed by events (a secret enemy smiling at your wedding).

### 10. Choices that come back years later

- **The effect:** a new effect `seed: { id, inYears: [min, max], carry: 'life' | 'bloodline' }` plants a delayed consequence.
- **How seeds differ from the existing chains** (which fire once at an exact age and are dropped if not eligible):
  - **Waiting:** a seed fires its chain-only event at the first eligible tap inside its window.
  - **Expiry:** a seed expires only after `max + 10` years.
  - **Inheritance:** a `bloodline` seed passes to the heir ("Your father's old debt finds you").
- **Planting:** every arc and every `dilemma` card plants at least one seed on at least one branch.

### 11. A world with a history your bloodline shares

- **State:** `state.world = { year, events: [{ id, kingdom?, startYear, endYear? }], deeds: [{ id, by, generation, year }], flags }`.
  - It is carried by `continueAsHeir` (and by Plan 6B's slots across new lives in the same slot).
  - `world.year` counts years since the first life of the slot was born.
- **World events** (`worldEvents.json`), such as a war between two kingdoms, a plague, a dragon waking, a coronation, a famine or a holy year:
  - Each has a yearly start chance, a duration range, and effects: price changes, cards gated by `requires.worldEvent`, and danger changes for dungeons.
  - At most 2 run at once.
  - Their start and end are logged as news.
- **Deeds:** an arc outcome or boss kill can record a world deed (`"The dragon of Cinderdeep was slain by Arlen Voss, generation 2"`). Deeds set world flags that change later cards and dungeons. Heirs and later lives hear songs, see statues and meet descendants of the people involved.

### 12. Your Earth life as a power and a burden

- **Earth ideas** (`earthIdeas.json`, 10 ideas such as soap, bookkeeping, a printing press, crop rotation, germ theory, a card game, eyeglasses, a pulley crane, vaccination and a postal service):
  - Each is introduced through a short arc of 2–3 cards.
  - The reward is wealth, fame or class.
  - The risk is a witchcraft accusation, a guild's anger, or the church's anger.
  - Introduced ideas become world deeds, so the world changes.
- **Earth memory fades:** strong in the first life, 50% in the heir's (some cards gone), then scraps, then myth from generation 4 on ("Grandmother's stories of a world with iron birds").

### 13. The goddess as a character

- **Favour:** `life.goddess = { favour −50..50, boonUsed }`.
- **New actions** (1 action point, once a year at most):
  - `pray`: favour up, more if pious.
  - `defy`: favour down; it opens defiance cards and a different mystery route.
  - `bargain`: a once-per-life boon (a late awakening, a cure, a second chance in a fight) paid for with a cost she names (years of life, a memory, a person's affinity).
- **Appearances:** she shows up in mystery chapters with moods set by favour.
- **Carry-over:** heirs start at half the parent's favour.

### 14. Hard choices with no right answer

- **Dilemma cards:** at least 25 cards tagged `dilemma`. Every choice has a real cost, and the cost lands on people you know.
- **New effect `harm: { role | personId, affinity, health?, text }`:** it names the person who pays, e.g. "your sister was taken by the guard".
- **Checker rule:** every `dilemma` card has ≥ 2 choices and no choice without a negative effect.

### 15. Secrets and hidden lineage

- **Who gets one:** a rare origin secret, in about 6% of humanoid lives and 3% of monster lives. `life.secret = { id, revealed }`.
- **Kinds:** a royal bastard, a changeling, the child of a famous villain, a monster in a borrowed body, a soul that has lived before in this world.
- **How it plays out:** each secret has a reveal arc. Revealing it can change class, standing or relationships, and it may plant seeds.
- **Hidden until found:** unrevealed secrets show nothing in the UI.

### 16. Different kinds of text

- **Card kinds:** cards gain `kind: 'card' | 'letter' | 'rumour' | 'diary' | 'dream' | 'news'`. Each kind has a short fixed frame: a letter has a signature line, a rumour starts with who said it, a diary is in first person.
- **Dreams** foreshadow: a dream card may hint at the next beat of an active arc, or at a ripe seed.
- **News lines** (world events, people's ambitions, deaths elsewhere) collect in a small "News" strip on the dashboard. They are not cards and need no choice.
- **Content target:** at least 15 letters, 15 rumours, 10 diary entries and 12 dreams.

### 17. Festivals and seasons

- **Festivals:** each kingdom has 1–2 yearly festivals (`festivals` in kingdom content: name, text, 3–5 festival cards). A festival card has a chance each tap you live in that kingdom; the same festival repeats at most once every 3 years.
- **Seasons:** each tap gets a season for flavour (`seasonOf(world.year)` cycles spring, summer, autumn, winter by year).
  - Cards can open with a season line ("First snow in Highvale.") via a `{season}` placeholder.
  - Cards can require a season.
- **Kingdom dependency:** festivals need Plan 6A's kingdom content. Until 6A, they are absent (see build order).

### 18. After death

- **Epilogue cards:** a dead parent's life leaves 1–3 epilogue cards in the heir's first years: a will reading (who got what), a grave visit, the parent's last letter, or a rumour that their ghost walks.
- **Personalised:** they are built from the parent's memories, seeds and people, using placeholders.
- **Ghosts:** a "restless" parent (died with an unfinished arc) may become a ghost thread that the heir can lay to rest.

## Build order (updated)

Plan 9 is split in two, because sections 9–18 need kingdoms and slots:

1. Plan 5A (gear).
2. **Plan 9A — lives:** sections 1–5 and monster heirs (race paths, class, evolution, discovered magic, jobs by stats).
3. Plan 5B (rewritten to fit 9A).
4. Plan 6A (rewritten to fit 9A).
5. **Plan 9B — story:** sections 6–18 (arcs, memory, people's lives, seeds, world history, Earth ideas, goddess, dilemmas, secrets, text kinds, festivals, after death).
6. Plan 6B (slots and the opening; rewritten to fit; its content pass covers the rest of the arcs).
7. Plan 7, then Plan 8.

## Changes to existing plans

- **Plan 5A:** unchanged.
- **Plan 5B:**
  - `learn_job` adds `minStats`.
  - Monstrous Ascension is replaced by section 3 of this design.
  - Arcane Paths stay. Their discovery cards should be gated by awakening or not (builder's call: Paths are not "magic", so they need no awakening).
- **Plan 6A:**
  - race-family standing becomes the starting value of the standing in section 2
  - property, businesses and marriage check class and standing gates
- **Plan 6B:**
  - the opening's rebirth text comes from race paths
  - content targets rise to include race-path cards and arc beats
  - balance targets add the measures below
- **Plan 7:** the dashboard shows the class (or monster form) and active threads, and the shield heraldry reads the class.

## Balance targets (added to Plan 6B's list)

- Lives that never awaken magic: 15–25%.
- Lives where at least one arc finishes: ≥ 60%.
- Lives with 2+ arcs started: ≥ 30%.
- Class changes (up or down) in Kin lives: 10–30%.
- Monster lives reaching stage 2: ≥ 30%, stage 3: ≥ 5%.
- In each race's first 15 years, the share of cards that are race-specific: ≥ 50%.

## Monster heirs (decided with the user)

- **Goblins** have children inside the tribe (through the People and family flow, with the tribe as family). Their heirs work like everyone else's.
- **Slimes reproduce by budding:**
  - Budding is an action open from the first evolution stage on, with a cooldown.
  - Each bud is a new young slime (a child in People).
  - A bud heir carries one faint memory of its parent, which can trigger a callback card.
  - A bud keeps the parent's slime race but starts at the base form.
- **No class to inherit:** monster heirs carry their tribe rank (goblin) or nothing (slime), plus standing at half the parent's in each kingdom.
- **A monster with no heir** ends its bloodline like any heirless life. The goddess mystery waits for that slot's next new life.

## Calls made after the builder check (mine; the user may override)

- **Build order:** see "Build order (updated)"; 9A builds on Plan 5A only. Plans 5B, 6A and 6B are not built yet; the "Changes to existing plans" above are edits to those plan documents, applied before they are built.
- **Content volume:** Plans 9A and 9B ship the full engine plus:
  - every race's opening and youth cards (the coverage target in section 1)
  - 6 shared arcs
  - all 7 race arcs
  - the first two chapters of the mystery arc

  The remaining 6 shared arcs and the later mystery chapters go into Plan 6B's content pass.
- **Calling and magic are separate:**
  - The Awakening Ceremony at 12 gives a *Calling* to every Kin and Beastblood life, awakened to magic or not.
  - Monsters get no ceremony. Their racial calling comes from an "instinct" card at their first evolution check.
- **Monsters means** the `monstrous` race family: slime and goblin. Wolfkin and catkin have no evolution; they are commoners in Kin cities plus their clan rank.
- **Goblin tribe rank** is separate from kingdom standing:
  - The tribe has its own pecking-order rank inside tribe cards.
  - Kingdom standing (feared, tolerated, accepted) gates towns as for slimes.
  - Goblins can marry inside the tribe at any standing.
- **Old saves are grandfathered:**
  - Old monster lives keep the people they already have.
  - Their next life (heir or new) follows the new rules.
  - Lives that already have mana count as awakened, and they know the schools they have any mastery in.
- **Race stays rolled** by the existing race weights. Race arcs start by chance (high, about 70% of lives reach their trigger); shared arcs start by their triggers.
- **The never-awakened target (15–25%)** is measured over lives *without* a magic cheat skill.

## Left to the builder

- exact stat minimums, chances and evolution form stats (tuned by the sim)
- event, arc and form names and text (original, in the established wry and warm voice)
- how a guise is discovered and what unmasking costs
- the epitaph's sentence templates
- whether `kin` People role is reused for goblin tribes or a new role is added
- save version numbering, which follows whatever 5A leaves (Plan 9 adds one migration: `familyTier` → `class`, existing awakened state inferred from `manaMax > 0` or any mastery)
