/* Shared steps for the tests: walk through the first visit (landing page, one question per screen). */
async function onboard(page, o = {}){
  const wait = ms => page.waitForTimeout(ms || 180);
  await page.click('[data-act="ob-next"]'); await wait();
  await page.click('[data-act="ob-exp"][data-v="' + (o.exp || "some") + '"]'); await wait();
  await page.click('[data-act="ob-region"][data-v="' + (o.region || "midlands") + '"]'); await wait();
  const n = o.beds || 6; for(let i = 6; i < n; i++) await page.click('[data-act="ob-n"][data-d="1"]'); for(let i = 6; i > n; i--) await page.click('[data-act="ob-n"][data-d="-1"]');
  await page.click('[data-act="ob-next"]'); await wait();
  await page.click('[data-act="ob-size"][data-v="' + (o.size || 0) + '"]'); await wait();
  await page.click('[data-act="ob-ready"][data-v="' + (o.prep == null ? 5 : o.prep) + '"]'); await wait();
  for(const a of o.aims || []) await page.click('[data-act="ob-aim"][data-a="' + a + '"]');
  await page.click('[data-act="ob-next"]'); await wait();
  await page.click('[data-act="ob-time"][data-v="' + (o.time || "some") + '"]'); await wait();
  await page.click('[data-act="ob-people"][data-v="' + (o.people || 2) + '"]'); await wait(400);
  if(o.crops){
    /* choose exactly these crops in the full list */
    await page.click('[data-act="ob-allcrops"]'); await wait();
    await page.evaluate(() => document.querySelectorAll("#sheet details").forEach(d => { d.open = true; }));
    const on = await page.$$eval('#sheet .tile[aria-pressed="true"]', t => t.map(x => x.dataset.crop));
    for(const id of on) if(!o.crops.includes(id)) await page.click('#sheet .tile[data-crop="' + id + '"]');
    for(const id of o.crops) if(!on.includes(id)) await page.click('#sheet .tile[data-crop="' + id + '"]');
    await page.click('[data-act="wants-done"]'); await wait();
  }
  if(o.stopAtCrops) return;
  await page.click('[data-act="ob-make"]'); await wait(400);
  if(!o.stayDone){ await page.click('[data-act="ob-finish"]'); await wait(400); }
  /* new plans plan in square metres first; most tests want the crops in beds, as "Put my crops in beds" does */
  if(o.place !== false) await page.evaluate(() => window.__plan.placeNow());
}
/* open a crop on the Crops tab (they start as just their names) */
async function openCrop(page, id){ const open = await page.$eval("#cc-" + id + " .cc-wrap", d => d.open); if(!open) await page.click("#cc-" + id + " .cc-title"); await page.waitForTimeout(120); }
/* open a crop card's "Change amounts" */
async function amounts(page, id){ await openCrop(page, id); const open = await page.$eval("#cc-" + id + " .cc-amt", d => d.open); if(!open) await page.click("#cc-" + id + " .cc-amt summary"); await page.waitForTimeout(120); }
/* open a settings row on My plan */
async function setting(page, k){ await page.click('.nav [data-view="plan"]'); await page.waitForTimeout(400); const open = await page.$eval('details[data-keep="set-' + k + '"]', d => d.open); if(!open) await page.click('details[data-keep="set-' + k + '"] > summary'); await page.waitForTimeout(150); }
module.exports = {onboard, amounts, setting, openCrop};
