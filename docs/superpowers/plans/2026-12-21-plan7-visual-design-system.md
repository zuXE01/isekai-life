# Isekai Life — Plan 7: Visual Design System & the Ten Screens

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Every UI task also uses the `impeccable` skill (load it, run its context step once, read `reference/craft-floor.md` before each UI edit) and, for pixel art, the `codixel` skill. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The game gets its look: the **Living coat of arms**. Each life is a pixel heraldic shield that is earned. The Calling, school ranks, guild rank, marriage, property and titles each add or change a charge. Every screen speaks the same heraldic language, in its tinctures, plates, ledgers and chronicle. Ten screens are designed and built to that direction, with real pixel art where the user supplies or approves it and clearly marked placeholders everywhere else.

**Architecture:**
- **Tokens and primitives:** `src/ui/tokens.css` (tinctures, type, spacing, borders) and primitives in `src/ui/kit/` (Plate, TabRow, Sheet, Card, Ledger, Pips, FieldFill, Seal).
- **Heraldry:** a pure model `src/ui/heraldry/arms.ts` turns a life into arms. `ShieldView` draws them pixel-crisp.
- **Screens:** they keep their behaviour and accessible names, so the engine and store tests stay green. Only markup, styles and art change.
- **Documentation:** `DESIGN.md` records the system as shipped. Every shipped raster's provenance goes in `art/PROVENANCE.md`.

**Tech Stack:** unchanged, plus no new runtime dependency. Plain CSS (no CSS framework), SVG/`<canvas>`-free pixel rendering with integer-scaled PNG sprites or SVG rects.

**Specs:**
- `PRODUCT.md` (platform, users, principles, accessibility, the ten screens)
- `.impeccable/surfaces/src-ui.md` (the approved direction contract: thesis, own-world palette, story, first viewport, form, finish)
- `docs/specs/2026-12-19-systems-design.md` §18 (screens)
- Plans 5A–6B, which describe what each screen must show

## Changes from Plan 9 (these override anything below that disagrees)

- **The heraldry reads class and form** (`armsFor`):
  - a noble life gets a helm above the shield
  - a royal life gets a crown (this replaces the Ascension crown, which becomes a star)
  - a merchant life gets a coin charge
  - an evolved monster's field pattern follows its form
  - an unrevealed secret never shows
- **The dashboard** (Task 4) adds Plan 9B's Threads line and News strip between the chronicle and the tab row. The name line shows class or form (Plan 9A).
- **Event cards** (Task 5) design all five card kinds (card, letter, rumour, diary, dream) as variations of one card. The Death screen (Task 9) gives the epitaph the display face.

## Global Constraints

- **The brief wins.** Use the direction contract in `.impeccable/surfaces/src-ui.md` verbatim:
  - **Palette:** night-sable ground `#15121c`, azure `#2747a8`, gules `#b8282f`, vert `#2f7d4a`, purpure `#6b3fa0`, or `#e8b532`, argent `#e9eef2`.
  - **Rule of tincture is the contrast rule:** colour on metal or metal on colour, never colour on colour.
  - **Shapes:** hard-edged pixel shapes, 2–4 px borders, no gradients and no glow.
  - **Menus:** each menu owns one tincture field.
  - **Labels:** every tab carries its plain word.
  - **Stats:** sit in a fixed ledger with tabular numerals.
  - **Progress:** fills like a field being painted.
- **Accessibility:**
  - touch targets ≥ 44 px
  - text contrast ≥ 4.5:1 (body) and ≥ 3:1 (large display)
  - nothing carried by colour alone; locked states keep their reason text
  - reduced motion respected (Plan 6B's setting and `prefers-reduced-motion`)
  - pixel display type only where it stays readable; body text in a clear face
- **Portrait phone:** 360–430 px wide, checked at 375×812 and 430×932. The app never scrolls sideways.
- **Behaviour is frozen:**
  - Every accessible name, role and button label that tests use stays the same, unless a task deliberately renames it and updates its tests.
  - The engine (`src/engine/**`) and store are not touched except to read data.
- **Art provenance:**
  - Every raster in `public/art/**` gets a line in `art/PROVENANCE.md` with its source (user-supplied, codixel from a named reference, or placeholder) and the date.
  - Placeholders are visibly marked: a diagonal hatch and the word "placeholder" in the alt text.
  - The existing 16×16 stat and activity icons (from the parallel art session) are kept and listed.
- **Originality:** no art, layout, or text from BitLife or the reference series. Heraldry is a public tradition; our charges are drawn fresh.
- **User decision gates.** Stop and ask; do not pick for the user:
  - (a) the display typeface, from 3 candidates shown side by side
  - (b) the shield's pixel grid and charge style, from a preview page
  - (c) each user-supplied key art piece, which the user provides
  - (d) the dashboard comp before the other screens are built

  Show choices as a plain side-by-side preview page, because the Impeccable decision page rendered blank for this user.

## Review Focus

1. **A long life at the extremes:** a 600-year elf with 40 chronicle lines, 6 children, 5 properties, 3 businesses and every rank maxed lays out at 360 px with no overflow and the shield never shows more than its charge cap. *(Task 3 and Task 4 tests and screenshots)*
2. **Rule of tincture everywhere:** every text/background pair in tokens and every arms field/charge pair passes the contrast and tincture tests; a test fails if someone adds colour-on-colour. *(Task 1 and Task 2 tests)*
3. **Large text plus 360 px:** with Settings → Larger text, the tab row, Age +1 plate and sheets still fit and stay ≥ 44 px. *(Task 4 and Task 10 checks)*
4. **Reduced motion:** with it on, no transform/opacity animation runs longer than 0 ms except a 120 ms cross-fade; the charge-added moment is shown as a static highlight. *(Task 9 test)*
5. **Missing art:** any portrait, location or item without a real asset falls back to its marked placeholder, never a broken image. *(Task 8 test)*

---

### Task 1: Tokens, type and the kit

**Files:** Create `src/ui/tokens.css`, `src/ui/kit/{Plate,TabRow,Sheet,Card,Ledger,Pips,FieldFill,Seal}.tsx`, `src/ui/kit/tincture.ts` (tincture names, hex, metal or colour), `docs/design/type-candidates.html`; Modify `src/ui/base.css` (import tokens; old colours replaced by tokens); Test `tests/ui/tokens.test.ts`, `tests/ui/kit.test.tsx`

- [ ] **Step 1:** Run the impeccable context step and read `PRODUCT.md`, the surface brief and `reference/craft-floor.md`.
- [ ] **Step 2: Tests:**
  - `contrast(a, b)` (WCAG formula) ≥ 4.5 for every text pair declared in `tincture.ts` `TEXT_PAIRS`
  - `ruleOfTincture(a, b)` false for colour-on-colour and metal-on-metal
  - each kit component renders with its role (Plate = button, TabRow = tablist with tabs, Sheet = dialog with a name, Ledger = table with a caption)
  - Plate height ≥ 44 px (computed from tokens)
- [ ] **Step 3:** FAIL. **Step 4:** Implement tokens and kit.
- [ ] **Step 5: User gate (a):** build `docs/design/type-candidates.html` with 3 display faces (open licence, self-hosted, readable at 14–20 px in pixel style or not) beside one clear body face. Open it in the browser pane and ask the user to pick. Record the choice and licence in `DESIGN.md` (seed section) and self-host the font files under `public/fonts/` with their licence.
- [ ] **Step 6:** PASS (full suite). **Step 7: Commit** `feat(ui): tokens, type and kit`.

### Task 2: The heraldry model

**Files:** Create `src/ui/heraldry/arms.ts`, `src/ui/heraldry/charges.ts`; Test `tests/ui/arms.test.ts`

**Interfaces:**
- Produces: `armsFor(life, bloodline, content): Arms` with `Arms = { field, division, ordinary?, charges: Charge[], bordure?, crown?, label? }`.
  - `division`: `plain | per_pale | per_fess | quarterly`
  - `Charge = { id, tincture, place }`
  - at most 6 charges
- **Mapping** (pure, deterministic):

  | life fact | on the arms |
  |---|---|
  | race family | the field: Kin azure, Beastblood vert, Monstrous purpure |
  | the Calling | the main charge, from a job → charge table |
  | highest magic and martial rank ≥ 3 | secondary charges |
  | guild rank | a bordure of or from rank C, a chief from rank A |
  | married | the shield is divided per pale with the spouse's field |
  | owns a home | a tower |
  | Ascension or Sovereign skill | a crown |
  | generation > 1 | a cadency label |
  | soul-forged weapon | a sword charge |

  Every charge's tincture is chosen to obey the rule of tincture against what it sits on.

- [ ] **Step 1: Tests:**
  - a fresh life is a plain azure field with no charges
  - each milestone adds its charge
  - the cap of 6 keeps the most recent
  - all field/charge pairs obey the rule of tincture (property test over 1,000 sim lives' finished states)
  - the same life always gives the same arms
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(ui): heraldry model`.

### Task 3: The pixel shield

**Files:** Create `src/ui/heraldry/ShieldView.tsx`, `public/art/heraldry/charges/*.png` (12×12 masks), `docs/design/shield-preview.html`; Test `tests/ui/shield.test.tsx`

- **Drawing:** the shield is a 32×36 pixel grid drawn as SVG rects, integer-scaled (×6 = 192×216 on the dashboard, ×2 in lists). Charges are 12×12 one-bit masks tinted by tincture.
- **Accessibility:** `ShieldView` has `role="img"` and an `aria-label` that blazons the arms in plain words (e.g. `"Azure, a sword or, a bordure or"`).
- **User gate (b):** produce the charge masks with codixel from references the user approves. Show a preview page of 3 sample lives' arms, and get the user's OK on grid size and charge style before shipping.

- [ ] **Step 1: Tests:** the blazon text for the sample arms; rect count is stable for a snapshot; scaling is an integer; missing charge art falls back to a marked placeholder.
- [ ] **Step 2:** FAIL. **Step 3:** Implement and draw the charges (after the gate). **Step 4:** PASS. **Step 5: Commit** `feat(ui): pixel shield`.

### Task 4: Screen 3 — the life dashboard

**Files:** Modify `src/ui/screens/LifeScreen.tsx`, `StatBars.tsx` → `src/ui/components/StatLedger.tsx`, `src/ui/components/LifeLine.tsx` (new), `src/ui/components/Chronicle.tsx` (new); Test `tests/ui/dashboard.test.tsx` (+ existing UI tests unchanged)

The first viewport follows the contract, top to bottom:
1. **Name line:** the name in the display face; `race · Calling · title` below it; age at the right.
2. **The shield**, at about 200 px.
3. **The life line:** from birth to expected death, with a "now" marker. An ageless race shows an open-ended line.
4. **The four-cell stat ledger** (str, mag, cha, luk) with tabular numerals. Karma, health, happiness and mana sit in a second row.
5. **The chronicle:** the last years, with year numbers in or.
6. **The tab row:** Train, Adventure, People, Gear, World.
7. **The Age +1 plate:** full width, in or, with the action-point pips.

- [ ] **Step 1: Tests:** each region exists with its accessible name; Age +1, the five tab words and the action-point label keep their names; Review Focus 1 (layout stub: no element wider than the viewport); the life line marker position at age 30 of 75 is 40%.
- [ ] **Step 2:** FAIL. **Step 3:** Build a comp first through impeccable's new-work flow. **User gate (d):** show the comp at 375×812 and 430×932 in the browser pane and get approval, then implement. **Step 4:** PASS (full suite).
- [ ] **Step 5: Commit** `feat(ui): the life dashboard`.

### Task 5: Screen 4 — age progression and event cards

**Files:** Modify `src/ui/components/EventCard.tsx`, `DivePanel.tsx`; Test `tests/ui/eventcard.test.tsx`

- **Event card:**
  - Card on a field of its event's tag tincture, with a heraldic header band.
  - Choices as plates. Locked choices keep the reason text and a lock glyph.
  - Odds from Appraisal Eye in a seal.
  - After Age +1 the year turns over in a short "year plate" moment; under reduced motion it is static.
- **Dive panel:** uses the same card language, with the floor number as a large ordinal and the boss as a named crest.
- [ ] **Step 1: Tests:** names unchanged; locked reason still visible; the odds seal only with the skill. **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(ui): event cards and the dive panel`.

### Task 6: Screens 2 and 5 — profile and attributes, career and education

**Files:** Create `src/ui/screens/ProfileScreen.tsx` (opened by tapping the shield or name); Modify `TrainSheet.tsx`, `MasteryList.tsx`; Test `tests/ui/profile.test.tsx`

- **Profile:**
  - the arms at full size, with the blazon text
  - all stats
  - the level budget as a field filling to 100
  - jobs with levels and caps
  - the schools' mastery titles
  - skills by tier
  - the Arcane Path, ascension, and the bloodline line
- **Train sheet:** sections for Jobs, Schools and Techniques, Path, and Rest. The sheet's field is azure.
- [ ] **Step 1: Tests:** the profile shows the level budget `"<n> / 100"` and every known job; Train's existing labels unchanged. **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(ui): profile and the train sheet`.

### Task 7: Screens 6, 7 and 8 — relationships and family, properties and construction, kingdom and world

**Files:** Modify `PeopleSheet.tsx`, `WorldSheet.tsx`; Create `src/ui/components/FamilyTree.tsx`, `src/ui/components/WorldMap.tsx`, `public/art/world/map.png` (or a placeholder); Test `tests/ui/people-world.test.tsx`

- **People** (field gules):
  - person cards with a portrait (placeholder until art), role, age and an affinity field-fill
  - a small family tree of parents, siblings, spouse and children
  - the party marked with a banner
- **World** (field vert):
  - a pixel map of the six kingdoms with the current one marked; travel by tapping a kingdom or the list (both accessible)
  - holdings as small building charges with their level
  - businesses with their level pips
- [ ] **Step 1: Tests:** labels unchanged; the map's kingdoms are buttons with names; the tree lists the right relations. **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(ui): people, family tree and world map`.

### Task 8: Screen 9 — inventory and economy, plus the art pipeline

**Files:** Modify `GearSheet.tsx`; Create `src/ui/components/ItemIcon.tsx`, `src/ui/components/Portrait.tsx`, `public/art/items/*.png` (codixel, 16×16), `public/art/portraits/` (user key art or placeholders), `art/PROVENANCE.md`; Test `tests/ui/art.test.tsx`

- **Gear** (field purpure): equipment slots as a paper doll of three slots; item icons by weapon type and slot; prices in a ledger; soul-forged weapons with their name in or.
- **Portraits:** by race and sex (14). The user supplies key art (gate c); smaller pieces come from codixel with the user checking each step. Until then, marked placeholders.
- [ ] **Step 1: Tests:** Review Focus 5 (an unknown item id and a missing portrait both render the placeholder with alt text containing "placeholder"); `PROVENANCE.md` lists every file under `public/art/**` (test walks the folder). **Step 2:** FAIL. **Step 3:** Implement and make the art. **Step 4:** PASS. **Step 5: Commit** `feat(ui): gear sheet, item icons and portraits`.

### Task 9: Screens 1 and 10 — main menu and character creation, settings and save management; the death crest; motion

**Files:** Modify `TitleScreen.tsx`, `SlotsScreen.tsx`, `EarthDeathScreen.tsx`, `GoddessScreen.tsx`, `RebirthScreen.tsx`, `DeathScreen.tsx`, `EndingsScreen.tsx`, `BloodlineScreen.tsx`, `SettingsScreen.tsx`; Create `src/ui/motion.ts` (durations from tokens, all 0 under reduced motion except the 120 ms cross-fade); Test `tests/ui/menus.test.tsx`, `tests/ui/motion.test.ts`

- **Title:** the bloodline's latest arms large, the game name, plates for Continue, New Life, Endings, Bloodlines and Settings.
- **Goddess:** three gift cards as illuminated plates.
- **Rebirth:** the plain field of a new shield.
- **Death:** the full arms become the ending's crest; ending title in the display face; heir choices as small shields.
- **Endings:** a roll of arms (locked as blank shields).
- **Bloodline:** the roll of the line's arms, oldest first.
- **Settings:** plain rows with switches, each ≥ 44 px.
- **Motion:**
  - card arrival 180 ms
  - charge-added 400 ms (a charge "painted" in)
  - Age +1 press 80 ms
  - all honour reduced motion (Review Focus 4)
- [ ] **Step 1: Tests:** labels unchanged; motion durations come from `motion.ts` and are 0/120 under reduced motion. **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(ui): menus, opening, death crest, settings and motion`.

### Task 10: Audit, finish review and DESIGN.md

- [ ] **Step 1:** Run the impeccable `audit` playbook on every screen at 375×812 and 430×932, with large text on and off, and with reduced motion on and off. Fix findings test-first where behaviour is involved.
- [ ] **Step 2:** Dispatch the `impeccable-finish-reviewer` agent against the direction contract and the approved comp; fix its material findings in one pass.
- [ ] **Step 3:** Dispatch the `impeccable-documenter` agent to write `DESIGN.md` (and its sidecar) from the shipped build.
- [ ] **Step 4:** Check `art/PROVENANCE.md` covers every shipping raster, with placeholders listed as such.
- [ ] **Step 5:** Full suite, `npm run build`, browser walk through all ten screens with the save backup (`isekai-life/save.bak-plan7`).
- [ ] **Step 6: Commit** `docs(design): DESIGN.md and finish review`.

---

## Not in this plan

- animated sprites beyond the charge-painted moment (later)
- sound and music
- a dark/light theme switch (the night-sable ground is the theme)
- store screenshots and promo art (Plan 8)
