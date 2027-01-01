/* Starting at any time of year, in the words people use: dates that start from today, lists read from everyday names, small phones,
   keyboards and screen readers, crops waiting for beds, feet, a shorter Getting started, cold places and fruit.
   Run with the site served on :8766 (python3 -m http.server 8766). */
const {chromium} = require("playwright"); const OUT = __dirname + "/shots"; require("fs").mkdirSync(OUT, {recursive:true});
const URL = process.env.SITE || "http://localhost:8766/";
const ok = (cond, msg) => { if(!cond){ console.log("FAIL", msg); process.exitCode = 1; } else console.log("ok  ", msg); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (o = {}) => {
    const ctx = await b.newContext(o.desk ? {viewport:{width:1200, height:800}} : {viewport:{width:o.w || 390, height:o.h || 664}, isMobile:true, hasTouch:true}); const p = await ctx.newPage();
    p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if(m.type() === "error") errs.push(m.text()); });
    await p.clock.install({time:new Date((o.date || "2027-01-20") + "T10:00:00")}); await p.goto(URL); await p.waitForFunction(() => window.__plan);
    p.P = () => p.evaluate(() => JSON.parse(JSON.stringify(window.__plan.P)));
    p.tap = async (sel, ms) => { await p.click(sel); await p.waitForTimeout(ms || 380); };
    p.act = (a, ms) => p.tap('[data-act="' + a + '"]', ms);
    /* set up your way, with a typed list */
    p.own = async (list, reg, more) => { await p.act("ob-own"); await p.selectOption('[data-own="reg"]', reg || "midlands"); await p.waitForTimeout(150); if(more) await more(); await p.fill('[data-own="crops"]', list); await p.waitForTimeout(150); await p.act("own-make", 500); };
    p.dates = () => p.evaluate(() => window.__plan.P.plants.map(q => Object.assign({crop:q.crop}, window.__plan.datesOf(q))));
    p.nav = v => p.tap('.nav [data-view="' + v + '"]', 420);
    return p;
  };
  const end = p => p.context().close(), LIST = "potatoes\ntomatoes\nlettuce\ncourgettes\ncarrots\nrunner beans\nonion sets\npeas\nkale\ngarlic\nradish\nbeetroot\nstrawberries";
  const jobs = [];
  /* ---- whatever day you start, nothing is already late */
  for(const day of ["2027-01-20", "2027-04-10", "2027-06-25", "2027-07-20", "2027-09-20", "2027-11-15"]) jobs.push(async () => {
    const p = await open({date:day}); await p.own(LIST); const d = await p.dates(), past = d.filter(x => x.sow < day.slice(0, 8) + "01" && Date.parse(day) - Date.parse(x.sow) > 7 * 864e5);
    ok(d.length >= 13 && !past.length, day + ": every crop planned, none of the sowings already gone by " + past.map(x => x.crop + " " + x.sow));
    if(day === "2027-07-20"){
      ok(d.filter(x => ["peas", "runner", "courgettes"].some(k => x.crop.includes(k))).length > 0, "crops too late for this year are still in the plan");
      await p.nav("crops"); const late = d.find(x => x.crop === "courgettes"); await p.tap("#cc-courgettes .cc-title");
      ok(late.sow > "2028" && /Too late to start in 2027, so it’s planned for \w+ 2028/.test(await p.textContent("#cc-courgettes")), "courgettes in July go to next year, and the card says so");
      await p.tap('#cc-courgettes [data-act="grow-now"]'); await p.tap('#sheet [data-act="ex-add"]'); ok(await p.inputValue("#ex-crop") === "courgettes", "already growing some? the crop is filled in ready");
    }
    await end(p);
  });
  jobs.push(async () => { /* next up, and the end page's note */
    const p = await open({date:"2027-07-20"}); await p.own("lettuce\nstrawberries"); await p.nav("todo"); const t = await p.textContent("#main");
    const first = (await p.dates()).map(x => x.sow).sort()[0], days = (Date.parse(first) - Date.parse("2027-07-20")) / 864e5;
    ok(days > 21 || new RegExp("(week of|,) ?" + +first.slice(8) + " ").test(t) || days < 7, "This week names the very next sowing, even when it’s days away"); await end(p);
  });
  jobs.push(async () => { /* the list reader, line by line */
    const p = await open(); const read = l => p.evaluate(x => window.__plan.readList(x).map(r => r.crop || ""), l);
    const want = {"onion sets":"onions-sets", "Onion, Red Baron, 100 sets":"onions-sets", "sprouts":"sprouts", "toms":"tomatoes", "Charlotte potatoes":"potato-second", "King Edward":"potato-main", "PSB":"", "zucchini":"courgettes", "gooseberrys":"gooseberries", "mange tout":"peas", "chillies":"peppers", "mint":"", "asparagus":""};
    const keys = Object.keys(want), got = await read(keys.join("\n")); const bad = keys.filter((k, i) => k !== "PSB" && got[i] !== want[k]);
    ok(got.length === keys.length && !bad.length, "everyday names find the right crop " + bad.map(k => k + " → " + got[keys.indexOf(k)])); ok(got[keys.indexOf("PSB")], "PSB is purple sprouting broccoli");
    const own = await p.evaluate(() => { const l = CROPS.filter(c => !c.gm), r = window.__plan.readList(l.map(c => c.name).join("\n")); return l.filter((c, i) => !r[i] || r[i].crop !== c.id).map(c => c.name).concat(r.length === l.length ? [] : [r.length + " of " + l.length]); });
    ok(!own.length, "every crop’s own name is read as that one crop " + own); const q = await read("Potatoes, second early, Charlotte\nPotatoes - maincrop"); ok(q.join() === "potato-second,potato-main", "and with a variety after it: " + q); await end(p);
  });
  jobs.push(async () => { /* every variety kept, and what was left out is said */
    const p = await open(); await p.own("Tomatoes: Marmande, Gardener's Delight\nlettuce\nmint\nasparagus"); const P = await p.P(), tom = P.wants.find(w => w.crop === "tomatoes");
    ok(tom.vars && tom.vars.map(v => v.name).join() === "Marmande,Gardener's Delight", "two kinds of tomato on one line are both kept"); await p.nav("crops");
    const card = await p.textContent("#main"); ok(/mint/i.test(card) && /asparagus/i.test(card), "Crops lists the lines that were left out");
    await p.act("left-done"); ok(!/asparagus/i.test(await p.textContent("#main")), "and the list can be cleared"); await end(p);
  });
  for(const [w, h] of [[320, 500], [360, 560], [375, 548], [390, 664]]) jobs.push(async () => { /* small phones */
    const p = await open({w, h, date:"2027-05-15"}); const inView = s => p.$eval(s, e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
    ok(await inView('[data-act="ob-start"][data-v="crops"]') && await inView('[data-act="ob-start"][data-v="place"],[data-act="ob-start"]:not([data-v="crops"])') && await inView('[data-act="ob-own"]'), w + "×" + h + ": all three ways in show without scrolling");
    await p.tap('[data-act="ob-start"][data-v="crops"]'); let bad = [];
    for(let i = 0; i < 6; i++){
      const r = await p.evaluate(() => { const q = s => document.querySelector(s).getBoundingClientRect(), x = q(".dk-acts"), f = q(".ob-foot"), c = q("#dk-card"), t = document.querySelector("#dk-txt"); return {over:x.bottom - f.top, foot:f.bottom - innerHeight, card:c.bottom - x.top, cut:t.scrollHeight - t.clientHeight, out:t.getBoundingClientRect().bottom - c.bottom}; });
      if(r.over > 0 || r.foot > 1 || r.card > 0 || r.cut > 1 || r.out > 1) bad.push(JSON.stringify(r)); await p.act(i % 2 ? "ob-no" : "ob-yes", 330);
    }
    ok(!bad.length, w + "×" + h + ": the card, its words and its buttons all fit above the bar " + bad.slice(0, 2)); await p.screenshot({path:OUT + "/a-card-" + w + ".png"}); await end(p);
  });
  jobs.push(async () => { /* keyboards and screen readers */
    const p = await open({desk:1}); const foc = () => p.evaluate(() => { const e = document.activeElement; return e.tagName + " " + (e.dataset.act || e.id || "") + " " + e.textContent.trim().slice(0, 40); });
    await p.focus('[data-act="ob-start"]:not([data-v="crops"])'); await p.keyboard.press("Enter"); await p.waitForTimeout(450); const one = await foc();
    await p.focus(".ob-choice"); await p.keyboard.press("Enter"); await p.waitForTimeout(600); const two = await foc();
    ok(one.startsWith("H1") && two.startsWith("H1") && one !== two, "each new question takes the focus: " + two); await p.goBack(); await p.waitForTimeout(400); ok((await foc()).startsWith("H1"), "and so does going back to one"); await end(p);
    const q = await open({desk:1}); await q.tap('[data-act="ob-start"][data-v="crops"]'); await q.focus('[data-act="ob-yes"]'); await q.keyboard.press("Enter"); await q.waitForTimeout(450);
    const f = await q.evaluate(() => ({on:document.activeElement.dataset.act, say:document.querySelector("#say").textContent, live:document.querySelector("#say").getAttribute("aria-live"), name:document.querySelector("#dk-card").getAttribute("aria-label")}));
    ok(f.on === "ob-yes" && f.live === "polite" && /card 2 of \d+/.test(f.name) && f.say.startsWith(f.name), "after a card, the focus stays on Grow it and the next card is read out: " + f.say.slice(0, 60));
    await q.focus('[data-act="ob-undo"]'); await q.keyboard.press("Enter"); await q.waitForTimeout(400); ok(await q.evaluate(() => document.activeElement !== document.body), "undoing the first card doesn’t lose the focus"); await end(q);
  });
  for(const desk of [0, 1]) jobs.push(async () => { /* my plot, before the crops are in beds */
    const p = await open({desk}), n = desk ? "desk: " : "phone: "; await p.own("lettuce\nkale\npeas"); await p.nav("garden"); let t = await p.textContent("#main");
    ok(/Your 3 crops aren’t in your beds yet/.test(t) && !/Gaps to fill/.test(t) && !/All free/.test(t), n + "My plot offers to put the crops in beds, and doesn’t talk of gaps"); await p.tap('.place-card [data-act="fill"]', 600);
    t = await p.textContent("#main"); ok(!/aren’t in your beds/.test(t) && (await p.P()).plants.every(x => x.bed), n + "one tap puts them in"); await end(p);
  });
  jobs.push(async () => { /* feet */
    const p = await open(); await p.own("lettuce", "midlands", async () => { await p.tap('[data-u="ft"]'); await p.fill('[data-own="len|0"]', "8"); await p.fill('[data-own="wid|0"]', "4"); });
    let P = await p.P(); ok(P.units === "ft" && P.beds.every(x => x.len === 2.4 && x.wid === 1.2), "beds typed as 8 × 4 ft are kept as 2.4 × 1.2 m"); await p.nav("crops"); ok(/sq ft/.test(await p.textContent("#main")) && !/m²/.test(await p.textContent("#main")), "Crops speaks in square feet");
    await p.nav("garden"); await p.act("beds-edit"); ok(await p.inputValue('[data-bf="len"]') === "8", "Edit beds shows feet"); await p.act("beds-done"); await p.nav("plan"); await p.tap('details[data-keep="set-units"] > summary'); await p.tap('[data-u="m"]'); await p.nav("garden"); await p.act("beds-edit"); ok(await p.inputValue('[data-bf="len"]') === "2.4" && !(await p.P()).units, "and Settings switches back to metres"); await end(p);
  });
  jobs.push(async () => { /* Getting started */
    const p = await open(); await p.own("lettuce"); await p.nav("todo"); const ids = await p.$$eval("[data-gs]", l => l.map(x => x.dataset.gs)); ok(ids.length <= 5 && !ids.includes("map") && !ids.includes("trays"), "a short Getting started on a phone: " + ids); await end(p);
    const q = await open({desk:1}); await q.evaluate(() => 0); await q.own("lettuce"); await q.nav("todo"); ok((await q.$$eval("[data-gs]", l => l.map(x => x.dataset.gs))).includes("map"), "a computer still offers the map");
    await q.evaluate(() => { window.__plan.P.beds.forEach(x => { x.pot = 1; }); }); await q.nav("crops"); await q.nav("todo"); const pots = await q.$$eval("[data-gs]", l => l.map(x => x.dataset.gs)); ok(!pots.includes("map") && !pots.includes("beds"), "pots need no map or bed sizes: " + pots); await end(q);
  });
  jobs.push(async () => { /* strawberries, and the order of the cards */
    const p = await open({date:"2027-05-15"}); await p.own("strawberries"); await p.nav("crops"); await p.tap("#cc-strawberries .cc-title"); ok(/First picking June 2028/.test(await p.textContent("#cc-strawberries")), "strawberries say when they’ll first fruit"); await end(p);
    const q = await open({date:"2027-07-20"}); await q.tap('[data-act="ob-start"][data-v="crops"]'); const seen = [];
    for(let i = 0; i < 12 && await q.$("#dk-card"); i++){ seen.push(await q.$eval("#dk-card", c => /now|next few weeks/.test(c.textContent) ? 0 : /Too late for this year/.test(c.textContent) ? 2 : 1)); await q.act("ob-no", 280); }
    ok(seen.length > 8 && seen[0] === 0 && seen.every((x, i) => !i || x >= seen[i - 1]), "cards you can sow now come first, next year’s last: " + seen.join("")); await end(q);
  });
  jobs.push(async () => { /* very cold places */
    const at = async z => { const p = await open(); await p.own("first early potatoes\npeas", z); const d = (await p.dates()).filter(x => x.crop === "potato-early")[0].sow; await end(p); return d; };
    const [cold, mild] = [await at("z3"), await at("midlands")]; ok(cold >= "2027-05-01" && mild < "2027-04-01", "potatoes wait for the thaw in zone 3 (" + cold + "), not in the Midlands (" + mild + ")");
  });
  await Promise.all([0, 1, 2, 3].map(async () => { while(jobs.length){ try{ await jobs.shift()(); }catch(e){ ok(false, e.message.split("\n")[0]); } } }));
  console.log("errors", JSON.stringify(errs)); if(errs.length) process.exitCode = 1;
  await b.close();
})();
