# Sleepy Cat: notes for Claude

A tilt-the-room puzzle game. The game is plain web files in `web/` (see `README.md`), wrapped as
Android and iPhone apps with Capacitor. The owner is not a programmer: explain things in plain English.

## Rules

- Don't make a store build or upload anything until the owner says so. Save up changes and build in batches.
- Work in small steps: one change, `npm test`, try it in the browser, commit.
- Never commit signing keys, passwords or `.p8` files. `.gitignore` blocks the usual ones.
- Never regenerate levels people have already played. `npm run levels -- roomname` rebuilds only that room.
- If saved data changes shape, raise `save.v` in `web/game.js` and convert old saves.

## First-time setup on the Mac

Needs Node 24 or newer, Android Studio and Xcode.

1. Ask the owner for the app ID, in the style of their other app (for example `uk.co.name.sleepycat`).
   It is permanent once uploaded to a store. Put it in `appId` in `capacitor.config.json`, replacing
   `com.example.sleepycat`, BEFORE the next step. Google Play refuses `com.example`.
2. Run:

       npm install
       npx cap add android
       npx cap add ios
       npx capacitor-assets generate --iconBackgroundColor '#12444c' --splashBackgroundColor '#12444c'
       npx cap sync

3. Commit the new `android/` and `ios/` folders.

## Trying it

- Browser: `npm start`
- After any change in `web/`: `npx cap sync`, then
  - Android emulator: `npx cap run android`
  - iPhone simulator: `npx cap run ios`
- Check on a phone: text clear of the notch and the bottom bar, the Castle's small objects can be tapped,
  the Android back button, sound, the celebrations run smoothly, and progress survives closing the app.

## Test releases (only when asked)

- Raise the build number every time: `versionCode` in `android/app/build.gradle`, and
  `CURRENT_PROJECT_VERSION` in the Xcode project.
- Android: `npx cap sync && cd android && ./gradlew bundleRelease`, signed with this app's own upload key.
  The owner uploads the `.aab` to Play Console, Internal testing.
- iPhone: archive in Xcode (or `xcodebuild`) and upload with the owner's App Store Connect API key, for TestFlight.
- Write the "What's new" text.

## Before a public release

- The shop's packs and "Extra" cats show prices but are free. Connect them to Google Play Billing and Apple
  In-App Purchase, or hide them. The place to do it is marked "payment goes here" in `web/game.js`.
- Remove the "Test version" lines in `web/index.html` once payments work.
- Progress lives in the web view's localStorage. Move it to `@capacitor/preferences` before selling anything,
  so purchases can't be lost if the phone clears web data.
- Both stores need a privacy policy link, an age rating and screenshots.
