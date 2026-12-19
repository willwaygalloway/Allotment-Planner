const {chromium, devices} = require("playwright"); const {onboard, amounts, openCrop, setting} = require("./helpers"); const OUT = __dirname + "/shots"; require("fs").mkdirSync(OUT, {recursive:true});
(async () => {
  const b = await chromium.launch();
  for(const [label, opts] of [["desk", {viewport:{width:1200, height:900}}], ["phone", devices["iPhone 13"]]]){
    const ctx = await b.newContext(opts); const page = await ctx.newPage(); const errs = [];
    page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if(m.type() === "error") errs.push(m.text()); });
    await page.clock.install({time:new Date("2026-12-10T10:00:00")});
    await page.goto("http://localhost:8766/"); await page.waitForTimeout(400);
    const shot = async (n, full) => { await page.waitForTimeout(150); await page.screenshot({path:OUT + "/c-" + label + "-" + n + ".png", fullPage:!!full}); };
    await shot("1hello");
    await onboard(page, {beds:4, prep:0, crops:["potato-early","onions-sets","courgettes","bean-bush","lettuce","beetroot","garlic","kale","leeks"]});
    /* the detail, after the first visit: a second section, the first section ready, one bed in part shade */
    await page.click('.nav [data-view="plan"]'); await page.waitForTimeout(300); await page.click('.plan-sum [data-act="beds-edit"]');
    await page.click('[data-act="sec-add"]');
    await page.click('[data-act="sec-prep"][data-i="5"] >> nth=0');
    await page.selectOption('.bed-row >> nth=3 >> select[data-bf="sun"]', "part");
    await shot("2beds"); await page.click('[data-act="beds-done"]'); await page.waitForTimeout(300);
    await page.click('.nav [data-view="crops"]'); await page.waitForTimeout(300); await page.click('[data-act="fill"]'); await page.waitForTimeout(300);
    await shot("4crops", true);
    await amounts(page, "beetroot"); await page.click('#cc-beetroot [data-act="amt"][data-k="use"][data-v="2"]');
    await amounts(page, "lettuce"); await page.click('#cc-lettuce [data-act="amt"][data-k="pw"][data-v="3"]');
    await shot("5crops-edit", true);
    // move a courgette sowing to the shady bed
    await openCrop(page, "courgettes"); await page.click('#cc-courgettes .cc-sow summary'); await page.click('#cc-courgettes .pcard >> nth=0');
    const opts2 = await page.$$eval('#c-where option', os => os.map(o => o.textContent).slice(0, 12)); console.log(opts2.join(" | "));
    const shady = await page.$$eval('#c-where option', os => (os.find(o => /too shady/.test(o.textContent)) || {}).value);
    if(shady){ await page.selectOption('#c-where', shady); } await shot("6move");
    await page.click('[data-act="save-crop"]');
    await setting(page, "routine"); await page.click('details[data-keep="set-routine"] [data-act="routine-edit"]'); await shot("7routine");
    await page.fill('#r-text', 'Feed the fruit trees'); await page.selectOption('#r-when', 'spring'); await page.click('[data-act="radd"]');
    await page.check('[data-routine="tools"]'); await page.selectOption('[data-revery="compost"]', '2');
    await page.click('#sheet .foot [data-act="close"]'); await page.click('.nav [data-view="todo"]'); await page.waitForTimeout(400); await shot("8todo", true);
    console.log(label, await page.evaluate(() => { const P = __plan.P; return "stage " + P.stage + " wants " + P.wants.map(w => w.crop + ":" + JSON.stringify(w.amt)).join(" ") + "\nplants " + P.plants.length + " unplaced " + P.plants.filter(p => !P.beds.some(b => b.id === p.bed)).length + "\nharvest Jul " + JSON.stringify(__plan.harvestDue("2027-07-12").map(r => r.text)) + "\nroutine " + JSON.stringify(P.routine); }));
    console.log(label, "errors", errs); await ctx.close();
  }
  await b.close();
})();
