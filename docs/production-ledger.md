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
