# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

(A mobile-first React web app, later wrapped for iOS/Android with Capacitor. Portrait phone is the primary screen.)

## Users

Casual mobile players in short sessions, often playing one-handed in portrait, who come for the story of each life: story first, numbers second. They tap Age +1, react to event cards, spend a few action points, and want to retell the life afterwards ("born a slime-tamer peasant, became S-rank, died on floor 47"). (Confirmed 2026-12-20.)

## Product Purpose

Isekai Life is a life simulator in the BitLife genre set in an original anime-fantasy isekai world. You die on Earth, are reborn in another world with a cheat skill, grow up, awaken a calling, train magic and martial schools, join guilds, dive dungeons, build relationships and a family, own property, run businesses, travel between kingdoms, and die — then your bloodline continues. A life takes 5–15 minutes. Success is a life the player wants to tell someone about, and wants to play again.

## Positioning

The genre's one-tap year loop, rebuilt around isekai mechanics a modern-life sim can't claim: a reincarnation origin with a cheat skill, races with their own lifespans and ascension paths, stacked jobs with a level budget, spell circles and martial school mastery ladders, guild ranks, dungeon floors, and a bloodline that carries forward between lives.

## Operating Context

- Played on phones in portrait, one hand, in short bursts; must survive the app being killed mid-year (autosave after every action; an open event card returns on reload).
- Core loop: Age +1 → 0–3 event cards → up to 3 action points per year on activity menus → repeat until death → ending screen → New Life.
- Activity menus (each costs action points): Train (built), Guild Quests, Dungeon, Relationships, Shop, Magic Study, Travel, Property, Business.
- Content is data (JSON events, races, jobs, schools, techniques, endings) checked by `npm run content:check`; balance checked by `npm run sim`.

## Capabilities and Constraints

**Built (Plans 1–2, on main):** pure seeded TypeScript engine; year loop, events with checks, death and endings; 7 races, 12 jobs, 8 cheat skills, 12 endings, 64 events; Train menu with 3 action points per year, mana (×3 before age 7, ×2 to 12), 6 magic schools (Flame, Tide, Gale, Stone, Radiance, Umbral; ranks Apprentice…Mythic) and 3 martial schools (Tempest, Still Water, Serpent; Novice…Grandmaster), 57 techniques, locked choices with reasons; versioned saves with migration.

**Planned and confirmed as part of the game (2026-12-20):** guilds and ranks, dungeons (checkpoint every 5 floors), duels, relationships/family/bloodline, shop and inventory/economy, properties and construction, businesses, kingdom and world exploration/travel, settings and save management (bloodline save slots).

**Screens to design:** main menu and character creation; character profile and attributes; main life dashboard; age progression and random events; career and education; relationships and family; properties and construction; kingdom and world exploration; inventory and economy; settings and save management.

**Technical:** React 19 + TypeScript + Vite + Zustand; UI reads engine state and sends actions; engine never touches the UI. Godot was considered and rejected (immature ads/IAP plugins), so no Godot UI architecture.

**Terminology (use these):** Age +1, event card, action points, Calling (awakened job), cheat skill, mastery rank, technique, circle, guild rank, floor, bloodline, ending, New Life.

## Brand Commitments

- Name: Isekai Life (working title).
- Original world only: every name, character, place, item and line of text is ours. Genre tropes and mechanics are fine; no names, art, characters or text from BitLife or from the reference series (Overlord, Mushoku Tensei, That Time I Got Reincarnated as a Slime, Lord of the Mysteries).
- Visual identity is pixel art (binding, from the user's brief): detailed pixel-art character portraits and location illustrations in a medieval-fantasy anime mood, with a recognizable identity — not a generic dashboard.
- Voice in existing content: wry, warm, short sentences; small comic beats ("Someone put a frog in your boot.").

## Evidence on Hand

- Pixel-art reference: `C:\Users\Aaron\text game\sprites\slime\slime.png` (+ `slime_preview.png`), the user's slime sprite: chunky readable pixels, cyan→navy ramp, dithered shadow, white specular, simple dot eyes.
- Pixel-art pipeline: the codixel approach (https://github.com/mankidev/codixel, available as the `codixel` skill): start from a reference image, pixelate, rig, animate, check each step with the user. Source is a mix — the user supplies key art; Claude produces smaller pieces with codixel.
- All other art (portraits, locations, items, frames) does not exist yet: use clearly marked placeholders, never fake finished art.
- Real game content: `src/content/*.json` (events, races, jobs, schools, techniques, endings, names).
- No testimonials, store listing, pricing or player data exist; do not invent them.

## Product Principles

1. The story is the product: the life log and event cards are the stage; numbers support the story.
2. One thumb, one decision: every year resolves with taps a thumb can reach; nothing important hides behind precision gestures.
3. Never lose a life: saves are instant and forgiving; a crash, a reload or an old save never costs the player their character.
4. Show why, not just no: anything locked says what it needs ("Needs 3 mana", "Needs Flame Adept").
5. Fair forever: monetization (later) is ads-removal and cosmetics only, never pay-to-win.

## Accessibility & Inclusion

Phone-first legibility: text readable at arm's length on a small screen (pixel display type only where it stays readable; body text in a clear face), touch targets at least 44 px, sufficient contrast on dark fantasy backgrounds, no information carried by color alone (locked states also show text), and reduced-motion respected for card and level-up animations.
