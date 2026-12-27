# Allotment Plan: house style

Use this for anything made for or about Allotment Plan: documents, printouts, calendars, posters, flyers, slides and new screens in the app. It's taken from the app itself (`style.css`, the default "Potting bench" look), so things made outside the app match it.

## Name and voice

- The name is **Allotment Plan** (not "Allotment Planner"). The web address is **allotmentplan.com**.
- Plain, friendly UK English for a beginner on a new allotment. Use sentence case for headings and buttons. Spell numbers and dates the UK way, for example "21 December 2026".
- Be honest and credit sources. Say it was made with help from AI where that's relevant (see `data/words.js`).
- No personal names, emails or anyone's own plan in public material.

## Colours

**Core**

| Use | Colour |
|---|---|
| Leaf green: headings, buttons, links | `#2B6643` |
| Deep green: top bar, table headers, dark panels | `#1F3B2B` |
| Soft green: tints and highlighted rows | `#E2EEE5` |
| Paper: page background | `#F1F4EE` |
| Card and sheet white | `#FFFFFF` |
| Ink: body text | `#1A231C` |
| Secondary text | `#435044` / `#6C786D` |
| Rules and borders | `#DCE2D7` / `#C5CEC0` |
| Timber brown: bed edges, frames | `#8A6A4F` |
| Soil | `#ECE7DE` |

**Calendar and timing colours.** These are the same as the app's year chart (`.lg` in `style.css`); always use them for these meanings.

| Meaning | Colour |
|---|---|
| Sow | green `#3E9A5A` |
| Plant out | blue `#3F86C6` |
| Growing | pale green `#D7EBD9` |
| Harvest or picking | **orange `#F2B25C`** |
| Sowing days, printed mini calendar | `#7DB46F` |
| Planting-out ring, printed mini calendar | `#D9772E` |

To tell kinds of sowing apart, keep the sow green and change its pattern or tint, not its colour. For example: solid for outdoors, hatched for under cover, dotted for indoors with heat. Overwintering can be a pale band with a frost mark (❄).

**Crop families** (`--fam-*`, used on the map and bed cards)

| Family | Colour |
|---|---|
| Potatoes | `#DDB872` |
| Peas and beans | `#8DC28B` |
| Cabbage family | `#86B9C3` |
| Roots | `#EE9F6A` |
| Onion family | `#CBB0E0` |
| Squash family | `#F1CA57` |
| Tomato family | `#E88A7E` |
| Salads | `#C6E197` |
| Herbs | `#7DCAB0` |
| Flowers | `#EBA6C8` |
| Fruit | `#E58FA8` |
| Other | `#C4BDB2` |

**Warnings:** use a red edge `#B3412E` for "must do" or "don't", sparingly.

## Type

All the fonts are self-hosted in `fonts/`, with their licences (free Open Font Licence). Never load fonts from the web.

| Font | Use |
|---|---|
| **Bricolage Grotesque** (800) | Headings and titles |
| **Atkinson Hyperlegible** (400, 700) | Body text, tables and labels. Chosen because it's easy to read |
| **Kalam** (700) | Only for the hand-written plant label and the logo |
| **IBM Plex Mono** (500) | Small figures where alignment matters. Use rarely |

On paper, use body text of at least 10 pt and headings of 18–28 pt.

## Logo

- **The plant label:** a white stake (`#FBFAF6`, edge `#D6D0C2`) with **Allotment Plan** written along it in Kalam, pencil grey `#3A3936`, pushed into a small mound of earth. It's the label in `PLOT_ART` in `app.js` (look for `ha-label` and `ha-pencil`). Use it as the mark on documents, top-left or on the cover.
- **The full picture:** `PLOT_ART` is the cutaway raised bed with kale, beans, carrots and potatoes, signed with the label. Use it still on covers and posters, as the printed plan's cover does (`prCover()`, CSS block `v17`).
- **The small icon:** `favicon.svg`, two beds and a path in timber brown, for small spaces.
- Don't stretch, recolour or redraw the logo in another typeface.

## Layout habits

- Light, calm pages: paper background, white cards, generous space, rounded corners (about 8–12 px on screen, 2–3 mm on paper).
- Page tags look like **plant labels**: the little pointed tag above page titles in the app. They're the app's signature, so reuse that idea for section labels.
- Months on charts are split into **early, mid and late** (days 1–10, 11–20 and 21–end), as in the app's dates.
- Every printed page should work in black and white too: patterns and labels as well as colour.
- At the foot of each document: **allotmentplan.com** and the sources used.

## Where to look in the code

- Colours and fonts: the top of `style.css` (`:root`), with the year-chart colours in `.lg`.
- The printed plan, the best example on paper: `viewPrint()` in `app.js` and the `v17` / `v22` blocks in `style.css`.
- The logo and opening picture: `PLOT_ART` in `app.js`; the label styles are `.ha-label` and `.ha-pencil` in `style.css`.
