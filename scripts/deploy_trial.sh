#!/usr/bin/env bash
# Publish the current checkout as a trial copy of the planner: a Cloudflare Worker that serves
# the site's files, at https://allotment-planner-trial.<your workers.dev subdomain>, without touching
# the live site on GitHub Pages.
# Sync is switched off in the trial copy, so it can never write into the real plan.
# Needs a Cloudflare API token (CLOUDFLARE_API_TOKEN) and CLOUDFLARE_ACCOUNT_ID.
set -euo pipefail
cd "$(dirname "$0")/.."
PROJECT="${PROJECT:-allotment-planner-trial}"
OUT="$(mktemp -d)"
trap 'rm -r -- "$OUT"' EXIT
cp index.html app.js style.css favicon.svg look.js move.js "$OUT"/
cp -r data fonts vendor "$OUT"/
FB="$(sed -n 's/^window.SYNC_URL = "\(.*\)";$/\1/p' data/sync-config.js)"
KOFI="$(sed -n 's/^window.KOFI_URL = "\(.*\)";$/\1/p' data/sync-config.js)"
printf '/* Trial copy: sync is off so it never touches your real plan; feedback still works. */\nwindow.SYNC_URL = "";\nwindow.FEEDBACK_URL = "%s";\nwindow.KOFI_URL = "%s";\n' "$FB" "$KOFI" > "$OUT/data/sync-config.js"
export WRANGLER_SEND_METRICS=false
export WRANGLER_HIDE_BANNER=true
# the files go inside the Worker script itself (a separate asset upload doesn't get through this
# environment's network proxy)
node scripts/build_trial_worker.mjs "$OUT" "$OUT/worker.js" "$FB"
npx --yes wrangler@4 deploy "$OUT/worker.js" --name "$PROJECT" --compatibility-date 2026-12-01
