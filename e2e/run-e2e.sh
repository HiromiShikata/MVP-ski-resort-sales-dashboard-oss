#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export E2E_STATE_DIR="$(mktemp -d "${TMPDIR:-/tmp}/ski-resort-e2e.XXXXXX")"
trap 'rm -rf "$E2E_STATE_DIR"' EXIT
export E2E_WRANGLER_CONFIG="$E2E_STATE_DIR/wrangler.toml"
export E2E_PASSWORD="$(node -e 'process.stdout.write(require("node:crypto").randomBytes(18).toString("base64url"))')"
# The local Workers AI binding calls the Cloudflare account and is billed, so the e2e worker runs without it.
sed -e '/^\[ai\]/,/^$/d' \
  -e "s#^main = \"src/#main = \"$PWD/src/#" \
  -e "s#directory = \"./dist\"#directory = \"$PWD/dist\"#" \
  -e "s#migrations_dir = \"migrations\"#migrations_dir = \"$PWD/migrations\"#" \
  wrangler.toml > "$E2E_WRANGLER_CONFIG"
npx vite build > "$E2E_STATE_DIR/vite-build.log" 2>&1
node --experimental-strip-types e2e/seed-local-database.ts > "$E2E_STATE_DIR/seed.log" 2>&1
npx playwright test "$@"
