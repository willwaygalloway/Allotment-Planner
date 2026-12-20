/* The first visit (landing page, one question per screen, finish, tour), the back button and gesture,
   the four tabs with My plan, and crop cards that keep the detail tucked away.
   Run with the site served on :8766 (python3 -m http.server 8766). */
const {chromium, devices} = require("playwright"); const OUT = __dirname + "/shots"; require("fs").mkdirSync(OUT, {recursive:true});
const ok = (cond, msg) => { if(!cond){ console.log("FAIL", msg); process.exitCode = 1; } else console.log("ok  ", msg); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for(const [label, opts] of [["phone", devices["Pixel 7"]], ["desk", {viewport:{width:1200, height:900}}]]){
    const ctx = await b.newContext(opts); const page = await ctx.newPage();
    page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if(m.type() === "error") errs.push(m.text()); });
    await page.clock.install({time:new Date("2027-02-10T10:00:00")});
    const shot = async n => { await page.waitForTimeout(200); await page.screenshot({path:OUT + "/v-" + label + "-" + n + ".png"}); };
    const h1 = () => page.textContent("#main h1");
    const eyebrow = () => page.evaluate(() => (document.querySelector("#main .hero .eyebrow") || {}).textContent);
    const tag = label + ": ";
    await page.goto("http://localhost:8766/"); await page.waitForTimeout(400);

    // landing page: a short statement, a picture, two buttons; no tabs yet, no pop-up
    ok(await page.isVisible(".ob-hello .hero-art") && await page.isVisible('[data-act="ob-next"]') && await page.isVisible('.ob-hello [data-act="example"]'), tag + "the landing page has a picture, Get started and See an example");
    ok(await page.textContent(".hero-art .ha-pencil") === "Allotment Plan" && await page.textContent("#plan-name") === "Allotment Plan", tag + "branded Allotment Plan, on the plant label and in the top bar");
    ok(await page.$eval(".hero-art .ha-pencil", t => { const a = t.getBoundingClientRect(), l = t.closest("g").querySelector(".ha-label").getBoundingClientRect(); return a.top >= l.top - 1 && a.bottom <= l.bottom + 1 && a.left >= l.left - 1 && a.right <= l.right + 1; }), tag + "the writing sits inside the label");
    ok(!(await page.isVisible(".nav")) && !(await page.$("#sheet")), tag + "no tabs and no pop-up during the first visit");
    await shot("1hello");

    // one question per screen; back goes to the previous question
    await page.click('[data-act="ob-next"]'); await page.waitForTimeout(200);
    ok(/grown veg before/.test(await h1()), tag + "the first question: have you grown veg before");
    await page.click('[data-act="ob-exp"][data-v="new"]'); await page.waitForTimeout(250);
    ok(/where do you grow/i.test(await h1()), tag + "one tap moves on to the next question");
    await page.goBack(); await page.waitForTimeout(250);
    ok(/grown veg before/.test(await h1()), tag + "the back gesture returns to the previous question");
    await page.click('[data-act="ob-exp"][data-v="new"]'); await page.waitForTimeout(250);
    await page.click(".ob-top .back-link"); await page.waitForTimeout(250);
    ok(/grown veg before/.test(await h1()), tag + "and so does the ← Back link");
    await page.click('[data-act="ob-exp"][data-v="new"]'); await page.waitForTimeout(250);
    await page.click('[data-act="ob-region"][data-v="south"]'); await page.waitForTimeout(250);
    ok((await page.$$(".ob h1")).length === 1 && (await page.$$(".ob-dots i.on")).length >= 3, tag + "progress dots show where you are");
    await page.click('[data-act="ob-next"]'); await page.waitForTimeout(200);
    await page.click('[data-act="ob-size"][data-v="0"]'); await page.waitForTimeout(250);
    await page.click('[data-act="ob-ready"][data-v="5"]'); await page.waitForTimeout(250);
    await page.click('[data-act="ob-aim"][data-a="easy"]'); await page.click('[data-act="ob-next"]'); await page.waitForTimeout(200);
    await page.click('[data-act="ob-time"][data-v="little"]'); await page.waitForTimeout(250);
    await page.click('[data-act="ob-people"][data-v="3"]'); await page.waitForTimeout(400);
    const n = await page.$$eval(".ob-tiles .tile[aria-pressed=true]", t => t.length);
    ok(n >= 4 && n <= 8, tag + "starter crops come ready-ticked (" + n + ")");
    await shot("2crops");
    await page.click('[data-act="ob-make"]'); await page.waitForTimeout(400);
    ok(/Your plan’s ready/.test(await h1()) && await page.isVisible(".ob-first"), tag + "a clear finish: your plan’s ready, with the first jobs");
    await shot("3done");

    // the tour: one card per tab
    await page.click('[data-act="tour"]'); await page.waitForTimeout(300);
    const seen = [];
    for(let i = 0; i < 5; i++){ seen.push(await page.textContent(".tour h3")); if(i < 4){ await page.click('.tour [data-act="tour-go"] >> text=Next'); await page.waitForTimeout(250); } }
    ok(seen.slice(0, 4).join(",") === "This week,My plot,Crops,My plan" && /more/.test(seen[4]), tag + "the tour visits the four tabs, then the extras: " + seen.join(", "));
    await shot("4tour");
    await page.click('.tour [data-act="tour-end"] >> text=Got it'); await page.waitForTimeout(200);
    ok(!(await page.$(".tour")), tag + "the tour closes");
    const tabs = await page.$$eval(".nav button", l => l.map(x => x.textContent.trim()));
    ok(tabs.join(",") === "This week,My plot,Crops,My plan", tag + "four tabs: " + tabs.join(", "));

    // My plan: the summary first; back from a sub-page returns to it
    ok(await page.isVisible(".plan-sum") && (await page.$$(".pl-row")).length >= 8, tag + "My plan starts with a summary");
    ok(!(await page.isVisible('details[data-keep="set-sync"] .card')), tag + "settings are folded away");
    await page.click('.plan-sum [data-view="trays"]'); await page.waitForTimeout(400);
    ok(/Seed trays/.test(await eyebrow()), tag + "Trays opens from My plan");
    await page.goBack(); await page.waitForTimeout(400);
    ok(/My plan/.test(await eyebrow()), tag + "back returns to My plan");
    await page.click('.plan-sum [data-view="cal"]'); await page.waitForTimeout(400);
    await page.click(".back-link"); await page.waitForTimeout(400);
    ok(/My plan/.test(await eyebrow()), tag + "the ← Back link on the calendar does too");

    // a pop-up closes on back, and the page behind stays put
    await page.click('.nav [data-view="crops"]'); await page.waitForTimeout(400);
    await page.click('[data-act="wants"]'); await page.waitForTimeout(300);
    ok(!!(await page.$("#sheet")), tag + "the crop chooser opens");
    await page.goBack(); await page.waitForTimeout(400);
    ok(!(await page.$("#sheet")) && /growing season/.test(await eyebrow()), tag + "back closes it and stays on Crops");
    await page.goBack(); await page.waitForTimeout(400);
    ok(/My plan/.test(await eyebrow()), tag + "back again goes to the tab before");

    // crop cards: the summary line, with the detail behind Change amounts
    await page.click('.nav [data-view="crops"]'); await page.waitForTimeout(400);
    const first = await page.$eval(".crop-card", c => c.id.slice(3));
    ok(!(await page.isVisible("#cc-" + first + " .cc-body")), tag + "crops start as just their names");
    await page.click("#cc-" + first + " .cc-title"); await page.waitForTimeout(150);
    ok(await page.isVisible("#cc-" + first + " .cc-body"), tag + "tapping a name opens the crop");
    ok(!(await page.isVisible("#cc-" + first + ' [data-act="amt"]')), tag + "amounts are tucked away");
    await page.click("#cc-" + first + " .cc-amt summary"); await page.waitForTimeout(150);
    ok(await page.isVisible("#cc-" + first + ' [data-act="amt"]'), tag + "Change amounts opens them");
    await page.click("#cc-" + first + ' [data-act="amt"][data-k="pw"][data-v="2"]'); await page.waitForTimeout(300);
    ok(await page.isVisible("#cc-" + first + ' [data-act="amt"]'), tag + "and they stay open while you change them");
    ok(!(await page.isVisible("#cc-" + first + " .cc-log")), tag + "no harvest log before anything’s ready to pick");
    await page.locator("#cc-" + first).screenshot({path:OUT + "/v-" + label + "-5card.png"});
    await page.click('.nav [data-view="todo"]'); await page.waitForTimeout(400);
    const order = await page.$$eval("#main .card h3", l => l.map(x => x.textContent).slice(0, 2));
    ok(order[0] === "Getting started" && order[1] === "To do this week", tag + "This week starts with Getting started, then this week’s jobs (" + order.join(", ") + ")");
    ok(!(await page.isVisible(".card.routine")), tag + "no regular jobs until you choose some");
    await shot("6week");
    await ctx.close();
  }
  // skipping, and growing outside the UK
  { const ctx = await b.newContext(devices["Pixel 7"]); const page = await ctx.newPage();
    page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if(m.type() === "error") errs.push(m.text()); });
    await page.goto("http://localhost:8766/"); await page.waitForTimeout(400);
    await page.click('[data-act="ob-skipall"]'); await page.waitForTimeout(300);
    ok(/suggest/.test(await page.textContent("#main h1")) && (await page.$$(".ob-tiles .tile[aria-pressed=true]")).length >= 5, "skip the questions: straight to starter crops");
    await page.goto("http://localhost:8766/"); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(400);
    await page.click('[data-act="ob-next"]'); await page.waitForTimeout(200);
    await page.click('[data-act="ob-skip"]'); await page.waitForTimeout(200);
    ok(/where do you grow/i.test(await page.textContent("#main h1")), "Skip moves past a question");
    await page.click('[data-act="ob-region"][data-v="intl"]'); await page.waitForTimeout(300);
    ok(/growing zone/.test(await page.textContent("#main h1")), "somewhere else in the world asks for a growing zone");
    await page.screenshot({path:OUT + "/v-phone-7zone.png"});
    await page.click('[data-act="ob-zone"][data-v="6"]'); await page.waitForTimeout(300);
    const pl = await page.evaluate(() => ({lf:window.__plan.P.lf, region:window.__plan.P.region, zone:window.__plan.P.zone}));
    ok(pl.region === "intl" && pl.zone === 6 && pl.lf.slice(5) === "04-25", "zone 6 sets a last frost of about 25 April (" + pl.lf + ")");
    ok(/How many beds/.test(await page.textContent("#main h1")), "then on to the beds");
    await page.goBack(); await page.waitForTimeout(250);
    await page.click(".ob-own > summary"); await page.selectOption("#ob-lf-p", "m"); await page.selectOption("#ob-lf-m", "2027-03"); await page.selectOption("#ob-ff-p", "l"); await page.selectOption("#ob-ff-m", "2027-11");
    await page.click('[data-act="ob-ownfrost"]'); await page.waitForTimeout(250);
    const own = await page.evaluate(() => [window.__plan.P.lf, window.__plan.P.ff, window.__plan.P.zone]);
    ok(own[0] === "2027-03-15" && own[1] === "2027-11-25" && own[2] == null, "or type your own frost dates (" + own.join(", ") + ")");
    await ctx.close(); }
  // each later visit: the growing bed plays (tap skips it), then This week; and the tour can be taken again
  { const {onboard} = require("./helpers.js");
    for(const [label, opts] of [["phone", devices["Pixel 7"]], ["desk", {viewport:{width:1200, height:900}}]]){
      const ctx = await b.newContext(opts); await ctx.addInitScript(() => { window.__splash = true; }); const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message));
      await p.goto("http://localhost:8766/"); await p.waitForTimeout(300);
      ok(!(await p.locator("#splash").count()), label + ": no splash on the very first visit (the landing page has the picture)");
      await onboard(p, {}); await p.reload(); await p.waitForTimeout(200);
      ok(await p.isVisible("#splash .hero-art"), label + ": opening the planner again plays the growing bed");
      await p.waitForTimeout(3900);
      ok(!(await p.locator("#splash").count()) && /Week of/.test(await p.textContent(".hero h1")), label + ": then it fades to This week");
      await p.reload(); await p.waitForTimeout(400); await p.mouse.click(60, 300); await p.waitForTimeout(700);
      ok(!(await p.locator("#splash").count()), label + ": a tap skips it");
      await p.goto("about:blank"); await p.goto("http://localhost:8766/#guide"); await p.waitForTimeout(300);
      ok(!(await p.locator("#splash").count()), label + ": not when opening a link such as the guide");
      await p.click('#main [data-act="tour"]'); await p.waitForTimeout(400);
      ok(await p.isVisible(".tour") && /This week/.test(await p.textContent(".tour h3")), label + ": the guide can start the tour again");
      await p.click('[data-act="tour-end"]'); await p.click('.nav [data-view="plan"]'); await p.waitForTimeout(300);
      await p.click('.plan-sum [data-act="tour"]'); await p.waitForTimeout(400);
      ok(await p.isVisible(".tour"), label + ": so can My plan › Take the tour");
      await ctx.close();
      const c2 = await b.newContext(Object.assign({}, opts, {reducedMotion:"reduce"})); await c2.addInitScript(() => { window.__splash = true; }); const q = await c2.newPage();
      await q.goto("http://localhost:8766/"); await onboard(q, {}); await q.reload(); await q.waitForTimeout(200);
      ok(!(await q.locator("#splash").count()), label + ": no splash for people who've asked for less motion"); await c2.close();
    } }
  console.log("errors", JSON.stringify(errs));
  await b.close();
})();
