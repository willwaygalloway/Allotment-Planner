# Allotment Planner

A simple, free planner for an allotment or veg beds. It tells you when to sow, plant out and pick each crop, shows what is in each bed month by month, and gives you a weekly to-do list.

- Sowing and harvest months come from **Huw Richards' Master Vegetable Sowing List** and the **Real Seeds sowing calendar**. They shift earlier or later with the user's frost dates.
- Variety suggestions come from the **[Real Seeds catalogue](https://realseeds.co.uk/)**. GitHub refreshes the list every Monday.
- There are no accounts. Each person's plan is saved in their own browser, and they can save it as a file. If they switch on *Sync between devices*, a copy is kept on the site owner's small Cloudflare service, filed under a scrambled version of a private code that only their devices know. The same service keeps a daily tally of visits: totals only, nothing about who visited, and anyone can say no.

## Put it on GitHub Pages (about 5 minutes)

1. On GitHub, click **+ › New repository**. Name it, for example, `allotment-planner`, and make it **Public**.
2. On the new repository's page, click **uploading an existing file**. Drag in everything from this folder, including the hidden `.github` folder and `.nojekyll`, then click **Commit changes**.
   - On a Mac, Finder hides files that start with a dot. Press **Cmd + Shift + .** in Finder to show them before you drag.
   - If `.github` won't upload, see "If the weekly update isn't there" below.
3. Go to **Settings › Pages**. Under "Build and deployment", choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
4. Wait a minute. The address appears at the top of the Pages settings, for example `https://yourname.github.io/allotment-planner/`.

### The weekly Real Seeds update

- `.github/workflows/update-realseeds.yml` runs every Monday morning.
- It reads the Real Seeds catalogue pages and updates `data/realseeds.js` with variety names, packet sizes and organic flags. It doesn't copy descriptions, photos or prices: each variety links back to its page on Real Seeds.
- To run it straight away, open the **Actions** tab, choose **Update Real Seeds catalogue**, then **Run workflow**. If GitHub asks you to enable workflows, say yes.
- If the update can't read a page, or a page suddenly lists far fewer varieties (for example because Real Seeds changed its site), it keeps the previous list for that page. The planner never ends up with an empty list.

**If the weekly update isn't there.** Some browsers won't upload folders that start with a dot. If that happens:

1. In the repository, click **Add file › Create new file**.
2. Name it `.github/workflows/update-realseeds.yml`.
3. Paste in the contents of that file from this folder.
4. Commit it.

## What's here

| Path | What it is |
|---|---|
| `index.html`, `app.js`, `style.css` | The simple planner |
| `data/crops.js` | The crop guide: Huw Richards' sowing list, the Real Seeds calendar (read to the nearest half month) and typical growing times |
| `data/realseeds.js` / `.json` | Real Seeds varieties, updated weekly by the workflow |
| `scripts/update_realseeds.py` | The catalogue reader. `catalogue_rules.json` says which page feeds which crop |
| `full/` | The advanced planner (nursery trays, quantities, plan versions, exports). It keeps its own separate plan. |
| `sync/` | The optional sync service (Cloudflare Worker + D1 table) and how to set it up |
| `data/sync-config.js` | Where the planner finds the sync service; empty means sync is off |
| `vendor/qrcode.js` | QR code generator by Kazuhiko Arase (MIT licence) |
| `fonts/` | Self-hosted fonts (SIL Open Font Licence, see `fonts/licences`), so nothing loads from Google |

## How the planner works

**Set-up** asks about the plot only; crops come afterwards.

1. **Where you grow** sets your frost dates, which shift every sowing date.
2. **How long you've had the plot.**
   - Year 1: clear a few beds and grow easy staples.
   - Year 2: add a few "worth a try" crops.
   - Year 3 and beyond: the whole plot, plus trickier crops.

   This decides which crops are suggested first, and whether new beds start as "needs clearing".
3. **Sections and beds.**
   - Beds are named 1A, 1B… 2A…; the default is 6 × 4 ft.
   - You can set each bed's size, number of parts, sun (full sun, part shade, shady) and how ready it is.
4. **Seed trays and pots.** Charles Dowding 60-cell trays, Huw Richards 20-cell trays and 7 cm pots.

**The Crops tab** is where you plan what to grow.

- **Choose crops.** They're grouped as easy, worth a try, and for when you're confident.
- **For each crop, set three things:**
  - the portion size; each crop says what a portion looks like
  - meals a week
  - how you'll use it: fresh only, or also stored, frozen, pickled or left in the ground
- **How the amount is worked out.** It follows the 2026 "How much food" sheet:
  - kg = portion × meals a week × weeks eaten × 1.2
  - weeks eaten = the fresh season, plus the storage months
  - space = kg ÷ typical yield per m²
- **Succession.** Salads and roots are split into several smaller sowings a few weeks apart.
- **Placing crops.** **Put these in my beds** places everything. It uses ready beds first and full sun for crops that need it. Changing an amount re-plans that crop straight away. Sowings you've moved, edited or started stay where they are.
- **Moving a sowing.** When you move a sowing, each option says whether it fits, is busy, is too shady or isn't ready yet.

**Other features**

- **Bed readiness.** Beds go from red to green: needs clearing, cleared & weeded, covered, cardboard down, composted, ready to plant. Each step comes with time and compost estimates.
- **Trays.** Shows the cells in use week by week, with shortfall warnings.
- **Regular jobs.**
  - The usual jobs, plus a list of ideas you can switch on.
  - Your own jobs, with how often and in which season.
  - You can change how often any job comes round.
  - Picking and lifting jobs are added automatically from what's growing:
    - crops picked over weeks get a weekly "Pick" job
    - crops left in the ground get a fortnightly "Lift as you need it" job, which can run into winter
    - crops harvested in one go get a single "Harvest all" job that says how to store them
- **Plot map.** Beds to scale, which you can drag and rotate, plus paths, a shed, compost bays and so on. You can colour it by readiness, by what's growing in a given month, or by sun.

**Sync between devices** (optional): once you've set up the small Cloudflare service in `sync/` (see `sync/README.md`), Settings › Sync between devices gives each plan a private code and QR code. Scan it on another device to use the same plan on both.

The **Calendar** tab shows the year at a glance and prints on one landscape page.

## Adding features later

Good next steps: a seed list, a harvest log, and nursery tray counts. The advanced planner in `full/` already has working versions to borrow from.

## Using your own plan

Plan files from the advanced planner (`allotment-plan.json`) open in the simple planner: **Settings › Open plan file**. Beds, crops and their dates come across. Flowers and green manures are left out.

## Credits

- Succession sowing: [Charles Dowding](https://www.charlesdowding.co.uk/lessons/succession-and-rotation) and the [RHS](https://www.rhs.org.uk/advice/profile?PID=730). Easy crops: [Which? Gardening](https://www.which.co.uk/reviews/grow-your-own/article/growing-vegetables/the-five-easiest-vegetables-to-grow).
- Sowing and harvest months: Huw Richards, *Master Vegetable Sowing List* and *One Bed, More Harvests* (Productive Planting Plan 2.0).
- [Real Seeds Sowing and Harvesting Calendar](https://realseeds.co.uk/Printablesowing.html) and [catalogue](https://realseeds.co.uk/).
- Growing times are typical figures. Varieties, soil and weather decide the actual day.
