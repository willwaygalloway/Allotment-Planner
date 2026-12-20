/* Square metres first (beds later), more than one variety, This week's year strip, Next week, free weeks, and the
   made-with-AI note. Run with the site served on :8766 (python3 -m http.server 8766). */
const {chromium, devices} = require("playwright"); const {onboard, openCrop} = require("./helpers.js");
const OUT = __dirname + "/shots"; require("fs").mkdirSync(OUT, {recursive:true});
const ok = (cond, msg) => { if(!cond){ console.log("FAIL", msg); process.exitCode = 1; } else console.log("ok  ", msg); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for(const [label, opts] of [["phone", devices["Pixel 7"]], ["desk", {viewport:{width:1200, height:900}}]]){
    const ctx = await b.newContext(opts); const p = await ctx.newPage(); p.on("pageerror", e => errs.push(label + ": " + e.message));
    await p.clock.install({time:new Date("2027-03-10T10:00:00")});
    await p.goto("http://localhost:8766/"); await p.waitForTimeout(300);
    await onboard(p, {aims:["easy"], beds:8, place:false, crops:["tomatoes", "carrots", "lettuce", "potato-main", "squash-winter"]});
    /* square metres first */
    let st = await p.evaluate(() => ({placed:window.__plan.P.plants.filter(q => q.bed).length, all:window.__plan.P.plants.length, need:window.__plan.spaceByMonth()}));
    ok(st.all > 0 && st.placed === 0, "a new plan plans sowings in square metres, with nothing put in beds yet");
    const peak = Math.max(...st.need), sum = await p.evaluate(() => window.__plan.P.wants.reduce((a, w) => a + window.__plan.amountPlan(window.__plan.CROP[w.crop], w.amt).area, 0));
    ok(peak > 0 && peak <= sum * 1.05, "space is counted month by month: the busiest month (" + peak.toFixed(2) + " m²) is never more than the plain total (" + sum.toFixed(2) + " m²)");
    await p.click('.nav [data-view="crops"]'); await p.waitForTimeout(300);
    ok(await p.isVisible(".space-chart") && /busiest time/.test(await p.textContent(".space-top")), "Crops shows the space needed each month and the busiest time");
    ok(/needn’t dig|beds? of/.test(await p.textContent(".space-top")), "keeping it easy: it says how many beds you'd need, leaving the rest free");
    ok(!(await p.$$eval(".cc-flag", l => l.length)), "unplaced crops aren't flagged as problems");
    await p.screenshot({path:OUT + "/space-" + label + "-crops.png"});
    /* two varieties of tomato sharing one amount */
    await openCrop(p, "tomatoes");
    const opts2 = await p.$$eval("#cv-tomatoes option", l => l.map(o => o.value).filter(v => v && v !== "__other"));
    await p.selectOption("#cv-tomatoes", opts2[0]); await p.waitForTimeout(300);
    await p.click('#cc-tomatoes [data-act="var-add"]'); await p.waitForTimeout(300);
    await p.selectOption("#va-sel", opts2[1]); await p.click('[data-act="var-save"]'); await p.waitForTimeout(400);
    const tv = await p.evaluate(() => { const P = window.__plan.P; return P.plants.filter(q => q.crop === "tomatoes").map(q => [q.variety, q.area]); });
    ok(tv.length === 2 && tv[0][0] !== tv[1][0] && Math.abs(tv[0][1] - tv[1][1]) < 0.06, "two tomato varieties share the amount half and half " + JSON.stringify(tv));
    await p.fill('[data-vshare="tomatoes|1"]', "25"); await p.press('[data-vshare="tomatoes|1"]', "Tab"); await p.waitForTimeout(400);
    const tv2 = await p.evaluate(() => window.__plan.P.plants.filter(q => q.crop === "tomatoes").map(q => q.area));
    ok(tv2.length === 2 && tv2[0] > tv2[1] * 2, "and the split can change (75 / 25)");
    /* then into beds */
    await p.click('.space-top [data-act="fill"]'); await p.waitForTimeout(500);
    st = await p.evaluate(() => ({placed:window.__plan.P.plants.filter(q => q.bed).length, all:window.__plan.P.plants.length, auto:window.__plan.P.autoPlace}));
    ok(st.auto && st.placed === st.all, "Put my crops in beds places every sowing (" + st.placed + " of " + st.all + ")");
    ok(await p.isVisible('.space-top [data-act="fill"]') && /Fill my beds again/.test(await p.textContent(".space-top")), "after that, the button fills them again");
    /* This week: the year, Next week, free weeks */
    await p.click('.nav [data-view="todo"]'); await p.waitForTimeout(300);
    ok(await p.isVisible(".yearstrip .ys-today") && /week \d+ of 52/.test(await p.textContent(".yearstrip")), "This week shows where you are in the year");
    if(await p.locator('[data-act="job-later"]').count()){
      const id = await p.getAttribute('[data-act="job-later"] >> nth=0', "data-id"), k = await p.getAttribute('[data-act="job-later"] >> nth=0', "data-key");
      const before = await p.evaluate(([id, k]) => window.__plan.datesOf(window.__plan.P.plants.find(q => q.id === id))[k], [id, k]);
      await p.click('[data-act="job-later"] >> nth=0'); await p.waitForTimeout(300);
      const after = await p.evaluate(([id, k]) => window.__plan.datesOf(window.__plan.P.plants.find(q => q.id === id))[k], [id, k]);
      ok(after > before, "Next week moves a job on a week (" + before + " → " + after + ")");
    } else ok(false, "a Next week button on this week's jobs");
    await p.click('[data-act="free-weeks"]'); await p.waitForTimeout(300);
    const ws = await p.$$eval('[data-act="fw-toggle"]', l => l.map(x => x.dataset.w));
    await p.click('[data-act="fw-toggle"][data-w="' + ws[3] + '"]'); await p.click('[data-act="fw-toggle"][data-w="' + ws[7] + '"]');
    await p.screenshot({path:OUT + "/space-" + label + "-free.png"});
    await p.click('[data-act="free-plan"]'); await p.waitForTimeout(400);
    const inFree = await p.evaluate(() => { const A = window.__plan, f = A.P.freeWeeks; return A.P.plants.filter(q => f.includes(A.datesOf(q).sow)).length; });
    ok(inFree >= 2, "sowings are gathered into your free weeks (" + inFree + ")");
    const clash = await p.evaluate(() => window.__plan.P.plants.filter(q => q.bed).some(q => window.__plan.checks(q).some(x => /Overlaps/.test(x[1]))));
    ok(!clash, "without making anything overlap");
    await p.evaluate(() => document.querySelector(".yearstrip").scrollIntoView({block:"center"})); await p.screenshot({path:OUT + "/space-" + label + "-year.png"});
    /* made with AI */
    ok(/help from AI/.test(await p.textContent(".fb-foot")), "the foot of the page says it was made with help from AI");
    await p.click('.fb-foot [data-act="about"]'); await p.waitForTimeout(700);
    ok(await p.isVisible("#about") && /vibe coding/.test(await p.textContent("#about")), "About opens the guide's About card");
    await ctx.close();
  }
  /* the first visit shows what each answer does, crops as amounts, and good pairs */
  { const ctx = await b.newContext(devices["Pixel 7"]); const p = await ctx.newPage(); p.on("pageerror", e => errs.push("ob: " + e.message));
    await p.goto("http://localhost:8766/"); await p.waitForTimeout(300);
    await onboard(p, {stopAtCrops:true, beds:4});
    await p.goto("about:blank"); }
  { const ctx = await b.newContext(devices["Pixel 7"]); const p = await ctx.newPage(); p.on("pageerror", e => errs.push("ob: " + e.message));
    await p.goto("http://localhost:8766/"); await p.waitForTimeout(300);
    await p.click('[data-act="ob-next"]'); await p.click('[data-act="ob-exp"][data-v="some"]'); await p.waitForTimeout(200); await p.click('[data-act="ob-region"][data-v="midlands"]'); await p.waitForTimeout(200);
    await p.click('[data-act="ob-next"]'); await p.waitForTimeout(150); await p.click('[data-act="ob-size"][data-v="0"]'); await p.waitForTimeout(200); await p.click('[data-act="ob-ready"][data-v="5"]'); await p.waitForTimeout(250);
    ok(await p.isVisible(".ob-panel") && /beds needed/.test(await p.textContent(".ob-panel")), "the goals page shows the plan so far: crops, food, space at the busiest time, beds needed");
    await p.click('[data-act="ob-aim"][data-a="store"]'); await p.waitForTimeout(200);
    ok(/Your last answer: Adds .*(Onions|Potatoes)/.test(await p.textContent(".ob-change")), "choosing an answer says what it changed (" + (await p.textContent(".ob-change")).slice(0, 80) + "…)");
    await p.click('[data-act="ob-next"]'); await p.waitForTimeout(200); await p.click('[data-act="ob-time"][data-v="some"]'); await p.waitForTimeout(250); await p.click('[data-act="ob-people"][data-v="2"]'); await p.waitForTimeout(400);
    ok(await p.$$eval(".ob-tiles .ob-amt", l => l.length && l.every(x => /^For 2, \d+ months? · /.test(x.textContent))), "each suggested crop says how much: For 2, N months · how to keep it");
    const peak = await p.evaluate(() => { const n = document.querySelector(".ob-stats span:nth-child(3) b").textContent; return parseFloat(n); });
    ok(peak <= 6 * 2.16, "the suggestions fit the beds you have at the busiest time (" + peak + " m²)");
    const before = await p.$$eval('.ob-tiles .tile[aria-pressed="true"]', l => l.length);
    await p.click('[data-act="ob-combo"][data-c="spuds-leeks"]'); await p.waitForTimeout(300);
    ok(await p.isVisible('[data-act="ob-combo"][data-c="spuds-leeks"][aria-pressed="true"]') && /Leeks/.test(await p.textContent(".ob-panel")), "a good pair (early potatoes, then leeks) adds both crops");
    await ctx.close(); }
  console.log("errors", JSON.stringify(errs));
  await b.close();
})();
