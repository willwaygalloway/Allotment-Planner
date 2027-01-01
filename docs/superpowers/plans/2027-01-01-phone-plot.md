# My plot on phones: implementation plan

**Goal:** tiles and Walk the plot on phones, the plot to scale made on a computer, and a prompt there after phone changes.
**Spec:** `docs/superpowers/specs/2027-01-01-phone-plot-design.md`. **Carried out** in the same session, at the owner's word ("Build it on the trial").
**Architecture:** all in `app.js` and a `v28` block in `style.css`, no new libraries. New views `walk` and `scale` use the present `go()` history. Phone changes are found by comparing the beds with a snapshot, so every way of editing beds is covered.

## Global constraints
- Phone = under 760 px wide. Controls at least 44 px. Three looks. Reduced motion. Plain UK English.
- No change to existing plans' beds, positions or crops. Nothing new on the sync service.

## Names
- `phone()`; `tileOrder()` beds by section order; `viewTiles(sel, ms)`, `viewWalk()`, `viewScale()`.
- `openBed(id)` opens the walk on a phone, the bed page otherwise; `bed-more` always opens the bed page.
- `P.map.made` true once something is moved or added on the map, or `map-made` is pressed.
- `P.phonePlot` = snapshot `[{id, name, sec, secName, i, len, wid}]` from before the first phone change. `plotDiff()` returns `{words, ids}`; empty means the snapshot is dropped.
- `phoneCard()` on This week and My plot, on a computer only: `phone-update`, `phone-clear`.

## Tasks
- [x] 1. Tiles, arranging, walk (`tests/phone.js`): tiles by default; tap opens that bed; swipe and buttons; back returns; a job ticked in the walk is ticked on This week; arranging and areas; no page wider than the screen.
- [x] 2. To scale on the phone: message when not made (with syncing offered), look-only map when made.
- [x] 3. Prompt on the computer (`tests/phonesync.js`, two devices): phone change, computer card, update, done; undone change leaves no card; changes made on the computer never show as the phone's.
- [x] 4. Update the older tests that used the map on a phone; guide, tour, notes, log.
- [x] 5. Every test, all three looks, then the trial copy.

## Review focus
- A plan with no beds, one bed, or an empty area.
- Undo after a phone change. The window crossing 760 px while in the walk.
- A bed removed while the walk was on it. Long bed and area names.
- An existing plan whose map was already arranged counts as made.
