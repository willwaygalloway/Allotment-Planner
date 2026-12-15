# Allotment Planner: notes for Claude

A free, static allotment planner hosted on GitHub Pages (https://willwaygalloway.github.io/allotment-planner/). It's plain HTML, CSS and JavaScript with no build step, no framework and no npm dependencies for the site itself. The owner is Will, who has an allotment in the UK. He's not a developer, so explain things in plain words and do the technical steps for him where you can.

## What it does

- **Set-up wizard** (`setup()` in `app.js`), in this order: welcome → region (frost dates) → how long you've had the plot (Year 1 / 2 / 3+) → sections and beds → seed trays. It then opens the crop chooser. Crops are deliberately not part of set-up.
- **Tabs:** To do, Beds (bed by bed, or a draggable plot map), Calendar (printable year grid), Trays, Crops. Settings is the gear icon.
- **Beds**
  - Beds sit in sections and are named 1A, 1B… 2A…; the default size is 1.8 × 1.2 m (6 × 4 ft).
  - Each bed has parts (A–H), a cover flag, sun (`full` / `part` / `shade`), and a readiness stage `prep` 0–5: needs clearing → cleared → covered → cardboard → composted → ready. Each stage has time and compost estimates (`PREP`).
  - Map position is `x`, `y` and `rot`, in metres.
- **Crops tab: the planning heart**
  - `P.wants` holds one entry per crop: `{crop, variety, amt:{pw, por, use}}`.
  - The amount follows Will's 2026 spreadsheet: kg = portion g × meals a week × weeks ÷ 1000 × 1.2. Weeks = the crop's fresh season + the storage months of the chosen use (`FOOD` in `data/crops.js`). Area = kg ÷ yield (`eat[3]`).
  - `replanCrop()` and `fillAll()` place sowings across bed parts. They prefer ready beds and full sun for sun-lovers (`spacePenalty`).
  - Sowings the user moved, edited or started (`p.pin`, `p.done`, or not `p.m`) are never moved by the planner.
- **Plantings** (`P.plants`): `{crop, month, half, yr, bed, part, span, area, variety, dates, done, m, pin, start}`. `datesOf(p)` works out sow → plant → harvest → clear from the crop timings, the frost dates, and any fixed or done dates. `checks(p)` returns the warnings: clashes, frost, sun, bed not ready, trays full.
- **Trays:** CD60, HR20 and 7 cm pots (`TRAYS`, `P.stock`). Each indoor sowing uses cells from sowing to planting out (`startOf`, `trayUse`). Multisowing counts are in `MULTI`.
- **Regular jobs:** `ROUTINE` holds built-in jobs (`sug:1` means off until switched on). `P.routine` = `{off, on, done, every, custom}`. Harvest jobs are generated from each crop's harvest style (`pick` / `bulk` / `ground`) in `jobsOf()` and `harvestDue()`.
- **Sync between devices** (optional)
  - This uses the Cloudflare Worker and D1 database in `sync/`, keyed by the SHA-256 hash of a private sync code.
  - In the client, sync state lives in localStorage `allotment-simple:sync`. `push()` runs 2 s after a save, and `pull()` runs when the page regains focus, when it comes back online, and every 60 s. On a conflict the newer plan wins and the other is kept as Undo.
  - `data/sync-config.js` holds `SYNC_URL`; sync stays off if it's empty.
- **Storage:** the plan lives in localStorage `allotment-simple:plan`. On desktop Chrome, you can also save and open a plan file or link a file (File System Access).

## Files

| Path | What |
|---|---|
| `index.html`, `app.js`, `style.css` | The app (one IIFE in `app.js`; events go through `data-act` handlers in a single click listener) |
| `data/crops.js` | Crop guide: `CROPS` (Huw Richards' sowing list + the Real Seeds calendar in half-months), `GUIDE` (level, eating amounts, succession), `FOLLOWS`, `TIMING` (Dowding notes), `FOOD` (harvest style, portion, uses), sun lists, `LEVELS`, `STAGES_PLOT` |
| `data/realseeds.js/.json` | Real Seeds variety names, refreshed weekly by `.github/workflows/update-realseeds.yml` using `scripts/update_realseeds.py` |
| `sync/` | `worker.js`, `schema.sql`, `wrangler.jsonc`, `setup.sh` (one-command deploy), `README.md` (dashboard steps) |
| `vendor/qrcode.js` | QR code generator (MIT) for pairing devices |
| `full/` | The older "advanced" single-file planner. Kept for reference; it has its own plan storage |
| `tests/` | Playwright checks (see below) |

## Rules to keep

- **The site is public.** Never put Will's personal plan, beds or data into the code (`full/` has `STARTER = null` for this reason).
- **Real Seeds content:** only use variety names, seed counts, organic flags and tags, with links back to their pages. No descriptions, photos or prices.
- **Huw Richards' sowing list** came from course material. Will has been told about this; don't copy more of it in.
- **Plain, friendly UK English** in the interface. Aim it at a beginner on a new allotment.
- **The layout must work at phone width.** Check desktop and phone screenshots after UI changes.
- **No external scripts or fonts at runtime.** Everything is self-hosted.

## Running and testing

```bash
python3 -m http.server 8766            # in the repo root, then open http://localhost:8766/
node tests/sync-server.mjs             # local copy of the sync service on :8787 (Node 22+, uses node:sqlite)
node tests/flow.js                     # set-up → choose crops → edit amounts → move a sowing → regular jobs
node tests/sync.js                     # two devices pairing and syncing against the local sync service
```

- The tests need Playwright with Chromium. Screenshots go to `tests/shots/` (gitignored); look at them after UI changes.
- `flow.js` should print `errors []` for both desk and phone.
- `sync.js` logs one expected `409 (Conflict)` from the conflict test.
- `window.__plan` exposes `P` and some helpers for tests.

## Still to do

1. **Sync is deployed** (Dec 2026) at `https://allotment-sync.willwaygalloway.workers.dev` (Cloudflare account "Default account", D1 database `allotment-sync`, id in `sync/wrangler.jsonc`). To redeploy from a cloud session: the environment holds a Cloudflare API token for api.cloudflare.com, so run `npx wrangler@4 deploy` in `sync/` with `CLOUDFLARE_API_TOKEN=proxy-injected CLOUDFLARE_ACCOUNT_ID=af0fd80709b208ad437c0c6314891c14 WRANGLER_SEND_METRICS=false`. Will then uses Settings › Sync between devices › Start syncing and scans the QR code on his phone.
2. **New look (waiting for Will's OK):** on branch `claude/eager-maxwell-dn2ejx`, not on `main`. Settings › Look offers three looks, kept per device in localStorage `allotment-simple:look` (an inline script in `index.html` applies it before first paint): "Potting bench" (default, the `v6`/`v7` blocks), "Seed packet" (`[data-look="seed"]`, Fraunces headings, ink outlines) and "Soil and chalk" (`[data-look="soil"]`, dark, Kalam headings). Motion is in the `v8` block: tab changes slide by direction via the View Transitions API (`turnPage()`), sheets slide up and close with an animation, and all of it is off under reduced motion. Once Will picks a look, it could become the only one and the picker can go. Only merge to `main` when he says so.
3. **Salads:** consider cut-and-come-again spacing (about 100 plants per m², as on Will's sheet). `density()` currently gives "1 plant per sowing" for lettuce.
4. **Will's own crops:** he plans to give his list of crops, sowing dates and real tray numbers. His sheet had 70 HR20 cells, 120 CD60 cells and 38 pots. Enter these through the app (or his plan file), not the code, then report tray clashes and when cells free up.
