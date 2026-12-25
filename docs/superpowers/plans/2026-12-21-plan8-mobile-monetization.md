# Isekai Life — Plan 8: Mobile Release & Monetization Hooks

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The game runs as an installable Android app that keeps every save safe when the phone pauses, rotates, runs low on memory or is closed. Fair monetization hooks are in place: a rewarded revive once per life, a second goddess reroll, and one-time purchases for removing ads, cosmetic shield frames and extra bloodline slots. None of them change stats. Real ad and store accounts are wired only once the user supplies them. iOS is prepared but needs a Mac to build.

**Architecture:**
- **Native shell:** Capacitor 8 wraps the existing Vite build.
- **Native-only code lives in `src/platform/`:**
  - `preferencesStore.ts`: a SaveStore on `@capacitor/preferences`
  - `lifecycle.ts`: pause and resume, and the back button
  - `ads.ts`, `purchases.ts`: interfaces with a web no-op implementation and a native implementation chosen at startup
- **The engine stays pure.** Entitlements are read only by the UI and the store, never by the engine, and a test enforces that.

**Tech Stack:** adds `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `@capacitor/ios`, `@capacitor/preferences`, `@capacitor/app`, `@capacitor/splash-screen`, `@capacitor/status-bar` (versions pinned at install to the current major); later, once the user has accounts, an AdMob plugin and a billing plugin chosen in Task 6.

**Specs:**
- `docs/specs/2026-12-19-systems-design.md`:
  - §2: Capacitor, a SaveStore interface over Preferences
  - §15: monetization, the exact list
  - §16: slots
  - §19: tests
- `PRODUCT.md` (mobile-first, fair).
- Plan 6B's slots and settings.
- Plan 7's shield frames, which are drawn as cosmetic bordures outside the arms.

## Global Constraints

- **Earlier plans still hold.**
- **No pay-to-win (systems §15).** Nothing bought or watched may change:
  - stats, gold, items, XP, action points or odds
  - which events or endings are possible
  - The only allowed effects are listed below.
  - `tests/engine/purity.test.ts` fails if any file under `src/engine/**` imports from `src/platform/ads|purchases` or reads `entitlements`.
- **Rewarded revive:**
  - Once per life (`life.flags.revived`).
  - Offered on the Death screen only when all of these hold:
    - the cause is not `old_age`
    - the cause is not an Ascension ending
    - the life is not an heir continuation at age 0
  - Watching a full rewarded ad continues the life:
    - `alive true`, health 30
    - `deathCause` cleared
    - `endingId` cleared, and the ending is not unlocked
    - log `"You woke, gasping. The goddess looked away, just this once."`
  - A failed or skipped ad changes nothing.
  - With Remove Ads owned, the revive is a plain button with no ad.
  - The engine function is `reviveLife(state): GameState`. It is pure and needs no ad knowledge; the store calls it after the ad reports a reward.
- **Second goddess reroll:**
  - Plan 6B allows 1 reroll. A rewarded ad (or Remove Ads) adds exactly 1 more per opening (`origin.rerolls` may reach 2).
  - Implemented as `rerollOffers(origin, content, { extra: true })`.
- **Interstitials:**
  - At most one per 3 deaths, never during an opening, and never within 5 minutes of the last one.
  - Never with Remove Ads.
  - Never before the player's 2nd life.
- **Entitlements:** `{ removeAds: boolean, frames: string[], extraSlots: 0 | 3 }`.
  - Stored in `isekai-life/entitlements`, and restored from the store on launch (the native purchase plugin's restore call).
  - Extra slots raise the slot count from 3 to 6.
  - Frames are cosmetic bordures around the shield on the Title, Death and Bloodline screens.
  - **Products:**

    | product id | price tier | unlocks |
    |---|---|---|
    | `remove_ads` | the user sets the price in the console | `removeAds` |
    | `frames_gilded` | | frames `gilded`, `thorned`, `starlit` |
    | `bloodline_slots` | | `extraSlots 3` |

- **Saves on the phone:**
  - **Store:** `preferencesStore` implements `SaveStore` on Preferences. It is chosen when `Capacitor.isNativePlatform()`, otherwise `localSaveStore`.
  - **First native launch:** existing `localStorage` data is copied into Preferences once (the WebView's storage may already hold saves from a sideloaded web build), with the flag `isekai-life/migrated-native`.
  - **Persist ordering** (the Plan 1 deferred minor):
    - The store queues writes so that a newer state is never overwritten by an older one finishing late.
    - Each write carries a sequence number.
    - Stale writes are dropped.
  - **Pause:** on `pause` the store flushes the queue (awaits the last write).
  - **Failed saves:** a save failure shows `"Couldn't save. Your progress is kept in memory; free some space and try again."` with a Retry button (the Plan 1 silent-failure minor).
- **Android behaviour:**
  - portrait only; `minSdk` 24; `targetSdk` as Capacitor 8's template sets it
  - app id `com.isekailife.game` (the user may change it before the first upload, never after)
  - **Back button:**
    1. closes an open sheet or dialog
    2. on the life screen, opens the Menu
    3. on the Title, exits
  - Safe areas use `env(safe-area-inset-*)`; the status bar matches `#15121c`.
- **iOS:** `npx cap add ios` is run and committed so the project exists. Building, signing and TestFlight need a Mac and an Apple developer account: documented, not done.
- **Stop points (ask the user; never do these alone):**
  - creating any AdMob, Play Console or Apple account
  - entering their ad unit ids or keys
  - signing keys and keystore passwords (the user generates and keeps them; never committed)
  - uploading to any store
  - the privacy policy URL (the user hosts it)

## Review Focus

1. **App killed right after Age +1:** the next launch shows that year, not the one before. *(Task 2 test: write queued, `pause` flushed, reload)*
2. **Two quick taps where the first save resolves after the second:** the stored save is the second state. *(Task 2 test)*
3. **Revive from a death that unlocked an ending:** the ending is not unlocked and the bloodline does not gain an ancestor; a second death in the same life offers no revive. *(Task 4 test)*
4. **Offline or ad failure:** the revive and reroll buttons show `"Not available right now"` and the death proceeds normally; no crash, no partial state. *(Task 4 test)*
5. **A refunded purchase:** restore on next launch removes the entitlement; slots 4–6 stay readable (never deleted) but become locked, and Continue still works if the last played slot was one of them. *(Task 5 test)*

---

### Task 1: Capacitor shell and Android project

**Files:** Modify `package.json` (dependencies, scripts `cap:sync`, `android`), `vite.config.ts` (`base: './'`), `index.html` (viewport-fit=cover, theme-color); Create `capacitor.config.ts`, `android/` (generated), `ios/` (generated), `docs/mobile.md`; Test `tests/platform/config.test.ts`

- [ ] **Step 1: Test:** `capacitor.config.ts` has `appId 'com.isekailife.game'`, `webDir 'dist'`, splash background `#15121c`; `index.html` has `viewport-fit=cover`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implement the shell.**
  - Install the packages.
  - Run `npx cap init` (values above), then `npm run build && npx cap add android && npx cap add ios`.
  - Lock the orientation to portrait in `AndroidManifest.xml`.
  - Add the status bar and splash config.
- [ ] **Step 4:** PASS. Also run `npx cap sync android`. **Expected:** `Sync finished`.
- [ ] **Step 5:** Write `docs/mobile.md`, which covers:
  - how to open in Android Studio
  - how to run on a device with USB debugging
  - what iOS needs (Mac, Xcode, Apple account)
- [ ] **Step 6: Commit** `feat(mobile): capacitor shell for android and ios`.

### Task 2: Saves on the phone

**Files:** Create `src/platform/preferencesStore.ts`, `src/platform/writeQueue.ts`; Modify `src/platform/save.ts` (store selection, native migration), `src/store/game.ts` (queue, flush, failure state), `src/ui/App.tsx` (failure banner); Test `tests/platform/writeQueue.test.ts`, `tests/platform/preferencesStore.test.ts` (Preferences mocked at the module boundary), `tests/ui/save-failure.test.tsx`

**Interfaces:** Produces `createWriteQueue(write: (k, v) => Promise<void>) → { enqueue(k, v, seq), flush(): Promise<void> }`, `preferencesStore: SaveStore`, `selectStore(): SaveStore`.

- [ ] **Step 1: Tests:** Review Focus 1 and 2; one-time localStorage copy (runs once, keeps localStorage untouched); a rejected write shows the banner and Retry re-sends the latest state.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS (full suite).
- [ ] **Step 5: Commit** `feat(platform): ordered, flushed saves on the phone`.

### Task 3: App lifecycle, back button and safe areas

**Files:** Create `src/platform/lifecycle.ts`; Modify `src/ui/App.tsx`, `src/ui/base.css` (safe-area padding on header and footer), `src/ui/kit/Sheet.tsx` (register for back); Test `tests/platform/lifecycle.test.ts`

- [ ] **Step 1: Tests:**
  - `pause` calls flush
  - back with an open sheet closes it
  - back on the life screen opens the Menu
  - back on the Title calls `App.exitApp` (mocked)
  - the footer's computed padding-bottom uses the safe-area variable
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(mobile): pause saves, back button and safe areas`.

### Task 4: Ads interface, revive and extra reroll

**Files:** Create `src/platform/ads.ts` (`AdService { ready(kind), showRewarded(): Promise<'rewarded'|'skipped'|'failed'>, showInterstitial(): Promise<void> }`, `webAds` no-op that reports `failed`, `testAds` for tests), `src/engine/revive.ts` (`reviveLife`), `tests/engine/purity.test.ts`; Modify `src/store/game.ts` (`revive()`, `extraReroll()`, interstitial pacing), `src/engine/origin.ts` (`extra` option), `DeathScreen.tsx`, `GoddessScreen.tsx`; Test `tests/engine/revive.test.ts`, `tests/store/ads.test.ts`

- [ ] **Step 1: Tests:**
  - every revive rule, including Review Focus 3 and 4
  - interstitial pacing: 3 deaths, 5 minutes, never in an opening, never in life 1
  - Remove Ads skips every ad
  - the purity test (it scans `src/engine/**` imports and the text `entitlements`)
- [ ] **Step 2:** FAIL. **Step 3:** Implement with `webAds` as the default. **Step 4:** PASS. **Step 5: Commit** `feat: rewarded revive and extra reroll behind an ad interface`.

### Task 5: Purchases interface and entitlements

**Files:** Create `src/platform/purchases.ts` (`PurchaseService { products(), buy(id): Promise<'bought'|'cancelled'|'failed'>, restore(): Promise<string[]> }`, web no-op, test fake), `src/platform/entitlements.ts`, `src/ui/screens/ShopScreen.tsx` (from Title and Settings: three products with plain descriptions and a Restore purchases button); Modify slot count (Plan 6B) to read `extraSlots`, `ShieldView` frames (Plan 7); Test `tests/platform/entitlements.test.ts`, `tests/ui/shop.test.tsx`

- [ ] **Step 1: Tests:**
  - each product unlocks only its entitlement
  - restore rebuilds entitlements from owned ids
  - Review Focus 5
  - a frame never changes `armsFor` output (frames sit outside the arms)
  - the Shop shows `"Not available on this device"` on web
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat: one-time purchases and entitlements`.

### Task 6: Real ad and billing plugins — **stop point**

- [ ] **Step 1:** Ask the user:
  - whether they have (or want to create) an AdMob account and a Google Play Console account
  - the ad unit ids
  - the product ids or prices
  - the privacy policy URL

  **Do not continue until they answer.** If they want to wait, skip to Task 7 with the no-op services; the build ships without ads.
- [ ] **Step 2:** With answers, research the current maintained Capacitor AdMob and billing plugins. Present the choice with licence and last release, and get the user's OK before installing.
- [ ] **Step 3:** Implement `nativeAds` and `nativePurchases` behind the Task 4/5 interfaces.
  - Google's test ad unit ids are used in debug builds.
  - The user's real ids are read from `android/local.properties` (git-ignored), never committed.
  - Consent uses the UMP consent form, as AdMob requires for EEA/UK users.
- [ ] **Step 4:** Device test with test ads: a rewarded revive and a test purchase with a licence-tester account the user sets up.
- [ ] **Step 5: Commit** `feat(mobile): admob and play billing`.

### Task 7: Icons, splash, store listing kit and phone checklist

**Files:** Create `art/app-icon/` (from the Plan 7 shield via codixel, user-approved), `android/app/src/main/res/*` (generated with `@capacitor/assets`), `docs/store-listing.md` (title, short and full description, content rating answers draft, data safety form draft: saves are local, no account; ads per Task 6), `docs/phone-checklist.md`

- [ ] **Step 1:** Generate icons and splash, then run `npx cap sync android`. **Expected:** sync finished.
- [ ] **Step 2:** Build a debug APK with `cd android && ./gradlew assembleDebug`. **Expected:** `BUILD SUCCESSFUL`; the APK is at `android/app/build/outputs/apk/debug/`.
- [ ] **Step 3:** Ask the user to install it on their phone. Walk the checklist together:
  - cold start
  - play a life
  - press Home mid-year, then kill the app and reopen: the year is kept
  - rotate (stays portrait)
  - back button in each place
  - airplane mode revive (Review Focus 4)
  - large system font
  - low-end device speed (taps under 100 ms)
- [ ] **Step 4:** Fix findings test-first.
- [ ] **Step 5:** Release build and signing. The user generates the keystore (`keytool …`, the command given to them, never run with their password by me). The signing config reads from `android/keystore.properties`, which is git-ignored. Build `bundleRelease`. **Expected:** an `.aab` file. Uploading is the user's step.
- [ ] **Step 6: Commit** `chore(mobile): icons, splash, listing kit and phone checklist`.

---

## Not in this plan

- iOS builds and App Store submission (need a Mac)
- cloud saves, accounts, analytics SDKs
- subscriptions, currency packs, loot boxes, energy timers (never; not fair)
- push notifications
- localisation
