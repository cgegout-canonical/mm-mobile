# Maestro E2E Tests — Mattermost Mobile

Maestro is a secondary E2E testing layer covering system-level scenarios that Detox cannot handle: share extension, multi-device sync, autocorrect, and calls UI.

---

## When to Use Detox vs Maestro

| Scenario | Tool | Reason |
|---|---|---|
| In-app navigation, taps, form fill | Detox | Full JS bridge access, fast |
| API-driven setup + DB assertions | Detox | Direct WatermelonDB access |
| Share Extension (cross-app flow) | **Maestro** | Detox cannot cross app boundaries |
| System permission dialogs (mic, camera) | **Maestro** | OS-level UI, outside Detox scope |
| Autocorrect / IME behavior | **Maestro** | Native keyboard events required |
| Multi-device message sync | **Maestro** | Requires two separate devices |
| Calls UI (permission + screen present) | **Maestro** | System dialogs + audio session |
| Component unit testing | Jest | Not an E2E concern |

### Decision Flowchart

```text
Does the test cross app boundaries (share sheet, deep link from another app)?
  YES → Maestro
  NO  →
    Does the test need system permission dialogs?
      YES → Maestro
      NO  →
        Does the test require two physical devices simultaneously?
          YES → Maestro (run_two_device.sh)
          NO  →
            Does the test need database-level assertions or mock APIs?
              YES → Detox
              NO  → Either works; prefer Detox for speed
```

---

## Authoring guidelines

See **[GUIDELINES.md](./GUIDELINES.md)** for the flow header contract, comment style,
Maestro platform rules, CLI version pin, CI layout, and the pre-PR checklist.

**TypeScript fixtures:** `npm run check` in this directory runs `tsc --noEmit` against
`fixtures/*.ts` and `lib/env.ts`. `fixtures/calls_seed.ts` is excluded — it imports
Detox `@support/*` helpers and must be type-checked with
`tsx --tsconfig detox/tsconfig.json` (see `run_calls_two_device.sh`).

---

## Setup

### Device targets (local and CI)

Maestro uses the **same simulators and emulators as Detox**. Targets are defined in
`detox/.detoxrc.json` and mirrored in `.github/workflows/e2e-maestro-template.yml`:

| Platform | Device | Notes |
|---|---|---|
| Android | `detox_pixel_8_api_35` (API 35) | Release APK with embedded JS bundle (no Metro in CI) |

### 1. Install Maestro CLI

Version is pinned in [`maestro-version.json`](./maestro-version.json) (currently `2.11.0` at commit `c8c361be1cc89b2e742f185466a302a22778be6b`).

```bash
export MAESTRO_VERSION=$(jq -r .version detox/maestro/maestro-version.json)
curl -fsSL "https://get.maestro.mobile.dev" | bash
export PATH="$PATH:$HOME/.maestro/bin"
maestro --version
```

### 2. Install Node dependencies (for seed/poll scripts)

```bash
cd detox/maestro/
npm install
```

### 3. Set environment variables

Flows read the same variables as Detox. For Matterwick cloud servers, use
[`scripts/setup_local.sh`](./scripts/setup_local.sh) (see [Official local workflow](#official-local-workflow)).

Manual exports:

```bash
export SITE_1_URL="https://your-server.test.mattermost.cloud"
export ADMIN_USERNAME="admin"             # username, not email
export ADMIN_PASSWORD="..."
export TEST_USER_EMAIL="testuser@example.com"
export TEST_USER_PASSWORD="User1234!"
export TEST_CHANNEL_NAME="town-square"
export MAESTRO_APP_ID="com.mattermost.rnbeta"   # optional, defaults to rnbeta
```

### 4. Build and install the app

Install the release APK with `RUNNING_E2E=true` set at build time. See [Building the app for Maestro](#building-the-app-for-maestro).

> **Important:** `RUNNING_E2E` is read via `@env` at **bundle time**. Set `RUNNING_E2E=true`
> in a repo-root `.env` file **before** building — not only when running Maestro.

### 5. Seed test data

```bash
# From the detox directory (tsx is a detox devDependency) after
# SITE_1_URL / ADMIN_USERNAME / ADMIN_PASSWORD are set:
cd detox
npx tsx maestro/fixtures/seed.ts       # writes maestro/.maestro-test-env.sh
source maestro/.maestro-test-env.sh    # exports TEST_USER_EMAIL, TEST_USER_PASSWORD, etc.
```

Or use the all-in-one provision + seed script for Matterwick servers:

```bash
export SITE_URL="https://mobile-pr-XXXX-site-1-XXXX.test.mattermost.cloud"
export ADMIN_USERNAME=admin
export ADMIN_PASSWORD="<from Matterwick PR comment>"
./detox/maestro/scripts/setup_local.sh
source detox/maestro/.maestro-test-env.sh
```

> Maestro's `runScript` command runs in a sandboxed JS environment and cannot execute
> Node.js modules. Always seed via the shell commands above before starting flows.

---

## Official local workflow

End-to-end steps that mirror CI (recommended before opening a Maestro PR):

### Android

```bash
# 1. Server + seed
./detox/maestro/scripts/setup_local.sh
source detox/maestro/.maestro-test-env.sh

# 2. Build release APK + boot emulator (CI-parity)
echo "RUNNING_E2E=true" > .env
cd android && ./gradlew assembleRelease && cd ..
cd detox
BOOTSTRAP_ONLY=true MAESTRO_ANDROID=true CI=true \
  ./create_android_emulator.sh 35 detox_pixel_8
cd ..

# 3. Run flows
~/.maestro/bin/maestro test --platform android detox/maestro/flows/
```


### Fast iteration (debug builds)

For quick local iteration you may use debug builds + Metro (`npm run android`).
CI always uses release builds with embedded bundles; validate with the official workflow above
before relying on a PR E2E run.

---

## Building the app for Maestro

Maestro has **no build step of its own**. It runs against an app that is already built and
installed. **CI and the official local workflow use release builds with embedded JS bundles**
for repeatable tests.

### Summary

| Platform | CI build job | Artifact | Metro at test time? |
|---|---|---|---|
| Android (Maestro) | `build-android-apk-maestro` | `android-maestro-build-files-<run_id>` (release APK) | No |
| Android (Detox) | `build-android-apk` | `android-build-files-<run_id>` (debug APK + androidTest) | Yes |

Maestro Android **does not** reuse Detox's debug APK. Detox needs Metro; Maestro uses a
parallel release build (see `.github/actions/build-android-maestro-apk`).

### Android — local

**CI-parity (recommended):**

```bash
echo "RUNNING_E2E=true" > .env
cd android
./gradlew assembleRelease
adb install -r app/build/outputs/apk/release/app-release.apk
```

Or reuse the Detox emulator bootstrap script (installs APK, grants permissions, pushes
fixtures — same as CI):

```bash
echo "RUNNING_E2E=true" > .env
cd android && ./gradlew assembleRelease && cd ..
cd detox
BOOTSTRAP_ONLY=true MAESTRO_ANDROID=true CI=true \
  ./create_android_emulator.sh 35 detox_pixel_8
```

**Do not use** `npm run e2e:android-build` / `app-debug.apk` for Maestro unless Metro is
running with `adb reverse tcp:8081 tcp:8081`. That path is for Detox only.

---

## Running Flows

```bash
# From repo root, after seed + source detox/maestro/.maestro-test-env.sh:

# Run all flows
cd detox/maestro
npm run test:android      # --platform android flows/

# Run a specific suite or single flow
~/.maestro/bin/maestro test --platform android detox/maestro/flows/calls/call_ui_permission.yml

# Dry-run (validate YAML syntax without executing on a device)
npm run dry-run           # maestro test --dry-run flows/

# Two-device sync test
DEVICE_A_UDID=<udid-a> DEVICE_B_UDID=<udid-b> \
  bash detox/maestro/scripts/run_two_device.sh
```

When multiple devices are connected, pass `--device <serial>`.

### Running on Android

1. **Start the emulator** — use `detox_pixel_8_api_35` to match CI:
   ```bash
   cd detox
   BOOTSTRAP_ONLY=true MAESTRO_ANDROID=true CI=true \
     ./create_android_emulator.sh 35 detox_pixel_8
   ```
   Or ensure any emulator appears in `adb devices` and install the release APK manually.
2. **Seed and env** — `./detox/maestro/scripts/setup_local.sh` then `source detox/maestro/.maestro-test-env.sh`.
3. **Run Maestro** with `--platform android`:
   ```bash
   ~/.maestro/bin/maestro test --platform android detox/maestro/flows/
   ~/.maestro/bin/maestro test --platform android detox/maestro/flows/account/help_url.yml
   ```

---

## Sub-flow Conventions

Every flow file **must** follow [GUIDELINES.md](./GUIDELINES.md). In short:

1. **Standard header block** — ticket, PRE-CONDITIONS, REQUIRED ENV VARS, ASSERTIONS, testIDs.
2. **Use `subflows/auth/login.yml`** as the first sub-flow to authenticate.
3. **Use `subflows/navigation/navigate_to_channel.yml`** before any channel interaction.
4. **Seed data before the flow, not inside it**: run `npx tsx detox/maestro/fixtures/seed.ts` in the
   shell before invoking Maestro.
5. **Include Zephyr tags**: every flow must declare `tags: [MM-TXXXX]`.
6. **Take a screenshot** at the end of each flow for artifact upload.
7. **Comments describe behavior**, not Detox paths or app implementation details.

### Sub-flow Usage Example

```yaml
appId: ${MAESTRO_APP_ID}
---
- runFlow: ../../subflows/auth/login.yml
- runFlow: ../../subflows/navigation/navigate_to_channel.yml
- tapOn:
    id: "channel.post_draft.post.input"
- inputText: "Hello from Maestro"
- tapOn:
    id: "channel.post_draft.send_action.send.button"
- takeScreenshot: message-sent
```

---

## Environment Variables Reference

| Variable | Default | Description |
|---|---|---|
| `SITE_1_URL` | — | Mattermost server URL (required for manual seed; `setup_local.sh` accepts `SITE_URL` and writes this) |
| `ADMIN_USERNAME` | — | Admin account username (not email) for seeding |
| `ADMIN_PASSWORD` | — | Admin account password for seeding |
| `TEST_USER_EMAIL` | — | Test user email for login |
| `TEST_USER_PASSWORD` | — | Test user password for login |
| `TEST_CHANNEL_NAME` | — | Channel name to navigate to |
| `MAESTRO_APP_ID` | `com.mattermost.rnbeta` | Android package |
| `SYNC_TOKEN` | random 8-char string | Unique token for multi-device sync |
| `DEVICE_A_UDID` | — | UDID of first device (multi-device only) |
| `DEVICE_B_UDID` | — | UDID of second device (multi-device only) |
| `ADMIN_TOKEN` | — | Mattermost personal access token for API polling |
| `TEST_CHANNEL_ID` | — | Channel ID used in `poll_for_message.ts` |

The all-in-one `scripts/setup_local.sh` helper instead accepts `SITE_URL` and
writes `SITE_1_URL` to `.maestro-test-env.sh`.

`RUNNING_E2E=true` must be set in repo-root `.env` **before building** the app (not at
Maestro run time). It is baked into the JS bundle via `@env` and suppresses LogBox during E2E.

---

## CI Integration

### Workflows

| Workflow | Purpose |
|---|---|
| `e2e-detox-pr.yml` | Matterwick entry point: builds, provision, Detox + Maestro |
| `e2e-detox.yml` | Detox test runs (reusable; called from `e2e-detox-pr.yml`) |
| `e2e-maestro-pr.yml` | Maestro orchestration + TSIO shard uploads (reusable) |
| `e2e-maestro-template.yml` | Reusable runner: device bootstrap, seed, `maestro test`, reports |
| `e2e-maestro-template-v2.yml` | `e2e-test-ci.yml`'s Maestro lanes on e2e-test-stack, dispatched by Test System IO: no provisioning job |

Release, master, and CMT workflows call `e2e-maestro-template.yml` directly with
`artifact_run_id: ${{ github.run_id }}` so they download artifacts from the same workflow run.

### e2e-test-stack (`e2e-maestro-template-v2.yml`)

Each lane is one Test System IO run with `parallelism` workers (default 3), and each worker gets its
own licensed e2e-test-stack server; nothing is provisioned. Test System IO orchestrates and reports:
begin finds the flows under `flows/` itself, less those with a tag that `config/tsio_exclude_tags.json`
lists for the platform, so it queues `run_ci_batches.sh`'s flows plus the config-gated flows its batches
leave out (`utils/tsio_exclude_tags.test.js` keeps the two in step). Each worker leases one flow at a
time and runs `maestro test` on it with the seeded values (`tsio_maestro.sh env`) as `--env`; Test System
IO reports Maestro's own JUnit and screenshots, and its summary is the lane's result. Test System IO has
no per-flow hook, so the `maestro` the worker runs is `scripts/tsio_maestro.sh test`, which only resets
the app, patches and then restores the config a gated flow needs, and redacts the seeded secrets from
Maestro's output before it is reported or uploaded. A flow it does not run leaves no JUnit, which Test
System IO reports as interrupted, with the reason in the worker's log.

Each worker's Maestro suite sets up its server itself before seeding: `npm run maestro:server-setup` (from `detox/`, run
by `detox/maestro/setup/index.ts`) checks the server has a paid licence (it never requests a trial),
enables the prepackaged Calls plugin, and applies and verifies only the flows' keys of
`detox/shared/server-baseline.ts` (`MAESTRO_BASELINE_KEYS`). `fixtures/seed.ts` then creates
the run's team, channel and user as before, and settings a single flow flips stay with that flow
(`onFlowStart`/`onFlowComplete`) or `tsio_maestro.sh`, which restores them.

```bash
cd detox
SITE_1_URL=... ADMIN_USERNAME=... ADMIN_PASSWORD=... npm run maestro:server-setup
```

### Phase 1 — builds (parallel)

| Job | Output artifact | Used by |
|---|---|---|
| `build-android-apk` | `android-build-files-<run_id>` | Detox Android only (debug APK + androidTest) |
| `build-android-apk-maestro` | `android-maestro-build-files-<run_id>` | Maestro Android only (release APK) |
| `provision-servers` | — | Detox + Maestro (license, plugins) |
| `validate-maestro-flow-headers` | — | Maestro (header contract) |

The Maestro Android build runs `.github/actions/build-android-maestro-apk`: sets
`RUNNING_E2E=true` in `.env`, then `./gradlew assembleRelease`.
No Detox dependency is installed (see `android/settings.gradle`).

### Phase 2 — tests (parallel)

- **`run-detox`** → `e2e-detox.yml` — downloads debug APK; Android starts Metro + `adb reverse`.
- **`run-maestro`** → `e2e-maestro-pr.yml` → `e2e-maestro-template.yml` — downloads build
  artifacts via `artifact_run_id` from the parent `e2e-detox-pr.yml` run (reusable workflows
  have their own `github.run_id`, so the parent run id must be passed explicitly).

### Device setup in CI (matches Detox)

| Platform | Runner | Bootstrap |
|---|---|---|
| Android | `ubuntu-latest-8-cores`, `detox_pixel_8_api_35` | `detox/create_android_emulator.sh` with `BOOTSTRAP_ONLY=true` + `MAESTRO_ANDROID=true` (no Metro) |

### Test servers (PR runs)

Matterwick provisions five servers and dispatches them with explicit topology inputs:

- `ANDROID_SITE_1_URL` and `ANDROID_SITE_2_URL`
- `SITE_3_URL` (shared)

Maestro uses the first server for its platform. Detox rotates each platform's first and
second servers across odd/even shards and uses the shared server as its third logical site.

### Default flow sets and exclusions

PR vs nightly vs manual coverage is summarized below (and in `config/exclude_tags.json` for batch exclusions). Use it when applying Zephyr Scale labels so `automated-e2e` reflects what PR CI actually executes.

| Tier | Zephyr label (recommended) | Meaning |
|------|---------------------------|---------|
| PR Maestro (Android) | `automated-e2e-pr-maestro` | In default `run_ci_batches.sh` on both platforms |
| Dedicated workflow step | `automated-e2e-nightly-maestro` | e.g. MM-T67856_4, start_call, file_type_preview |
| Two physical devices | `automated-e2e-manual-maestro` | MM-T3055/3056, MM-T4830/4831 |
| Detox only | `automated-e2e-detox` | Bookmarks MM-T5602–5612, MM-T5725, MM-T107, MM-T3251 |


- Default flow dirs live in `detox/maestro/scripts/run_ci_batches.sh`; override with `FLOW_PATH` or workflow `flow-path` input.
- One flow per `maestro test` batch on Android.
- **Skipped in default PR batch** (`should_skip_flow` in `run_ci_batches.sh`):
  - `flows/multi_device/*` — two-device manual (`run_two_device.sh`, `run_calls_two_device.sh`)
  - `*_picker.yml` — sub-flows invoked by parent flows
  - `attach_logs_disabled_when_download_logs_off.yml` — dedicated step (MM-T67856_4)
  - `file_type_preview.yml` — needs `seed_file_preview.ts`
  - `start_call.yml` — needs `calls_seed.ts`
- `MM-T67856_4` needs `AllowDownloadLogs=false`; the flow patches it in `onFlowStart` and restores it in `onFlowComplete` (`fixtures/set_allow_download_logs.js`), so `maestro test` of that file is self-contained locally and in CI. Tag `MM-T67856_4` is listed in `detox/maestro/config/exclude_tags.json` (`default` key) so the default batch does not run it.
- Multi-device sync (`MM-T3055`/`MM-T3056`) requires two physical devices via `run_two_device.sh`.

#### Dedicated MM-T67856_4 step

Intentional topology, not a flake to “fix” by returning the tag to the default PR batch.

- **Flow:** `detox/maestro/flows/account/attach_logs_disabled_when_download_logs_off.yml` sets `SupportSettings.AllowDownloadLogs=false` in `onFlowStart` and restores `true` in `onFlowComplete` through `fixtures/set_allow_download_logs.js` (Maestro `runScript`, using its built-in `http` client and the `SITE_1_URL` / `ADMIN_TOKEN` env). Same behaviour whether the file is run by CI or by hand.
- **CI:** `.github/workflows/e2e-maestro-template.yml` — the Android Maestro job runs that flow in a dedicated step (`continue-on-error: true`; the main batch report is the source of truth) and keeps a standalone `always()` step that restores `true`. That step exists for runner hard-kills, which never reach `onFlowComplete`; a job that dies mid-flip would otherwise leave the flag `false` for every later `attach_logs` run on a shared server.
- **Local:** `source detox/maestro/.maestro-test-env.sh`, then `maestro test` that flow. No manual curl.

### Reports

- JUnit XML: `build/maestro-report.xml`
- HTML report + screenshots uploaded to S3 and as GitHub Actions artifacts
- Commit status: `maestro-android` (per-job; posted by `tsio-report-status.js` after upload)

---

## File Structure

```text
detox/maestro/
  package.json                         # Maestro CLI version pin + npm scripts
  README.md                            # This file
  subflows/
    auth/
      login.yml                        # Reusable: app launch + login
      logout.yml                       # Reusable: logout from app
    navigation/
      navigate_to_channel.yml          # Reusable: tap channel in sidebar
      expand_channels_category.yml
      dismiss_scheduled_post_tooltip.yml
    calls/
      join_channel_call.yml
      wait_for_active_call.yml
    waits/
      wait_for_home_tab.yml
      wait_for_server_connect_complete.yml
    server/
      connect_server.yml
    browser/
      dismiss_chrome_interstitial.yml
      reopen_settings_screen.yml
    timezone/
      assert_timezone_region_label.yml
      assert_timezone_region_local.yml
  lib/
    env.ts                             # Env helpers for fixture scripts
    timezone_region.sh                 # Shell helper for timezone CI
  fixtures/
    seed.ts                            # Node script: create team/channel/user via API
    seed_file_preview.ts               # Node script: seed for file_type_preview flows
    calls_seed.ts                      # Node script: seed calls-specific data
    poll_for_message.ts                # Node script: poll API for SYNC_TOKEN message
  flows/
    account/
      attach_logs.yml                  # MM-T67856 (Zephyr MM-T3261 Report a Problem)
      help_url.yml                     # MM-T3260
    calls/
      call_ui_permission.yml           # MM-T1411 (Android PR CI only)
      leave_call.yml                   # MM-T4833 (Android PR CI only)
      mute_unmute.yml                  # MM-T4832 (Android PR CI only)
      start_call.yml                   # MM-T4829 (nightly/manual — calls_seed.ts)
    channels/
      channel_bookmark_file.yml        # MM-T5603
      channel_bookmark_file_android_picker.yml  # sub-flow (skipped in PR batch)
      channel_bookmark_link_external.yml        # MM-T5611
      file_type_preview.yml            # MM-T3244 (nightly — seed_file_preview.ts)
    multi_device/
      device_a_start_call.yml          # MM-T4830 (two-device calls)
      device_b_join_call.yml           # MM-T4831 (two-device calls)
      user_a_sends_message.yml         # MM-T3055
      user_b_receives_message.yml      # MM-T3056
    timezone/
      clock_display.yml                # MM-T1325
  scripts/
    run_two_device.sh                  # Orchestrate two-device tests
    run_timezone_test.sh               # Timezone test with Android emulator timezone setup
```
