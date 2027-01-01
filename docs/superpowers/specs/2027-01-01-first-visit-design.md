# A new first visit

Status: approved by the owner on 1 January 2027, with three changes (marked **owner** below). To be built and put on the trial copy, not the live site.

## Why

The first visit isn't working well, above all on phones. Measured at 390 × 664: a UK visitor meets nine question pages before a plan; the goals page is over two screens tall with Next at the bottom, and the crops page about four; the "Your plan so far" panel pushes answers down on the last four pages; a greenhouse is never asked about; and in January the first job shown is in March.

## Goals

- Something enjoyable or useful within the first few taps.
- On a 390 × 664 phone, each question's answers and its Skip or Next are in view without scrolling.
- Experienced growers can set up their own way, without beginner questions.
- Tips beside questions, and follow-up questions only where the answer calls for one.

**Not goals:** full pots-and-balcony planning (only a simple pots option here); new looks; changes to the planner after set-up, except using the new greenhouse answer.

**It fails if** swiping is the only way to do anything, if a swipe fights the phone's own Back gesture, or if the questions grow back to nine.

## Approaches considered

1. **Crops first:** swipe crops, then a few questions. The most fun; some crops picked may not suit the plot.
2. **Questions first:** a few questions, then only crops that suit. Better matched; slower to get going.
3. **Ready-made plans, or this month's jobs straight away:** good later additions, but they depend on the owner's example plans.

**Chosen by the owner: offer both 1 and 2**, plus the advanced route. Both use the same cards in a different order.

## The design

**Opening page:** the growing-bed picture, then "Swipe through some crops", "Answer a few questions" and "Grown for years? Set it up your way". "See an example plan", "How it works" and "Open a plan file" stay as small links.

**Crop cards:** about 12, one at a time, with a drawing, one line on why to grow it and one on what it needs. Right = grow it, left = not for me; buttons, Undo and arrow keys do the same. "That's enough" stops early. Questions-first changes the 12 to suit the answers and says why ("Start it on your windowsill").

**Question cards:** tap an answer and the next slides in. Swipe right goes back; swipe left goes on once answered. Touches starting within 22 px of the screen edge are left to the phone. Each has one tip and Skip.

| Question | Follow-up |
|---|---|
| Roughly where do you grow? | Outside the UK: which growing zone? |
| How much room have you got? (**owner:** a couple of large pots or growbags; then two doors, a parking space, half a tennis court, a whole one) | Half or full plot: how much of it this year? |
| Besides a windowsill, anywhere else to start seeds? (**owner:** everyone is assumed to have a windowsill, so the first answer is "Only a windowsill") | Greenhouse: how many people could stand inside? Only a windowsill: how many? |
| How many people are you growing for? | none |

Follow-ups show "You said: …" and don't add a step to the progress bar.

**What the answers do:** room sets the number and size of beds. Under cover sets `P.indoors` and a starting number of seed trays; the greenhouse size is kept in the plan so tomatoes, peppers, aubergines and cucumbers can be suggested for it. Crops-first picks that don't suit are kept, with a plain note on what to do ("buy young plants in May").

**The end page:** what's in the plan, something to do *this week* in any month, notes worth knowing, and the crops. Goals, time and bed readiness move to Getting started. The tour stays optional.

**Set it up your way:** one page with frost dates (area, then edit), beds in groups of a size, greenhouse and tray counts, a crop list to pick from or paste (using the seed-order reader), and "some crops are already in the ground". "Start with an empty plan" goes to My plot with no to-do list.

## Constraints

- Plain JavaScript in `app.js`, no libraries; the security policy, three looks and reduced motion all still apply.
- Back button and gesture keep working: each card is a history step; the crop deck is one step.
- Existing plans are untouched. Everything asked here can be changed later.
- No new sowing months from the Huw Richards list. Crop-card wording is our own.

## Calls made, for the owner to check

- Plot sizes: 2 growbags of 1 × 0.4 m, with amounts cut down to fit; 2 beds of 6 × 4 ft; 4 of 6 × 4 ft; a half plot gives 5, 10 or 21 beds of 10 × 4 ft; a full plot 9, 17 or 35 of 12 × 4 ft.
- Trays that fit: greenhouse 8, 16, 24 or 40 (**owner:** doubled); windowsill 2, 4 or 8; cold frame 6, windowsill included. These are estimates.
- "Good pairs" stays, folded away at the end of the crop cards.
- "Plan so far" panel: dropped from the question cards, replaced by the end page.

## Testing

Update `tests/helpers.js` `onboard()` and the first-visit tests; add checks for both orders, each follow-up, swipe, button and keyboard, Undo, edge touches, Back, the advanced route, and answers fitting a 390 × 664 screen in all three looks. Try it on the trial copy before it goes live.
