# My plot on phones: tiles, Walk the plot, and the map to scale on a computer

Status: approved by the owner on 1 January 2027; built on the trial copy.

## Why

The plot map is one of the most useful parts of the planner, but drawn to scale on a phone each bed is about 37 px wide: too small to name its crops or move with a finger. On a phone the map should answer "what's where, and what's free?". Laying out the plot to true size is a job for a computer.

## What was decided (owner)

- Tiles are the default on a phone.
- Tapping a tile opens Walk the plot at that bed, and you can go on through the other beds from there.
- The plot is designed to scale on a computer. On a phone, "See it to scale" says to move to a computer to do it.
- Once designed on the computer, the plot to scale shows on the phone.
- If the tiles are changed on the phone, the computer prompts for the matching change on the next visit.

## Approaches considered

1. **Tiles alone, opening the present bed page.** Least work, but no going from bed to bed at the plot.
2. **A full-screen map to scale with pinch to zoom.** Keeps the true layout, but few beds fit once names are readable, and moving beds stays fiddly.
3. **Tiles and the walk together, map to scale on a computer (chosen).** Each view does one job. The cost is keeping two arrangements (tile order, true positions) in step, which the prompt handles.

## How it works

"Phone" means a window under 760 px wide, the app's present breakpoint. Everything else counts as a computer, tablets held sideways included.

### Tiles (phone, My plot)
- A switch under the title: **Plot designer** (tiles, the default each time) and **Walk the plot**. Month control: ‹ month ›, over the same months as now.
- Tiles are grouped by section, in the plan's bed order. Each shows the bed's name, its crops in family colours with names for the chosen month, what's free, and one short flag when something needs doing.
- Planned beds that aren't built yet have a dashed edge and their build-by month.
- **Arrange:** earlier / later buttons and a "which area" choice on each tile; add or rename areas and add a bed. A bed keeps its name when it changes area.
- Gaps to fill and the readiness summary sit underneath, as now.
- "Bed by bed" is no longer offered on phones. Edit beds and Print stay.

### Walk the plot (phone)
- One bed a screen; swipe, use the back / next buttons, or tap the strip of names. It follows the tile order.
- Each bed shows its picture for the month (tap a crop or free ground as on the bed page), its jobs, which tick off the same jobs as This week, and **More about this bed**, which opens the present bed page (waiting crops, size, sun, covers, notes).
- The phone's back button or gesture returns to the tiles.
- With reduced motion, moving between beds doesn't slide.

### See it to scale
- **Computer:** the plot map, as now.
- **Phone, not designed yet:** "Move to your computer to make your whole plot to scale." If syncing is off, it explains that the computer needs the same plan and offers to switch syncing on, which gives the code to open on the computer.
- **Phone, designed:** the plot to scale, to look at only. Tapping a bed opens the walk there.
- "Designed" means something has been moved or added on the map, or "My plot is laid out" has been pressed on the computer. The automatic first layout doesn't count. Plans that have already moved things count as designed.

### The prompt on the computer
- Once a plot has been designed, these changes made on a phone are noted in the plan: a bed moved earlier or later, moved to another area, added, resized or removed. Crop changes are not.
- Next time the plan is open on a computer, a card on This week and My plot lists them in plain words, for example "On your phone you moved 2B to the patio and added 3A. Update your plot to scale?"
- **Update it** opens the map with those beds marked. Beds already resized or removed have changed on the map by themselves; a new bed waits to be placed. **Done** or **Leave it as it is** clears the list.
- The planner never moves a bed on the map by itself. Repeat changes to one bed become one line, and a change that's undone drops off.

### Syncing
- A plan lives in one browser until syncing is switched on, so the phone and computer only share a plot when it is. Nothing new is stored on the sync service; the list of changes travels inside the plan.
- When two devices change the plan at once, the present rule stands: the newer plan wins and the other is kept as Undo.

## Goals
- Every bed's crops readable on a phone without zooming, and every control at least 44 px.
- No change to existing plans' beds, positions or crops.

## Non-goals
- Pots as their own kind of space (a separate job). Until then a bed can be named "Pots" and put in its own area.
- Editing the map to scale on a phone.
- Changes to the first visit, the printed plan, or the computer's map beyond the prompt.

## Would count as failure
- Someone on a phone reaching a dead end: told to use a computer, then finding an empty plan there.
- Losing anything that can be done on a phone today without a way to reach it, other than moving things on the map to scale.

## Left to the builder
- Exact wording, flag choice when a bed has several jobs, and where the new styles sit. All three looks must work.
- Tests: a new phone test for tiles, arranging, the walk, and both "to scale" states; the sync test extended so a phone change shows the prompt on the computer. Existing tests that open the map on a phone need updating to match.
- Try it on the trial copy before it goes live.
