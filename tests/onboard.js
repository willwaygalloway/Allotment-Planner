/* The new first visit: swipe crops first or answer questions first, follow-up questions, pots, and "Set it up your way".
   Run with the site served on :8766 (python3 -m http.server 8766). */
const {chromium} = require("playwright"); const OUT = __dirname + "/shots"; require("fs").mkdirSync(OUT, {recursive:true});
const URL = process.env.SITE || "http://localhost:8766/";
const ok = (cond, msg) => { if(!cond){ console.log("FAIL", msg); process.exitCode = 1; } else console.log("ok  ", msg); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (o = {}) => {
    const ctx = await b.newContext(Object.assign({viewport:{width:390, height:664}, isMobile:true, hasTouch:true}, o.ctx)); const p = await ctx.newPage();
    if(o.look) await ctx.addInitScript(l => localStorage.setItem("allotment-simple:look", l), o.look);
    p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if(m.type() === "error") errs.push(m.text()); });
    await p.clock.install({time:new Date(o.date || "2027-01-20T10:00:00")}); await p.goto(URL); await p.waitForTimeout(400);
    p.h1 = () => p.textContent("#main h1"); p.P = () => p.evaluate(() => JSON.parse(JSON.stringify(window.__plan.P)));
    p.a = async v => { await p.click('.ob-choice[data-v="' + v + '"]'); await p.waitForTimeout(450); };
    p.start = async v => { await p.click('[data-act="ob-start"][data-v="' + v + '"]'); await p.waitForTimeout(350); };
    p.tap = async (act, ms) => { await p.click('[data-act="' + act + '"]'); await p.waitForTimeout(ms || 350); };
    p.all = async yes => { while(await p.$("#dk-card")) await p.tap(yes ? "ob-yes" : "ob-no", 260); };
    p.card = () => p.$eval("#dk-card", c => c.dataset.crop);
    p.tally = () => p.textContent(".ob-foot .muted");
    const cdp = await ctx.newCDPSession(p);
    p.swipe = async (dx, x = 195) => { const t = (type, px) => cdp.send("Input.dispatchTouchEvent", {type, touchPoints:type === "touchEnd" ? [] : [{x:px, y:330}]}); await t("touchStart", x); for(let i = 1; i <= 5; i++) await t("touchMove", x + dx * i / 5); await t("touchEnd"); await p.waitForTimeout(450); };
    p.shot = n => p.screenshot({path:OUT + "/o-" + n + ".png"});
    return p;
  };
  const end = p => p.context().close();
  const jobs = [
    async () => { /* crops first: swipe, buttons, undo, keys, double taps, back */
      const p = await open(); await p.shot("1hello");
      ok((await p.$$(".ob-way")).length === 2 && await p.isVisible('[data-act="ob-own"]'), "the opening page offers crops first, questions first, or your own way");
      await p.start("crops"); await p.shot("2card");
      const first = await p.card(); await p.swipe(130); ok(/^1 picked, 11/.test(await p.tally()) && await p.card() !== first, "swipe right picks a crop and brings the next");
      await p.swipe(-130); ok(/^1 picked, 10/.test(await p.tally()), "swipe left passes");
      await p.swipe(25); ok(/^1 picked, 10/.test(await p.tally()), "a small nudge does nothing");
      await p.swipe(130, 8); ok(/^1 picked, 10/.test(await p.tally()), "a swipe from the screen edge is left to the phone");
      await p.tap("ob-undo"); await p.tap("ob-undo"); ok(/^0 picked, 12/.test(await p.tally()) && await p.card() === first, "Undo goes back a card at a time");
      await p.evaluate(() => { const y = document.querySelector('[data-act="ob-yes"]'); y.click(); y.click(); y.click(); }); await p.waitForTimeout(400); ok(/^1 picked, 11/.test(await p.tally()), "a triple tap only takes one card");
      await p.keyboard.press("ArrowRight"); await p.waitForTimeout(300); await p.keyboard.press("ArrowLeft"); await p.waitForTimeout(300); ok(/^2 picked, 9/.test(await p.tally()), "arrow keys work too");
      await p.all(true); ok(/Good choices/.test(await p.h1()), "after the last card, the choices so far"); await p.shot("3picks");
      await p.click(".ob-pairs summary"); await p.click('[data-act="ob-combo"][data-c="spuds-leeks"]'); await p.waitForTimeout(200); ok(/Leeks/.test(await p.textContent(".ob-picks")), "a good pair adds its crops");
      await p.tap("ob-allcrops"); ok(!(await p.$('#sheet [data-act="goals-edit"]')), "the full list opens, without links that leave the first visit"); await p.click('#sheet .tile[data-crop="chard"]'); await p.tap("wants-done", 400); ok(/Swiss chard/.test(await p.textContent(".ob-picks")), "and adds to the choices");
      await p.tap("ob-next"); await p.a("midlands"); await p.a("half"); ok(/this year/.test(await p.h1()) && /half plot/.test(await p.textContent(".ob-said")), "a half plot asks how much you'll use this year"); await p.a("some");
      ok(/Besides a windowsill/.test(await p.h1()) && /Only a windowsill/.test(await p.textContent(".ob-opts")) && /assumed you have/.test(await p.textContent(".ob-why")), "a windowsill is taken as read"); await p.shot("4cover");
      await p.a("gh"); ok(/stand inside/.test(await p.h1()), "a greenhouse asks how many people fit"); await p.shot("5gh");
      await p.swipe(130); ok(/Besides a windowsill/.test(await p.h1()), "swipe right on a question goes back"); await p.swipe(-130); ok(/stand inside/.test(await p.h1()), "swipe left goes on once it's answered");
      await p.goBack(); await p.waitForTimeout(350); await p.a("sill"); ok(/How much windowsill/.test(await p.h1()), "changing the answer changes the follow-up");
      await p.goBack(); await p.waitForTimeout(350); await p.a("gh"); await p.a("3"); await p.a("2");
      ok(/plan’s started/.test(await p.h1()) && (await p.$$(".ob-first li")).length >= 2, "the end: your plan, with something to do this week in January"); await p.shot("6done");
      const pl = await p.P(); ok(pl.beds.length === 10 && pl.beds[0].len === 3 && pl.stock.cd60 + pl.stock.hr20 === 16 && pl.cover === "gh" && pl.coverSize === 3 && pl.indoors, "10 beds, 16 seed trays (doubled) and the greenhouse are in the plan");
      ok(pl.wants.length === 13 && pl.wants.some(w => w.crop === "leeks"), "every chosen crop is in the plan (" + pl.wants.length + ")");
      await p.tap("ob-add"); ok((await p.P()).wants.some(w => w.crop === "cucumbers"), "cucumbers for the greenhouse add with one tap");
      await p.tap("ob-finish", 500); ok(/Good things to do now/.test(await p.textContent("#main")) && /Say what you want/.test(await p.textContent(".steps-card")), "This week has ideas for now, and goals have moved to Getting started");
      await p.click('[data-gs="goals"] ~ .lbl button'); await p.waitForTimeout(300); await p.click('[data-act="g-aim"][data-a="store"]'); await p.tap("g-step"); await p.tap("g-done", 400); ok(await p.isChecked("#gs-goals"), "answering them ticks it off");
      await end(p); },
    async () => { /* trays for each answer */
      for(const [c, f, n] of [["gh", "1", 8], ["gh", "6", 24], ["gh", "9", 40], ["sill", "1", 2], ["frame", null, 6]]){ const p = await open({ctx:{reducedMotion:"reduce"}}); await p.start("questions"); await p.a("wales"); await p.a("car"); await p.a(c); if(f) await p.a(f); await p.a("2"); await p.tap("ob-next"); const q = await p.P(); ok(q.stock.cd60 + q.stock.hr20 === n && q.beds.length === 4, c + " " + (f || "") + ": room for " + n + " trays"); await end(p); } },
    async () => { /* questions first, with pots, on a small phone */
      const p = await open({ctx:{viewport:{width:360, height:600}}}); await p.start("questions"); await p.a("intl"); ok(/growing zone/.test(await p.h1()), "outside the UK asks for a growing zone"); await p.a("6"); ok((await p.P()).lf.slice(5) === "04-25", "zone 6 sets its frost dates");
      ok(await p.$eval(".ob-opts .ob-choice", x => x.dataset.v) === "pots", "large pots or growbags come below raised beds"); await p.shot("7space"); await p.a("pots"); await p.a("sill"); await p.a("1"); await p.a("4");
      ok(/suit your plot/.test(await p.h1()) && /Happy in a pot/.test(await p.textContent("#dk-card")), "then cards that suit pots"); await p.shot("8potcard"); await p.all(true); await p.tap("ob-next"); await p.shot("9potdone");
      const q = await p.P(), m = await p.evaluate(() => Math.max(...window.__plan.spaceByMonth())); ok(q.beds.length === 2 && q.beds.every(x => x.pot) && m <= 0.82, "two pots, with amounts cut to fit (" + m.toFixed(2) + " of 0.8 m²)");
      await p.tap("ob-finish", 400); for(const v of ["garden", "crops", "plan", "todo"]){ await p.click('.nav [data-view="' + v + '"]'); await p.waitForTimeout(350); await p.shot("10pot-" + v); }
      await end(p); },
    async () => { /* skipping everything, choosing nothing, in July */
      const p = await open({date:"2027-07-14T10:00:00"}); await p.start("crops"); await p.tap("ob-next"); for(let i = 0; i < 4; i++) await p.tap("ob-skip"); ok(/plan’s started/.test(await p.h1()) && /No crops yet/.test(await p.textContent("#main")) && (await p.P()).beds.length === 6, "skipping everything still makes a plan");
      await p.tap("ob-finish", 400); ok(!!(await p.$("#sheet")), "and offers the crop list"); await end(p); },
    async () => { /* too much for the space */
      const p = await open(); await p.start("crops"); await p.all(true); await p.tap("ob-next"); await p.a("south"); await p.a("bed"); await p.a("sill"); await p.a("2"); await p.a("6"); ok(/a lot for your space/.test(await p.textContent(".ob-notes")), "says so when the crops need more space than there is"); await end(p); },
    async () => { /* set it up your way */
      for(const [label, ctx] of [["phone", {}], ["desk", {viewport:{width:1200, height:900}, isMobile:false}]]){
        const p = await open({ctx}); await p.tap("ob-own"); await p.selectOption('[data-own="reg"]', "scotland"); await p.waitForTimeout(150); ok(await p.inputValue("#own-lf") === "2027-05-18", label + ": an area fills in the frost dates");
        await p.fill('[data-own="n|0"]', "3"); await p.tap("own-bed-add"); await p.fill('[data-own="len|1"]', "4.5"); await p.selectOption('[data-own="prep|1"]', "6"); await p.selectOption('[data-own="cover"]', "gh6"); await p.fill('[data-own="cd60"]', "9");
        await p.fill('[data-own="crops"]', "Little Gem lettuce, 500 seeds\nleeks, kale, tomatoes\nMystery <b>veg</b>"); await p.waitForTimeout(150);
        ok(/4 crops/.test(await p.textContent("#own-found")) && /Mystery <b>veg<\/b>/.test(await p.textContent(".own-fix")), label + ": reads a pasted list, and asks about a line it doesn't know"); await p.selectOption(".own-fix select", "oca"); ok(/5 crops/.test(await p.textContent("#own-found")), label + ": which can be matched");
        await p.screenshot({path:OUT + "/o-11own-" + label + ".png", fullPage:true});
        ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label + ": nothing wider than the screen");
        await p.tap("own-make", 500); const q = await p.P(), l = q.wants.find(w => w.crop === "lettuce");
        ok(q.beds.length === 4 && q.beds[3].len === 4.5 && q.beds[3].prep === 6 && q.region === "scotland" && q.stock.cd60 === 9 && q.coverSize === 6, label + ": beds of two sizes, trays, area and greenhouse saved"); ok(q.wants.length === 5 && /Little Gem/.test(l.variety) && l.seeds === 500, label + ": crops with the variety and seeds from the list"); await end(p); }
      const p = await open(); await p.tap("ob-own"); await p.tap("own-empty", 500); const q = await p.P(); ok(q.setupDone && !q.beds.length && !q.wants.length && /No beds yet/.test(await p.textContent("#main")), "an empty plan opens on My plot"); await p.click('.nav [data-view="todo"]'); await p.waitForTimeout(300); ok(!(await p.$(".steps-card")), "with no to-do list"); await end(p); },
    ...["bench", "seed", "soil"].map(look => async () => { /* every answer and the way on fit a small phone */
      const p = await open({look:look === "bench" ? "" : look}), bad = [];
      const fits = async n => { await p.waitForTimeout(250); const r = await p.evaluate(() => { const f = document.querySelector(".ob-foot").getBoundingClientRect(), last = [...document.querySelectorAll(".ob-choice,.dk-acts")].pop().getBoundingClientRect(); return [Math.round(last.bottom - f.top), Math.round(f.bottom - innerHeight), document.documentElement.scrollWidth - innerWidth]; }); if(r[0] > 0 || r[1] > 1 || r[2] > 0) bad.push(n + " " + r); await p.shot("fit-" + look + "-" + n); };
      await p.start("questions"); await fits("where"); await p.a("north"); await fits("space"); await p.a("full"); await fits("usable"); await p.a("corner"); await fits("cover"); await p.a("gh"); await fits("gh"); await p.goBack(); await p.waitForTimeout(300); await p.a("sill"); await fits("sill"); await p.a("2"); await fits("people"); await p.a("5"); await fits("deck");
      ok(!bad.length, look + ": answers and buttons fit a 390 × 664 screen " + bad.join(" | ")); await end(p); })
  ];
  await Promise.all([0, 1, 2].map(async k => { for(let i = k; i < jobs.length; i += 3) try{ await jobs[i](); }catch(e){ ok(false, "job " + i + ": " + e.message.split("\n")[0]); } }));
  console.log("errors", JSON.stringify(errs)); await b.close();
})();
