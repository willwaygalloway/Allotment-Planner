/* Settings, and the autumn dates: feet or metres, text size, the opening picture, growing a bit extra, counting visits;
   autumn sowings that go in earlier where autumn comes early; plans saved before that was put right.
   Run with the site served on :8766 (python3 -m http.server 8766). */
const {chromium} = require("playwright"); const {onboard, setting} = require("./helpers.js"); const OUT = __dirname + "/shots"; require("fs").mkdirSync(OUT, {recursive:true});
const URL = process.env.SITE || "http://localhost:8766/", KEY = "allotment-simple:plan";
const ok = (cond, msg) => { if(!cond){ console.log("FAIL", msg); process.exitCode = 1; } else console.log("ok  ", msg); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (o = {}) => {
    const ctx = await b.newContext(o.desk ? {viewport:{width:1280, height:860}} : {viewport:{width:o.w || 390, height:o.h || 700}, isMobile:true, hasTouch:true}); const p = await ctx.newPage();
    p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if(m.type() === "error") errs.push(m.text()); });
    await p.clock.install({time:new Date((o.date || "2027-01-20") + "T10:00:00")}); await p.goto(URL); await p.waitForFunction(() => window.__plan);
    p.P = () => p.evaluate(() => JSON.parse(JSON.stringify(window.__plan.P)));
    p.tap = async (sel, ms) => { await p.click(sel); await p.waitForTimeout(ms || 350); };
    p.wide = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    return p;
  };
  const end = p => p.context().close(), crops = ["lettuce", "kale", "garlic", "carrots", "potato-early", "leeks"];
  const jobs = [
    async () => { /* feet or metres lives in Settings */
      const p = await open(); await onboard(p, {beds:4, crops}); await setting(p, "units"); await p.tap('[data-keep="set-units"] [data-u="ft"]');
      ok((await p.P()).units === "ft" && /sq ft/.test(await p.textContent(".plan-sum")), "Settings switches the plan to feet"); await p.tap('.plan-sum [data-act="beds-edit"]');
      ok(await p.inputValue('[data-bf="len"]') === "6" && /Sizes are in feet/.test(await p.textContent("#beds-editor")) && !(await p.$('#sheet [data-act="units"]')), "Edit beds follows it, and says where to change it"); await p.tap('[data-act="beds-done"]');
      const heads = await p.$$eval(".set-g", l => l.map(x => x.textContent)); ok(heads.length === 5, "settings are in groups: " + heads.join(", ")); await p.screenshot({path:OUT + "/set-groups.png", fullPage:true}); await end(p);
    },
    async () => { /* a bit extra */
      const p = await open(); await onboard(p, {beds:4, crops}); const area = () => p.evaluate(() => window.__plan.P.plants.reduce((t, q) => t + q.area, 0)), a0 = await area();
      await setting(p, "extra"); await p.tap('[data-act="extra"][data-n="1.4"]'); const a1 = await area(); ok((await p.P()).extra === 1.4 && a1 > a0, "Plenty extra grows more (" + a0.toFixed(2) + " → " + a1.toFixed(2) + " m²)");
      await p.tap('[data-act="extra"][data-n="1"]'); const a2 = await area(); ok(a2 < a1 && a2 <= a0, "None grows less (" + a2.toFixed(2) + ")"); await p.tap('[data-act="extra"][data-n="1.2"]'); ok(!("extra" in await p.P()) && Math.abs(await area() - a0) < 0.01, "and A little puts it back as it was"); await end(p);
    },
    async () => { /* the opening picture */
      const p = await open(); await onboard(p, {beds:4, crops}); await p.evaluate(() => 0); await p.context().addInitScript(() => { window.__splash = true; });
      await p.reload(); await p.waitForTimeout(250); ok(!!(await p.$("#splash")), "the opening picture plays to start with"); await p.click("#splash"); await p.clock.runFor(700);
      await setting(p, "splash"); await p.tap('[data-act="splash-set"][data-s="off"]'); await p.reload(); await p.waitForTimeout(250); ok(!(await p.$("#splash")), "and can be switched off"); await end(p);
    },
    async () => { /* counting visits */
      const p = await open(); await onboard(p, {beds:4, crops}); await p.tap('.nav [data-view="plan"]'); if(await p.$('[data-keep="set-count"]')){ await setting(p, "count"); await p.tap('[data-keep="set-count"] [data-act="count-off"]'); ok(await p.evaluate(k => localStorage.getItem(k + ":seen") === "off", KEY) && /Off/.test(await p.textContent('[data-keep="set-count"] .set-v')), "saying no to being counted is in Settings too"); } else ok(false, "counting visits is in Settings"); await end(p);
    }
  ];
  /* larger text: every page still fits, on a phone and a computer */
  for(const [w, h] of [[360, 640], [390, 700], [0, 0]]) for(const t of ["large", "largest"]) jobs.push(async () => {
    const p = await open(w ? {w, h} : {desk:1}), n = (w || "computer") + ", " + t + ": "; await onboard(p, {beds:6, crops}); const size = () => p.$eval("#main h1", e => e.getBoundingClientRect().height / e.getClientRects().length), s0 = await size();
    await setting(p, "text"); await p.tap('[data-act="text-size"][data-t="' + t + '"]'); await p.reload(); await p.waitForTimeout(300); const bad = [];
    for(const v of ["todo", "garden", "crops", "plan"]){ await p.tap('.nav [data-view="' + v + '"]', 400); if(await p.wide() > 0) bad.push(v + " " + await p.wide()); if(t === "largest") await p.screenshot({path:OUT + "/set-text-" + (w || "desk") + "-" + v + ".png"}); }
    ok(await p.evaluate(x => document.documentElement.dataset.text === x, t) && await size() > s0, n + "the text is bigger, and stays so next time"); ok(!bad.length, n + "nothing runs off the side " + bad);
    await p.tap('.nav [data-view="crops"]'); await p.tap("#cc-lettuce .cc-title"); await p.tap('#cc-lettuce [data-act="edit"], #cc-lettuce .cc-where button, [data-act="seed-order"]');
    if(await p.$("#sheet")){ const r = await p.$eval(".sheet", e => { const q = e.getBoundingClientRect(); return [q.top, innerHeight - q.bottom, q.left, innerWidth - q.right, e.scrollWidth - e.clientWidth].map(Math.round); }); ok(r.slice(0, 4).every(x => x >= -1) && r[4] <= 1, n + "pop-ups fit the screen " + r); } else ok(false, n + "a pop-up opens");
    if(!w){ await p.keyboard.press("Escape"); if(await p.$("#sheet")) await p.click('#sheet [data-act="close"].btn'); await p.waitForTimeout(300); await p.tap('.nav [data-view="garden"]', 450); /* the map still follows the mouse */
      const id = await p.evaluate(() => window.__plan.P.beds[0].id), at = () => p.evaluate(i => { const x = window.__plan.P.beds.find(z => z.id === i); return [x.x, x.y]; }, id); if(await p.$('[data-act="map-move"]')) await p.tap('[data-act="map-move"]');
      const g = await p.$('#plotmap [data-key="bed:' + id + '"], #plotmap [data-id="' + id + '"], #plotmap .mi'); await g.scrollIntoViewIfNeeded(); const r = await g.boundingBox(), scale = await p.evaluate(() => { const s = document.querySelector("#plotmap"), q = s.getBoundingClientRect(); return q.width / s.viewBox.baseVal.width; }), from = await at();
      await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(r.x + r.width / 2 + 20, r.y + r.height / 2 + 30, {steps:4}); await p.mouse.move(r.x + r.width / 2 + scale, r.y + r.height / 2 + scale, {steps:6}); await p.mouse.up(); await p.waitForTimeout(300); const to = await at();
      ok(Math.abs(to[0] - from[0] - 1) < 0.25 && Math.abs(to[1] - from[1] - 1) < 0.25, n + "a bed dragged a metre on the map moves a metre " + [from, to].join(" → ")); }
    await end(p);
  });
  /* autumn: earlier where the first frost is early, later where it's mild, and the order of the year kept */
  jobs.push(async () => {
    const p = await open(); const r = await p.evaluate(() => { const W = window.__plan, P = W.P, out = {}; for(const [n, lf, ff] of [["cornwall", "03-25", "11-25"], ["wales", "05-01", "10-25"], ["highlands", "06-01", "10-01"]]){ P.lf = P.year + "-" + lf; P.ff = P.year + "-" + ff; const d = (crop, month, half) => W.datesOf({id:"x", crop, month, half:half || "a", yr:0, dates:{}, done:{}, part:0, span:1, bed:""});
      let muddled = 0; for(const c of CROPS.filter(c => !c.gm)) for(let m = 1, was = ""; m <= 12; m++) for(const h of ["a", "b"]){ const s = d(c.id, m, h).sow; if(s < was) muddled++; was = s; }
      out[n] = {garlic:d("garlic", 10).sow, pick:d("garlic", 10).harvest, lettuce:d("lettuce", 9).sow, kale:d("kale", 4).sow, muddled}; } return out; });
    const {cornwall:c, wales:w, highlands:h} = r; ok(h.garlic < w.garlic && w.garlic < c.garlic && h.lettuce < w.lettuce && w.lettuce < c.lettuce, "autumn sowings: Highlands first, then Wales, then Cornwall (garlic " + [h.garlic, w.garlic, c.garlic] + ")");
    ok(c.kale < w.kale && w.kale < h.kale, "spring sowings the other way round"); ok(c.pick < w.pick && w.pick < h.pick, "garlic planted earlier in the cold is still picked later there (" + [c.pick, w.pick, h.pick] + ")"); ok(!c.muddled && !w.muddled && !h.muddled, "a later month never sows before an earlier one"); await end(p);
  });
  /* a plan saved before: nothing new runs into anything, and what's started stays put */
  for(const region of ["midlands", "highlands"]) jobs.push(async () => {
    const p = await open(); await onboard(p, {beds:4, region, crops:["garlic", "lettuce", "kale", "leeks", "cabbage-spring", "carrots", "beetroot"].filter(Boolean)}); 
    const r = await p.evaluate(k => { const W = window.__plan, P = W.P, bed = P.beds[0]; P.plants.forEach(q => { delete q.asWas; }); delete P.aut; const g = P.plants.find(q => q.crop === "garlic"), rest = P.plants.filter(q => q !== g && q.bed === g.bed);
      localStorage.setItem(k, JSON.stringify(P)); return {n:P.plants.length}; }, KEY); await p.reload(); await p.waitForTimeout(400);
    const q = await p.evaluate(() => { const W = window.__plan, P = W.P; return {aut:P.aut, n:P.plants.length, clash:P.plants.filter(x => W.checks(x).some(y => /Overlaps/.test(y[1]))).length}; }); ok(q.aut === 1 && q.n === r.n && !q.clash, region + ": a plan saved earlier opens with its sowings and no clashes"); await end(p);
  });
  await Promise.all([0, 1, 2, 3].map(async () => { while(jobs.length){ try{ await jobs.shift()(); }catch(e){ ok(false, e.message.split("\n").slice(0, 3).join(" ")); } } }));
  console.log("errors", JSON.stringify(errs)); if(errs.length) process.exitCode = 1; await b.close();
})();
