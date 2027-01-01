/* A plot drawn to scale on a computer, changed on a phone: the computer says what changed. Needs the local sync service (tests/sync-server.mjs). */
const {chromium, devices} = require("playwright"); const {setting} = require("./helpers"); const OUT = __dirname + "/shots"; require("fs").mkdirSync(OUT, {recursive:true});
const URL = process.env.URL || "http://localhost:8766/";
(async () => {
  const br = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? "  ok   " : "  FAIL ") + m); if(!c) fails++; };
  const mk = async o => { const c = await br.newContext(o); await c.route("**/data/sync-config.js", r => r.fulfill({contentType:"text/javascript", body:'window.SYNC_URL = "http://localhost:8787";'})); const p = await c.newPage(); p.setDefaultTimeout(2500); p.on("pageerror", e => errors.push(e.message)); return p; };
  const d = await mk({viewport:{width:1200, height:900}}), ph = await mk(devices["iPhone 13"]), P = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__plan.P)));
  const pull = async p => { await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await p.waitForTimeout(700); }, sent = () => ph.waitForTimeout(2900), card = () => d.$(".phone-card"), txt = () => d.textContent(".phone-card");
  const plot = async p => { await p.click('.nav [data-view="garden"]'); await p.waitForTimeout(450); };
  try{
    await d.goto(URL); await d.waitForTimeout(300);
    await d.click('[data-act="example"]'); await d.waitForTimeout(400);
    await d.evaluate(() => { const P = window.__plan.P; P.plants = []; P.wants = []; delete P.map; P.sections = [{id:"s1", name:"Top end"}, {id:"s2", name:"Patio"}]; P.beds = ["1A", "1B", "1C", "2A"].map((n, i) => ({id:"b" + i, name:n, section:i < 3 ? "s1" : "s2", len:1.8, wid:1.2, parts:18, sun:"full"})); });
    await plot(d); await d.click('[data-act="map-made"]');
    await setting(d, "sync"); await d.click('[data-act="sync-start"]'); await d.waitForTimeout(800); const link = await d.inputValue("#pair-link"); await d.click('#sheet .foot [data-act="close"]');
    await ph.goto(URL + link.slice(link.indexOf("#"))); await ph.waitForTimeout(800); await ph.click('[data-act="join-yes"]'); await ph.waitForTimeout(400);
    await plot(ph); await ph.tap('[data-act="tile-arr"]');
    const before = (await P(d)).beds.map(b => [b.id, b.x, b.y].join()).join("|");
    await ph.selectOption('[data-tilesec="b1"]', "s2"); await ph.waitForTimeout(200); await ph.tap('[data-act="tile-bed"][data-sec="s2"]:not([data-plan])'); await sent(); await pull(d);
    await d.click('.nav [data-view="todo"]'); await d.waitForTimeout(450);
    ok(!!(await card()) && /On your phone you/.test(await txt()) && /moved 1B to Patio/.test(await txt()) && /added 2B/.test(await txt()), "This week on the computer says what changed: " + ((await card()) ? (await txt()).slice(0, 110) : ""));
    ok((await P(d)).beds.slice(0, 1).every(b => before.includes([b.id, b.x, b.y].join())), "no bed was moved on the map");
    await d.screenshot({path:OUT + "/phonesync-week.png"});
    await d.click('[data-act="phone-update"]'); await d.waitForTimeout(500);
    ok(!!(await d.$("#plotmap .mi.changed")), "Update it opens the map with the changed bed marked"); await d.screenshot({path:OUT + "/phonesync-map.png"});
    await d.click('[data-act="map-place"]'); await d.waitForTimeout(300); ok(!/added 2C|resized/.test(await txt()), "placing it on the computer adds nothing to the list");
    await d.click('[data-act="phone-clear"]'); await d.waitForTimeout(300); ok(!(await card()) && !(await P(d)).phonePlot, "Done clears it");
    await d.waitForTimeout(2600); await pull(ph);
    /* there and back again leaves nothing */
    await plot(ph); if(!(await ph.$("[data-tilesec]"))) await ph.tap('[data-act="tile-arr"]'); await ph.selectOption('[data-tilesec="b0"]', "s2"); await ph.waitForTimeout(200); ok(!!(await P(ph)).phonePlot, "a phone change is noted");
    await ph.tap('#toast [data-act="undo"]'); await ph.waitForTimeout(300); ok(!(await P(ph)).phonePlot, "undoing it leaves nothing noted");
    /* changes on the computer aren't the phone's */
    await d.evaluate(() => 0); await d.click('[data-act="beds-edit"]'); await d.waitForTimeout(300); await d.click('[data-act="bed-add"]'); await d.click('[data-act="beds-done"]'); await d.waitForTimeout(400); ok(!(await card()), "adding a bed on the computer shows no prompt");
  }catch(e){ ok(false, "stopped: " + e.message.slice(0, 300)); await d.screenshot({path:OUT + "/phonesync-stop.png"}); await ph.screenshot({path:OUT + "/phonesync-stop-ph.png"}); }
  console.log(fails ? fails + " FAILED" : "all passed", "errors", JSON.stringify(errors)); await br.close(); process.exit(fails || errors.length ? 1 : 0);
})();
