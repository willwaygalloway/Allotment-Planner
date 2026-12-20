/* Quick start, next steps, the guide, cut flowers, and crops added from a seed packet.
   Run with the site served on :8766 (python3 -m http.server 8766). */
const {chromium, devices} = require("playwright"); const {onboard, amounts} = require("./helpers"); const OUT = __dirname + "/shots"; require("fs").mkdirSync(OUT, {recursive:true});
const ok = (cond, msg) => { if(!cond){ console.log("FAIL", msg); process.exitCode = 1; } else console.log("ok  ", msg); };
(async () => {
  const b = await chromium.launch();
  for(const [label, opts] of [["desk", {viewport:{width:1200, height:900}}], ["phone", devices["iPhone 13"]]]){
    const ctx = await b.newContext(opts); const page = await ctx.newPage(); const errs = [];
    page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if(m.type() === "error") errs.push(m.text()); });
    await page.clock.install({time:new Date("2027-01-20T10:00:00")});
    const shot = async (n, full) => { await page.waitForTimeout(250); await page.screenshot({path:OUT + "/s-" + label + "-" + n + ".png", fullPage:!!full}); };
    const P = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__plan.P)));

    // a shared link straight to the guide
    await page.goto("http://localhost:8766/#guide"); await page.waitForTimeout(400);
    ok(await page.isVisible("text=How to use the planner"), "#guide opens the guide without the set-up");
    await shot("1guide-quick");
    await page.click('[data-act="help-tab"][data-t="full"]'); await page.waitForTimeout(200);
    ok((await page.$$(".guide-sec")).length >= 10, "the full guide has its sections");
    await shot("2guide-full");
    await page.click('[data-act="start"]'); await page.waitForTimeout(300);
    await shot("3welcome");
    // the first visit: eight 8 x 4 ft beds in the Midlands, then the full list of crops
    await onboard(page, {beds:8, size:1, stopAtCrops:true});
    await page.click('[data-act="ob-allcrops"]'); await page.waitForTimeout(200);
    ok(await page.isVisible("#sheet >> text=Cut flowers"), "cut flowers are a group in the crop chooser");
    const on = await page.$$eval('#sheet .tile[aria-pressed="true"]', t => t.map(x => x.dataset.crop));
    for(const id of on) await page.click('#sheet .tile[data-crop="' + id + '"]');
    for(const id of ["lettuce", "beetroot", "fl-sweetpea", "fl-cosmos"]) await page.click('#sheet .tile[data-crop="' + id + '"]');
    await page.click('[data-act="wants-done"]'); await page.waitForTimeout(300);
    await shot("4quick");
    await page.click('[data-act="ob-make"]'); await page.waitForTimeout(400);
    let p = await P();
    ok(p.beds.length === 8 && p.beds.every(x => x.len === 2.4) && p.sections.length === 2, "the first visit made 8 beds of 8 × 4 ft in two sections");
    await page.click('[data-act="ob-finish"]'); await page.waitForTimeout(300); await page.click('.nav [data-view="crops"]'); await page.waitForTimeout(300);
    p = await P();
    ok(p.plants.length && p.plants.every(q => !q.bed) && await page.isVisible(".space-chart"), "a new plan starts in square metres: a month-by-month space chart, nothing in beds yet");
    await page.click('.space-top [data-act="fill"]'); await page.waitForTimeout(400);
    p = await P();
    ok(p.wants.find(w => w.crop === "fl-sweetpea").amt.n === 10, "sweet peas planned as 10 plants");
    ok(p.plants.some(q => q.crop === "fl-cosmos" && q.bed), "cosmos placed in a bed");
    await amounts(page, "fl-sweetpea"); await page.click('#cc-fl-sweetpea [data-act="amt"][data-k="n"][data-v="20"]'); await page.waitForTimeout(200);
    ok((await P()).wants.find(w => w.crop === "fl-sweetpea").amt.n === 20, "changed to 20 sweet pea plants");
    await page.locator("#cc-fl-sweetpea").screenshot({path:OUT + "/s-" + label + "-5flower.png"});

    await page.click('[data-act="wants"]'); await page.click('[data-act="packet"]');
    await page.fill("#pk-name", "Shallots from seed"); await page.fill("#pk-var", "Zebrune");
    for(const m of [2, 3]) await page.click('[data-act="pk-m"][data-f="indoor"][data-m="' + m + '"]');
    await page.click('[data-act="pk-m"][data-f="plant"][data-m="4"]');
    for(const m of [8, 9]) await page.click('[data-act="pk-m"][data-f="har"][data-m="' + m + '"]');
    await page.fill("#pk-sp", "15"); await page.fill("#pk-seeds", "250");
    await page.click("#pk-name");
    await shot("6packet");
    await page.click('[data-act="pk-save"]'); await page.waitForTimeout(300);
    p = await P();
    const own = p.custom.find(x => x.name === "Shallots from seed");
    ok(!!own && p.wants.some(w => w.crop === own.id && w.seeds === 250), "shallots from seed added as your own crop with its seeds");
    const d = await page.evaluate(id => { const q = window.__plan.P.plants.find(x => x.crop === id); return q && window.__plan.datesOf(q); }, own.id);
    ok(d && d.sow < d.plant && d.plant.slice(5, 7) === "04" && ["07", "08", "09"].includes(d.harvest.slice(5, 7)), "planned from the packet: sow " + (d && d.sow) + ", plant " + (d && d.plant) + ", harvest " + (d && d.harvest));

    // seed order: an unrecognised line becomes a crop from its packet
    await page.click('[data-act="seed-order"]');
    await page.fill("#so-text", "Lettuce Little Gem\nStrawflower Helichrysum Mix 100 seeds");
    await page.click('[data-act="so-read"]'); await page.waitForTimeout(200);
    ok(await page.isVisible('[data-act="so-packet"]'), "an unrecognised line offers Enter details");
    await shot("7order");
    await page.click('[data-act="so-packet"]');
    ok((await page.inputValue("#pk-name")).startsWith("Strawflower"), "the packet form starts with the line's name");
    await page.click('[data-act="pk-kind"][data-k="flower"]');
    for(const m of [3, 4]) await page.click('[data-act="pk-m"][data-f="indoor"][data-m="' + m + '"]');
    await page.click('[data-act="pk-m"][data-f="plant"][data-m="5"]');
    for(const m of [7, 8, 9]) await page.click('[data-act="pk-m"][data-f="har"][data-m="' + m + '"]');
    await page.click('[data-act="pk-save"]'); await page.waitForTimeout(300);
    const rows = await page.$$eval(".so-row", rs => rs.map(r => r.querySelector('[data-sorow="crop"]').value));
    ok(rows.length === 2 && rows[1].startsWith("own-"), "back on the order, the line is now matched to the new crop");
    await page.click('[data-act="so-add"]'); await page.waitForTimeout(400);
    p = await P();
    ok(p.wants.some(w => w.crop === rows[1]) && p.custom.find(x => x.id === rows[1]).kind === "flower", "the strawflower is planned as a cut flower");

    // next steps on the To do tab
    await page.click('.nav [data-view="todo"]'); await page.waitForTimeout(500);
    ok(await page.isVisible(".steps-card"), "Getting started is the first list on This week");
    const done0 = await page.$$eval(".gs-list li.done", l => l.length);
    ok(done0 >= 2, "choosing crops and the seed order count as done (" + done0 + " of 7)");
    await shot("8steps");
    await page.click('.gs-list [data-act="stock-edit"]'); await page.click('[data-act="stock"][data-t="cd60"][data-d="1"]'); await page.click('#sheet .foot [data-act="close"]'); await page.waitForTimeout(300);
    ok(await page.$$eval(".gs-list li.done", l => l.length) === done0 + 1, "adding trays ticks itself off");
    await page.check('[data-gs="remind"]'); await page.waitForTimeout(250);
    ok(await page.$$eval(".gs-list li.done", l => l.length) === done0 + 2, "a step can be ticked off by hand too");
    await page.click('[data-act="steps-hide"]'); await page.waitForTimeout(300);
    ok(!(await page.isVisible(".steps-card")), "the list can be hidden");

    // the help button, and all three looks on the new screens
    await page.click("#help"); await page.waitForTimeout(400);
    ok(await page.isVisible("text=How to use the planner"), "the ? button opens the guide");
    for(const look of ["seed", "soil"]){
      await page.evaluate(l => document.documentElement.dataset.look = l, look); await page.waitForTimeout(150);
      await shot("9guide-" + look);
      await page.click('.nav [data-view="crops"]'); await page.waitForTimeout(450);
      await page.locator("#cc-fl-sweetpea").screenshot({path:OUT + "/s-" + label + "-9flower-" + look + ".png"});
      await page.click("#help"); await page.waitForTimeout(400);
    }
    console.log(label, "errors", JSON.stringify(errs));
    await ctx.close();
  }
  await b.close();
})();
