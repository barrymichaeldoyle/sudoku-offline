# Google Play Release

How to ship **Offline Sudoku** on Google Play, and what is left before the first
release. Package `com.barrymichaeldoyle.sudokuoffline`.

## Done (23 December 2026)

- **1.4.0 (version code 4)** is on the internal testing track, with no testers
  attached.
- **App links:** the app signing key's SHA-256 is in
  `public/.well-known/assetlinks.json` and deployed. Google's Digital Asset Links
  API returns the match.
- **Remove Ads:** `com.barrymichaeldoyle.sudokuoffline.remove_ads` is active at
  USD 2.99, with Google's local prices elsewhere.
- **Listing:** text and images are saved in all six languages. The icon, feature
  graphic and every `1-game` and `2-home` image are labelled as AI-made, because
  they contain the AI-generated cat. Label new images that contain it too.
- **Data safety:** now follows Google's AdMob disclosure (approximate location,
  crash logs, diagnostics, app interactions and device IDs, collected and shared)
  and covers EAS Insights and EAS Update.
- Storage and draw-over-apps permissions, which the app does not use, are
  blocked in `app.json`.

## Left before release

Version code 4 was approved on 24 December 2026 but has purchase bugs: do not
publish it. Version code 5 fixes them and was submitted the same day, for all
countries and ages 13 and up. Managed publishing is on, so nothing goes live by
itself.

1. **Publish** once Publishing overview lists **5 (1.4.0)** under "Changes ready to
   publish".
2. **Buy Remove Ads** on a real Android phone when one is available. No successful
   purchase has been tested on Android; the code was reviewed, unit tested, and run
   on an emulator with no store available.

## Once it is live

- Point Android visitors of `website/download.html` at Google Play, and mention
  Google Play in `website/index.html`.
- Link the AdMob app to its Play listing.
- Check that the Google Play button on a shared-link page opens the listing. That
  page is already deployed, so the button leads nowhere until release.

## Later releases

Give EAS a Google Play service account key once (`eas credentials -p android`),
then `pnpm release:android --auto-submit` builds and uploads. `eas.json` submits to
internal testing as a draft. Google accepts only draft releases by API until the
app has been published once; change `releaseStatus` to `completed` after that.

## Screenshots

`pnpm capture:play-screenshots <emulator serial> [apk]` captures phone and tablet
shots in every language and writes the images, icon and feature graphic to
`store/play/<locale>/images/`. The script header explains the APK it needs.
Captions are shared with the App Store set. `pnpm generate:screenshots play`
repeats only the framing step.
