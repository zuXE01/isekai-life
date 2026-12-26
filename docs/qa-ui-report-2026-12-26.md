# Isekai Life: interface QA report, 26 December 2026

⚠️ DEGRADED: single-context (no separate reviewers were used, because none were asked for)

Method: impeccable's `audit` (technical) and `critique` (design) playbooks.
Tested version: branch `ui-polish`, which is `plans-5-to-8` at `f1a5deb` plus the uncommitted interface changes.
The reviewer also made those interface changes, so a second opinion on the design scores is worthwhile.

## Update, same day: all 20 findings addressed

The fixes and a polish pass are on the `ui-polish` branch, not yet merged. The findings below describe the game before them. Some results:

- Space for the story at age 45: 232 px at 360×640 (was 130) and 114 px at 320×568 (was 36).
- The World menu for a penniless adult: under one screen (was nine).
- 35 banners are WebP now: 1.8 MB instead of 12.9 MB.
- The 50 childhood race events and 4 Earth-myth events have a second answer. 193 of 614 events (was 247) still have one answer, and 154 of those can appear by age 10.

## Result

| | Score | Rating |
|---|---|---|
| Technical audit | **15/20** | Good |
| Design review | **24/40** | Acceptable |

**20 findings:** 0 blocking, 4 major, 11 minor, 5 polish. No page errors appeared on any tested screen.

The game is solid and looks like itself. What holds it back is explanation: it hides risks, some locks give no reason, and new players aren't told how it works.

## Major (P1): fix before release

### 1. Duels hide how dangerous they are
- **Where:** Adventure → Duels. `src/engine/actions.ts:333`, `src/engine/combat.ts:130`
- **What happens:** The button says only "Duel Tamsin, the Brisk · 3 AP". It leaves out the opponent's power, the prize, and that losing costs 10 to 25 health before any reductions. At low health a loss can end the life. Bosses show their power and story fights warn you; duels do neither.
- **Fix:** Show "Their power 25 · yours 49 · win 10 gold", and reuse the "This could kill you" warning from story cards.
- **Command:** `/impeccable clarify`

### 2. Some locks don't say why
- **Where:** Adventure button before age 15 (`LifeScreen.tsx:148`); guilds (`actions.ts:318`); jobs (`jobs.ts:29`)
- **What happens:** The Adventure button is greyed out, and its reason is a hover tooltip that phones never show. Guilds and some jobs say only "Requirements not met", although the game knows the answer (for example, Magic 30, or Karma 0 or lower).
- **Why it matters:** This breaks the game's own rule: "Show why, not just no".
- **Fix:** Put "From age 15" under the button, and name the missing stat.
- **Command:** `/impeccable clarify`

### 3. New players are never taught the game
- **Where:** First life, ages 0 to 5
- **What happens:** AP, standing, favour, tier and "Dormant" appear without explanation. The only AP explanation is folded inside Routine. At age 0, Train offers three usable actions: Rest, Pray and Defy the goddess.
- **Fix:** Add one-line hints the first time each idea appears, and write "action points" in full the first time.
- **Command:** `/impeccable onboard`

### 4. The World menu is a nine-screen scroll of mostly locked things
- **Where:** World. `src/ui/components/WorldSheet.tsx`
- **What happens:** It is 8.9 phone screens tall. A newborn sees 31 of its 37 buttons disabled; a 45-year-old sees 23. Every locked shop still gets a full picture and description.
- **Fix:** Show what's available first and fold the rest into "Locked (8)", as Train already does with schools.
- **Command:** `/impeccable distill`

## Minor (P2): fix in the next pass

| # | Finding | Where | Fix |
|---|---|---|---|
| 5 | **The Economy tab lists family deaths.** It searches the diary for "rent", which also matches "pa**rent**", "app**rent**ice" and "diffe**rent**". "Garrick, your parent, died." appears as money news. In the four saves checked, 12 of its 15 lines were wrong; the other three were about renting land. | `Journal.tsx`, Economy tab | Match whole words, or tag money entries when they are written |
| 6 | **Journal tabs jump away from your finger.** The menu shrinks to fit each tab, so the tabs move by up to 377 px. | `Journal.tsx`, `base.css` | Keep Journal and Powers at one fixed height |
| 7 | **Powers and Journal overlap.** Both have Skills and Classes, and one says "Paths" where the other says "Pathways". Together they hold 17 tabs. | `Powers.tsx`, `Journal.tsx` | Powers = what I can become; Journal = what happened. Use one word for paths |
| 8 | **Bookkeeping opens each year's story.** "Tamer · +20 XP from yearly practice." is the first line of the year. At age 45 it was 33 of 179 diary lines. | `src/engine/director.ts:80`, `Chronicle.tsx` | Move it below the story, or show only level-ups |
| 9 | **Little story fits on small phones.** Space for it is 130 px at 360×640, 83 px there with larger text, and 36 px at 320×568. | `LifeScreen.tsx` | Shrink the shield and header further on short screens |
| 10 | **Keyboard and screen-reader users lose their place.** After an action, focus drops to the page instead of staying on the button. Changing screens doesn't move focus to the new title. | `ActionSheet.tsx`, `Library.tsx` | Keep focus on the used button; focus the heading on a new screen |
| 11 | **"Save failed" is dimmed behind event cards** and its Retry button can't be pressed there. Play continues, so nobody gets stuck, but the warning is easy to miss. | `App.tsx` | Also show the warning inside the open card or menu |
| 12 | **The gift reveal can't be skipped by keyboard.** Enter and Space do nothing, and Escape closes it before you see your gift. | `Pull.tsx` | Let all three jump to the result |
| 13 | **Many events have only one answer:** 247 of 614 in the content files. In one test childhood it was 12 of 21 events before age 10. | `src/content` | Add a second choice to the common childhood events first |
| 14 | **A permanent choice has two equal gold buttons:** "Accept for life" and "Ask again · once". | `ClassReveal.tsx` | Keep one gold; outline the other |
| 15 | **Pictures are much heavier than needed.** 27 banners take 10.8 MB; a WebP test at quality 85 brought them to 1.5 MB. All art is about 17 MB. | `public/art` | Convert banners to WebP and compare them by eye |

## Polish (P3)

16. "the Mistral Coast" starts sentences and headings with a small letter.
17. Powers shows raw labels: "skill · 0/4", "magic · 0/4".
18. Dungeons can read "Threat F" beside "Needs rank A", which look contradictory.
19. Train's "Available" filter switches itself off each time the menu closes.
20. The page has no main landmark, which screen readers use to jump to the content.

## Technical audit

| Area | Score | Main point |
|---|---|---|
| Accessibility | 3/4 | No contrast failures or unlabelled controls reported; focus handling needs work |
| Performance | 3/4 | Menus open in 59 to 154 ms with the processor slowed 4×; art is heavy |
| Colours and theme | 3/4 | Core colours are shared, but 115 lines still use fixed values, many of them rarity effects |
| Screen sizes | 3/4 | No sideways overflow at 320 px with larger text; the story gets squeezed |
| Implementation | 3/4 | One real logic bug (5) and duplicated menus |

Impeccable's detector raised three points: two gradient texts and one bounce, all in ability rarity and reveal effects. They are deliberate and fit the game, so they are not counted.

## Design review

| Heuristic | Score | Reason |
|---|---|---|
| Shows what is happening | 3 | Results are clear; save warning can be hidden (11) |
| Plain language | 2 | Unexplained terms (3) |
| Control and freedom | 3 | Good exits; reveal can't be skipped by keyboard (12) |
| Consistency | 2 | Overlapping menus and names (7) |
| Prevents mistakes | 2 | Hidden duel risk (1) |
| Recognise, not remember | 2 | 17 tabs and vague locks (2, 7) |
| Fast for regulars | 3 | Routine is strong; filter resets (19) |
| Clean and focused | 3 | World is the exception (4) |
| Recovers from errors | 3 | Broken saves are kept and explained |
| Help | 1 | Almost none (3) |

**Does it feel like its own game?** Yes. The growing coat of arms, dry humour and pixel reveals belong to this game. The menus are the most generic part.

### How three players would fare
- **First-timer:** meets AP, favour and standing with no help, then a mostly locked World menu (2, 3, 4).
- **One-handed phone player:** good button sizes and bottom controls, but moving Journal tabs and long scrolling (4, 6).
- **Screen-reader player:** labels are good; losing focus after each action is tiring (10, 12, 20).

## What works well
- Every tested button, menu and field is at least 44 px, except the Train search box, which is one pixel short.
- A damaged save shows a clear message and is kept.
- With storage full, play continues and says so.
- Keyboard focus is clearly visible, and Escape closes menus and returns to the button that opened them.
- Dungeon runs and death screens are clear, focused and in character.

## Suggested order
1. `/impeccable clarify`: findings 1, 2, 16, 17, 18
2. Fix the Economy tab: finding 5
3. `/impeccable distill`: findings 4, 7
4. `/impeccable onboard`: finding 3
5. `/impeccable harden`: findings 10, 11, 12, 20
6. `/impeccable layout`: findings 6, 9, 14
7. `/impeccable optimize`: finding 15
8. Story and content pass: findings 8, 13, 19
9. `/impeccable polish`

## What was tested
- Title, settings, endings, new life, life screen, all five menus, Routine, Profile, all 17 Powers and Journal tabs, event card, class ceremony, a two-floor dungeon run, death, and continuing as an heir.
- 390×844 throughout, with spot checks at 320, 360 and 1280 px wide and with larger text.
- Accessibility scans with axe-core, keyboard use, a damaged save, full storage, and menu speed on the production build.

## Not tested
- A real phone or the Android app, and a real screen reader.
- The unsaved work from another session in the main folder (the lore pages).
- Higher-calling cinematics, monster evolution, the purchase shop, and each race and class.
- Game balance and story logic, which `qa-report-2026-12-25.md` covers.

Pictures are in [qa-ui-2026-12-26](qa-ui-2026-12-26/).
