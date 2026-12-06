#!/usr/bin/env bash
# Rebuilds ../src/talk_to_write/static/voice/ (the Talk button's on-device listener for computers) from voice.ts and
# the workspace's voice library, system/libs/workspace_voice. The built files are what the app serves.
# Needs a workspace checkout: the library and the workspace's npm lock (system/package-lock.json) pin what goes in.
set -euo pipefail
cd "$(dirname "$0")"
node fetch_packages.mjs ../../../package-lock.json
node build.mjs
