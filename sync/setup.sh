#!/usr/bin/env bash
# One-off setup of the sync service from a terminal (Mac, Linux or WSL).
# Needs Node.js. Run from this folder:  bash setup.sh
# It logs you in to Cloudflare in your browser, creates the database and table, deploys the Worker,
# and prints the address to put in data/sync-config.js.
set -euo pipefail
cd "$(dirname "$0")"
W="npx --yes wrangler@4"
$W whoami >/dev/null 2>&1 || $W login
if grep -q REPLACE_WITH_DATABASE_ID wrangler.jsonc; then
  ID=$($W d1 create allotment-sync 2>&1 | grep -Eo '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' | head -1 || true)
  if [ -z "$ID" ]; then ID=$($W d1 list --json | node -e 'const l=JSON.parse(require("fs").readFileSync(0));const d=l.find(x=>x.name==="allotment-sync");console.log(d?d.uuid:"")'); fi
  [ -n "$ID" ] || { echo "Couldn't create or find the allotment-sync database"; exit 1; }
  sed -i.bak "s/REPLACE_WITH_DATABASE_ID/$ID/" wrangler.jsonc && rm -f wrangler.jsonc.bak
fi
$W d1 execute allotment-sync --remote --file=schema.sql --yes
$W deploy | tee /tmp/allotment-deploy.log
URL=$(grep -Eo 'https://[a-z0-9.-]+\.workers\.dev' /tmp/allotment-deploy.log | head -1)
echo
echo "Sync service: $URL"
echo "Now set  window.SYNC_URL = \"$URL\";  in data/sync-config.js and commit it."
