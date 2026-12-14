#!/usr/bin/env bash
set -e

if [[ "${1:-}" != apk ]]; then
    echo "Usage: build.sh apk [unsigned]" >&2
    exit 1
fi

lane=build
if [[ "${2:-}" == unsigned ]]; then
    lane=unsigned
fi

if [[ -z "$SKIP_SETUP" ]]; then
    npm run clean
    npm install --ignore-scripts

    npx patch-package
    ./scripts/postinstall.sh
    node node_modules/@sentry/cli/scripts/install.js

    echo "Installing Fastlane"
    if !gem list bundler -i --version 2.5.11 > /dev/null 2>&1; then
      gem install bundler --version 2.5.11
    fi
    (cd fastlane && bundle install)
fi

./node_modules/.bin/jetify
cd fastlane
NODE_ENV=production bundle exec fastlane android "$lane"
