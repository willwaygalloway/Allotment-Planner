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
    ok(await page.isVisible(".ob-hello .hero-art") && await page.isVisible('[data-act="ob-start"]') && await page.isVisible('.ob-hello [data-act="example"]'), tag + "the landing page has a picture, the ways to start and an example");
    ok(await page.textContent(".hero-art .ha-pencil") === "Allotment Plan" && await page.textContent("#plan-name") === "Allotment Plan", tag + "branded Allotment Plan, on the plant label and in the top bar");
    ok(await page.$eval(".hero-art .ha-pencil", t => { const a = t.getBoundingClientRect(), l = t.closest("g").querySelector(".ha-label").getBoundingClientRect(); return a.top >= l.top - 1 && a.bottom <= l.bottom + 1 && a.left >= l.left - 1 && a.right <= l.right + 1; }), tag + "the writing sits inside the label");
    ok(!(await page.isVisible(".nav")) && !(await page.$("#sheet")), tag + "no tabs and no pop-up during the first visit");
    await shot("1hello");

    // one question per screen; back goes to the previous one (tests/onboard.js goes through them all)
    await page.click('[data-act="ob-start"][data-v="questions"]'); await page.waitForTimeout(350);
    ok(/where do you grow/i.test(await h1()), tag + "the first question: where do you grow");
    const ans = async v => { await page.click('.ob-choice[data-v="' + v + '"]'); await page.waitForTimeout(450); };
    await ans("south"); ok(/How much room/.test(await h1()), tag + "one tap moves on to the next question");
    const bar = () => page.$eval(".ob-bar", x => +x.getAttribute("aria-valuenow")), b1 = await bar();
    await page.goBack(); await page.waitForTimeout(350); ok(/where do you grow/i.test(await h1()), tag + "the back gesture returns to the previous question");
    await ans("south"); await page.click(".ob-top .back-link"); await page.waitForTimeout(350); ok(/where do you grow/i.test(await h1()), tag + "and so does the ← Back link");
    await ans("south"); await ans("car"); ok((await page.$$(".ob h1")).length === 1 && await bar() > b1, tag + "a bar shows how far through you are");
    await ans("sill"); await ans("2"); await ans("3");
    while(await page.$("#dk-card")){ await page.click('[data-act="ob-yes"]'); await page.waitForTimeout(260); }
    await shot("2crops"); await page.click('[data-act="ob-next"]'); await page.waitForTimeout(400);
    ok(/Your plan’s started/.test(await h1()) && await page.isVisible(".ob-first"), tag + "a clear finish: your plan’s started, with the first jobs");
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
