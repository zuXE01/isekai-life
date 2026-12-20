# Production ledger

## Phase 5A baseline

Recorded before Phase 5A changes, seed 1:

- `npm test`: 31 files, 337 tests passed.
- `npm run build`: passed.
- `npm run content:check`: `content OK`.
- `npm run sim -- --lives 1000 --seed 1`: median death age 73; median 63 taps (max 108); deepest dungeon floor median 4; no dungeon conquests.

## Phase 5A verification

After adding gear, loot, bosses and save version 5:

- `npm test`: 35 files, 363 tests passed.
- `npm run build`: passed.
- `npm run content:check`: `content OK`.
- 1,000 lives, seed 1: median death age 75; 93.4% had equipped gear; median weapon power 24; 90.7% had soul-forged gear; 622 bosses beaten.
- 10,000 lives, seed 1: median death age 75; 93.2% had equipped gear; median weapon power 24; 90.3% had soul-forged gear; 5,884 bosses beaten.

## Phase 9A verification

After adding race paths, class and standing, hidden/discoverable magic, stat-based Callings, evolution and monster heirs:

- `npm test`: 38 files, 392 tests passed.
- `npm run build`: passed (Vite reports the existing 525 kB main-chunk size warning).
- `npm run content:check`: `content OK`.
- 10,000 lives, seed 1: median death age 76; 15.0% of lives without a magic-gift skill never awakened; 81.9% of Kin changed class; 84.0% of monster lives reached stage 2 and 74.6% reached stage 3.
- Race-specific youth-card share in the first 15 years: human 66.5%, elf 70.1%, dwarf 71.1%, wolfkin 71.2%, catkin 71.7%, slime 84.3%, goblin 86.0%.
- Awakening bases tuned for the no-magic-gift target: human 0.07, elf 0.12, dwarf 0.05, wolfkin 0.06, catkin 0.07, slime 0.12, goblin 0.05.
