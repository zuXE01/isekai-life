# Isekai Life · Plans 19–34

These rules supersede the earlier automatic school selection. Old saves keep ranks and techniques. Choose a school to resume yearly study.

## Playing this build

- Open Train and enroll in one discovered school for free. Each eligible year gives the chosen school 10 XP. At 100, take its trial. Finish the last rank before joining another school. A discovery alone gives no annual school XP.
- Before awakening, study theory. From age six with five theory, try awakening once per year. Magic training requires awakened mana.
- Open Profile for detailed stats, abilities, rarity and recorded acquisition ages. Older saves can lack dates. Mythical and higher effects respect reduced motion.
- Open Powers to see skill branches, schools, weapons, classes, paths, ascension and secret powers. Adaptive evolution uses practice history and authored rules. Firestorm, Lightning Blade and Iron Tide combine disciplines.
- Equip a weapon and drill or fight. Each of 14 weapon types tracks separate progress from F through SSS. At C, more drills favor duels and more fights favor expeditions. Ties favor drills. At S both bonuses apply.
- From 16, use Train to discover a path for 25 gold, commission missing ingredients and brew. Drink through Gear → Vials. Advance from Step 9 to 0. Fully digest before Step 4 and below. Follow the requirements shown for each ritual.
- Check Ascension for the three story routes and seven higher callings. Choosing a higher calling is permanent. The Crowning can kill the character.
- Youth stories include decisions and later callbacks across seven races. Death summaries include the cause, place and recent memories, with extra context for fatal choices and dungeon floors when recorded.

## Portrait presets

[Codixel samples](../art/previews/looks.png) use the approved 14 bases. The approved variations are active in Profile → Customize portrait and People. Choose Apply to save for free. NPC faces are seeded and children inherit skin, eye and hair colours.

## Verification

- Browser checks at 375×812 and 430×932 covered Powers and manual enrollment. After ten years Flame stopped at 100 from 90 and Tide reached 100 from zero in separate runs. A second simultaneous enrollment was blocked. The compact run also discovered Chronicler, commissioned Iron Ore and brewed an elixir.
- Content validation, TypeScript, production build, Android and iOS project sync passed. All 868 web files matched their ZIP entries by hash. Vite warned about the main bundle size. Native device builds, purchases and advertising remain unverified.
- The simulation now explicitly chooses schools, buys weapons and exercises contracts and dungeons. Its results reflect these strategy changes as well as the new rules. The long run began before a final extra check on drinking stored low-step elixirs.

## Balance

[Seed 2026, 10,000 lives](qa-powers-10000.json) produced 31 endings, zero stuck runs and zero mismatches in life ID or ending after save and reload. The median was 55 taps. 19 of 23 existing targets passed.

| Below target | Observed | Minimum |
| --- | ---: | ---: |
| Guild C or better | 7.80% | 8% |
| Married | 18.36% | 25% |
| Heirs | 2.73% | 3% |
| Never awakened | 14.66% | 15% |

The largest gap is marriage. Before changing odds, compare how often the simulator spends actions on relationships before and after adding school and weapon choices. Check opportunities, proposals and acceptance separately.

All 572 automated tests passed across runs. The combined run passed 571. The heraldry test timed out under concurrent simulation load, then both tests in that file passed in 84 seconds in isolation with the original timeout.
