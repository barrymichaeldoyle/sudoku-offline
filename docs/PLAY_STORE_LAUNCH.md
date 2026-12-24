# Google Play Release

How to ship **Offline Sudoku** on Google Play, and what is left before the first
release. Package `com.barrymichaeldoyle.sudokuoffline`.

## Done (23 December 2026)

- **1.4.0 (version code 4)** is on the internal testing track. No testers are
  attached yet, so nobody can install it.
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

## Left before release, in order

1. **Testers:** attach a tester list under Testing > Internal testing, and add
   your Google account under Settings > License testing.
2. **Test on a device** from the internal testing link: buying, restoring after a
   reinstall, the slow test card (it must not remove ads until it clears), and
   that a shared link opens the app.
3. **Publish:** 1.4.0 was submitted for production review on 24 December 2026, for
   all countries and ages 13 and up. Managed publishing is on, so once Google
   approves it, press Publish in Publishing overview to go live. If the device
   test fails, don't publish; upload a fixed build instead.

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
