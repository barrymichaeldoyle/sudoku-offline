#!/usr/bin/env bash
#
# Capture the raw App Store screenshots on the iPhone/iPad simulators in every
# store language, then composite the framed marketing images
# (scripts/generate-store-screenshots.mjs).
#
# Self-sufficient: builds a Release simulator app with the hidden screenshot
# routes enabled, boots the simulators if needed, installs that build, and
# captures each route without Metro or development-client UI.
#
# It drives the hidden puzzlebook://shots/* deep links (src/app/shots/) and
# writes the raws to assets/store/screenshots/raw/<locale>/, handling the simulator /
# devtools footguns that otherwise need manual taps:
#   - pre-approves the custom URL scheme so SpringBoard never asks
#     "Open in Sudoku?" (respring only when the approval was missing)
#   - pins a clean status bar (09:41, full battery/signal) and clears it after
#
# Usage:
#   pnpm capture:screenshots
#
set -euo pipefail

cd "$(dirname "$0")/.."

BUNDLE_ID="com.barrymichaeldoyle.sudokuoffline.book"
SCHEME="puzzlebook"
RAW_ROOT="$PWD/assets/store/screenshots/raw"
BUILD_DIR="${TMPDIR%/}/sudoku-store-screenshots"
APP_SRC="$BUILD_DIR/Build/Products/Release-iphonesimulator/Sudoku.app"
SIM_ARCH=$(uname -m)

# The prebuilt workspace is named after the app ("Sudoku" today). Find it rather
# than hardcoding it: a stale name here fails the whole run before any capture.
WORKSPACE=$(ls -d ios/*.xcworkspace 2>/dev/null | head -1)
[ -n "$WORKSPACE" ] || { echo "✖ No ios/*.xcworkspace; run: npx expo prebuild --platform ios" >&2; exit 1; }
XCODE_SCHEME=$(basename "$WORKSPACE" .xcworkspace)

# <App Store Connect locale>:<app language>:<region format>. Each is captured by
# launching the app in that language. es-MX reuses es-ES (see the compositor).
LOCALES=(
  "en-US:en:en_US"
  "de-DE:de:de_DE"
  "fr-FR:fr:fr_FR"
  "es-ES:es:es_ES"
  "ja:ja:ja_JP"
)
SHOTS=(
  "1-game:game?theme=light"
  "2-dark:game?theme=dark"
  "3-stats:stats?theme=light"
  "4-home:home?theme=light"
  "5-hints:hint?theme=light"
  "6-history:history?theme=light"
)

# The raw capture sizes the compositor expects (iPhone 1206x2622, iPad
# 2064x2752) come from these models — bump both together when Apple retires
# the simulators.
IPHONE_NAME="iPhone 17 Pro"
IPAD_NAME="iPad Pro 13-inch"

find_udid() { # find_udid <device name> — prefers a booted match, else the newest runtime's
  local name=$1 udid
  udid=$(xcrun simctl list devices booted | grep -F "$name (" | grep -oE '[0-9A-F-]{36}' | head -1)
  [ -n "$udid" ] || udid=$(xcrun simctl list devices available | grep -F "$name (" | grep -oE '[0-9A-F-]{36}' | tail -1)
  [ -n "$udid" ] || { echo "✖ No \"$name\" simulator found (xcrun simctl list devices)" >&2; exit 1; }
  echo "$udid"
}

ensure_booted() { # ensure_booted <udid> <label>
  local udid=$1 label=$2
  if ! xcrun simctl list devices booted | grep -q "$udid"; then
    echo "▶ Booting $label simulator…"
    xcrun simctl boot "$udid"
    xcrun simctl bootstatus "$udid" -b >/dev/null
  fi
}

install_app() { # install_app <udid> <label> <source .app path>
  local udid=$1 label=$2 src=$3
  echo "▶ Installing screenshot build on $label simulator…"
  xcrun simctl install "$udid" "$src"
}

prepare_device() { # prepare_device <udid>
  local udid=$1
  # Approve the URL scheme so `simctl openurl` never shows "Open in Sudoku?".
  # The approval only takes effect after a SpringBoard restart, so respring
  # when this device hadn't approved it yet.
  local approval_key="com.apple.CoreSimulator.CoreSimulatorBridge-->$SCHEME"
  if ! xcrun simctl spawn "$udid" defaults read com.apple.launchservices.schemeapproval \
      2>/dev/null | grep -q "$approval_key"; then
    xcrun simctl spawn "$udid" defaults write com.apple.launchservices.schemeapproval \
      "$approval_key" -string "$BUNDLE_ID"
    xcrun simctl spawn "$udid" launchctl kickstart -k system/com.apple.SpringBoard 2>/dev/null || true
    sleep 6
  fi
  xcrun simctl status_bar "$udid" override --time 09:41 --batteryState charged \
    --batteryLevel 100 --cellularBars 4 --wifiBars 3
}

open_url() { # open_url <udid> <url> — retries: right after a fresh install the
  # scheme may not be registered with LaunchServices yet (error 115)
  local udid=$1 url=$2
  for _ in 1 2 3 4 5; do
    xcrun simctl openurl "$udid" "$url" 2>/dev/null && return 0
    sleep 3
  done
  xcrun simctl openurl "$udid" "$url" # final attempt, surfacing the error
}

close_other_apps() { # close_other_apps <udid> — another app left running on the
  # simulator puts a "◀ <App>" back link in the status bar of every capture
  local udid=$1 app
  for app in $(xcrun simctl spawn "$udid" launchctl list | grep -oE 'UIKitApplication:[^[]+' | cut -d: -f2); do
    case "$app" in
      com.apple.* | *.xctrunner | "$BUNDLE_ID") ;; # system UI, UI-test runners, us
      *) xcrun simctl terminate "$udid" "$app" 2>/dev/null || true ;;
    esac
  done
}

capture_device() { # capture_device <udid> <prefix> <locale spec>
  local udid=$1 prefix=$2 spec=$3
  local store_locale="${spec%%:*}" rest="${spec#*:}"
  local language="${rest%%:*}" region="${rest#*:}"
  local out_dir="$RAW_ROOT/$store_locale"
  mkdir -p "$out_dir"
  echo "▶ Capturing $prefix raws in ${store_locale}…"
  # A Release build has its JavaScript bundle embedded, so it launches without
  # Metro and cannot put development-client UI into a store screenshot. The
  # language arguments apply to this launch only, so the simulator's own
  # language is left alone; deep links then open inside this running instance.
  close_other_apps "$udid"
  xcrun simctl terminate "$udid" "$BUNDLE_ID" 2>/dev/null || true
  sleep 1
  xcrun simctl launch "$udid" "$BUNDLE_ID" -AppleLanguages "($language)" -AppleLocale "$region" >/dev/null
  sleep 8
  for shot in "${SHOTS[@]}"; do
    local name="${shot%%:*}" link="${shot#*:}"
    open_url "$udid" "$SCHEME://shots/$link"
    sleep 6
    xcrun simctl io "$udid" screenshot "$out_dir/$prefix-$name.png" >/dev/null
    echo "  $store_locale/$prefix-$name.png"
  done
}

IPHONE_UDID=$(find_udid "$IPHONE_NAME")
IPAD_UDID=$(find_udid "$IPAD_NAME")
ensure_booted "$IPHONE_UDID" iPhone
ensure_booted "$IPAD_UDID" iPad
open -a Simulator

echo "▶ Building Release simulator app in screenshot mode…"
EXPO_PUBLIC_SCREENSHOT_MODE=1 xcodebuild \
  -workspace "$WORKSPACE" \
  -scheme "$XCODE_SCHEME" \
  -configuration Release \
  -sdk iphonesimulator \
  -destination "generic/platform=iOS Simulator" \
  -derivedDataPath "$BUILD_DIR" \
  CODE_SIGNING_ALLOWED=NO \
  ONLY_ACTIVE_ARCH=YES \
  ARCHS="$SIM_ARCH" \
  build >/tmp/sudoku-screenshot-build.log
[ -d "$APP_SRC" ] || {
  echo "✖ Screenshot build failed (see /tmp/sudoku-screenshot-build.log)" >&2
  exit 1
}

CAPTURE_APP="$BUILD_DIR/PuzzleBook.app"
ditto "$APP_SRC" "$CAPTURE_APP"
plutil -replace CFBundleIdentifier -string "$BUNDLE_ID" "$CAPTURE_APP/Info.plist"
plutil -replace CFBundleURLTypes -json "[{\"CFBundleURLSchemes\":[\"$SCHEME\"]}]" "$CAPTURE_APP/Info.plist"
codesign --force --sign - "$CAPTURE_APP"
install_app "$IPHONE_UDID" iPhone "$CAPTURE_APP"
install_app "$IPAD_UDID" iPad "$CAPTURE_APP"

for udid in "$IPHONE_UDID" "$IPAD_UDID"; do prepare_device "$udid"; done
for spec in "${LOCALES[@]}"; do
  capture_device "$IPHONE_UDID" iphone "$spec"
  capture_device "$IPAD_UDID" ipad "$spec"
done
for udid in "$IPHONE_UDID" "$IPAD_UDID"; do xcrun simctl status_bar "$udid" clear; done

echo "▶ Compositing framed screenshots…"
pnpm generate:screenshots
