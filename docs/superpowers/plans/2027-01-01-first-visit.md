# New first visit: build plan

**Goal:** replace the nine-page questionnaire with crops first, questions first, or "Set it up your way", and put it on the trial copy.

**Spec:** `docs/superpowers/specs/2027-01-01-first-visit-design.md`

**How:** steps are named (not numbered) and worked out from the answers by `obFlow()`, so follow-ups come and go. Card drawings and wording live in `data/deck.js`; everything else is in the first-visit part of `app.js` and a `v28` block in `style.css`.

**Constraints:** no libraries; nothing the security policy blocks; three looks; reduced motion; back button and gesture; older plans untouched; trial only, not `main`.

**Easy to get wrong, so each has a test:**
1. Going back and changing an answer that had a follow-up (greenhouse to windowsill).
2. A double tap or fast swipes skipping a crop or a page.
3. Picking nothing at all, or skipping everything.
4. Pots: amounts must fit 0.8 m².
5. A pasted line with commas ("Lettuce Little Gem, 500 seeds" is one crop; "leeks, kale" is two), and lines it can't read.

- [x] 1. `tests/onboard.js`: both orders, follow-ups, swipe, buttons, keys, undo, edge touches, Back, pots, your own way, fit at 390 × 664 in three looks. Fails first.
- [x] 2. `data/deck.js`, `obFlow()`, `viewStart()`, `obMake()`, swipe handling, styles.
- [x] 3. "Set it up your way" (`ownPage()`, `ownMake()`), and the empty plan.
- [x] 4. Getting started gains goals; This week gives ideas when nothing's due; Settings says what cover you have.
- [x] 5. Move the other tests to the new first visit; run them all.
- [x] 6. Guide, notes, log; deploy the trial and check it there.
