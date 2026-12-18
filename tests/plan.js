/* Month-and-early/mid/late dates, running late (knock-on effects and fixes), and the now / plan maps.
   Run with the site served on :8766 (python3 -m http.server 8766). */
const {chromium, devices} = require("playwright"); const OUT = __dirname + "/shots"; require("fs").mkdirSync(OUT, {recursive:true});
const ok = (cond, msg) => { if(!cond){ console.log("FAIL", msg); process.exitCode = 1; } else console.log("ok  ", msg); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for(const [label, opts] of [["phone", devices["iPhone 13"]], ["desk", {viewport:{width:1200, height:900}}]]){
    const ctx = await b.newContext(opts); const page = await ctx.newPage();
    page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if(m.type() === "error") errs.push(m.text()); });
    await page.clock.install({time:new Date("2027-02-10T10:00:00")});
    const shot = async n => { await page.waitForTimeout(250); await page.screenshot({path:OUT + "/p-" + label + "-" + n + ".png"}); };
    const P = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__plan.P)));
    await page.goto("http://localhost:8766/"); await page.waitForTimeout(300);
    await page.click('[data-act="g-skip"]'); await page.click('[data-act="quick"]'); await page.click("text=Midlands & East of England"); await page.click('[data-act="qs-done"]');
    for(const id of ["lettuce", "kale", "beetroot"]) await page.click('#sheet .tile[data-crop="' + id + '"]');
    await page.click('[data-act="wants-done"]'); await page.waitForTimeout(300);

    // ---- dates: month and early / mid / late
    await page.click('#cc-lettuce .cc-sow summary'); await page.click('#cc-lettuce .pcard >> nth=0'); await page.waitForTimeout(200);
    await page.click("#sheet details summary");
    ok(await page.isVisible("#d-sow-m") && await page.isVisible("#d-sow-p"), label + ": dates are a month and early / mid / late");
    await page.selectOption("#d-sow-p", "l"); await page.selectOption("#d-sow-m", "2027-03");
    ok(await page.inputValue("#d-sow") === "2027-03-25", label + ": late March is the 25th");
    await shot("1dates");
    await page.click('#sheet [data-act="date-mode"]'); await page.waitForTimeout(200);
    ok(await page.getAttribute("#d-sow", "type") === "date" && await page.inputValue("#d-sow") === "2027-03-25", label + ": exact dates can be switched on, keeping what was set");
    await page.click('#sheet [data-act="date-mode"]'); await page.waitForTimeout(200);
    ok(await page.isVisible("#d-sow-m"), label + ": and off again");
    await page.click('#sheet .sheet-h [data-act="close"]');

    // ---- running late: a planting that hasn't gone in pushes into the next crop
    const setup = await page.evaluate(() => {
      const W = window.__plan, P = W.P, bed = P.beds[0];
      P.plants = P.plants.filter(p => p.bed !== bed.id);
      const a = {id:"late-a", crop:"lettuce", month:2, half:"b", yr:0, bed:bed.id, part:0, span:1, area:1, variety:"", dates:{sow:"2027-02-22"}, done:{sow:"2027-02-22"}, pin:true};
      P.plants.push(a); const da = W.datesOf(a);
      const q = {id:"late-q", crop:"kale", month:4, half:"a", yr:0, bed:bed.id, part:0, span:1, area:1, variety:"", dates:{plant:da.clear}, done:{}, pin:true};
      P.plants.push(q); return {a:da, q:W.datesOf(q)};
    });
    console.log("     lettuce", JSON.stringify(setup.a), "kale", JSON.stringify(setup.q));
    // three weeks after the lettuce should have been planted out, still not ticked
    await page.clock.setSystemTime(new Date(new Date(setup.a.plant).getTime() + 21 * 864e5));
    await page.click('.nav [data-view="todo"]'); await page.waitForTimeout(500);
    const issues = await page.evaluate(() => window.__plan.lateIssues());
    ok(issues.some(x => x.p === "late-a" && x.q === "late-q"), label + ": the overdue lettuce is seen to run into the kale");
    ok(await page.isVisible(".late-card"), label + ": Running late shows on To do");
    await page.locator(".late-card").screenshot({path:OUT + "/p-" + label + "-2late.png"});
    const fixes = await page.$$eval('.late-card [data-act="late-fix"]', l => l.map(x => x.dataset.k + ": " + x.textContent));
    console.log("     fixes:", fixes.join(" | "));
    ok(fixes.some(f => /^(hold|later):/.test(f)) && fixes.some(f => /^finish:/.test(f)), label + ": fixes offered: hold or sow the kale later, or finish the lettuce early");
    await page.click('.late-card [data-act="late-fix"][data-k="hold"], .late-card [data-act="late-fix"][data-k="later"]'); await page.waitForTimeout(400);
    ok(!(await page.evaluate(() => window.__plan.lateIssues().length)), label + ": after the fix, nothing is running late");
    const q2 = (await P()).plants.find(x => x.id === "late-q");
    ok(q2.dates.plant > setup.q.plant, label + ": the kale now goes in later (" + q2.dates.plant + ")");

    // ---- maps: the Beds tab opens on the map; now and plan
    await page.click('.nav [data-view="garden"]'); await page.waitForTimeout(500);
    ok(await page.isVisible("#plotmap"), label + ": the Beds tab opens on the plot map");
    ok(await page.isVisible('[data-act="map-layer"][data-l="plan"]'), label + ": with Your plot now / Your plan");
    await shot("3map-now");
    await page.click('[data-act="map-layer"][data-l="plan"]'); await page.waitForTimeout(300);
    await page.click(".map-add summary >> nth=0"); await page.click('[data-act="map-newbed"]'); await page.waitForTimeout(300);
    let p = await P(); const nb = p.beds[p.beds.length - 1];
    ok(nb.future === true && !p.plants.some(x => x.bed === nb.id), label + ": a planned bed is added, and nothing is planted in it");
    await page.selectOption('[data-buildby="' + nb.id + '"]', "2027-06"); await page.waitForTimeout(400);
    p = await P();
    const inNew = await page.evaluate(id => window.__plan.P.plants.filter(x => x.bed === id).map(x => window.__plan.datesOf(x).in), nb.id);
    ok(inNew.every(d => d >= "2027-06-15"), label + ": crops only go in it from its build-by month (" + (inNew.length ? inNew.sort()[0] : "none placed") + ")");
    await shot("4map-plan");
    await page.click('[data-act="map-layer"][data-l="now"]'); await page.waitForTimeout(300);
    ok(!(await page.isVisible('#plotmap [data-mi="b:' + nb.id + '"]')), label + ": the planned bed isn't on the map of the plot now");
    await page.click('.nav [data-view="todo"]'); await page.waitForTimeout(400);
    ok(await page.isVisible("text=Build bed " + nb.name), label + ": To do lists building the bed");
    await page.click('[data-act="map-built"][data-bed="' + nb.id + '"]'); await page.waitForTimeout(300);
    ok(!(await P()).beds.find(x => x.id === nb.id).future, label + ": ‘Built’ makes it a real bed");
    await ctx.close();
  }
  console.log("errors", JSON.stringify(errs));
  await b.close();
})();
