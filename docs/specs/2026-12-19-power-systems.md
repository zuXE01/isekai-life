# Isekai Life — Power Systems: Races, Jobs, Magic, Arts, Skills, Paths, Weapons

*Companion to `2026-12-19-systems-design.md`. Replaces its §10 (classes) and §14 (items), and extends §5 (state) and §8 (stats). Date: 2026-12-19.*

## 0. References and the originality rule

The user named four series as references for **how the systems feel**: Overlord, Mushoku Tensei, That Time I Got Reincarnated as a Slime, Lord of the Mysteries. We borrow **mechanics** (which are genre conventions), never their names, ladders word-for-word, characters, gods, places or text. Every proper noun below is ours.

| Reference | Mechanic we take | Our version |
|---|---|---|
| Overlord | Level cap split between **race levels** and stacked **job classes** (base/advanced/apex jobs with level limits); spells in **numbered tiers** plus a super tier; humanoid / demi-human / heteromorph race families; one-of-a-kind world-level items | §1 Race families, §2 Jobs with Level Budget, §3 Spell Circles 1–10 + Grand Rites, §7 Realm Relics |
| Mushoku Tensei | Magic and sword schools each with a **mastery title ladder**; three rival sword schools; **mana capacity grows most in childhood**; chantless casting as a rare talent; adventurer ranks | §3 Mana growth window + Mastery ladder, §4 three Martial Schools, Silent Casting perk |
| Tensura (Slime) | Skill rarity ladder ending in rare **ultimate** skills that **evolve** from unique ones; monsters **evolve** when given a name/bond; threat ranks for monsters; becoming a demon lord as an awakening | §5 Skill tiers + evolution, §1 Monstrous Ascension via Soul Bond, §8 Threat ranks, §9 Sovereign Crowning |
| Lord of the Mysteries | Secret **pathways** with numbered steps from 9 down to 0, advanced by drinking a **potion** and **acting the role** to digest it; **losing control** to madness; power that **survives death** and can be inherited; dangerous graded sealed artifacts | §6 Arcane Paths with Steps 9→0, Elixirs, Embodiment, Sanity, Essence inheritance, §7 Bound Relics |

## 1. Races

Three **families**, each with a different deal on the Level Budget (§2).

| Family | Races (v1 in **bold**) | Race levels cost | Feel |
|---|---|---|---|
| **Kin** (humanoid) | **Human**, **Elf**, **Dwarf**, Halfling | 0 — all 100 levels go to jobs | Flexible, accepted everywhere |
| **Beastblood** (demi-human) | **Wolfkin**, **Catkin**, Lizardfolk, Tuskborn | 10 | Strong passives, some city prejudice |
| **Monstrous** (heteromorph) | **Slime**, **Goblin**, **Revenant** (undead), Drakeling, Wisp (spirit) | 15+ (grows with Ascension) | Weak start, huge late passives, hunted by churches and guilds unless hidden |

Each race: `lifespan`, `statMods`, `racialSkills[]`, `ageCurve`, `socialStanding` per kingdom, and for Monstrous, an **Ascension tree**.

**Monstrous Ascension** (Tensura-style evolution, our rules): a Monstrous character evolves when (a) it reaches its race-level cap **and** (b) it forms a **Soul Bond** — a named pact with a stronger being (a player-character Kin can also *grant* Soul Bonds to monsters, gaining loyal followers). Evolution resets nothing, raises the race-level cap, and grants a new racial skill.

```
Slime → Ooze Sovereignling → Prismatic Slime → Primordial Slime
Goblin → Greater Goblin → Goblin Warden → Goblin Highlord
Revenant → Wight → Grave Lord → Lich-Sovereign
```

Lifespans: Human ~75, Dwarf ~220, Elf ~600 (ages slowly; a "year" is still one tap, with long-life events), Slime: none by age — dies only from damage or failing Ascension late. Long-lived races get "decade skip" taps after adulthood so lives still end in 10–15 minutes.

## 2. Jobs and the Level Budget

Replaces single "class". Every character has a **Character Level** (cap 100) = race levels + the sum of all job levels. You stack jobs.

| Job tier | Max levels in that job | Unlock |
|---|---|---|
| **Base** | 15 | Awakening (age 12) gives your first, the **Calling**; others learned from trainers/guilds |
| **Advanced** | 10 | Prerequisites (e.g. Swordsman 10 + Mage 5 → Spellblade) |
| **Apex** | 5 | Rare event + prerequisites + mastery title |

Because base jobs cap at 15, a strong build needs 5–7 jobs — choosing them is the long-term strategy. XP fills the **current focus job** (player picks it in the Train menu).

**v1 jobs** (examples, all ours):

- **Base (combat):** Swordsman, Lancer, Archer, Brawler, Mage, Cleric, Scout, Tamer, Shaman
- **Base (life):** Merchant, Smith, Alchemist, Farmer, Bard, Scholar, Cook — these matter in a life sim: income, crafting, relationships
- **Advanced:** Spellblade, Paladin, Ranger, Battle Priest, Beastlord, Enchanter, Assassin, Arch-Smith, Grand Merchant
- **Apex:** Hero, Sage, **Blade Ascendant**, **Dragon Rider**, **Demon Sovereign** (via §9), **Archon of Coin**

Job levels give stat growth, unlock spells/arts/activities, and tag events.

## 3. Magic

**Spell Circles 1–10**, plus **Grand Rites** (world-scale, once per few years, cost health or a rare catalyst). A spell is data: `{ id, school, circle, power, manaCost, effects, incantation? }`.

**Schools:** Flame, Tide, Gale, Stone (elemental), Radiance (holy/healing), Umbral (shadow/curses), Bulwark (barriers), Binding (summoning/contracts), Mind.

**Max circle you can cast** = based on total levels in caster jobs of that school family, e.g. `circle ≤ floor(casterLevels / 10) + 1`, capped by school mastery. Non-matching casters can't reach the top circle of another school (a divine caster can't reach Umbral 10).

**Mana:**
- `manaMax` grows each year you **Train Mana**. Growth multiplier by age: **×3 before 7, ×2 from 7–12, ×1 after**. Training mana as a baby is the classic reincarnator advantage — the goddess hint and a "you remember your past life" event point players at it.
- Overcasting (spending past 0) costs health and risks a coma event.

**Mastery titles per school** (our ladder, 7 steps): **Apprentice → Adept → Expert → Master → Archmage → Paragon → Mythic**. Earned by passing a trial event at the matching circle. Higher titles unlock teaching jobs, academy events and duels with title holders.

**Silent Casting** — rare perk (cheat skill, or Mind mastery Master+): skip the incantation, +initiative in fights, and special "you cast without speaking" events.

## 4. Martial Schools

Three rival schools, each with its own mastery ladder (same 7 steps, shown as **Novice → Student → Disciple → Master → Grandmaster → Paragon → Mythic**):

| School | Style | Bonus | Weakness |
|---|---|---|---|
| **Tempest School** | All-out offense, speed | Big damage on first strike | Poor vs counters |
| **Still Water School** | Counter and defense | Turns enemy failures into wins | Slow vs swarms |
| **Serpent School** | Feints, unorthodox, any weapon | Bonus vs higher-level foes | Low raw damage |

Rock-paper-scissors in duels: Tempest > Serpent > Still Water > Tempest. Dojos exist in different kingdoms; the reigning Mythic of each school is a world NPC you can study under, duel, or replace.

## 5. Skills

Every character has skills separate from jobs: passives and actives.

| Tier | Source | Notes |
|---|---|---|
| **Common** | Training, jobs, events | Many; small bonuses (Cooking, Swordplay, Night Vision) |
| **Extra** | Mastery titles, racial evolution, rare events | Mid bonuses, unlock event branches |
| **Unique** | Goddess cheat skill, extreme events | Shapes a whole life (Appraisal Eye, Second Wind, Monster Whisperer) |
| **Sovereign** | **Evolution** of a Unique skill | 0–1 per life; world-changing |

**Skill evolution:** a Unique skill evolves into its Sovereign form when (1) character level ≥ 60, (2) a required **soul-shaking event** happens (near-death, losing a bonded one, a Crowning), and (3) a luck/karma roll passes. Each Unique skill lists its evolution and trigger in data.

**Devourer skills** (one rare Unique type): defeating or absorbing a monster can copy one of its skills. Capped at 1 copy per dungeon floor-boss so it doesn't explode.

## 6. Arcane Paths (the secret system)

A hidden power system most people don't know exists; discovered through events (a mysterious club, a forbidden book, a dying stranger). Separate from jobs; does **not** use the Level Budget.

- **9 Paths**, each with **Steps 9 → 0** (9 = first step, 0 = godhood). v1 ships 4 paths, Steps 9–5.
- **Paths (ours):** **Chronicler** (knowledge, divination), **Masked One** (deception, disguise), **Gambler** (fate, luck), **Ember** (fire, passion), Verdant (life, growth), **Gravekeeper** (death, spirits), Stormherald (sea, storms), Whisperer (mind), Lantern-Bearer (light, guidance).
- **Advancing:** obtain the Step's **Elixir recipe** + ingredients (dungeon cores, rare monster parts) → drink it. Steps 5 and below also need a **ritual** event.
- **Embodiment:** after drinking, the elixir is *undigested*. Each Path step has a **role** (e.g. Gambler Step 8 "The Bettor": take risky bets). Choices in events that fit the role add digestion %. At 100% you can advance safely.
- **Sanity** (0–100, appears only once you're on a Path): drinking the next elixir before full digestion, overusing powers, or reading forbidden things drops Sanity. At 0 → **Losing Control** event: a roll to recover, or you become a monster — death and a unique ending ("Became the thing in the bell tower").
- **Essence:** when a Path holder dies, their power condenses into an **Essence** item at their Step. An heir can drink it to start at that Step (with a heavy Sanity hit). This ties Paths to the bloodline system.
- Churches hunt unlicensed Path holders; joining a church order is a safer route with rules.

## 7. Weapons, gear and relics

**Weapon types:** Sword, Greatsword, Dagger, Spear, Axe, Hammer, Bow, Crossbow, Staff, Wand, Grimoire, Gauntlets, Scythe, Whip. Each scales off a stat and suits certain jobs/schools.

**Materials (stat floor):** Iron → Steel → Silversteel → Starmetal → Dragonbone → Aetherite.

**Grades:** Common → Fine → Rare → Heroic → Legendary → Mythic. Grade adds enchantment slots (0 → 5).

**Soul-forged gear:** a weapon used for 10+ years (or named in a Soul Bond rite) **awakens**: gains a name, grows with its wielder, and can be passed to an heir as the heirloom.

**Realm Relics:** ~10 one-of-a-kind items in the whole world (time stop, revive the dead once, rewrite a race). Only one holder at a time; holding one triggers events (thieves, kings, cults).

**Bound Relics** (cursed artifacts): powerful items with drawbacks, graded **Grade 3** (mild) → **Grade 0** (catastrophic). Using one rolls its drawback (lose a memory, Sanity −10, attract a monster). Churches store them; stealing one is an event chain.

## 8. Threat ranks and adventurer ranks

- **Adventurer ranks:** F → E → D → C → B → A → S, plus **S+ "Legend"** (unique title, max 3 living).
- **Monster threat ranks:** F → S, then **Calamity** (destroys a city) and **Cataclysm** (destroys a kingdom). Dungeon floors and bosses carry threat ranks; a quest's rank matches the monster's.

## 9. Ascensions (late-life peaks)

Big once-per-life transformations; each has its own ending set.

- **Hero's Calling** — karma ≥ 70, Hero job unlocked, defeat a Calamity-rank foe.
- **Demon Sovereign Crowning** — karma ≤ −70, conquer 3 dungeon cores, survive a Crowning event: become a Demon Sovereign (race changes, lifespan unlimited, kingdoms declare war).
- **Saint of a church** — Radiance Paragon + church faction max.
- **Path Step 4+** — counts as a demigod.

## 10. How it fits the life-sim loop

- **Stats** stay Strength, Magic, Charm, Luck, Karma. New resources: **Mana** (max grows, §3), **Sanity** (only on a Path), **Character Level / Level Budget**.
- **Combat power** in dungeon/duel formulas becomes: `power = characterLevel + primaryStat + weaponPower + schoolBonus + bestSpellCircle × 5 + skillBonuses + partyBonus`.
- **Train menu** options: Train Mana, Study a School (magic or martial), Level Focus Job, Practice Skill, Embody Path role.
- **Life-sim jobs** (Merchant, Smith, Farmer…) are real income and life paths, so a peaceful life is a valid run.

## 11. v1 scope (to keep the first build shippable)

| System | v1 | Later |
|---|---|---|
| Races | 7 (Human, Elf, Dwarf, Wolfkin, Catkin, Slime, Goblin) | Revenant, Drakeling, Wisp, Lizardfolk… |
| Jobs | 12 base, 6 advanced, 2 apex | rest |
| Magic | 6 schools, circles 1–7 | circles 8–10, Grand Rites |
| Martial | 3 schools to Grandmaster | Paragon, Mythic |
| Skills | Common/Extra/Unique; 2 Sovereign evolutions | more |
| Arcane Paths | 4 paths, Steps 9–5 | 9 paths, Steps 4–0 |
| Gear | all types, 4 grades, Soul-forged | Realm Relics, Bound Relics |

## 12. Calls I made (please check)

- Level cap 100 with Overlord-style budget; base 15 / advanced 10 / apex 5.
- Mana grows ×3 before age 7 (rewards reincarnators who train as babies).
- 7-step mastery ladder for both magic and martial schools, with our own title names.
- Arcane Paths are hidden and optional, with Sanity and death-inherited Essence.
- Monstrous races evolve through Soul Bonds and can be played from birth.
- All names here are placeholders of ours and can change; none come from the four series.
