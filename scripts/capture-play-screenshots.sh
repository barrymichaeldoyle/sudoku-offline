#!/usr/bin/env bash
#
# Capture the raw Google Play screenshots on an Android emulator in every store
# language, then composite the framed images (generate-store-screenshots.mjs).
#
# Needs a running emulator and a release APK built with
# EXPO_PUBLIC_SCREENSHOT_MODE=1, which enables the hidden sudokuoffline://shots/*
# links (src/app/shots/). Installing it replaces the app on that emulator and
# the shots seed its database, so use one without games worth keeping.
#
#   npx expo prebuild --platform android
#   (cd android && EXPO_PUBLIC_SCREENSHOT_MODE=1 ./gradlew :app:assembleRelease)
#   pnpm capture:play-screenshots <emulator serial> [apk]
#
# Set LOCALES="ja en-US" to capture only some languages.
#
# One emulator covers phone and tablet: the script overrides its display size
# and restores it on exit.
#
set -euo pipefail

cd "$(dirname "$0")/.."

SERIAL=${1:?usage: capture-play-screenshots.sh <emulator serial> [apk]}
APK=${2:-android/app/build/outputs/apk/release/app-release.apk}
PKG="com.barrymichaeldoyle.sudokuoffline"
RAW_ROOT="$PWD/assets/store/screenshots/raw"

case "$SERIAL" in emulator-*) ;; *) echo "✖ $SERIAL is not an emulator" >&2; exit 1 ;; esac

# <raw folder>:<app language>
ALL_LOCALES=("en-US:en-US" "de-DE:de-DE" "fr-FR:fr-FR" "es-ES:es-ES" "ja:ja-JP")
# <device>:<display size>:<density>, matching `src` in the compositor
DEVICES=("phone:1080x2160:420" "tablet:1600x2560:320")
SHOTS=(
  "1-game:game?theme=light"
  "2-dark:game?theme=dark"
  "3-stats:stats?theme=light"
  "4-home:home?theme=light"
  "5-hints:hint?theme=light"
  "6-history:history?theme=light"
)

sh() { # retries: a busy emulator drops off adb for a moment
  for _ in 1 2 3 4; do
    adb -s "$SERIAL" shell "$@" </dev/null && return 0
    sleep 3
  done
  return 1
}
demo() { sh am broadcast -a com.android.systemui.demo -e command "$@" >/dev/null; }

restore() {
  demo exit || true
  sh wm size reset || true
  sh wm density reset || true
}
trap restore EXIT

adb -s "$SERIAL" install -r "$APK" >/dev/null
sh settings put global sysui_demo_allowed 1
# Keep "app isn't responding" dialogs out of the shots.
sh settings put global hide_error_dialogs 1

for device in "${DEVICES[@]}"; do
  IFS=: read -r name size density <<<"$device"
  sh wm size "$size"
  sh wm density "$density"
  sleep 3
  for spec in "${ALL_LOCALES[@]}"; do
    IFS=: read -r locale language <<<"$spec"
    [[ -z "${LOCALES:-}" || " $LOCALES " == *" $locale "* ]] || continue
    mkdir -p "$RAW_ROOT/$locale"
    sh am force-stop "$PKG"
    sh cmd locale set-app-locales "$PKG" --locales "$language"
    # Clean status bar: 9:41, full battery and signal, no notifications.
    demo enter
    demo clock -e hhmm 0941
    demo battery -e level 100 -e plugged false
    demo network -e wifi show -e level 4 -e fully true -e mobile hide
    demo notifications -e visible false
    sh am start -W -n "$PKG/.MainActivity" >/dev/null
    sleep 4
    for shot in "${SHOTS[@]}"; do
      node scripts/capture-android-shot.mjs "$SERIAL" "sudokuoffline://shots/${shot#*:}" "$PKG" \
        "$RAW_ROOT/$locale/$name-${shot%%:*}.png"
    done
    echo "  $locale/$name"
  done
done
sh cmd locale set-app-locales "$PKG" --locales ""

if [ -z "${LOCALES:-}" ]; then
  pnpm generate:screenshots play
else
  for locale in $LOCALES; do pnpm generate:screenshots play "$locale"; done
fi
