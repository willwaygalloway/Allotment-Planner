/* New features: phone-friendly map, "Planted" beds with what's growing, standard portions,
   seed order paste, seeds to sow, sow-little-and-often notes, and gaps to fill.
   Run with the site served on :8766 (python3 -m http.server 8766). */
const {chromium, devices} = require("playwright"); const OUT = __dirname + "/shots"; require("fs").mkdirSync(OUT, {recursive:true});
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

    // set-up: Midlands, year 2, one section of four beds, ready; early sowing under cover
    await page.click("text=Set up my plot"); await page.click("text=Midlands & East of England");
    await page.click('[data-act="stage"][data-n="2"]');
    await page.click('[data-act="sec-prep"][data-i="5"]');
    // bed 1A is already planted
    await page.selectOption('.bed-row >> nth=0 >> select[data-bf="prep"]', "6");
    await page.click('#sheet [data-step="4"]');
    await page.click('#indoors-q [data-act="indoors"][data-v="1"]');
    ok((await P()).indoors === true, "early sowing under cover saved in set-up");
    await page.click('[data-act="finish"]');
    for(const id of ["potato-early","lettuce","beetroot","kale","leeks","bean-bush"]) await page.click('#sheet .tile[data-crop="' + id + '"]');
    await page.click('[data-act="wants-done"]'); await page.waitForTimeout(300);
    let p = await P();
    ok(p.wants.find(w => w.crop === "lettuce").amt.por === 160, "standard portion for two: lettuce 160 g");
    ok(p.wants.find(w => w.crop === "potato-early").amt.por === 400, "standard portion for two: potatoes 400 g");
    const b1a = p.beds[0].id;
    ok(!p.plants.some(q => q.bed === b1a), "planner leaves the planted bed alone until told what's in it");
    ok(await page.isVisible(".succ"), "sow-little-and-often note on a crop card");
    ok(await page.isVisible(".seed-line"), "seeds to sow shown on crop cards");
    await shot("1crops");

    // To do asks what's growing in 1A
    await page.click('.nav [data-view="todo"]'); await page.waitForTimeout(500);
    ok(await page.isVisible(".what-card"), "To do asks what's growing in the planted bed");
    await shot("2todo");
    await page.click('.what-card [data-act="ex-add"]');
    await page.selectOption("#ex-crop", "garlic");
    await page.fill("#ex-var", "Germidour");
    await page.fill("#ex-planted", "2026-11-08");
    await page.selectOption("#ex-where", "0:1");
    await shot("3existing");
    await page.click('[data-act="ex-again"]');
    await page.selectOption("#ex-crop", "bean-broad");
    await page.selectOption("#ex-where", "1:1");
    await page.fill("#ex-planted", "2027-03-20");
    await page.fill("#ex-count", "16");
    await page.click('[data-act="ex-save"]'); await page.waitForTimeout(400);
    p = await P();
    const ex = p.plants.filter(q => q.existing);
    ok(ex.length === 2, "two crops entered as already growing");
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

    // map on a phone: a tap selects, a swipe scrolls, nothing moves unless Move things is on
    await page.click('[data-act="gview"][data-v="map"]'); await page.waitForTimeout(400);
    await page.evaluate(() => { const t = document.querySelector("#toast"); if(t) t.hidden = true; });
    const bed = (await P()).beds[1]; const before = [bed.x, bed.y];
    await page.locator('#plotmap [data-mi="b:' + bed.id + '"]').scrollIntoViewIfNeeded();
    const box = await page.locator('#plotmap [data-mi="b:' + bed.id + '"]').boundingBox();
    if(label === "phone"){
      await page.locator('#plotmap [data-mi="b:' + bed.id + '"]').tap(); await page.waitForTimeout(300);
      ok(await page.isVisible(".map-panel"), "tapping a bed on a phone selects it");
      const after = (await P()).beds[1]; ok(after.x === before[0] && after.y === before[1], "tapping doesn't move it");
    } else {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, {steps:5}); await page.mouse.up(); await page.waitForTimeout(300);
      const after = (await P()).beds[1]; ok(after.x !== before[0], "dragging with a mouse still moves a bed");
    }
    await page.click('[data-act="map-move"]'); await page.waitForTimeout(200);
    if(!(await page.isVisible(".map-panel"))) await page.locator('#plotmap [data-mi="b:' + bed.id + '"]').click();
    const x0 = (await P()).beds[1].x;
    await page.click('[data-act="map-nudge"][data-d="r"]'); await page.waitForTimeout(200);
    ok(Math.abs((await P()).beds[1].x - x0 - 0.1) < 0.01, "arrow moves the bed 10 cm");
    await page.click('[data-act="map-zoom"][data-d="1"]'); await page.waitForTimeout(200);
    await shot("8map");
    console.log(label, "errors", JSON.stringify(errs));
    await ctx.close();
  }
  await b.close();
})();
