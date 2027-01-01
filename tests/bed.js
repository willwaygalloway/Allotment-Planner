/* One bed in depth: tap a bed on the map to open it, see it by month in whole / half / quarter beds,
   put crops that are waiting for a bed into it, change its name, sun and notes, and go back.
   Also: an older copy of the app left open is told to reload. */
const {chromium} = require("playwright"); const {onboard} = require("./helpers.js");
const URL = process.env.URL || "http://localhost:8766/";
(async () => {
  const browser = await chromium.launch(); let fails = 0;
  const ok = (c, m) => { console.log((c ? "  ok   " : "  FAIL ") + m); if(!c) fails++; };
  for(const [label, opts] of [["desk", {viewport:{width:1280, height:900}}], ["phone", {viewport:{width:390, height:844}, isMobile:true, hasTouch:true}]]){
    console.log(label); const page = await browser.newPage(opts), errors = [];
    page.on("pageerror", e => errors.push(e.message)); page.on("console", m => { if(m.type() === "error") errors.push(m.text()); });
    await page.goto(URL); await page.waitForTimeout(400); await onboard(page, {place:false});
    const P = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__plan.P)));
    await page.click('.nav [data-view="garden"]'); await page.waitForTimeout(400);
    if(label === "desk"){ await page.click('[data-act="gview"][data-v="map"]'); await page.waitForTimeout(300); }
    const bed = (await P()).beds[0], g = page.locator(label === "phone" ? '.tile-card[data-bed="' + bed.id + '"] button' : '#plotmap [data-mi="b:' + bed.id + '"]');
    await g.scrollIntoViewIfNeeded(); if(label === "phone") await g.tap(); else await g.click(); await page.waitForTimeout(500);
    /* on a phone a tile opens the walk; the bed's page is one tap further (tests/phone.js has the rest) */
    if(label === "phone"){ await page.click('.wk-bed[data-bed="' + bed.id + '"] [data-act="bed-more"]'); await page.waitForTimeout(500); }
    ok((await page.textContent("h1")) === "Bed " + bed.name, "tapping a bed on the map opens it");
    ok(await page.isVisible(".bp .bp-run.free"), "the bed is drawn, with free ground to add to");
    ok((await page.$$('[data-act="bed-put"]')).length > 0, "crops waiting for a bed are listed");
    ok(/of a bed|a small corner|a whole bed/.test(await page.textContent(".bed-wait")), "waiting crops say their share of a bed");
    const id = await page.getAttribute('[data-act="bed-put"]', "data-id");
    await page.click('[data-act="bed-put"]'); await page.waitForTimeout(400);
    ok((await P()).plants.find(p => p.id === id).bed === bed.id, "Put it here puts the crop in this bed");
    ok((await page.$$(".bed-year li")).length >= 1, "Through the year lists it");
    /* the crop sheet: half a bed in one tap */
    await page.click(".bed-year li button"); await page.waitForTimeout(400);
    await page.click('[data-act="rows-frac"][data-f="0.5"]'); await page.waitForTimeout(200);
    const rows = +(await page.inputValue("#c-rows"));
    ok(rows >= 1, "½ sets the number of rows (" + rows + ")");
    await page.click('#sheet .sheet-h [data-act="close"]'); await page.waitForTimeout(300);
    /* about this bed */
    await page.fill('.bed-about [data-bf="name"]', "Top bed"); await page.press('.bed-about [data-bf="name"]', "Tab"); await page.waitForTimeout(300);
    ok((await page.textContent("h1")) === "Bed Top bed", "renaming it changes the page");
    await page.click('[data-act="bed-sun"][data-v="part"]'); await page.waitForTimeout(300);
    ok((await P()).beds[0].sun === "part", "sun can be changed");
    await page.fill("#bed-note", "Heavy clay at the far end"); await page.press("#bed-note", "Tab"); await page.waitForTimeout(300);
    ok((await P()).beds[0].note === "Heavy clay at the far end", "notes are kept");
    await page.click('[data-act="bed-flag"][data-k="net"]'); await page.waitForTimeout(300);
    ok((await P()).beds[0].net === true && !(await page.$("#sheet")), "a cover can be ticked without a pop-up");
    ok(!/undefined|NaN/.test(await page.textContent("#main")), "no undefined or NaN on the page");
    await page.screenshot({path:"tests/shots/bed-" + label + ".png", fullPage:true});
    await page.click('[data-act="back"]'); await page.waitForTimeout(400);
    ok(await page.isVisible(label === "phone" ? ".wk-scroll" : "#plotmap"), "back returns to where you were");
    if(label === "desk"){
    /* Bed by bed: names open the bed, shares in words */
    await page.click('[data-act="gview"][data-v="list"]'); await page.waitForTimeout(300);
    ok(!/undefined/.test(await page.textContent("#main")), "Bed by bed has no undefined");
    await page.click('.bed-open[data-bed="' + bed.id + '"]'); await page.waitForTimeout(400);
    ok((await page.textContent("h1")) === "Bed Top bed", "a bed's name in Bed by bed opens it");
    }
    /* an older copy of the app open in a tab */
    await page.evaluate(() => { window.__plan.P.appV = "2999-01-01"; }); await page.click('.nav [data-view="todo"]'); await page.waitForTimeout(300);
    ok(await page.isVisible(".stale-bar"), "an older copy of the app offers to reload");
    console.log(label, "errors", errors); await page.close();
  }
  await browser.close(); if(fails) process.exitCode = 1;
})();
