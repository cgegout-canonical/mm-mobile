#!/usr/bin/env bash
set -euo pipefail

font=node_modules/@mattermost/compass-icons/font/compass-icons.ttf
cp "$font" assets/fonts/
cp "$font" android/app/src/main/assets/fonts/

node scripts/generate-assets.js
node scripts/generate-compass-glyph-map.mjs

mkdir -p android/app/src/main/res/raw/
cp assets/sounds/* android/app/src/main/res/raw/
