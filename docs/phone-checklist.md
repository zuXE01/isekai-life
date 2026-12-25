# Phone release checklist

Record the build, device, OS, font size, steps and actual result for each run. Use disposable saves. All device checks remain open.

## Debug build

Install JDK 21 and Android SDK platform 36 with platform tools. Set JAVA_HOME and ANDROID_HOME. From the project root run

```powershell
npm run build
npx cap sync android
Set-Location android
.\gradlew.bat assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

## Physical device

- [ ] Cold start offline. Check the approved shield, splash, status bar and safe areas. Rotate and confirm portrait orientation.
- [ ] Play from rebirth to an ending. Continue as an heir and verify the archive and ancestral shield after reopening.
- [ ] With a choice pending, press Home, kill the background process and reopen. Confirm the year, options and action points survive. Repeat in a dungeon and after a reward. Check for duplicate loot or gold.
- [ ] Use Android Back in every tab, dialog, dive, opening, death and home screen. Check that pending choices survive.
- [ ] Switch slots and restart. Confirm isolated lives and shared settings. Upgrade over a prior test save and verify migration.
- [ ] In airplane mode check revive, reroll and shop. No hangs, accidental rewards or blocked ending.
- [ ] Test largest system text, in-game large text and reduced motion. Check long names, castle targets and the last choice on short screens.
- [ ] Measure cold start and tap-to-feedback on a low-end phone with a long chronicle. Target under 100 ms for taps.
- [ ] After SDK integration use test accounts and test ads. Check cancellation, interrupted callbacks, exactly one revive, second reroll, ad removal, restore and refunds. Verify locked slots retain their saves.

## Publisher release

Confirm the application ID and listing, privacy URL, SDK disclosures and pricing. The owner creates and backs up the upload key privately. Example for a new key only, from android

```powershell
keytool -genkeypair -keystore "$HOME/isekai-upload.jks" -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

Set storeFile (absolute path with forward slashes), storePassword, keyAlias and keyPassword in the ignored android/keystore.properties. Keep credentials out of chat and version control. Run .\gradlew.bat bundleRelease and verify signing before the owner uploads the bundle. Build iOS separately on a Mac with Xcode.
