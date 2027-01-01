/* Settings, and the autumn dates: feet or metres, text size, the opening picture, growing a bit extra, counting visits,
   which page opens first, weeks you're away, weeks with more time;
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
    async () => { /* which page opens first, kept on this device */
      const p = await open(); await onboard(p, {beds:4, crops}); const on = () => p.$eval('.nav [aria-current="page"]', e => e.dataset.view); await p.reload(); await p.waitForTimeout(250); ok(await on() === "todo", "the planner opens on This week to start with");
      await setting(p, "open"); await p.screenshot({path:OUT + "/set-open.png"}); ok(await p.$$eval('[data-act="open-on"]', l => l.length) === 4, "any of the four tabs can open first");
      for(const v of ["garden", "crops", "plan"]){ await setting(p, "open"); await p.tap('[data-act="open-on"][data-v="' + v + '"]'); await p.reload(); await p.waitForTimeout(250); ok(await on() === v, "opens on " + v); }
      ok(!("open" in await p.P()) && !/"garden"|"open"/.test(JSON.stringify((await p.P()).tick || {})), "it's kept on the device, not in the plan");
      await p.tap('.nav [data-view="crops"]'); await p.goBack(); await p.waitForTimeout(300); ok(await on() === "plan", "back goes to the page it opened on");
      await p.goto("about:blank"); await p.goto(URL + "#guide"); await p.waitForTimeout(400); ok(/guide/i.test(await p.textContent("#main h1")) || await p.isVisible(".help, .guide, #about"), "a link to the guide still opens the guide");
      await p.evaluate(() => localStorage.setItem("allotment-simple:open", "nonsense")); await p.goto("about:blank"); await p.goto(URL); await p.waitForTimeout(300); ok(await on() === "todo", "anything it doesn't know opens This week");
      await p.evaluate(() => localStorage.setItem("allotment-simple:open", "garden")); await p.context().addInitScript(() => { window.__splash = true; }); await p.reload(); await p.waitForTimeout(250); ok(!!(await p.$("#splash")) && await on() === "garden", "the opening picture still plays, over the chosen page"); await end(p);
      const q = await open(); await q.evaluate(() => localStorage.setItem("allotment-simple:open", "crops")); await q.reload(); await q.waitForTimeout(300); ok(await q.isVisible('[data-act="ob-own"]'), "without a plan yet, the first visit comes first"); await end(q);
    },
    async () => { /* weeks away: no sowing or planting lands in them */
      const p = await open({date:"2027-03-10"}); await onboard(p, {beds:8, crops:crops.concat(["courgettes", "beetroot", "peas", "bean-bush"])});
      const inAway = () => p.evaluate(() => { const A = window.__plan, out = []; A.P.plants.forEach(q => { const d = A.datesOf(q); ["sow", "plant"].forEach(k => { if(d[k] && !(q.done || {})[k] && (A.P.away || []).some(w => { const x = new Date(w + "T12:00"), y = new Date(d[k] + "T12:00"); return y - x >= 0 && y - x < 7 * 864e5 - 36e5; })) out.push(q.crop + " " + k + " " + d[k]); }); }); return out; });
      const clash = () => p.evaluate(() => window.__plan.P.plants.reduce((n, q) => n + window.__plan.checks(q).filter(x => x[0] === "bad").length, 0));
      await setting(p, "away"); ok(/None/.test(await p.textContent('[data-keep="set-away"] .set-v')), "no weeks away to start with"); await p.tap('[data-keep="set-away"] [data-act="away-weeks"]');
      /* the busiest two weeks running in the next few months, with one sowing already done and due to plant out */
      const wk = await p.evaluate(() => { const A = window.__plan, n = {}; document.querySelectorAll('[data-act="fw-toggle"]').forEach((e, i) => { const m = /(\d+) job/.exec((e.querySelector("small") || {}).textContent); n[e.dataset.w] = [i, m ? +m[1] : 0]; }); const ws = Object.keys(n).sort(); let best = null; for(let i = 1; i < 20; i++){ const t = n[ws[i]][1] + n[ws[i + 1]][1]; if(!best || t > best.t) best = {t, a:ws[i], b:ws[i + 1]}; } return best; });
      ok(wk.t >= 2, "the sheet shows how many jobs are in each week (" + wk.t + " in the busiest fortnight, from " + wk.a + ")"); ok(!(await p.isVisible('#sheet [data-act="away-plan"]')), "nothing to move until a week's picked");
      await p.tap('[data-act="fw-toggle"][data-w="' + wk.a + '"]', 100); await p.tap('[data-act="fw-toggle"][data-w="' + wk.b + '"]', 100); await p.screenshot({path:OUT + "/away-sheet.png"});
      ok(await p.isVisible('#sheet [data-act="away-plan"]') && /fall/.test(await p.textContent("#aw-line")), "then it says what falls in them: " + (await p.textContent("#aw-line")).trim());
      const b4 = await inAway(), c0 = await clash(), others = await p.evaluate(() => JSON.stringify(window.__plan.P.plants.map(q => [q.id, window.__plan.datesOf(q).sow, q.bed, q.part])));
      await p.tap('[data-act="away-plan"]', 500); const left = await inAway(), c1 = await clash(); ok(b4.length >= 2 && !left.length, "moving them empties those weeks (" + b4.length + " → " + left.length + ") " + left); ok(c1 <= c0, "without new clashes or frost risks (" + c0 + " → " + c1 + ")");
      const moved = await p.evaluate(was => { const A = window.__plan, w = JSON.parse(was); let n = 0, far = 0, beds = 0; A.P.plants.forEach(q => { const o = w.find(x => x[0] === q.id); if(!o) return; const d = Math.abs(new Date(A.datesOf(q).sow) - new Date(o[1])) / 864e5; if(d) n++; if(d > 35) far++; if(q.bed !== o[2] || q.part !== o[3]) beds++; }); return {n, far, beds}; }, others);
      ok(moved.far === 0 && moved.beds === 0 && moved.n <= b4.length, "only those sowings moved, by five weeks at most, and none changed beds " + JSON.stringify(moved)); ok(/moved/.test(await p.textContent("#toast")), "it says what it did: " + await p.textContent("#toast"));
      await p.click('#toast [data-act="undo"]'); await p.waitForTimeout(300); ok((await inAway()).length === b4.length && (await p.P()).away.length === 2, "Undo puts them back, and keeps the weeks");
      await p.tap('[data-act="away-plan"]', 500); ok(!(await inAway()).length, "Settings offers to move them too"); ok(/2 weeks/.test(await p.textContent('[data-keep="set-away"] .set-v')), "and says how many weeks"); await p.screenshot({path:OUT + "/set-away.png"});
      /* a week is free or away, not both */
      await p.tap('.nav [data-view="todo"]'); await p.tap('[data-act="free-weeks"]'); await p.tap('[data-act="fw-toggle"][data-w="' + wk.a + '"]', 100); let P = await p.P(); ok(P.freeWeeks.includes(wk.a) && !P.away.includes(wk.a), "a week is free or away, not both");
      await p.tap('#sheet .btn[data-act="close"]'); await p.tap('[data-act="away-weeks"]'); await p.tap('[data-act="fw-toggle"][data-w="' + wk.a + '"]', 100); P = await p.P(); ok(!P.freeWeeks.includes(wk.a) && P.away.includes(wk.a), "and the other way round"); await p.tap('#sheet .btn[data-act="close"]');
      ok(/away/.test(await p.textContent(".yearstrip .ys-key")), "the year on This week shows weeks away"); { const hid = await p.evaluate(() => { const ms = {}; document.querySelectorAll(".ys-m").forEach(m => { const bar = m.querySelector(":scope > i").getBoundingClientRect(), marks = Array.from(m.querySelectorAll("em i")).map(x => x.getBoundingClientRect().bottom); if(marks.length && Math.max(...marks) > bar.top + .5) ms[m.title] = 1; }); return Object.keys(ms); }); ok(!hid.length, "and a busy month's bar never covers the marks " + hid); } await p.tap('.yearstrip .ys-m >> nth=5'); await p.goBack(); await p.waitForTimeout(300); await end(p);
    },
    async () => { /* weeks with more time: a batch of sowing gathered into them, from Settings */
      const p = await open({date:"2027-03-10"}); await onboard(p, {beds:8, crops:crops.concat(["courgettes", "beetroot", "peas", "bean-bush"])}); const S = '[data-keep="set-more"]';
      const look = () => p.evaluate(() => { const A = window.__plan, P = A.P; return {inn:P.plants.filter(q => (P.freeWeeks || []).includes(A.datesOf(q).sow)).length, bad:P.plants.reduce((n, q) => n + A.checks(q).length, 0), sow:JSON.stringify(P.plants.map(q => [q.id, A.datesOf(q).sow]))}; });
      await setting(p, "more"); ok(/Weeks you have more time/.test(await p.textContent(S)) && /None/.test(await p.textContent(S + " .set-v")), "Settings has Weeks you have more time"); await p.tap(S + ' [data-act="free-weeks"]'); ok(/Weeks you have more time/.test(await p.textContent("#sheet")) && !(await p.isVisible('#sheet [data-act="free-plan"]')), "nothing to move until a week's picked");
      await p.tap('[data-act="fw-toggle"][data-w="2027-04-12"]', 100); await p.tap('[data-act="fw-toggle"][data-w="2027-05-17"]', 100); const t = await p.textContent("#aw-line"), n = +(/\d+/.exec(t) || [0])[0], a = await look(); await p.screenshot({path:OUT + "/more-sheet.png"}); ok(n >= 2 && /can move into those weeks/.test(t), "it says how many sowings could move: " + t);
      await p.tap('#sheet [data-act="free-plan"]', 500); const b = await look(); ok(b.inn === a.inn + n && b.bad <= a.bad, "and moves just those (" + a.inn + " → " + b.inn + " sowings in them), with no new warnings (" + a.bad + " → " + b.bad + ")"); ok(/2 weeks/.test(await p.textContent(S + " .set-v")) && !(await p.isVisible(S + ' [data-act="free-plan"]')), "then there's nothing left to move"); await p.screenshot({path:OUT + "/set-more.png"});
      await p.click('#toast [data-act="undo"]'); await p.waitForTimeout(300); ok((await look()).sow === a.sow && (await p.P()).freeWeeks.length === 2, "Undo puts them back, and keeps the weeks"); await p.tap(S + ' [data-act="free-plan"]', 500); ok((await look()).sow === b.sow, "Settings can move them too");
      await p.tap('.nav [data-view="todo"]'); ok(/more time/.test(await p.textContent(".yearstrip .ys-key")) && /More time \(2\)/.test(await p.textContent(".yearstrip")), "the year on This week shows them"); await end(p);
    },
    async () => { /* weeks away as they come round: what's started, before you go, while you're away, the weekly reminder */
      const p = await open({date:"2027-06-30"}); await onboard(p, {beds:8, crops:crops.concat(["courgettes", "beetroot"])}); const wk = d => p.evaluate(n => { const x = new Date(); x.setDate(x.getDate() - (x.getDay() + 6) % 7 + n * 7); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); }, d);
      const [w0, w1, w2, w3] = [await wk(0), await wk(1), await wk(2), await wk(3)];
      /* kale sown five weeks ago, due to go out in the first week away; courgettes cropping */
      const id = await p.evaluate(([w0, w1, w2]) => { const A = window.__plan, P = A.P, back = (w, n) => { const x = new Date(w + "T12:00"); x.setDate(x.getDate() - n * 7); return x.toISOString().slice(0, 10); }; P.plants = P.plants.filter(q => !["kale", "courgettes"].includes(q.crop)); const mk = (crop, o) => Object.assign({id:"t-" + crop, crop, month:5, half:"b", yr:0, bed:"", part:0, span:1, area:1, variety:"", dates:{}, done:{}}, o);
        P.plants.push(mk("kale", {done:{sow:back(w1, 5)}, dates:{plant:w1}}), mk("courgettes", {done:{sow:back(w0, 11), plant:back(w0, 7)}, dates:{harvest:back(w0, 1)}})); P.away = [w1, w2]; localStorage.setItem("allotment-simple:plan", JSON.stringify(P)); return "t-kale"; }, [w0, w1, w2]);
      await p.reload(); await p.waitForTimeout(300); const card = async () => (await p.$(".away-card")) ? (await p.textContent(".away-card")).replace(/\s+/g, " ") : ""; let t = await card(); await p.$eval(".away-card", e => e.scrollIntoView({block:"center"})); await p.screenshot({path:OUT + "/away-before.png"});
      ok(/You’re away 5 Jul to 18 Jul/.test(t) && /kale/i.test(t), "the week before, This week says what falls while you're away: " + t.slice(0, 160)); ok(/courgette/i.test(t) && /water/i.test(t), "and what to do before you go");
      const list = await p.evaluate(([a, b]) => [window.__plan.weekList(a).join(" | "), window.__plan.weekList(b).join(" | ")], [w0, w1]); ok(/away next week/.test(list[0]) && /^You’re away this week/.test(list[1]), "the weekly reminder knows: " + list[1].slice(0, 90));
      await p.tap('.away-card [data-act="away-plan"]', 500); const d = await p.evaluate(i => { const A = window.__plan, q = A.P.plants.find(x => x.id === i); return [A.datesOf(q), q.done]; }, id); ok(d[0].plant >= w3 && d[0].sow === d[1].sow, "seedlings already sown wait in their modules until you're back (" + d[0].plant + ")");
      await p.clock.setFixedTime(new Date(w1 + "T10:00:00")); await p.reload(); await p.waitForTimeout(300); t = await card(); await p.screenshot({path:OUT + "/away-during.png"}); ok(/You’re away this week/.test(t) && /Still cropping: courgettes/.test(t) && !/day before/.test(t), "while you're away it says so, and what's still cropping");
      await p.clock.setFixedTime(new Date(w3 + "T10:00:00")); await p.reload(); await p.waitForTimeout(300); ok(!(await card()) && /None/.test(await (async () => { await setting(p, "away"); return p.textContent('[data-keep="set-away"] .set-v'); })()), "and once you're back it's gone");
      await p.tap('.nav [data-view="todo"]'); const b = await p.$('[data-act="job-later"]'); if(b){ const [i, k] = [await b.getAttribute("data-id"), await b.getAttribute("data-key")]; const at = () => p.evaluate(([i, k]) => window.__plan.datesOf(window.__plan.P.plants.find(x => x.id === i))[k], [i, k]); await p.evaluate(w => { const x = new Date(w + "T12:00"); window.__plan.P.away = [1, 2].map(n => { const y = new Date(x); y.setDate(y.getDate() + n * 7); return y.toISOString().slice(0, 10); }); }, w3); const was = await at(); await b.click(); await p.waitForTimeout(300); const away = (await p.P()).away; ok(!away.includes(await at()) && await at() > was, "Next week skips weeks you're away (" + was + " → " + await at() + ")"); } else ok(false, "a job with a Next week button to try");
      await end(p);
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
