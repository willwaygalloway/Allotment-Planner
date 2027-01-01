/* Shared steps for the tests. onboard() sets a plan up through "Set it up your way": exact beds and crops on one page.
   (tests/onboard.js walks the other two ways in.) crops: ids, or left out for the planner's own suggestions. */
const LEN = [1.8, 2.4, 3, 3.6];
async function onboard(page, o = {}){
  const wait = ms => page.waitForTimeout(ms || 180), n = o.beds || 6, prep = o.prep == null ? 5 : o.prep;
  await page.waitForFunction(() => window.__plan);
  if(o.aims || o.exp || o.time) await page.evaluate(g => { window.__plan.P.goals = g; }, {aims:o.aims || [], exp:o.exp || "some", time:o.time || "some", people:o.people || 2});
  const names = await page.evaluate(ids => ids ? ids.map(id => window.__plan.CROP[id].name) : window.__plan.suggestions().map(x => x.name), o.crops || null);
  await page.click('[data-act="ob-own"]'); await wait(300);
  await page.selectOption('[data-own="reg"]', o.region || "midlands"); await wait();
  /* prep 6 (crops in it now) is half the beds, the rest ready */
  const rows = prep === 6 ? [[Math.max(1, Math.round(n / 2)), 6], [n - Math.max(1, Math.round(n / 2)), 5]] : [[n, prep]];
  for(let i = 0; i < rows.length; i++){
    if(i) { await page.click('[data-act="own-bed-add"]'); await wait(); }
    await page.fill('[data-own="n|' + i + '"]', String(rows[i][0])); await page.fill('[data-own="len|' + i + '"]', String(LEN[o.size || 0])); await page.selectOption('[data-own="prep|' + i + '"]', String(rows[i][1]));
  }
  await page.fill('[data-own="people"]', String(o.people || 2));
  await page.fill('[data-own="crops"]', names.join("\n")); await wait();
  await page.click('[data-act="own-make"]'); await wait(500);
  /* the swipe and question routes leave "what trays have you got" on the to-do list; so does this, for the tests */
  await page.evaluate(() => { delete window.__plan.P.tick.trays; delete window.__plan.P.tick.beds; delete window.__plan.P.tick.prep; });
  await page.click('.nav [data-view="todo"]'); await wait(400);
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
