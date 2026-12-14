#!/bin/bash
# Wrapper: set device timezone, run clock_display.yml, then reset timezone.
# Usage: run_timezone_test.sh --android ADB_SERIAL [TIMEZONE]
set -eu

if [[ "${1:-}" != --android || -z "${2:-}" || $# -gt 3 ]]; then
    echo "Usage: $0 --android ADB_SERIAL [TIMEZONE]" >&2
    exit 2
fi
DEVICE=$2
TIMEZONE=${3:-America/New_York}

set_timezone_android() {
    local serial="$1" tz="$2"
    adb -s "$serial" root
    adb -s "$serial" shell setprop persist.sys.timezone "$tz"
    echo "[timezone_test] Android emulator timezone set to $tz"
}

reset_timezone_android() {
    local serial="$1"
    # Restore to UTC as a neutral default; CI emulators don't have a meaningful "original" timezone
    adb -s "$serial" shell setprop persist.sys.timezone "UTC" 2>/dev/null || true
    echo "[timezone_test] Android emulator timezone reset to UTC"
}

trap 'reset_timezone_android "$DEVICE"' EXIT
set_timezone_android "$DEVICE" "$TIMEZONE"

echo "[timezone_test] Running clock_display flow..."

# shellcheck source=detox/maestro/lib/timezone_region.sh
source "$(dirname "$0")/../lib/timezone_region.sh"
REGION="$(timezone_region_from_iana "$TIMEZONE")"

EXIT_CODE=0
~/.maestro/bin/maestro test \
  --device "$DEVICE" \
  --platform android \
  --env SITE_1_URL="${SITE_1_URL:-http://localhost:8065}" \
  --env TEST_USER_EMAIL="${TEST_USER_EMAIL}" \
  --env TEST_USER_PASSWORD="${TEST_USER_PASSWORD}" \
  --env MAESTRO_APP_ID="${MAESTRO_APP_ID:-com.mattermost.rnbeta}" \
  --env SIMULATOR_TIMEZONE="$TIMEZONE" \
  --env EXPECTED_TIMEZONE_REGION="$REGION" \
  "$(dirname "$0")/../flows/timezone/clock_display.yml" || EXIT_CODE=$?

exit $EXIT_CODE
