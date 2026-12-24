#!/usr/bin/env bash
#
# Build a production Android App Bundle on EAS.
#
# The production build profile uses remote versioning with autoIncrement, so the
# version code bumps itself. The first bundle has to be uploaded by hand in Play
# Console; after that, and once EAS has a Google service account key, pass
# --auto-submit to send the build to the internal testing track as a draft
# (docs/PLAY_STORE_LAUNCH.md).
#
# Usage:
#   pnpm release:android                   # run checks, then build
#   pnpm release:android --auto-submit     # also upload to internal testing
#   SKIP_CHECKS=1 pnpm release:android     # skip local checks
#
set -euo pipefail

cd "$(dirname "$0")/.."

if [ "${SKIP_CHECKS:-0}" != "1" ]; then
  echo "▶ Running CI checks (typecheck, lint, format, knip, tests)…"
  pnpm ci:check
else
  echo "⏭  Skipping local checks (SKIP_CHECKS=1)"
fi

echo "▶ Building Android (production)…"
# EAS_NO_VCS leaves the 100 MB git history out of the upload; .easignore covers
# the store artwork.
EAS_NO_VCS=1 eas build --platform android --profile production "$@"
