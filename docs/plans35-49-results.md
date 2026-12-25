# Isekai Life · Plans 35–49

## What to try first

Start a new life, take a gift and open **Customize this life** before pressing Begin. Keep the random roll or choose a name, race and portrait. For a magical start, choose an elf or slime. For a sword run, equip a sword and use Practice in Train or put Equipped weapon in Routine. Look under Journal → Legends after a teacher finds you.

## Plans 35–38 · Presentation and creation

- **35** Health and mana use the existing pixel icons. Gold amounts use amber text and a coin. Weapon ranks use the equipment palette. The S, SS, SSS, SSS+ and World borders glow unless reduced motion is on.
- **36** Tap a consumable in Gear → Inventory to use it. Path elixirs stay under Vials because they can lock a life into a path. Maxed stats cannot spend training AP.
- **37** World groups buying, management, upgrades, moving and selling by holding. Travel, Business and Property have jump buttons. Opening a business or buying property costs gold and zero AP. Management and upgrades still cost AP. The [approved preview](../art/previews/holdings-foes.png) shows all 20 landscapes and 48 enemy portraits.
- **38** Character creation shows race modifiers, natural lifespan and magic odds. Elf and slime start with 8 mana and Gale or Tide respectively. Human class XP is 24 per year. Other races earn 20. The spontaneous annual awakening bases are 7% for human and catkin, 4.5% for wolfkin, and 3.5% for dwarf and goblin. Magic and theory modify these chances. Already living characters keep their original awakening status.

## Plans 39–41 · Progression

Open Powers → Classes for the routes or tap the active class button to spend 2 AP on training. Automatic XP respects the 100-level cap and preserves a working profession’s separate XP. A new advanced class costs 200 gold and requires its starting role at level 4 and its primary stat at 35. Casters need mana. Use Focus in Train to activate the class.

Match a class and pathway for 3 power and 10 additional class XP per year. A class story can reveal recipes. A player can also use Train from age 16 to research, source materials and brew. Drink from Gear. Once committed, a life keeps its path. Reach class level 8 and fully digest Step 0, then choose a permanent calling in Train. Existing Hero, Saint and Demon Sovereign stories remain available.

| Starting role | Class | Path | Ascension |
| --- | --- | --- | --- |
| Swordsman | Swordmaster | Blade Sovereign | Sword God |
| Mage | Elementalist | Eternal Arcana | Arcane Deity |
| Merchant | Tycoon | Golden Dominion | God of Fortune |
| Scout | Assassin | Abyss | Veil Sovereign |
| Cleric | Healer | Divine Grace | Celestial Saint |
| Tamer | Spirit Binder | Wild Sovereign | Primordial Beast Lord |
| Brawler | Devourer | Endless Evolution | World Devourer |
| Lancer | Dragoon | Sky Piercer | Storm Emperor |
| Archer | Hawkeye | Falling Stars | Star Hunter |
| Smith | Runesmith | Living Forge | Forge Eternal |
| Bard | Dreamweaver | Silent Choir | Voice of Creation |
| Farmer | Geomancer | Deep Roots | Heart of the World |

Ronin, Warden, Valkyrie, Chronomancer and Illusionist are the other five advanced classes. They can use existing paths and general higher callings. The Abyss calling is named Veil Sovereign to keep the original Shadow Monarch route distinct.

## Plans 42–44 · Teachers, monsters and Journal

- Twenty-three teachers, at least one for every weapon and magic school, offer apprenticeships, single lessons or a challenge. Declining ends that teacher's offer. Acceptance gives 35 extra XP per year for three years when a role can gain XP. Only completing the course teaches the signature skill. Check Journal → Legends to see who you met. Masters use a discipline-specific encounter and age from their meeting with you. They are not party members.
- Dungeon entry and next-floor previews include threat grades. Creatures share eight portrait families with six regional palettes. Journal → Bestiary hides creatures until encountered and bosses until defeated.
- Journal includes My life, World Chronicle, People, Bestiary, Skills, Classes, Pathways, Economy, Legends and Past lives.

## Plans 45–48 · World and story

The world processes each elapsed year. Five-year changes include temporary four-floor Broken Gates, migrating enemies, city markets, wars, treaties, patrols and demon lords. Wars increase local danger by 20% and successful guild contract payouts by 25%. Border changes are simulated through customs and prices on the six-kingdom map. Towns and guilds are represented by local market and patrol changes.

The World Chronicle lists icons, titles, years and consequences. Up to 100 historical entries travel with the world alongside its deeds and recent local news. Reincarnation records the previous life. Use Settings → Start a fresh world on reincarnation for a separate timeline. Continuing as an heir keeps the world.

The offline director uses authored rules and choices. From age ten, ten weapon practices or two ranks in a school can bring a teacher. Martial schools bring masters of a fitting weapon. Duel losses bring that opportunity closer. Only one apprenticeship runs at a time. Other story weights respond to family ties, current work, the current pathway step, secrets and past-life repetition. Six equipment encounters gained branching decisions and two-year callbacks. Each of the twelve new pathways has a story hook. Existing prose outside the edited scenes remains in place.

## Plan 49 · Quality and balance

### Playtesting

Two temporary browser slots at 375 × 812 and 430 × 932 covered the Journal, Legends, World cards, Powers and creation. Aryn Rookwood began as an elf with 8/8 mana and the correct race modifiers. The two phone bodies and the open World and Powers panels had no horizontal overflow. All 16 paths have automated coverage through Step 0. The linked ascension tests use prepared qualifying saves. They do not measure how long a player takes to qualify.

### Balance sample

[Final report for 1,500 lives](qa-destiny-1500.json) with seed 2026. The [earlier 500-life sample](qa-destiny-500.json) preceded tuning. Runs using the same seed overlap. Do not add the sample sizes.

| Observation | Final sample |
| --- | ---: |
| Lives stuck at turn limit | 0 |
| Save checks failed | 0 |
| Median age taps | 65 |
| Different endings | 28 |
| Teachers encountered | 20 of 20 |
| Lives meeting a teacher | 1,294 |
| Lives completing at least one apprenticeship | 792 |
| Lives on a new path at the end | 374 |
| Balance targets met | 21 of 23 |

The simulator takes up to three deliberate activities per tap and spends the real AP cost. The sample does not cover every high-AP strategy. Save checks reload each finished game and compare its life ID, ending ID and history length.

The first 1,500-life pass missed five targets. The director now checks each scene’s relationship requirements before giving it extra weight. Already partnered characters avoid the first-crush introduction. Guild members can work a night shift and dues have a cooldown. Secret hints are more likely after age twelve. Illness risk for long-lived kin starts halfway through their natural lifespan. The existing post-millennium health loss increases more sharply for ageless characters without True Immortal.

Two targets remain outside the original ranges. Still Water's school encounter appeared in 61.33% of lives, above the 60% limit. Among characters without a magic gift, 12.40% never awakened, below the 15–25% target. That calculation includes races with innate magic. The sample did not trigger Path Losing Control or the Crowning. Both are on the existing rare-event list.

Reproduce the sample with `node_modules/.bin/tsx docs/destiny-qa.ts 1500`. Run the 1,000-life heraldry test separately to avoid competing with the simulation for CPU.

### Delivery

All 631 tests passed across separate runs covering 82 test files. The 616 shorter tests, 13 simulation tests and two heraldry tests ran separately. The final heraldry run took 127 seconds with the original 180-second timeout.

TypeScript, content validation, web build and Capacitor sync passed. All 936 web files matched their ZIP entries by hash. Vite flagged a 1,007 KB main JavaScript bundle (270 KB compressed). No store release, signed Android or iOS package, billing transaction or physical-device test was performed.
