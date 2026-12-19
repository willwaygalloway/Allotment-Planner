# Allotment Planner: notes for Claude

A free, static allotment planner hosted on GitHub Pages (https://willwaygalloway.github.io/Allotment-Planner/ — the capitals matter: the lowercase address is a 404). It's plain HTML, CSS and JavaScript with no build step, no framework and no npm dependencies for the site itself. The owner has an allotment in the UK and isn't a developer, so explain things in plain words and do the technical steps for them where you can.

## What it does

- **First visit** (`view = "start"`, `viewStart()`, `startOnboarding()`; full pages in `#main`, not pop-ups; tabs hidden by `body.onboarding`). Steps in `OB_STEPS`: landing (picture, Get started / See an example / Skip the questions) → grown veg before (`EXP`) → region (UK regions, or "Somewhere else in the world") → growing zone (only from abroad: `ZONES` 3–10 set frost dates, or type your own; `P.region = "intl"`, `P.zone`) → how many beds → size → ready? → what you want (`AIMS`, multi) → time (`TIME`) → people → starter crops (suggestions ready-ticked in `W.ob.picks`; "See all the crops" opens the chooser with `wantsSheet({picks})`) → "Your plan's ready" (`obMake()` builds beds with `quickBedsFrom()`, adds wants, `fillAll()`) → optional tour (`TOUR`, `TOURS`: one card per tab, then a fifth on the extras in My plan › Settings). Single-choice steps move on with one tap; every question has Skip (`ob-skip`, sensible defaults), and "Skip the questions" (`ob-skipall`) jumps to the starter crops. Answers go into `P.goals` = `{aims, exp, time, people}` as they're given.
  - Goals tailor: the chooser's **Suggested for you** (`suggestions()`, `cropScore()`, `reasonFor()`; size from time; family spread and month coverage for balance/most; one of each `ONE_OF` set), storage uses and cut-and-come-again defaults (`defaultAmount()`), a shorter Next steps list for easy / little time, and **Harvest through the year** on Crops (`harvestMonths()`, `harvestCard()`). Change them later from My plan (`goalsSheet(1, true)`).
  - The chooser groups the rest by type (`TYPES`), with difficulty as a label on each crop; beginners get skill-level crops tucked under "trickier crops for later".
  - **Getting started** is the first list on This week (`nextSteps()`, `stepsCard()`): the rest of the set-up as a to-do list. Each item ticks itself off when it's done (`tick(k)` sets `P.tick` = `{map, beds, prep, trays, seeds, remind}`: moving something on the map, closing Edit beds, setting a readiness, changing trays, adding a seed order, adding the reminder), or by hand (`data-gs`). Hidden with `P.hideSteps`.
  - The old set-up sheets (`setup()`, `quickSpace()`) are no longer on the first visit; `setup(1)` is still the "change region" sheet.
  - **Guide**: the "?" button (`view = "help"`, `viewHelp()`), text in `data/guide.js`. The address + `#guide` opens it before set-up, which makes it the link to share. `USER-STORIES.md` lists who the app is for and which part serves each.
- **My plot** keeps its Plot map / Bed by bed switch straight under the title in both views.
- **Settings** rows have plain titles and a one-line description (`set(k, title, desc, value, inner)` in `viewPlan()`).
- **Tabs (four):** This week (`todo`), My plot (`garden`: map or bed by bed), Crops, My plan (`plan`, `viewPlan()`: an at-a-glance summary with Change buttons, then Settings as fold-out `details.set` rows). Calendar (`cal`) and Trays (`trays`) are sub-pages with a ← Back link, reached from This week ("Whole year") and My plan. There's no gear any more; `view = "more"` is treated as "plan".
- **Back button and gesture** (`pushNav()`, `go()`, the `popstate` handler): changing tab, opening a pop-up and each first-visit step push a history entry; back closes a pop-up or returns to the previous tab or step; entries spent by closing a pop-up by hand are skipped. `goBack(parent)` drives the visible ← Back links. Use `go(view)` to change tab so history stays right.
- **Fold-outs that stay open** across redraws: give a `details` element `keep("key")` (tracked in `KEEP`). Crop cards on Crops are just the crop's name (`details.cc-wrap`, summary `.cc-title`, with a "needs a look" flag when something's wrong); tapping opens the card. Inside, the summary line comes first; portions, meals, uses, cut-and-come-again, seeds and "why little and often" sit under **Change amounts** (`details.cc-amt`). The harvest log line only shows once picking is near.
- **Beds**
  - Beds sit in sections and are named 1A, 1B… 2A…; the default size is 1.8 × 1.2 m (6 × 4 ft).
  - Each bed has parts (A–H), a cover flag, sun (`full` / `part` / `shade`), and a readiness stage `prep` 0–6: needs clearing → cleared → covered → cardboard → composted → ready → planted. Each stage has time and compost estimates (`PREP`). 6 ("Planted") counts as ready; `prepShown()` shows Planted whenever something is growing now, and `needsWhat()` beds (Planted, nothing entered) are filled last and prompt "What's growing here?" on To do and Beds.
  - Crops already in the ground are plantings with `existing:true` (`existingSheet()`): crop, variety, part, `count`, planted date (in `done`), expected harvest and clear (in `dates`), `note`. They use no trays and skip the sowing-month checks.
  - Map position is `x`, `y` and `rot`, in metres.
- **Crops tab: the planning heart**
  - `P.wants` holds one entry per crop: `{crop, variety, amt:{pw, por, use}}`.
  - The amount follows the owner's 2026 spreadsheet: kg = portion g × meals a week × weeks ÷ 1000 × 1.2. Weeks = the crop's fresh season + the storage months of the chosen use (`FOOD` in `data/crops.js`). Area = kg ÷ yield (`eat[3]`).
  - Portions default to standard sizes per person (`STD` in `data/crops.js`: 80 g, the NHS 5-a-day portion; potatoes 200 g; flavourings less) × people (`stdPortion()`).
  - Seeds: `seedsFor()` (×1.3 in modules, ×2 sown direct, ×1.1 sets/tubers). `w.seeds` is seeds you have; `w.packets` lists varieties. "Seed order" (`orderSheet()`, `readOrderLine()`) matches pasted lines to Real Seeds varieties, then crop names and `ALIAS`.
  - Crops with `succ` get a "Sow little and often" note (`successionNote()`).
  - Cut-and-come-again leaves (`CUT_LEAF` in `data/crops.js`, `isCut()`, `w.amt.cut`): 100 plants a m², first cut 2 weeks sooner, 4 seeds a module.
  - Harvest log: `P.harvests` = `[{id, crop, date, g, plant}]` (`logSheet()`). `myYield()` works out kg a m² from finished plantings; "Plan with mine" sets `w.amt.yield`, which `amountPlan()` uses instead of `eat[3]`.
  - **Cut flowers** are crops with `flower:true`, `fam:"flowers"`, level "flowers" (`FLOWER_CROPS` in `data/crops.js`). They're planned by number of plants (`w.amt.n`, `pw:1` means planned) instead of kilos; no portions, harvest log or yields. `start` overrides the sowing words (dahlia tubers, tulip bulbs).
  - **Your own crops** (`P.custom`, level "own"): typed in from the back of a seed packet in `packetSheet()` (sow indoors / outdoors / plant out / harvest-or-flowers months, spacing, frost-tender, seeds). `buildOwn()` turns that into a normal crop; `registerOwn()` adds them to `CROPS`/`CROP` on load and on every render. Reached from the crop chooser and from "Enter details" on an unrecognised seed-order line (which returns to the order with the line matched). Definitions are never deleted, so old plantings keep working.
  - The chooser's groups come from `GROUPS()`: `LEVELS`, then cut flowers, then your own crops.
  - Green manures are crops with `gm:true` (`GM_CROPS` in `data/crops.js`, level "gm" so they're not in the chooser). They never get a want; their jobs are sow → cut down → bed ready. Winter ones (`winter:true`) are cut on 1 March (`gmFix()`). `gmIdea()` offers one for each gap (no mustard before brassicas; legumes before hungry crops).
  - `placeShifted()` moves a sowing up to two months either way (within `sowOK()` months) when there's no room on its date. `P.indoors` (greenhouse or windowsill) allows hardy crops' under-cover months.
  - Beds tab "Gaps to fill" (`seasonGaps()`, `gapIdeas()`, `useShare()`): free runs of 6+ weeks, Mar–Oct, with a crop to start in modules so it's planted the week space frees (fixed `dates.plant`). Your own crops score first.
  - `replanCrop()` and `fillAll()` place sowings across bed parts. They prefer ready beds and full sun for sun-lovers (`spacePenalty`).
  - Sowings the user moved, edited or started (`p.pin`, `p.done`, or not `p.m`) are never moved by the planner.
- **Plantings** (`P.plants`): `{crop, month, half, yr, bed, part, span, area, variety, dates, done, m, pin, start}`. `datesOf(p)` works out sow → plant → harvest → clear from the crop timings, the frost dates, and any fixed or done dates. `checks(p)` returns the warnings: clashes, frost, sun, bed not ready, trays full.
- **Trays:** CD60, HR20 and 7 cm pots (`TRAYS`, `P.stock`). Each indoor sowing uses cells from sowing to planting out (`startOf`, `trayUse`). Multisowing counts are in `MULTI`.
- **Regular jobs:** `ROUTINE` holds built-in jobs. New plans have `P.routine.optIn`, so every job is off until switched on (My plan › Settings › Regular reminders); older plans keep the built-in ones on (`sug:1` ones off). `P.routine` = `{off, on, done, every, custom, optIn}`. The This week card only shows when a job is on or something's ready to pick. Harvest jobs are generated from each crop's harvest style (`pick` / `bulk` / `ground`) in `jobsOf()` and `harvestDue()`.
- **Sync between devices** (optional)
  - This uses the Cloudflare Worker and D1 database in `sync/`, keyed by the SHA-256 hash of a private sync code.
  - In the client, sync state lives in localStorage `allotment-simple:sync`. `push()` runs 2 s after a save, and `pull()` runs when the page regains focus, when it comes back online, and every 60 s. On a conflict the newer plan wins and the other is kept as Undo.
  - `data/sync-config.js` holds `SYNC_URL`; sync stays off if it's empty.
- **Feedback** (for people trying the planner):
  - Testers: "Send feedback or an idea" at the foot of every page, plus cards in the guide and Settings (`feedbackSheet()`): kind (problem / idea / anything else), message, optional name or email, optional context (page, phone or computer, counts of beds and crops, look, `VERSION`). The plan itself is never sent.
  - Service: `POST /feedback` on the sync Worker (table `feedback` in `sync/schema.sql`), 10 a day-hashed IP an hour, hidden "website" field for robots. Reading, marking done and deleting need the `X-Owner-Key` header whose SHA-256 matches the Worker secret `OWNER_KEY_HASH`.
  - Owner: open the site once per device with `#owner=<key>` (`claimOwner()`); the key is kept in localStorage `allotment-simple:plan:owner` and wiped from the address bar. Settings then shows the "Feedback inbox" (`inboxCard()`, `inboxSheet()`), and To do shows a count of new messages. The key is never written in the repo; to replace it, set a new `OWNER_KEY_HASH` with `wrangler secret put` in `sync/`.
  - `FEEDBACK_URL` in `data/sync-config.js` (defaults to `SYNC_URL`); the trial copy keeps feedback on with sync off. `ALLOWED_ORIGIN` lists the live site and the trial copy, comma-separated.
- **Plot map, now and planned:** the Beds tab opens on the map (`gardenView` defaults to "map"). `mapLayer` ("now" / "plan", localStorage `allotment-simple:mlayer`): "now" hides anything with `future:true`; "plan" shows it dashed. Beds and features added in the plan layer are `future`. A planned bed takes crops only from `buildBy` ("YYYY-MM", `builtFrom()`) and never without one (`findSpace()`), shows "Build bed X" in To do (`prepJobs()`), and "It's built" (`map-built`) clears `future`.
- **Running late** (`lateIssues()`, `lateFixes()`, `applyLateFix()`, `lateCard()` on To do): compares the planned dates (`plannedOf()`, ignoring `done`) with the actual ones (`actualOf()`: done dates, or an overdue unticked sow/plant assumed this week). If the crop now finishes 1+ week later and runs into a later, unstarted crop in the same parts, it offers: hold (pin the sow, plant later: longer in modules or pot on), sow later, move (via `findSpace()`), or finish the late crop early. "Leave it" adds to `q.ack`. Ticking a job late shows a toast; the crop sheet preview warns too.
- **Dates** are entered as month + early/mid/late (`dateField()`: a hidden input holds the ISO date, so readers are unchanged; early 5th, mid 15th, late 25th). `P.exactDates` switches to date pickers (Settings, or the link by the dates).
- **Plot map on phones:** a tap selects and the page scrolls; dragging needs "Move things" on (`mapMove`), except with a mouse. Arrow buttons nudge 10 cm; −/+ zoom (`mapZoom`).
- **Weekly reminder:** Settings › Weekly reminder (`P.remind` = `{day, hour}`, Monday = 0) makes a calendar file with one event a week for 12 months, each listing that week's jobs (`weekList()`) with an alert. On phones, calendar files open directly (`deliver()`) so the phone offers to add them.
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

## Privacy (checked Dec 2026)

- The repository is public and GitHub Pages serves every file in it, this one included. Keep names, emails, account ids and the owner's own plan out of all files.
- Unavoidable: the GitHub username is in the site address and the sync address.
- Dec 2026: with the owner's go-ahead, history was rewritten so the owner's commits use their GitHub no-reply address. Never commit with a personal email. GitHub may still serve the old commits to anyone who has their exact ids until GitHub Support purges them.

## Rules to keep

- **The site is public.** Never put the owner's personal plan, beds, name, email or account details into the code or these notes (`full/` has `STARTER = null` for this reason).
- **Real Seeds content:** only use variety names, seed counts, organic flags and tags, with links back to their pages. No descriptions, photos or prices.
- **Huw Richards' sowing list** came from course material. The owner has been told about this; don't copy more of it in.
- **Plain, friendly UK English** in the interface. Aim it at a beginner on a new allotment.
- **The layout must work at phone width.** Check desktop and phone screenshots after UI changes.
- **No external scripts or fonts at runtime.** Everything is self-hosted.

## Running and testing

```bash
python3 -m http.server 8766            # in the repo root, then open http://localhost:8766/
node tests/sync-server.mjs             # local copy of the sync service on :8787 (Node 22+, uses node:sqlite)
node tests/flow.js                     # set-up → choose crops → edit amounts → move a sowing → regular jobs
node tests/sync.js                     # two devices pairing and syncing against the local sync service
node tests/features.js                 # map on a phone, planted beds, portions, seed order, gaps, cut-and-come-again, harvest log, reminders, green manures
node tests/start.js                    # quick start, next steps, the guide, cut flowers, crops from a seed packet (and the three looks)
node tests/goals.js                    # the opening questions and how they tailor suggestions, for three kinds of grower
node tests/plan.js                     # month dates, running late and its fixes, the now / plan maps
node tests/firstvisit.js               # the first visit, back button and gesture, four tabs and My plan, crop cards
node tests/feedback.js                 # testers send feedback; the owner reads it (needs the local sync service; owner key "test-owner-key-0123456789")
```

- The tests need Playwright with Chromium. Screenshots go to `tests/shots/` (gitignored); look at them after UI changes.
- `tests/helpers.js` has `onboard(page, opts)` (walks the first visit), `amounts(page, crop)` and `setting(page, key)`.
- `flow.js`, `features.js`, `start.js`, `goals.js`, `plan.js`, `firstvisit.js` and `feedback.js` should print `errors []` for both desk and phone; `features.js` prints `FAIL` for any check that doesn't hold.
- `sync.js` logs one expected `409 (Conflict)` from the conflict test.
- `window.__plan` exposes `P` and some helpers for tests.

## Still to do

1. **Sync is deployed** (Dec 2026) at `https://allotment-sync.willwaygalloway.workers.dev` (D1 database `allotment-sync`, id in `sync/wrangler.jsonc`). To redeploy from a cloud session: the environment holds a Cloudflare API token for api.cloudflare.com. Get the account id with `CLOUDFLARE_API_TOKEN=proxy-injected npx wrangler@4 whoami` (it's deliberately not written down here, as this file is public), then run `npx wrangler@4 deploy` in `sync/` (after `npx wrangler@4 d1 execute allotment-sync --remote --file schema.sql -y` if the schema changed; it only adds what's missing) with `CLOUDFLARE_API_TOKEN=proxy-injected CLOUDFLARE_ACCOUNT_ID=<id> WRANGLER_SEND_METRICS=false`. The owner then uses Settings › Sync between devices › Start syncing and scans the QR code on their phone. (Settings now live in My plan, under Settings.)
2. **Looks (live on `main`, Dec 2026):** Settings › Look offers three looks, kept per device in localStorage `allotment-simple:look` (an inline script in `index.html` applies it before first paint): "Potting bench" (default, the `v6`/`v7` blocks in `style.css`), "Seed packet" (`[data-look="seed"]`, Fraunces headings, ink outlines) and "Soil and chalk" (`[data-look="soil"]`, dark, Kalam headings). Motion is in the `v8` block: tab changes slide by direction via the View Transitions API (`turnPage()`), sheets slide up and close with an animation, and all of it is off under reduced motion. Check all three looks after UI changes.
3. **On the trial copy only (Dec 2026), waiting for the owner's OK:** a developer friend's feedback, phases 1 and 2: the first visit as full pages (landing, one question per screen with Skip, growing zones outside the UK, finish, tour), working back button and gesture, four tabs with My plan, Getting started as the first to-do list, crops as names you tap to open, regular jobs off until chosen, clearer settings titles. Don't push to `main` until the owner says so. Phase 3 (pots and balconies) is still to do.
4. **Live on `main` (Dec 2026):** opening questions and goal-based suggestions, month dates, running late, now / plan maps with a Map options menu, phone map, Planted beds, standard portions, seed order, gaps to fill, cut-and-come-again salads, harvest log, weekly reminder, green manures, cut flowers, your own crops from a seed packet, quick start, Next steps and the guide. For trying future changes before they go live there's a trial copy (sync switched off, its own blank plan): Worker `allotment-planner-trial` at https://allotment-planner-trial.willwaygalloway.workers.dev. Redeploy from a cloud session with `CLOUDFLARE_API_TOKEN=proxy-injected CLOUDFLARE_ACCOUNT_ID=<id> scripts/deploy_trial.sh`. It packs the site into the Worker script (`scripts/build_trial_worker.mjs`) because Pages is now part of Workers, and Workers asset uploads use a one-off token that the environment's proxy replaces (401).
5. **The owner's own crops:** they may give their list of crops, sowing dates and real tray numbers. Enter these through the app (or their plan file), never into the code or these notes, then report tray clashes and when cells free up.
