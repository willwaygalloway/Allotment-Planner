# Project log

A running record of every change to Allotment Plan: what was asked for, what was done, whether it went live, and what we learnt. It's here so the owner can look back on how the project was run and do the next one better.

This file is public, like the rest of the project, so it holds no names, emails, account details or anyone's own plan.

**How entries are written.** One entry per piece of work, newest at the bottom, under the date it happened:
- **Asked:** the request, in a line.
- **Done:** what changed, in plain words.
- **Live?** Trial only, or live on allotmentplan.com (and when).
- **Learnt:** anything about the process worth remembering (optional).

Entries before 21 December 2026 were written afterwards, from the project history and our conversations. Conversations before 15 December weren't available, so those entries come from the project history alone.

---

## Purpose (written 21 December 2026)

It started as a better way to plan one allotment than the 2026 spreadsheet: a planner with the dependencies built in (crops in beds from sowing and transplanting through to harvest) that could be adjusted as the season went on, so that space and time were used efficiently. As the project grew it became a shareable, public website. The aim now is a **free resource**, with costs covered by donations, possibly working with a seed company, charity, local government or growers' association for social good.

---

## November 2026

### 21 Nov: the first version
- **Asked:** turn the spreadsheet approach into a website.
- **Done:** a simple planner, plus an older "advanced" one (`full/`). The crop guide was built from Huw Richards' sowing list and the Real Seeds calendar. A weekly job refreshes Real Seeds variety names.
- **Live?** Yes, on GitHub Pages.

### 23 Nov: beds and amounts
- **Done:** sections and beds, an easy-first crop picker, how much to grow, sowing little and often, and a printable calendar.
- **Live?** Yes.

## December 2026

### 9–10 Dec: running the plot
- **Done:**
  - bed readiness
  - seed tray capacity
  - regular jobs
  - the plot map to scale
  - the Crops tab planner
  - sun
  - harvest-aware jobs
- **Live?** Yes.

### 12 Dec: two devices
- **Done:** sync between devices with a private code, on the owner's Cloudflare account.
- **Live?** Yes; switched on 15 Dec.

### 15 Dec: notes, tests and looks
- **Asked:** review and improve the look.
- **Done:** handover notes and automatic tests, then three looks to choose from, and page transitions.
- **Live?** Yes.
- **Learnt:** the first restyle looked "exactly the same" to the owner. Showing several options side by side worked better.

### 15 Dec: phone map, Planted beds, seed order
- **Asked:** a map that works on a touch screen; modules and greenhouse sowing so crops are ready when space frees; reading a seed order; standard portions; flagging crops to sow more than once; entering crops already in the ground.
- **Done:** all of that, plus "Gaps to fill". Four of six suggested next ideas were then built: cut-and-come-again salads, a harvest log, weekly calendar reminders and green manures. A trial copy was set up for testing before going live.
- **Live?** Yes, same day.
- **Learnt:** two suggested ideas, crop rotation warnings and seed stock across years, were never picked up again. Suggestions that aren't chosen straight away need writing down somewhere.

### 17 Dec: flowers, own crops, guide, privacy, feedback
- **Asked:** "other" crops from a seed packet; cut flowers; a privacy check before sharing; a quick start and a longer guide; a way for testers to send feedback.
- **Done:** all of these. The owner's email was removed from the project history (with their go-ahead). A feedback form now sends messages to a private inbox.
- **Live?** Yes.
- **Learnt:** the privacy check found personal details in the public notes and history. Checking for that before making a project public saves work.

### 18 Dec: goals, dates, running late; a developer's feedback
- **Asked:** opening questions about what people want from their plot; later, a developer friend's written feedback.
- **Done:**
  - goal-based suggestions
  - early/mid/late dates
  - running late, with fixes
  - now and planned maps, and a Map options menu
  - from the feedback: user stories, the first visit as one question per page, a working back button, four tabs with My plan, and showing less until it's needed
- **Live?** The goals work went live the same day. The feedback work went to the trial first.
- **Learnt:** outside feedback reshaped the whole first visit, and the user stories made choices easier. Plan tester rounds rather than waiting for them.

### 19 Dec: polish, a new address, printing
- **Asked:** growing zones abroad, tidier crop cards, Skip buttons, a fixed map switch, clearer settings, a Getting started list, regular jobs off by default; then Ko-fi, the new domain, Print my plan, "printed and posted", the plot month by month, and a better opening picture.
- **Done:** all of it. allotmentplan.com went live through Cloudflare, and the old address forwards each browser's plan.
- **Live?** Yes, through the day.
- **Learnt:**
  - Domain changes and browser caching confused things twice (the Wix page, an old copy). The site now tells browsers to check for updates on every visit.
  - Screenshots from the owner's screen made the Wix and Cloudflare steps easy to guide.

### 20 Dec: rows, space first, the first visit, the bed page
- **Asked:**
  - rows from the owner's spacing sheet
  - how much to grow in plain words
  - simpler readiness with covers
  - fruit and better printing
  - planning in square metres before beds
  - several varieties per crop
  - where you are in the year, and free weeks
  - the owner's own voice in the wording
  - a fix for a pop-up that slid up again
  - a better first visit
  - a proper page for each bed
- **Done:** all of it. Words spreadsheet sent to the owner.
- **Live?** Yes, in five releases.
- **Learnt:**
  - "undefined" on the beds came from an old copy of the app left open in a tab and fed newer data by sync. The app now shows a reload bar when that happens.
  - Where the spacing sheet's figures came from wasn't asked when they were used. Check sources before building on data.

## 21 December 2026

### Review and project plan
- **Asked:** look back over the whole project; find gaps, limits, sources to clarify and lost jobs; plan the next phase (video, testing and promotion, features, affiliate links, a resilience game); write it up as a printable Word project plan with a visual path; state the project's purpose; keep a log of every change from now on.
- **Done:** a review and a project plan in Word, with a roadmap diagram showing five tracks, five phases, job sizes and what's mission critical. It's kept privately, not in this public project. This log was started, with the history so far.
- **Live?** Nothing changed on the site.
- **Learnt:** the project grew from a personal tool into a public resource without a written purpose. Writing one down now gives a way to judge new ideas.

### The log goes on main
- **Asked:** put the project log on the main project.
- **Done:** this log and the note telling future sessions to keep it are now on `main`. Nothing in the app changed.
- **Live?** Yes; the file is public on GitHub.

## 27 December 2026

### How to organise the work in Claude
- **Asked:** whether to keep everything in one chat, split it into several, or use a Project in the Claude app.
- **Decided:** no Project, because most of the work is building the website, and that happens in Claude Code. Each feature gets its own fresh Claude Code session, one at a time, because the app is mostly one file and parallel coding sessions would clash. Sessions catch up from CLAUDE.md and this log, and add to the log when they finish.
- **Live?** Nothing changed on the site.

### Huw Richards' example plan
- **Decided:** no email to Huw Richards' team for now. The owner will replace the "Huw's one-bed example" with one or more example plans of their own.
- **Still open:** most crops' sowing and harvest months also come from his sowing list. That needs deciding separately: replace them with public sources, or ask permission later.
- **Live?** Not yet. This is a job for a future session.

### House style file
- **Asked:** make sure new chats produce documents (starting with a sowing calendar) in the Allotment Plan style.
- **Done:** wrote `BRAND.md`, taken from the app's own styles. It covers the name and voice, colours (with fixed meanings for calendars: sow green, plant out blue, harvest orange), fonts, the plant-label logo and layout habits. The handover notes point to it.
- **Live?** On main. The site itself doesn't change.
- **Learnt:** the sowing-calendar research couldn't reach the seed and RHS websites from this session, because they're blocked by its network settings. It moves to a fresh chat, where the sites can be allowed or the PDFs uploaded.


## 1 January 2027

### The plot map on phones: ideas
- **Asked:** the map is clunky on a phone, yet it's one of the most important features. Suggest other ways, even a looser "map" of growing spaces; then mock them up, and see whether "walk the plot" could sit beside a "plot designer".
- **Done:** checked the map at phone size and made four working mock-ups with sample beds: big tiles grouped by area, "walk the plot" (one bed a screen, swipe to the next), a full-screen map to scale, and the tiles and the walk together behind a switch. They're kept outside this project.
- **Still open:** which one to build.
- **Live?** No. Nothing in the app has changed.
- **Learnt:** drawing beds to true scale is what makes the phone map hard to use. Each bed is only 37 pixels wide, too small to name its crops, and the map starts more than halfway down the screen.

### The plot map on phones: what was decided
- **Decided:** tiles are the default on a phone; tapping one opens "walk the plot" at that bed. The plot to scale is made on a computer and shows on the phone afterwards. Changing the tiles on a phone prompts for the matching change on the computer.
- **Done:** wrote it up in `docs/superpowers/specs/2027-01-01-phone-plot-design.md`, waiting for the owner's OK.
- **Live?** No.
- **Learnt:** a plan stays on one device until syncing is switched on, so "do this on your computer" has to offer syncing too, or people will find an empty plan there.

### My plot on phones: built
- **Asked:** build it on the trial copy.
- **Done:** tiles, Arrange, Walk the plot, the plot to scale for looking at on a phone, the "move to your computer" message with syncing offered, and the prompt on the computer after changes on a phone. Also: planned beds can be added from a phone, and the opening page has a link for bringing in a plan from another device. The guide is updated. Two new sets of tests; all 15 pass.
- **Live?** Yes, on `main`, later the same day with the owner's OK. Plans saved by the earlier version were checked first: beds, crops and amounts open unchanged.
- **Learnt:**
  - Comparing the beds before and after catches every way of changing them, and undone changes vanish by themselves. Noting each button press would have missed some.
  - The printed plan's test had stopped working before this change, because it set the clock in two ways at once. It now sets it once.
  - Checked again on allotmentplan.com once live: 12 sets of tests pass there. They showed one browser error that isn't from this project: Cloudflare adds its own visitor-counting script to the page (its Web Analytics, switched on by itself when the address was added in December). The site's security policy blocks it, so it has never counted anyone.

### A new first visit: design and mock-up
- **Asked:** the first visit isn't working well, especially on phones. Ideas other than a questionnaire, swiping, a route for experienced growers, tips, and follow-up questions (such as how many people fit in the greenhouse). Then: offer both starting with crops and starting with questions.
- **Done:** walked through the current first visit at phone size, wrote a design (`docs/superpowers/specs/2027-01-01-first-visit-design.md`) and made a private clickable mock-up of all three routes. Nothing in the app changed.
- **Live?** No. Waiting for the owner's OK on the design.
- **Learnt:** measuring the pages on a phone-sized screen showed the problem quickly: nine question pages, some two to four screens tall.

### The new first visit, built
- **Asked:** three changes to the design, then build it on the trial: twice the seed trays in each greenhouse; assume everyone has a windowsill ("only a windowsill"); and an option smaller than one or two raised beds (a couple of large pots or growbags).
- **Done:** the opening page now offers swiping crops first, answering four short questions first, or "Set it up your way" on one page (or an empty plan). Follow-up questions appear only when needed, each question has a tip, and the end page gives something to do this week in any month. Pots make two small growing spaces with the amounts cut to fit. Goals, experience and time moved to Getting started. The "plan so far" panel has gone; Good pairs stays, after the last crop card.
- **Live?** Yes, on `main`, later the same day with the owner's OK, joined with My plot on phones (which went live first). All 16 sets of tests pass on the joined version. Plans saved by the earlier version open unchanged. Checked again on allotmentplan.com on a simulated phone and computer: the only browser error is Cloudflare's visitor-counting script, which the site's security policy blocks.
- **Learnt:** a clickable mock-up before building got three useful corrections while they were still cheap to make.
- **Learnt:** two pieces of work share one trial address, so putting one up replaces the other (it happened within three minutes). The trial now has this and "My plot on phones" together, from a one-off combined copy. Check what's on the trial before deploying, and combine rather than replace.

### Counting visitors
- **Asked:** switch off Cloudflare's visitor counting, and add our own count in the most appropriate place.
- **Done:** the live site now tells Cloudflare to leave its pages alone, so its script is gone. Our own count is a daily tally that each phone or computer adds one to, once a day. It sits under the Feedback inbox on My plan, where only the owner sees it. A Privacy link at the foot of every page says what's counted and lets people say no.
- **Live?** Cloudflare's script is gone from the live site. The new count went live later the same day.
- **Learnt:**
  - A device can work out for itself whether this is its first visit this week or month. So the totals can show different visitors without giving anyone a number or storing anything about them.
  - The Cloudflare key used here can look at the account's analytics setting but not change it. One line in the program that serves the site did the same job.
  - Checked on allotmentplan.com that evening by visiting as a robot, which the service answers but never counts. That tests the live count without adding to it.

### Ten made-up growers try the first visit
- **Asked:** create ten people with different experience of technology and allotments, take them through the first visit, and suggest changes.
- **Done:** ten simulated walk-throughs on phone, tablet and computer sizes, started in different months. These are not real people's opinions. Nothing in the app changed.
- **Found, and checked separately:**
  - Starting mid-season fills "Still to do" with jobs for crops never sown (in July: "start picking peas").
  - "Next up" skips anything due in the next three weeks.
  - A pasted crop list misses common names (potatoes, sprouts, French beans), reads "onion sets" as onions from seed, and drops a second variety and any unmatched line without saying so.
  - On small phone screens the crop card's buttons slide under the bar at the foot.
  - For keyboard and screen reader users, focus isn't moved to each new question or card.
  - My plot says every bed is free, and suggests filling the gaps, before the chosen crops are in beds.
- **Live?** Nothing to put live. Waiting for the owner to choose which changes to make.
- **Learnt:** earlier tests mostly started in January, which hid the mid-season problem. Test new visits in several months.

### 1 Jan: what ten made-up growers stumbled on (trial)
- **Asked:** fix the first six problems from the made-up growers' feedback on the trial site, then do everything on the "worth doing next" list. Leave out windowsill-only growing and community gardens.
- **Done, the first six:**
  - Start on any day of the year: every sowing is from today onwards. If it's too late this year, the crop is planned for next year and the planner says so, with a way to say you've already got some growing.
  - "Next up" on This week names the very next job, even when it's only days away.
  - Pasted lists are read in everyday words (spuds, toms, sprouts, onion sets), keep every variety on a line, and show what was left out.
  - On small phones the crop card, its words and its buttons fit on one screen.
  - Each new question or card is announced to screen readers, and the keyboard carries on from there.
  - My plot offers "Put my crops in beds" instead of calling every bed free.
- **Done, worth doing next:** feet as well as metres; Getting started cut from nine items to five or six (fewer for pots, and no map on a phone); strawberries and other fruit say when the first picking comes; cards you can sow now come first; in very cold places hardy crops wait for the thaw.
- **Live?** Trial first, then live later the same day (see the next entry).
- **Learnt:** checking the list reader against the planner's own crop names found a mistake the everyday names hadn't: "Potatoes, first early" was read as two crops. Try the plainest input as well as the awkward ones.

### 1 Jan: settings, autumn dates, and going live
- **Asked:** put feet or metres in Settings and think of other settings people might want; one visitor count is enough; fix the autumn dates; go live and check.
- **Done:**
  - Settings are in five groups. Metres or feet lives there (and on "Set it up your way", before there's a plan).
  - New settings: text size, the opening picture on or off, how much extra to grow (none, a little, plenty), and counting visits on or off.
  - Autumn sowings now go in earlier where the first frost comes early, and a little later where it's mild. It was the other way round. Crops that stand the winter are still picked in spring at the right time. In plans people had already saved, crops already started keep their dates, and nothing is moved into another crop.
  - The site has one visitor count: our own. Cloudflare's stays off.
- **Live?** Yes, on `main`, with the owner's OK.
- **Learnt:** a date rule that looks right in one place can be backwards in another. The guide's dates come from west Wales, where this rule changes nothing, so it only showed in the Highlands and Cornwall. Check both ends of the country.

### 1 Jan: weeks you're away, and which page opens first
- **Asked:** add the two settings suggested last time: weeks you're away, and which page opens first.
- **Done:**
  - Weeks you're away: pick them from This week or Settings. The planner moves sowing and planting to weeks you're here, but only when you tap Move, and never into a clash or a frost. Seedlings already sown wait in their modules until you're back.
  - The week before a trip, This week lists what to pick and what needs watering. Weeks away also show on the year chart, the calendar, the printed months and the weekly reminder.
  - Which page opens first: This week, My plot, Crops or My plan, chosen on each device.
- **Live?** Trial first, then live later the same day, with the owner's OK.
- **Learnt:** 180 made-up trips, in three areas at four times of year, showed what a few hand-picked ones wouldn't: every holiday of up to three weeks could be planned round, and only six-week trips left a job stuck.

### 1 Jan: weeks you have more time
- **Asked:** a way to say which weeks you have more time available.
- **Done:**
  - This half existed, as "Pick weeks when you've time to spare" under the year on This week. It's now called "Weeks you have more time", and is in Settings as well, beside Weeks you're away. It says how many sowings could move before you tap Move.
  - Gathering sowings into a week is more careful: no frost risk and no overfilled seed trays (it only looked for clashes in the beds before), and crops sown little and often stay spread out.
- **Live?** Trial first, then live the same day with the two settings above, with the owner's OK.
- **Learnt:** if the owner asks for something that's already there, it's hidden or badly named. Fix that as well as answering.

### 1 Jan: three new settings go live
- **Asked:** put weeks you're away, weeks you have more time, and which page opens first live, and check for errors.
- **Done:** checked that plans saved by the version before open unchanged, then put them live and ran the tests against the live site. They found no errors. A picture of the live page showed a busy month's bar hiding the marks for weeks away and more time, so the bars now stop below the marks.
- **Live?** Yes, on `main`, with the owner's OK.
- **Learnt:** tests passing isn't the same as looking right. Look at a full, busy plan as well as a small one.
