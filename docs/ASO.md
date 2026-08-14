# App Store Optimization Strategy

Last reviewed: 2026-08-14

Submitted product name: **Offline Sudoku**

The name changed immediately before the 1.0.0 submission. Earlier naming
examples in this document are retained as research history, but they are not
current copy. `store/locales/en-US.json` is the source of truth for the live
Apple listing, and [`ROADMAP.md`](./ROADMAP.md) owns future experiments.

This document defines the ASO strategy for the Sudoku mobile app. It should be
used by future agents when creating store listings, screenshots, app metadata,
release notes, landing pages, ad copy, and experiments.

The product promise is:

> A clean, offline-first Sudoku app with no ads while you play.

Ad model (decided 2026-06-19): there are **no forced ads** — no interstitials, no
banners, nothing during or between puzzles. The only ads are user-initiated
*rewarded* ads the player chooses to watch for a clear benefit (e.g. an extra
hint). Premium ("Remove Ads") removes those prompts entirely.

Important: because optional rewarded ads still exist, do **not** describe the app
as "ad-free" or "no ads". Use accurate, stronger-than-before wording like:

> No interstitial ads.

or:

> No ads while solving — ads only when you choose to watch one.

---

# Official Store Metadata Limits

Verify these before final submission because store rules can change.

## Apple App Store

Current official limits:

- App name: 30 characters
- Subtitle: 30 characters
- Promotional text: 170 characters
- Description: 4000 characters
- Keywords: 100 bytes, comma-separated, no spaces unless part of a phrase

Official references:

- https://developer.apple.com/app-store/product-page/
- https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/
- https://developer.apple.com/app-store/product-page-optimization/
- https://developer.apple.com/app-store/custom-product-pages/

## Google Play

Current official limits:

- App name/title: 30 characters
- Short description: 80 characters
- Full description: 4000 characters

Official references:

- https://support.google.com/googleplay/android-developer/answer/9859152
- https://support.google.com/googleplay/android-developer/answer/13393723
- https://support.google.com/googleplay/android-developer/answer/9898842
- https://support.google.com/googleplay/android-developer/answer/4448378
- https://support.google.com/googleplay/android-developer/answer/9867158

---

# Positioning

## Primary positioning

**Offline Sudoku** is a calm, clean Sudoku app designed to work anywhere.

Core differentiators:

- Works offline
- No ads while playing
- Clean classic Sudoku
- Daily puzzles
- Pencil notes
- Hints
- Stats and streaks
- Dark mode
- Fast, distraction-free gameplay

## Target users

Primary users:

- Casual Sudoku players
- People searching for offline puzzle games
- Users annoyed by intrusive ads
- Daily puzzle/streak users
- Older users who want a readable, simple board
- Commuters/travellers with unreliable internet

## Main promise

Use this often:

> Classic Sudoku that works offline, with no ads while you play.

## Tone

The brand tone should be:

- Calm
- Clear
- Trustworthy
- Uncluttered
- Non-gimmicky
- Respectful

Avoid:

- Casino-like language
- Overhyped claims
- Fake urgency
- Emoji-heavy copy
- "Best", "#1", "top-rated" unless provably allowed and sourced
- Misleading "ad-free" claims if ads exist anywhere

---

# Naming Strategy

Current submitted name:

```text
Offline Sudoku
```

Pros:

- Very clear
- Strong search intent
- Immediately communicates the offline feature
- Good for store search

Cons:

- Generic
- Harder to own as a brand
- May be unavailable or difficult to defend
- Users may assume no ads at all

The submitted name keeps the same keyword intent. Keep the store promise honest:

```text
Offline Sudoku
Classic puzzles, no Wi-Fi needed
```

Alternative brandable names if needed:

```text
QuietGrid: Offline Sudoku
Pencilmark: Offline Sudoku
Ninewise: Offline Sudoku
StillGrid: Offline Sudoku
ClearGrid: Offline Sudoku
```

Historical fallback considered before `Offline Sudoku` was submitted:

```text
QuietGrid: Offline Sudoku
```

---

# Keyword Strategy

## Primary keyword themes

Highest priority:

- sudoku
- offline sudoku
- sudoku offline
- classic sudoku
- daily sudoku
- sudoku puzzle
- number puzzle
- logic puzzle

Secondary:

- brain game
- puzzle game
- pencil notes
- sudoku hints
- dark mode sudoku
- no wifi games
- offline puzzle
- daily puzzle

Long-tail intent:

- sudoku without internet
- sudoku no wifi
- sudoku no ads while playing
- classic sudoku offline
- daily sudoku offline
- relaxing sudoku
- calm sudoku

## Apple keyword field principles

Apple has a dedicated 100-byte keyword field.

Rules:

- Do not duplicate words already in app name/subtitle unless testing proves value.
- Do not include competitor app names.
- Do not use plurals where singular is already included.
- Do not use spaces after commas.
- Do not include "app" or category names unless strategically useful.
- Do not keyword-stuff visible copy.

Current Apple keyword field for `Offline Sudoku`:

```text
logic,brain,notes,hints,wifi,relaxing,grid,pencil,expert,easy,hard,game,free,dark,travel,9x9,night
```

This uses 98 of 100 bytes. It avoids exact words already present in the title
and subtitle, while supporting honest combinations around hints, pencil notes,
difficulty, dark mode, and offline play.

**Revised 2026-08-14.** Dropped `beginner` (duplicates `easy` at twice the byte
cost), `training` (only useful in "brain training", a stretch for sudoku
intent), and `focus` and `mind` (brand tone, not queries). Added `free`, `dark`,
`night`, `travel`, and `9x9`: real search intent, and neither `dark` nor `night`
was indexed anywhere despite dark mode being a listed secondary theme.

## Google Play keyword principles

Google Play has no separate keyword field.

Use natural repetition in:

- Title
- Short description
- Full description
- Screenshot captions

Do not create word blocks like:

```text
sudoku, sudoku puzzle, sudoku offline, sudoku daily, sudoku classic...
```

Google explicitly discourages keyword stuffing and irrelevant word lists.

---

# Archived Pre-Submission Store Listing Draft

This section records the earlier `Sudoku Offline` draft. Do not push it over the
submitted metadata. Use `store/locales/en-US.json` for Apple and update the
Google draft to the Offline Sudoku brand as part of roadmap task BF-203.

## Apple App Store

### App name options

Option A:

```text
Sudoku Offline
```

Length: 14 characters

Option B:

```text
Sudoku Offline: Classic
```

Length: 23 characters

Option C:

```text
QuietGrid: Offline Sudoku
```

Length: 25 characters

### Subtitle options

If app name is `Sudoku Offline`:

```text
Classic daily number puzzles
```

Length: 28 characters

Alternative:

```text
No Wi-Fi classic puzzles
```

Length: 25 characters

Alternative:

```text
Calm classic number game
```

Length: 25 characters

### Promotional text

```text
Play clean classic Sudoku anywhere. Works offline, with daily puzzles, pencil notes, hints, stats, dark mode, and no ads while you solve.
```

### Short description-style opening

Apple does not have a Play-style short description, but the first lines of the
description matter.

Recommended opening:

```text
Sudoku Offline is a clean, calm Sudoku app that works anywhere — no Wi-Fi needed.

Play classic 9x9 Sudoku puzzles with pencil notes, hints, daily challenges,
stats, streaks, dark mode, and no ads while you solve.
```

### Full description draft

```text
Sudoku Offline is a clean, calm Sudoku app that works anywhere — no Wi-Fi needed.

Play classic 9x9 Sudoku puzzles with pencil notes, hints, daily challenges,
stats, streaks, dark mode, and no ads while you solve.

Designed for focused solving
- No ads during gameplay
- Clean, readable Sudoku board
- Fast number input
- Pencil notes
- Undo and erase
- Highlight rows, columns, boxes, and matching numbers
- Optional mistake checking
- Auto-save progress

Play every day
- Daily Sudoku puzzle
- Daily streaks
- Completion stats
- Best times by difficulty
- Mistake-free tracking
- Shareable results

Works offline
- Start puzzles without internet
- Continue games offline
- Play daily puzzles offline
- View stats offline
- Change settings offline

Choose your challenge
- Easy
- Medium
- Hard
- Expert

Comfortable to use
- Light mode
- Dark mode
- Haptics toggle
- Timer toggle
- Large, clear numbers
- Calm visual design

Sudoku Offline is made for people who want a simple, respectful Sudoku app:
classic puzzles, offline play, and no interruptions while solving.
```

---

# Google Play Listing Draft

## App name

Preferred:

```text
Sudoku Offline
```

Alternative:

```text
Sudoku Offline Classic
```

Alternative if brandable:

```text
QuietGrid Sudoku Offline
```

## Short description

Must be 80 characters or less.

Recommended:

```text
Classic Sudoku puzzles offline, with no ads while you play.
```

Length: 62 characters

Alternatives:

```text
Play classic Sudoku offline with daily puzzles and pencil notes.
```

```text
Clean classic Sudoku that works offline. No ads while solving.
```

```text
Offline classic Sudoku with daily puzzles, notes, hints and stats.
```

## Full description

Use a similar structure to Apple, but include important search phrases naturally.

```text
Sudoku Offline is a clean classic Sudoku puzzle game that works without Wi-Fi.

Play Sudoku anywhere with offline puzzles, daily challenges, pencil notes, hints,
stats, streaks, dark mode, and no ads while you solve.

Classic Sudoku, built for focus
- Play 9x9 Sudoku puzzles
- Choose Easy, Medium, Hard, or Expert
- Use pencil notes
- Undo moves
- Erase numbers and notes
- Highlight rows, columns, boxes, and matching numbers
- Optional mistake checking
- Auto-save every game

Works offline
- Start Sudoku puzzles without internet
- Continue your current game offline
- Play daily Sudoku offline
- View stats offline
- Change settings offline

Daily Sudoku
- New daily puzzle
- Daily streaks
- Completion stats
- Best times
- Mistake-free completions
- Shareable results

Comfortable design
- Clean, readable board
- Light mode
- Dark mode
- Timer toggle
- Haptics toggle
- Calm, distraction-free interface

No ads while playing
Sudoku Offline is designed to respect your concentration. Ads are never shown
during active puzzle solving.

If you enjoy classic number puzzles, logic games, brain games, or daily Sudoku,
Sudoku Offline gives you a simple and focused way to play anywhere.
```

---

# Screenshot Strategy

The first three screenshots are the most important. Apple shows roughly the
first three portrait shots directly in search results, so treat those as the
whole listing for most viewers.

Screenshot 1 must show the board. It is the only shot that answers "what is
this?", and a menu or home screen cannot do that no matter what its caption
says. Depth signals (streaks, resume state, difficulty choice) answer "how much
is in here?", which is a second-look question and belongs further down.

The next release listing should communicate:

1. Classic Sudoku, offline, no ads while playing
2. Dark mode
3. Daily habit and streaks
4. Difficulty range and resuming
5. Hints
6. Recent game history

**Revised 2026-08-14**, superseding the 2026-07-28 ordering. Three changes:

- **Dark mode moves up, deliberately.** It is not a differentiator (every
  competitor has it), so the old list ranked it last. But it is the only shot
  whose screen contrasts against the cream frame, so it is the sole visual break
  in an otherwise uniformly light carousel, and late-night solving is a real use
  case for this audience. Slot 2 buys variety in the search-results row.
- **Hints move down.** The 2026-07-28 list ranked hints third because they were
  *explanatory* at the time, which was a genuine differentiator. Explanations
  were removed on 2026-07-29, so "reveal one correct cell" is now table stakes,
  exactly like dark mode. The ranking outlived its premise.
- **Streaks rank above Recent Games.** Recent Games is a returning-user feature;
  a prospect browsing the store has no history to review. The streak shot sells
  the daily habit, which is the retention hook.

## Screenshot set

Source of truth is `SHOTS` in `scripts/generate-store-screenshots.mjs`, paired
with the scene list in `scripts/capture-store-screenshots.sh`. The two must stay
in sync: the shot name selects the raw capture `raw/<device>-<name>.png`.

### Screenshot 1

Headline:

```text
Clean, classic Sudoku
```

Subheadline:

```text
Works offline, with no ads while you play
```

Visual:

- Active puzzle screen, light theme
- Highlight state visible, notes visible in one cell
- No banners

This slot carries the offline and no-ads promises together, because slot 1 must
also show the board. Splitting those two claims across the first two shots costs
the board its place in the search-results row.

### Screenshot 2

Headline:

```text
Easy on the eyes
```

Subheadline:

```text
Dark mode for late-night solving
```

Visual:

- Dark theme board

### Screenshot 3

Headline:

```text
Build a daily streak
```

Subheadline:

```text
Track your times and progress
```

Visual:

- Stats screen

### Screenshot 4

Headline:

```text
Pick up where you left off
```

Subheadline:

```text
Four difficulties, plus a daily puzzle
```

Visual:

- Home screen with resume state on two difficulties
- Daily Puzzle and Daily Challenge cards with a live streak
- Light theme

### Screenshot 5

Headline:

```text
A little help when stuck
```

Subheadline:

```text
Reveal one correct cell and keep solving
```

Visual:

- Active board with a revealed hint selected
- Normal board controls remain visible

### Screenshot 6

Headline:

```text
Review recent games
```

Subheadline:

```text
Filter results and revisit solved boards
```

Visual:

- Recent Games section in Stats
- Stable filter menu and several retained results
- Clear solved-board affordances

## Screenshot rules

Do:

- Use large readable text
- Show actual app UI
- Keep the board clean
- Use consistent colours
- Make "offline" and "no ads while playing" obvious
- Localize screenshot text for major markets

Do not:

- Use tiny text
- Use fake gameplay
- Show ad placements
- Claim "ad-free" if ads exist
- Use store badges like "#1" or "Best"
- Use competitor names
- Use excessive symbols or emoji

---

# Icon Strategy

The app icon should communicate:

- Sudoku/grid
- Calm
- Offline/focused
- Premium simplicity

Preferred visual concept:

- Rounded square
- Soft 3x3 Sudoku grid
- One highlighted cell
- No tiny numbers
- No text
- Calm blue/indigo/cream palette

Avoid:

- Busy full 9x9 grid
- Tiny unreadable numbers
- Wi-Fi-off symbol as the main mark unless tested
- Cartoon mascots
- Casino-style colours
- Text inside the icon

Icon variants to test later:

1. Cream background, indigo grid, gold highlighted cell
2. Dark navy background, blue grid, warm highlighted cell
3. Minimal grid with one pencil-mark dot pattern
4. More literal 9x9 grid cropped into icon

---

# Conversion Message Hierarchy

When writing store copy, screenshot text, landing pages, or ads, use this order:

1. Classic Sudoku
2. Works offline
3. No ads while playing
4. Daily puzzles
5. Pencil notes/hints
6. Stats/streaks
7. Dark mode

The most important phrase:

```text
Classic Sudoku that works offline, with no ads while you play.
```

---

# Claims Policy

Allowed claims if true:

```text
Works offline
No Wi-Fi needed
No ads while you play
No ads during gameplay
No interstitial ads
No banner ads
Ads only when you choose to watch one
Daily puzzles
Pencil notes
Dark mode
Auto-save progress
```

Avoid unless verified:

```text
Best Sudoku app
#1 Sudoku
Most popular Sudoku
Ad-free Sudoku
Unlimited hints
Millions of puzzles
Expert-approved
Award-winning
```

The app shows no forced ads but does include optional rewarded ads, so never
claim fully ad-free:

```text
No ads
Ad-free
100% ad-free
```

Instead say:

```text
No interstitial ads
No ads while you play
Ads only when you choose to watch one
No interruptions while solving
```

---

# Review Prompt Strategy

Do not ask for a rating immediately.

Good moments:

- After completing 3 puzzles
- After completing a daily puzzle with no crash
- After a 3-day streak
- After a mistake-free completion
- After user voluntarily opens stats or shares a result

Bad moments:

- On first launch
- After losing progress
- After a mistake
- After an ad
- After purchase failure
- While playing

Prompt copy:

```text
Enjoying Offline Sudoku?
A quick rating helps more players find the app.
```

---

# ASO Experiment Plan

## Initial launch experiments

Prepare at least two screenshot themes:

### Variant A: Offline-first

Focus:

```text
Offline Sudoku
No Wi-Fi needed
Play anywhere
```

### Variant B: No interruptions

Focus:

```text
No ads while you play
Clean classic Sudoku
Stay focused
```

### Variant C: Daily habit

Focus:

```text
Daily Sudoku
Build your streak
Relax with one puzzle a day
```

## Apple Product Page Optimization

Use Apple Product Page Optimization after there is enough traffic.

Test:

- Screenshot order
- First screenshot headline
- App icon variants
- App preview video vs no video

Only test one major variable at a time when possible.

## Google Play Store Listing Experiments

Use Google Play experiments when traffic is sufficient.

Test:

- Short description
- Screenshot order
- Feature graphic
- Icon
- Full description opening

Do not make decisions from tiny sample sizes.

---

# Custom Store Pages / Custom Listings

Use custom store pages/listings later for specific acquisition channels.

## Apple Custom Product Pages

Potential pages:

1. Offline page
   - For searches/campaigns around "offline sudoku" and "no Wi-Fi games"

2. Daily Sudoku page
   - For daily puzzle/streak campaigns

3. Senior-friendly page
   - For large text, readable board, simple UX

4. No ads while playing page
   - For users frustrated with intrusive ads

5. Dark mode page
   - For visual/design campaigns

## Google Play Custom Store Listings

Potential listings:

1. `offline`
2. `daily`
3. `large-print`
4. `no-ads-playing`
5. `dark-mode`

Match screenshots and copy to the traffic source.

---

# Localization Plan

Sudoku is language-light and global. Localizing metadata can be high leverage.

Prioritize:

1. English
2. Spanish
3. French
4. German
5. Portuguese
6. Italian
7. Dutch
8. Japanese
9. Korean
10. Polish
11. Turkish

Localize:

- App name if appropriate
- Subtitle / short description
- Full description
- Screenshots
- Keywords
- Support page basics
- Privacy policy if practical

Do not rely only on machine translation for the first three screenshots.

---

# Landing Page Alignment

If there is a web landing page, it should match the store positioning.

Suggested landing page headline:

```text
Offline Sudoku
```

Subheadline:

```text
Classic Sudoku that works offline, with no ads while you play.
```

Primary CTA:

```text
Download on the App Store
Get it on Google Play
```

Landing page sections:

1. Works offline
2. No ads while playing
3. Daily Sudoku
4. Pencil notes and hints
5. Stats and streaks
6. Dark mode
7. Privacy/support links

---

# Metrics To Track

## Store metrics

Track separately for Apple and Google:

- Impressions
- Product page views
- Install conversion rate
- Source/medium
- Keyword performance if available
- Country performance
- Screenshot experiment results
- Custom page/listing conversion rate

## Product metrics

ASO quality depends on post-install quality.

Track:

- D1 retention
- D7 retention
- D30 retention
- Puzzle started
- Puzzle completed
- Daily puzzle completed
- Average puzzles per user
- Average session length
- Crash-free sessions
- Rating prompt shown
- Rating prompt accepted
- Remove-ads purchase conversion
- Ad impressions per active user
- Reviews mentioning ads

## Success targets

Initial targets:

- Store conversion rate: improve over baseline through experiments
- App rating: 4.5+
- Crash-free sessions: 99.5%+
- D1 retention: 25%+
- D7 retention: 8%+
- Reviews should mention "offline", "clean", "simple", "no ads while playing"

---

# Release Notes Style

Release notes should be concise and human.

Good:

```text
Thanks for playing Offline Sudoku.

This update includes:
- Smoother number input
- Improved dark mode contrast
- Better daily puzzle saving
- Small bug fixes
```

Avoid:

```text
Bug fixes and improvements
```

unless the update is extremely minor.

---

# Agent Rules

When future agents modify store copy, screenshots, onboarding, or monetisation,
they must follow these rules:

1. Do not claim the app is fully ad-free if ads exist.
2. Do not add ads during gameplay.
3. Do not weaken the offline promise.
4. Do not keyword-stuff descriptions.
5. Do not use competitor names in metadata.
6. Do not use "best", "#1", "top", or award claims without proof.
7. Do not use excessive emoji or special characters in Google Play metadata.
8. Keep the first screenshot focused on the strongest value proposition.
9. Keep copy simple and readable.
10. Prioritize conversion quality, not just installs.
11. Monitor reviews for complaints about ads, crashes, readability, and lost progress.
12. Update this document after meaningful ASO experiments.
13. Run `pnpm metadata:check` before pushing Apple metadata.

---

# Next Release Metadata Package

Prepared on 2026-07-28 for the first release after 1.1.3.

- Keep the app name and subtitle unchanged so the release does not alter every
  discovery field at once.
- Use the 98-byte keyword field documented above.
- Lead promotional text with the evergreen promise, not the changelog. Apple
  never indexes promotional text, and most readers have never used the app, so
  the new-in-this-version note belongs in the second sentence. It is also the
  only field that can change without a new build, so keep it evergreen.
- Update the description with simple hints, history filters, solved
  board review, Help & About, VoiceOver, and Reduce Motion.
- Do not use the bare claim "No ads during gameplay". Rewarded hint ads play
  mid-puzzle once the player opts in, so pair "No forced ads, and none while you
  solve" with "Ads only if you choose to watch one". Strictly stronger and
  unambiguously true.
- Use release notes that describe only user-visible changes.
- Replace the four-image screenshot set with the six-image sequence above after
  native QA and deterministic capture.
- Do not run a Product Page Optimization test until baseline traffic is large
  enough to interpret. The first future test should isolate the opening
  screenshot message.

**Audit note (2026-08-14):** the app name uses 14 of its 30 characters, and the
title carries more keyword weight than any other field. The unused space is the
single largest remaining ASO lever. It is deliberately not being spent in this
release so the listing keeps one stable baseline. The strongest candidates
promote a term up from the keyword field rather than repeating the subtitle,
which already owns classic, daily, number, and puzzles: `Offline Sudoku: Brain
Game` (26) or `Offline Sudoku: Logic Puzzle` (28). Queue this as a Product Page
Optimization test once the screenshot test has resolved.

---

# Current Submitted Listing

Version 1.0.0 was submitted with:

## App name

```text
Offline Sudoku
```

## Apple subtitle

```text
Classic daily number puzzles
```

## Google short description

```text
Classic Sudoku puzzles offline, with no ads while you play.
```

## First screenshot headline

```text
Offline Sudoku
```

## First screenshot subheadline

```text
Classic puzzles, no Wi-Fi needed
```

## Core description sentence

```text
Offline Sudoku is a clean classic Sudoku app that works anywhere, with daily
puzzles, pencil notes, hints, dark mode, and no ads while you play.
```
