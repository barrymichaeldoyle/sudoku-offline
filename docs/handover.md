# Offline Sudoku — Current Handover

Living implementation and release-status summary. Last updated: 2026-12-14.

Historical MVP decisions remain in [`mvp-handoff.md`](./mvp-handoff.md), but
this file is the source of truth for what exists now. Product and growth work is
prioritized in [`ROADMAP.md`](./ROADMAP.md).

## Release state

- Product name: **Offline Sudoku**.
- Installed home-screen name: **Sudoku**.
- Live on the App Store: `1.3.0` (build 28, December 2026: logic-only puzzles,
  five languages, solution view, VoiceOver, window-size and iPad layout, notes
  a placed number rules out are blocked, over-the-air updates).
- Next: `1.4.0` (indigo and gold look, new icon and store screenshots, overlay
  and contrast fixes, Expo 58.1). Apple approved it with build 32, which waits
  for manual release (checked 2026-12-24). Build 32 lacks the fix for slow and
  interrupted Remove Ads purchases; build 38, on TestFlight, has it. The fix is
  JavaScript only on iOS.
  Don't publish an over-the-air update for `1.3.0` from `main`: the native code
  has changed since build 28.
- iOS: available on the App Store.
- Apple app ID: `6782209083`.
- Release mode: `automaticRelease: false` (manual after approval) in
  `store.config.json`. `1.3.0` was switched to release on approval.
- Android: live on Google Play since 2026-12-24 with `1.4.0` (version code 5).
  See [`PLAY_STORE_LAUNCH.md`](./PLAY_STORE_LAUNCH.md).
- No backend or account system. Core play and persistence are offline-first.
- Over-the-air updates: EAS Update is configured from `1.3.0` on. Builds on the
  `production` channel take updates published with
  `eas update --channel production --environment production`. The runtime
  version follows the app version, so an update only reaches builds with the
  same marketing version, and a version bump needs a store build first. Builds
  before `1.3.0` have no `expo-updates` and can't take updates. Native changes
  (new native modules, SDK upgrades, app config) always need a store build.

See [`APP_STORE_LAUNCH.md`](./APP_STORE_LAUNCH.md) for the operational release
checklist.

## How to work in this repo

- Read the exact Expo SDK 58 documentation before changing native or Expo APIs:
  https://docs.expo.dev/versions/v58.0.0/.
- Use pnpm. The stack is Expo SDK 58, Expo Router, React 19.3, React Native
  0.88, TypeScript, Zustand, SQLite, Tailwind 4, NativeWind 5, and
  `react-native-css`.
- Use wrapped components from `src/tw`; plain React Native components do not
  receive `className` at runtime.
- Keep native configuration in `app.json` and config plugins. The generated
  `ios/` and `android/` projects are not sources of truth.
- Verify app behavior on the iOS simulator or the Android emulator. Do not use the web target for app
  verification: the database migrations use `withExclusiveTransactionAsync`,
  which Expo SQLite does not support on web.
- Run `pnpm ci:check` for the complete static/unit test suite. Run native UI and
  integration checks with `pnpm ios` or `expo run:ios`.
- Commit or push only when asked.

## Current product

Players can:

- start Easy, Medium, Hard, or Expert puzzles;
- play a deterministic Daily Puzzle and extreme Daily Challenge offline;
- resume an active game with debounced SQLite autosave;
- use cell-first or number-first input, pencil notes, undo, erase, and hints;
- reveal one correct cell with a hint and continue solving immediately;
- configure mistake checking, highlighting, note cleanup, timer, haptics, and
  light/dark/system appearance;
- view aggregate stats, best times, mistake-free totals, daily streaks, and
  recent completed games filtered by Daily or difficulty, loading up to 100;
- reopen the retained solved board for a recent result;
- open in-app play guidance, support, privacy, and version information;
- share an exact puzzle or daily challenge through universal links with a time
  or mistake target to beat;
- opt into a locally scheduled daily reminder;
- purchase or restore the one-time `remove_ads` entitlement.

There are no interstitials and no ads on the board. Free users may see passive
native ads on completion and Stats. Rewarded ads are user-initiated for hints.
Hints remain available offline when an ad cannot load.

## Implemented systems

### Data and game domain

- SQLite opens through one shared client with WAL enabled.
- Ordered `PRAGMA user_version` migrations run inside exclusive transactions.
- Schema version 5 is current. Never edit a shipped migration; add the next
  numbered migration.
- Bundled packs cover easy, medium, hard, expert, daily, and challenge puzzles.
- Completed game rows are retained and drive the capped Recent Games section in
  Stats without an additional migration. It loads 10 at a time, filters in
  SQLite, and caps the visible list at 100.
- Daily progress is keyed by `(date_key, track)` where track is `daily` or
  `challenge`.

### Monetization

- `react-native-google-mobile-ads` is integrated.
- iOS uses production app/ad unit IDs and requests non-personalized ads.
- Android uses its own production AdMob app and three ad units. Register test
  devices through `EXPO_PUBLIC_AD_TEST_DEVICE_IDS` before tapping ads.
- `expo-iap` backs the non-consumable
  `com.barrymichaeldoyle.sudokuoffline.remove_ads` product.
- `IAP_ENABLED` is `true`; purchase and restore surfaces are visible to eligible
  users.
- The entitlement cache is the offline source of truth and is refreshed
  best-effort from the store.
- `expo-store-review` requests the native rating sheet after at least three
  completions across two sessions, with a 180-day app cooldown and suppression
  around rewarded-ad and purchase flows. The OS may still suppress a request.
- Development Settings includes a native review smoke test. It bypasses
  eligibility without changing production counters or cooldown state.

### Accessibility

- Board cells and controls expose spoken labels and important state.
- Dynamic Type remains enabled outside fixed board/keypad geometry; game
  overlays are width-capped and scrollable for large text and iPad.
- Home, Stats, and Settings reflow horizontal groups at accessibility text
  sizes instead of squeezing larger labels into fixed columns.
- Presented game overlays move screen-reader focus to their headings and support
  the accessibility escape gesture. Recent Games announces filtered result
  counts after its local query completes.
- Reduce Motion suppresses confetti and the existing board/control animations
  use reduced-motion-aware helpers.

### Localization and layout

- i18next with a typed English catalog in `src/i18n/locales/`; German, French,
  Spanish and Japanese are typed against it, and missing keys fall back to
  English. Japanese says ナンプレ, not the trademarked 数独.
- Hermes has no `Intl.PluralRules`, so `@formatjs/intl-pluralrules` is
  polyfilled. Times, dates, percentages and numbers go through the Intl helpers.
- `useLayoutSize` decides layout from the window, not the device or
  orientation: `large` (iPad type), `sideBySide` (board beside the controls),
  and compact chrome on short windows. This covers iPhone Duo folding and iPad
  multitasking windows.

### Dependency security

- Exact patch-level transitive overrides in `pnpm-workspace.yaml` remediate the
  current Expo/Jest toolchain advisories without upgrading beyond the Expo SDK
  58 compatibility set.
- Run `pnpm audit` after dependency changes and follow the removal policy in
  [`DECISIONS.md`](./DECISIONS.md) rather than leaving obsolete overrides.

### Notifications

- `expo-notifications` local scheduling is implemented.
- Reminders are opt-in and request OS permission only after user intent.
- The app opportunistically schedules the next relevant reminder and suppresses
  reminders after the current daily is complete.
- Notification taps route to today's Daily Puzzle.

See [`push-notifications.md`](./push-notifications.md) for behavior and test
details.

### Analytics

- Product events are written to the local `pending_events` queue.
- There is no remote product-event sink; `flushPendingEvents` remains a no-op.
- EAS Insights supplies privacy-conscious baseline usage/version adoption data.
- App Store Connect is the source for acquisition and conversion metrics.

### Store and sharing

- EAS Metadata reads localized Apple listing data from `store/locales/*.json`
  through `store.config.js`.
- Listings exist for en-US, de-DE, fr-FR, es-ES, es-MX (copy of es-ES) and ja.
- Store screenshots are generated from deterministic seeded app states. See
  [`APP_STORE_LAUNCH.md`](./APP_STORE_LAUNCH.md#generating-store-screenshots).
- `pnpm capture:screenshots` captures six iPhone and six iPad shots per store
  language from a Release simulator build into
  `assets/store/screenshots/<locale>/`. Captions live in
  `scripts/store-screenshot-captions.mjs`.
- `pnpm metadata:check` enforces Apple copy limits, a 100-byte keyword field, and
  the store copy punctuation rule.
- Universal links use `sudokuoffline.expo.app`; installed users open the exact
  puzzle and other users see a store landing page.

## Known gaps

- Product events are not available for funnel or retention analysis beyond the
  device-local queue.
- There is no achievement system.
- Translations are AI-made and have not had a fluent review.
- The iPhone Duo layout is unit-tested and checked on iPhone SE and iPad
  windows, but not on a Duo simulator (needs Xcode 27.1) or device.
- Android Play Billing, listing, compliance forms, submission
  profile, and platform QA are incomplete.
- Planned streak restore and challenge archive are not built; see
  [`retention-monetization.md`](./retention-monetization.md).

## Stable product constraints

- Core Sudoku must remain fully playable without network access.
- Never block app launch, game creation, saving, completion, stats, or basic
  hints on network work.
- Do not add forced ads, interstitials, or ads on the game board.
- Avoid accounts, subscriptions, remote puzzle fetching, and backend complexity
  until measured demand justifies them.
- Preserve existing SQLite data across upgrades.
