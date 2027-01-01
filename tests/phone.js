/* My plot on a phone: tiles by default, arranging them, Walk the plot, and the plot to scale (made on a computer, looked at on a phone).
   Also: the same plan on a computer still opens on the map. */
const {chromium, devices} = require("playwright"); const {onboard} = require("./helpers.js"); const OUT = __dirname + "/shots"; require("fs").mkdirSync(OUT, {recursive:true});
const URL = process.env.URL || "http://localhost:8766/";
(async () => {
  const browser = await chromium.launch(); let fails = 0; const errors = [];
  const ok = (c, m) => { console.log((c ? "  ok   " : "  FAIL ") + m); if(!c) fails++; };
  const ctx = await browser.newContext(devices["iPhone 13"]), page = await ctx.newPage(); page.setDefaultTimeout(2500);
  page.on("pageerror", e => errors.push(e.message)); page.on("console", m => { if(m.type() === "error") errors.push(m.text()); });
  const wait = ms => page.waitForTimeout(ms || 350), P = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__plan.P)));
  const h1 = () => page.textContent("h1"), cur = () => page.textContent('.wk-strip [aria-current="true"]'), fits = async w => ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + " fits the screen width");
  const names = () => page.$$eval(".tile-card .tc-name", t => t.map(x => x.textContent.trim()));
  try{
    await page.goto(URL); await wait(); await onboard(page, {beds:8});
    await page.evaluate(() => { const P = window.__plan.P; P.sections[1].name = "By the shed"; });
    await page.tap('.nav [data-view="garden"]'); await wait(500);
    ok((await names()).length === 8 && !(await page.$("#plotmap")), "My plot opens on tiles, not the map");
    for(let i = 0; i < 7 && !(await page.$(".tc-run:not(.free)")); i++){ await page.tap('[data-act="ps-step"][data-d="1"]'); await wait(200); }
    ok(!!(await page.$(".tc-run:not(.free)")), "tiles name the crops in the month shown");
    await fits("the tiles"); await page.screenshot({path:OUT + "/phone-tiles.png", fullPage:true});
    /* the walk */
    const b = (await P()).beds;
    await page.tap('.tile-card[data-bed="' + b[2].id + '"] button'); await wait(600);
    ok((await cur()) === b[2].name, "tapping a tile opens the walk at that bed (" + b[2].name + ")");
    ok(Math.abs(await page.$eval(".wk-scroll", e => e.scrollLeft / e.clientWidth) - 2) < 0.05, "and shows that bed");
    await fits("the walk"); await page.screenshot({path:OUT + "/phone-walk.png"});
    await page.tap('[data-act="wk-go"].wk-next'); await wait(900); ok((await cur()) === b[3].name, "Next goes to the next bed");
    await page.$eval(".wk-scroll", e => e.scrollTo({left:e.clientWidth * 4, behavior:"auto"})); await wait(400); ok((await cur()) === b[4].name, "swiping moves the strip along too");
    await page.tap('[data-act="ps-step"][data-d="1"]'); await wait(); ok((await cur()) === b[4].name && Math.abs(await page.$eval(".wk-scroll", e => e.scrollLeft / e.clientWidth) - 4) < 0.05, "changing the month stays on the same bed");
    const more = page.locator('.wk-bed[data-bed="' + b[4].id + '"] [data-act="bed-more"]'); await more.scrollIntoViewIfNeeded(); await more.tap(); await wait(500);
    ok((await h1()) === "Bed " + b[4].name, "More about this bed opens the bed page");
    await page.goBack(); await wait(500); ok((await cur()) === b[4].name, "back returns to the walk at that bed");
    await page.goBack(); await wait(500); ok((await names()).length === 8, "back again returns to the tiles");
    /* a job ticked in the walk is the same job as on This week */
    const j = await page.evaluate(() => { const S = window.__plan; for(const p of S.P.plants){ if(p.bed) return {id:p.id, bed:p.bed, d:S.datesOf(p).sow}; } });
    for(let i = 0; i < 15; i++) if(await page.isEnabled('[data-act="ps-step"][data-d="-1"]')){ await page.tap('[data-act="ps-step"][data-d="-1"]'); await wait(60); }
    for(let i = 0; i < 15 && (await page.getAttribute(".ps-now", "data-m")) !== j.d.slice(0, 7); i++){ await page.tap('[data-act="ps-step"][data-d="1"]'); await wait(60); }
    await page.tap('.tile-card[data-bed="' + j.bed + '"] button'); await wait(600);
    const box = page.locator('.wk-bed[data-bed="' + j.bed + '"] [data-job="' + j.id + '"][data-key="sow"]'); await box.scrollIntoViewIfNeeded(); await box.tap(); await wait();
    ok(!!((await P()).plants.find(p => p.id === j.id).done || {}).sow, "ticking a job in the walk marks it done");
    await page.tap('[data-act="gtiles"]'); await wait(500); ok((await names()).length === 8, "the switch goes back to the tiles");
    /* arranging */
    const pos = (await P()).beds.map(x => [x.id, x.x, x.y].join());
    await page.tap('[data-act="tile-arr"]'); await wait();
    await page.tap('[data-act="tile-move"][data-bed="' + b[0].id + '"][data-d="1"]'); await wait();
    ok((await names()).slice(0, 2).join() === [b[1].name, b[0].name].join(), "a bed moves later");
    ok(await page.isDisabled('[data-act="tile-move"][data-bed="' + b[1].id + '"][data-d="-1"]'), "the first bed can't go earlier");
    const s2 = (await P()).sections[1].id; await page.selectOption('[data-tilesec="' + b[2].id + '"]', s2); await wait();
    let q = await P(); ok(q.beds.find(x => x.id === b[2].id).section === s2 && q.beds.find(x => x.id === b[2].id).name === b[2].name, "a bed moves to another area and keeps its name");
    await page.tap('[data-act="tile-area"]'); await wait(); q = await P(); const s3 = q.sections[q.sections.length - 1];
    await page.fill('[data-secname="' + s3.id + '"]', "Patio with the very long name by the back door"); await page.press('[data-secname="' + s3.id + '"]', "Tab"); await wait();
    await page.tap('[data-act="tile-bed"][data-sec="' + s3.id + '"]:not([data-plan])'); await wait(); await page.tap('[data-act="tile-bed"][data-plan][data-sec="' + s2 + '"]'); await wait(); q = await P(); ok(q.beds.filter(x => x.future).length === 1, "a bed to build can be planned from the phone");
    ok(q.beds.filter(x => x.section === s3.id).length === 1, "a new area starts empty and takes a bed");
    await fits("arranging"); await page.screenshot({path:OUT + "/phone-arrange.png", fullPage:true});
    const small = await page.$$eval("#main .plot-tiles button, #main .plot-tiles select, #main .ps-step button, #main .view-seg button", e => e.filter(x => x.offsetHeight && x.getBoundingClientRect().height < 43.5).map(x => x.outerHTML.slice(0, 90))); ok(!small.length, "everything to tap is at least 44 px " + small.slice(0, 2));
    ok((await P()).beds.slice(0, 8).every(x => pos.some(y => y === [x.id, x.x, x.y].join())), "arranging tiles never moves a bed on the map");
    ok(!q.phonePlot, "nothing is noted before the plot has been drawn to scale");
    await page.tap('[data-act="tile-arr"]'); await wait(); ok(await page.isVisible(".tile-card.future .tc-flag.plan"), "a planned bed is dashed and says so");
    /* to scale */
    await page.tap('[data-act="scale"]'); await wait(500);
    ok(/Move to your computer to make your whole plot to scale/.test(await page.textContent("#main")) && !(await page.$("#plotmap")), "not drawn yet: move to your computer");
    await page.screenshot({path:OUT + "/phone-scale-msg.png"}); await page.goBack(); await wait(500);
    /* the same plan on a computer */
    await page.setViewportSize({width:1200, height:900}); await wait(500);
    ok(!!(await page.$("#plotmap")) && !(await page.$(".tile-card")), "on a computer, My plot is the map");
    await page.click('[data-act="map-made"]'); await wait(); ok((await P()).map.made === true, "My plot is laid out is remembered");
    await page.click('#plotmap [data-mi="b:' + b[1].id + '"]'); await wait(500); ok((await h1()) === "Bed " + b[1].name, "a bed on the computer's map still opens its page");
    await page.click('.nav [data-view="garden"]'); await wait(500);
    await page.setViewportSize({width:390, height:844}); await wait(500); await page.tap('[data-act="scale"]'); await wait(500);
    ok(!!(await page.$("#plotmap")) && !(await page.$('[data-act="map-menu"]')) && !(await page.$('[data-act="map-nudge"]')), "drawn: the phone shows it, to look at only");
    await fits("the plot to scale"); await page.screenshot({path:OUT + "/phone-scale.png"});
    await page.locator('#plotmap [data-mi="b:' + b[1].id + '"]').tap(); await wait(600); ok((await cur()) === b[1].name, "tapping a bed there opens the walk");
    await page.setViewportSize({width:1200, height:900}); await wait(500); ok((await h1()) === "Bed " + b[1].name, "the walk becomes the bed's page on a wider screen");
    await page.setViewportSize({width:390, height:844}); await wait(500);
    /* no dead ends: one bed, then none */
    await page.evaluate(() => { const P = window.__plan.P; P.beds = P.beds.slice(0, 1); P.plants = P.plants.filter(p => p.bed === P.beds[0].id); });
    await page.tap('.nav [data-view="garden"]'); await wait(500); await page.tap(".tile-card button"); await wait(500); ok((await page.$$(".wk-bed")).length === 1, "one bed: the walk still works");
    await page.evaluate(() => { const P = window.__plan.P; P.beds = []; P.plants = []; }); await page.tap('[data-act="gtiles"]'); await wait(500); ok(/No beds yet/.test(await page.textContent("#main")), "no beds: says so");
    ok(!/undefined|NaN/.test(await page.textContent("#main")), "no undefined or NaN");
  }catch(e){ ok(false, "stopped: " + e.message.slice(0, 300)); await page.screenshot({path:OUT + "/phone-stop.png"}); }
  console.log(fails ? fails + " FAILED" : "all passed", "errors", JSON.stringify(errors)); await browser.close(); process.exit(fails || errors.length ? 1 : 0);
})();
