const {chromium, devices} = require("playwright"); const {setting} = require("./helpers"); const OUT = __dirname + "/shots"; require("fs").mkdirSync(OUT, {recursive:true});
(async () => {
  const b = await chromium.launch(); const errs = [];
  const mk = async (opts) => { const ctx = await b.newContext(opts); await ctx.route("**/data/sync-config.js", r => r.fulfill({contentType:"text/javascript", body:'window.SYNC_URL = "http://localhost:8787";'})); const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if(m.type() === "error") errs.push(m.text()); }); return p; };
  const d = await mk({viewport:{width:1200, height:900}}), ph = await mk(devices["iPhone 13"]);
  await d.goto("http://localhost:8766/"); await d.waitForTimeout(300);
  await d.click('[data-act="example"]'); await setting(d, "sync"); await d.click('[data-act="sync-start"]'); await d.waitForTimeout(800);
  await d.screenshot({path:OUT + "/s-desk-pair.png"});
  const link = await d.inputValue("#pair-link"); console.log("link", link);
  await d.click('#sheet .foot [data-act="close"]');
  await ph.goto(link.replace(/^https?:\/\/[^/]+/, "http://localhost:8766")); await ph.waitForTimeout(800);
  await ph.screenshot({path:OUT + "/s-phone-join.png"});
  await ph.click('[data-act="join-yes"]'); await ph.waitForTimeout(300);
  const cnt = async p => p.evaluate(() => __plan.P.name + " / " + __plan.P.plants.length + " plants / " + document.querySelector("#saved").textContent);
  console.log("desk", await cnt(d), "| phone", await cnt(ph));
  // phone edits name
  await setting(ph, "name"); await ph.fill('#s-name', 'Plot 14'); await ph.press('#s-name', 'Tab'); await ph.waitForTimeout(3000);
  await d.click('[data-act="sync-now"]'); await d.waitForTimeout(800);
  console.log("after phone edit: desk", await cnt(d));
  // conflict: both edit before syncing; phone newer
  await d.evaluate(() => { document.querySelector('#s-name').value = "Desk name"; document.querySelector('#s-name').dispatchEvent(new Event("change", {bubbles:true})); });
  await ph.waitForTimeout(50);
  await ph.evaluate(() => { document.querySelector('#s-name').value = "Phone name"; document.querySelector('#s-name').dispatchEvent(new Event("change", {bubbles:true})); });
  await d.waitForTimeout(3500); await ph.click('details[data-keep="set-sync"] > summary'); await ph.waitForTimeout(200); await ph.click('[data-act="sync-now"]'); await d.click('[data-act="sync-now"]'); await d.waitForTimeout(1000);
  console.log("after conflict: desk", await cnt(d), "| phone", await cnt(ph));
  await ph.screenshot({path:OUT + "/s-phone-settings.png", fullPage:true});
  console.log("errors", errs); await b.close();
})();
