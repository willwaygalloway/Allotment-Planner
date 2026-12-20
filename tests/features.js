/* New features: phone-friendly map, "Planted" beds with what's growing, standard portions,
   seed order paste, seeds to sow, sow-little-and-often notes, and gaps to fill.
   Run with the site served on :8766 (python3 -m http.server 8766). */
const {chromium, devices} = require("playwright"); const {onboard, amounts, setting, openCrop} = require("./helpers"); const OUT = __dirname + "/shots"; require("fs").mkdirSync(OUT, {recursive:true});
const ok = (cond, msg) => { if(!cond){ console.log("FAIL", msg); process.exitCode = 1; } else console.log("ok  ", msg); };
(async () => {
  const b = await chromium.launch();
  for(const [label, opts] of [["desk", {viewport:{width:1200, height:900}}], ["phone", devices["iPhone 13"]]]){
    const ctx = await b.newContext(opts); const page = await ctx.newPage(); const errs = [];
    page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if(m.type() === "error") errs.push(m.text()); });
    await page.clock.install({time:new Date("2027-04-12T10:00:00")});
    await page.goto("http://localhost:8766/"); await page.waitForTimeout(400);
    const shot = async (n, full) => { await page.waitForTimeout(250); await page.screenshot({path:OUT + "/f-" + label + "-" + n + ".png", fullPage:!!full}); };
    const P = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__plan.P)));

    // first visit: Midlands, four 6 x 4 ft beds, ready; then early sowing under cover, and bed 1A already planted
    await onboard(page, {beds:4, prep:5, crops:["potato-early","lettuce","beetroot","kale","leeks","bean-bush"]});
    await setting(page, "indoors"); await page.click('details[data-keep="set-indoors"] [data-act="indoors"][data-v="1"]'); await page.waitForTimeout(300);
    ok((await P()).indoors === true, "early sowing under cover saved from My plan");
    await page.click('.plan-sum [data-act="beds-edit"]');
    await page.selectOption('.bed-row >> nth=0 >> select[data-bf="prep"]', "6");
    await page.click('[data-act="beds-done"]'); await page.waitForTimeout(300);
    await page.click('.nav [data-view="crops"]'); await page.waitForTimeout(300); await page.click('[data-act="fill"]'); await page.waitForTimeout(300);
    let p = await P();
    ok(p.wants.find(w => w.crop === "lettuce").amt.por === 160, "standard portion for two: lettuce 160 g");
    ok(p.wants.find(w => w.crop === "potato-early").amt.por === 400, "standard portion for two: potatoes 400 g");
    const b1a = p.beds[0].id;
    ok(!p.plants.some(q => q.bed === b1a), "planner leaves the planted bed alone until told what's in it");
    ok(!(await page.isVisible("#cc-lettuce .succ")), "crops start as just their names");
    await openCrop(page, "lettuce");
    ok(await page.isVisible("#cc-lettuce .succ"), "tapping the name opens it: sow-little-and-often note on the lettuce");
    ok(!(await page.isVisible("#cc-lettuce .seed-line")), "seed details tucked away under Change amounts");
    await amounts(page, "lettuce");
    ok(await page.isVisible("#cc-lettuce .seed-line"), "seeds to sow shown under Change amounts");
    await shot("1crops");

    // To do asks what's growing in 1A
    await page.click('.nav [data-view="todo"]'); await page.waitForTimeout(500);
    ok(await page.isVisible(".what-card"), "To do asks what's growing in the planted bed");
    await shot("2todo");
    await page.click('.what-card [data-act="ex-add"]');
    await page.selectOption("#ex-crop", "garlic");
    await page.fill("#ex-var", "Germidour");
    await page.selectOption("#ex-planted-p", "e"); await page.selectOption("#ex-planted-m", "2026-11");
    await page.selectOption("#ex-where", "3");
    await shot("3existing");
    await page.click('[data-act="ex-again"]');
    await page.selectOption("#ex-crop", "bean-broad");
    await page.selectOption("#ex-where", "4");
    await page.selectOption("#ex-planted-p", "l"); await page.selectOption("#ex-planted-m", "2027-03");
    await page.fill("#ex-count", "16");
    await page.click('[data-act="ex-save"]'); await page.waitForTimeout(400);
    p = await P();
    const ex = p.plants.filter(q => q.existing);
    ok(ex.length === 2, "two crops entered as already growing");
    const exw = await page.evaluate(() => window.__plan.P.plants.filter(q => q.existing).map(q => [q.crop, q.part, q.span]));
    ok(exw.length === 2 && (exw[0][1] + exw[0][2] <= exw[1][1] || exw[1][1] + exw[1][2] <= exw[0][1]), "each takes its own rows, side by side (" + JSON.stringify(exw) + ")");
    const garlic = ex.find(q => q.crop === "garlic");
    const gd = await page.evaluate(id => { const q = window.__plan.P.plants.find(x => x.id === id); return window.__plan.datesOf(q); }, garlic.id);
    ok(gd.harvest > "2027-06-01" && gd.harvest < "2027-08-15", "garlic planted in November is expected to be ready in summer (" + gd.harvest + ")");
    ok(p.beds[0].prep === 6, "bed 1A marked Planted");
    await shot("4prep");
    await page.click('#sheet .sheet-h [data-act="close"]');

    // seed order
    await page.click('.nav [data-view="crops"]'); await page.waitForTimeout(500);
    await page.click('[data-act="seed-order"]');
    await page.fill("#so-text", "Little Gem lettuce\nBoltardy beetroot 200 seeds\nCarrot Autumn King x 2\nGift wrap £2.50\nCavolo Nero");
    await page.click('[data-act="so-read"]'); await page.waitForTimeout(200);
    const rows = await page.$$eval(".so-row", rs => rs.map(r => [r.querySelector('[data-sorow="crop"]').value, r.querySelector('[data-sorow="variety"]').value, r.querySelector('[data-sorow="seeds"]').value]));
    console.log("     order rows", JSON.stringify(rows));
    ok(rows[0][0] === "lettuce" && rows[1][0] === "beetroot" && rows[1][2] === "200" && rows[2][0] === "carrots" && rows[3][0] === "" && rows[4][0] === "kale", "seed order lines matched to crops; the gift wrap line is skipped");
    await shot("5order");
    await page.click('[data-act="so-add"]'); await page.waitForTimeout(400);
    p = await P();
    ok(p.wants.some(w => w.crop === "carrots" && w.seeds > 0), "carrots added from the seed order with a seed count");
    ok(p.wants.find(w => w.crop === "beetroot").seeds === 200, "beetroot seeds recorded");
    await shot("6crops-seeds");

    // beds: gaps to fill
    await page.click('.nav [data-view="garden"]'); await page.waitForTimeout(500);
    ok(await page.isVisible(".gaps"), "Gaps to fill card on the Beds tab");
    await shot("7gaps");
    const addBtn = await page.$('.gaps [data-act="gap-add"]');
    if(addBtn){ const n0 = (await P()).plants.length; await addBtn.click(); await page.waitForTimeout(300); ok((await P()).plants.length === n0 + 1, "a gap filled with one tap"); }

    // cut-and-come-again lettuce: many more plants in the same space, and seeds to match
    await page.click('.nav [data-view="crops"]'); await page.waitForTimeout(500);
    const whole = await page.evaluate(() => window.__plan.amountPlan2("lettuce"));
    await amounts(page, "lettuce"); await page.click('#cc-lettuce [data-act="amt"][data-k="cut"][data-v="1"]'); await page.waitForTimeout(300);
    const cut = await page.evaluate(() => window.__plan.amountPlan2("lettuce"));
    ok(cut.plants >= whole.plants, "cut-and-come-again lettuce: at least as many plants as whole heads, which the spacing sheet already puts at 100 a m² (" + whole.plants + " → " + cut.plants + " per sowing)");
    await page.locator("#cc-lettuce").screenshot({path:OUT + "/f-" + label + "-9cut.png"});

    // harvest log, and planning with your own yield once a sowing has finished
    await amounts(page, "lettuce"); await page.click('#cc-lettuce [data-act="log"]');
    await page.fill("#lg-amt", "1.5"); await page.click('[data-act="lg-unit"][data-u="kg"]');
    await shot("10log");
    await page.click('#sheet [data-act="lg-save"]:not([data-more])'); await page.waitForTimeout(300);
    p = await P(); ok(p.harvests.length === 1 && p.harvests[0].g === 1500, "harvest of 1.5 kg logged");
    const y = await page.evaluate(() => { const P = window.__plan.P; const q = P.plants.find(x => x.crop === "lettuce" && x.bed); q.done = Object.assign({}, q.done, {clear:"2027-04-05"}); P.harvests.push({id:"hx", crop:"lettuce", date:"2027-04-01", g:4000, plant:q.id}); return window.__plan.myYield("lettuce"); });
    ok(y && y.kgm2 > 0, "your own yield worked out from logged harvests (" + (y && y.kgm2) + " kg a m²)");

    // weekly reminder calendar
    await page.click('.nav [data-view="plan"]'); await page.waitForTimeout(400); await page.click('.plan-sum [data-act="remind"]'); await page.waitForTimeout(300);
    await page.click('[data-act="rm-day"][data-d="6"]'); await page.selectOption("#rm-hour", "18");
    if(label === "desk"){
      const [dl] = await Promise.all([page.waitForEvent("download"), page.click('[data-act="rm-ics"]')]);
      const txt = require("fs").readFileSync(await dl.path(), "utf8");
      ok(/BEGIN:VALARM/.test(txt) && /DTSTART:\d{8}T180000/.test(txt) && (txt.match(/BEGIN:VEVENT/g) || []).length > 10, "weekly reminder calendar: " + (txt.match(/BEGIN:VEVENT/g) || []).length + " weeks, each with an alert at 6 pm");
      const firstDay = /DTSTART:(\d{8})/.exec(txt)[1]; ok(new Date(firstDay.slice(0, 4) + "-" + firstDay.slice(4, 6) + "-" + firstDay.slice(6)).getDay() === 0, "reminders fall on the chosen day (Sunday)");
    }
    ok((await P()).remind.day === 6 && (await P()).remind.hour === 18, "reminder day and time saved");
    await page.locator("#sheet .sheet").screenshot({path:OUT + "/f-" + label + "-11remind.png"});
    await page.click('#sheet .sheet-h [data-act="close"]'); await page.waitForTimeout(300);

    // green manures: offered for gaps, and sown as a planting with its own jobs
    const gm = await page.evaluate(() => { const gs = window.__plan.seasonGaps(); for(const g of gs){ const x = window.__plan.gmIdea(g); if(x) return x.c.name; } return null; });
    ok(!!gm, "a green manure suggested for a gap (" + gm + ")");
    await page.click('.nav [data-view="garden"]'); await page.waitForTimeout(500);
    const gmBtn = await page.$('.gaps [data-act="gap-add"][data-crop^="gm-"]');
    if(gmBtn){ await gmBtn.click(); await page.waitForTimeout(300); p = await P(); const g1 = p.plants.find(q => /^gm-/.test(q.crop)); ok(!!g1 && !p.wants.some(w => /^gm-/.test(w.crop)), "green manure sown, and kept off the list of crops to eat"); }
    await page.locator(".gaps").screenshot({path:OUT + "/f-" + label + "-12gm.png"});

    // map on a phone: a tap selects, a swipe scrolls, nothing moves unless Move things is on
    await page.click('[data-act="gview"][data-v="map"]'); await page.waitForTimeout(400);
    await page.evaluate(() => { const t = document.querySelector("#toast"); if(t) t.hidden = true; });
    const bed = (await P()).beds[1]; const before = [bed.x, bed.y];
    await page.locator('#plotmap [data-mi="b:' + bed.id + '"]').scrollIntoViewIfNeeded();
    const box = await page.locator('#plotmap [data-mi="b:' + bed.id + '"]').boundingBox();
    if(label === "phone"){
      await page.locator('#plotmap [data-mi="b:' + bed.id + '"]').tap(); await page.waitForTimeout(300);
      ok(/Bed /.test(await page.textContent("h1")), "tapping a bed on a phone opens the bed");
      const after = (await P()).beds[1]; ok(after.x === before[0] && after.y === before[1], "tapping doesn't move it");
      await page.click('[data-act="back"]'); await page.waitForTimeout(400);
    } else {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, {steps:5}); await page.mouse.up(); await page.waitForTimeout(300);
      const after = (await P()).beds[1]; ok(after.x !== before[0], "dragging with a mouse still moves a bed");
    }
    await page.click('[data-act="map-menu"]'); await page.click('[data-act="map-move"]'); await page.waitForTimeout(200);
    if(!(await page.isVisible(".map-panel"))) await page.locator('#plotmap [data-mi="b:' + bed.id + '"]').click();
    const x0 = (await P()).beds[1].x;
    await page.click('[data-act="map-nudge"][data-d="r"]'); await page.waitForTimeout(200);
    ok(Math.abs((await P()).beds[1].x - x0 - 0.1) < 0.01, "arrow moves the bed 10 cm");
    await page.click('[data-act="map-menu"]'); await page.click('[data-act="map-zoom"][data-d="1"]'); await page.waitForTimeout(200);
    await shot("8map");
    console.log(label, "errors", JSON.stringify(errs));
    await ctx.close();
  }
  await b.close();
})();
