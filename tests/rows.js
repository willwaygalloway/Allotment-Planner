/* Rows, spacing and yield; how much to grow; readiness and covers; fruit; and older plans (parts A–H) moving to rows.
   Run with the site served on :8766 (python3 -m http.server 8766). */
const {chromium, devices} = require("playwright"); const {onboard, openCrop} = require("./helpers.js");
const OUT = __dirname + "/shots"; require("fs").mkdirSync(OUT, {recursive:true});
const ok = (cond, msg) => { if(!cond){ console.log("FAIL", msg); process.exitCode = 1; } else console.log("ok  ", msg); };
(async () => {
  const b = await chromium.launch(); const errs = [];

  /* an older plan, with beds split into parts and the old in-between readiness steps */
  { const ctx = await b.newContext({viewport:{width:1200, height:900}});
    const old = {app:"allotment-simple", v:2, name:"Old plot", region:"midlands", lf:"2027-05-05", ff:"2027-10-20", year:2027, people:2, setupDone:true, sections:[{id:"s1", name:"Section 1"}],
      beds:[{id:"b1", section:"s1", name:"1A", len:1.8, wid:1.2, parts:2, prep:1}, {id:"b2", section:"s1", name:"1B", len:2.4, wid:1.2, parts:4, prep:2}, {id:"b3", section:"s1", name:"1C", len:1.8, wid:1.2, parts:1, prep:4}],
      plants:[{id:"p1", crop:"carrots", month:4, half:"a", yr:0, bed:"b1", part:0, span:1, variety:"", dates:{}, done:{}, pin:true}, {id:"p2", crop:"beetroot", month:4, half:"a", yr:0, bed:"b1", part:1, span:1, variety:"", dates:{}, done:{}, pin:true}, {id:"p3", crop:"lettuce", month:4, half:"a", yr:0, bed:"b2", part:1, span:2, variety:"", dates:{}, done:{}, pin:true}],
      stock:{cd60:2, hr20:2, pot7:12}, routine:{off:{}, done:{}}, wants:[], updated:"2026-12-01T00:00:00Z"};
    await ctx.addInitScript(o => { if(!localStorage.getItem("allotment-simple:plan")) localStorage.setItem("allotment-simple:plan", JSON.stringify(o)); }, old);
    const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message));
    await p.goto("http://localhost:8766/"); await p.waitForTimeout(500);
    const r = await p.evaluate(() => { const P = window.__plan.P; return {v:P.v, beds:P.beds.map(x => [x.parts, x.prep]), plants:P.plants.map(q => [q.part, q.span])}; });
    ok(r.v === 3 && JSON.stringify(r.beds) === JSON.stringify([[18, 3], [24, 3], [18, 5]]), "an older plan's beds become 10 cm strips, and its readiness steps fold into the four stages " + JSON.stringify(r.beds));
    ok(JSON.stringify(r.plants) === JSON.stringify([[0, 9], [9, 9], [6, 12]]), "each crop keeps the same place and share of its bed " + JSON.stringify(r.plants));
    await ctx.close(); }

  for(const [label, opts] of [["phone", devices["Pixel 7"]], ["desk", {viewport:{width:1200, height:900}}]]){
    const ctx = await b.newContext(opts); const p = await ctx.newPage(); p.on("pageerror", e => errs.push(label + ": " + e.message));
    await p.clock.install({time:new Date("2027-02-10T10:00:00")});
    await p.goto("http://localhost:8766/"); await p.waitForTimeout(300);
    await onboard(p, {aims:["store"], beds:6, crops:["carrots", "potato-main", "kale", "courgettes", "lettuce", "tomatoes"]});
    /* rows from the spacing sheet */
    const rows = await p.evaluate(() => { const A = window.__plan, P = A.P; return P.plants.filter(q => q.bed).map(q => { const b = P.beds.find(x => x.id === q.bed), c = A.CROP[q.crop]; return [q.crop, q.span, c.row, c.sp, c.ppm]; }); });
    const kale = rows.find(x => x[0] === "kale"), carrots = rows.find(x => x[0] === "carrots");
    ok(kale && kale[2] === 55 && kale[3] === 35 && kale[4] === 5, "kale from the spacing sheet: 35 cm apart, 5 a m², rows 55 cm apart");
    ok(carrots && carrots[2] === 20 && carrots[1] % 2 === 0, "carrots: rows 20 cm apart, so each sowing takes whole 20 cm rows (" + carrots[1] * 10 + " cm)");
    const clash = await p.evaluate(() => window.__plan.P.plants.filter(q => q.bed).some(q => window.__plan.checks(q).some(x => /Overlaps/.test(x[1]))));
    ok(!clash, "the planner fits every crop into rows without overlaps");
    /* how much to grow */
    await p.click('.nav [data-view="crops"]'); await p.waitForTimeout(300); await openCrop(p, "potato-main");
    const hm = await p.textContent("#cc-potato-main .howm");
    ok(/portions? a week of potatoes, maincrop for \d+ weeks/.test(hm) && /kg/.test(hm) && /m²/.test(hm) && /rows?/.test(hm) && /plants/.test(hm), "the crop card spells it out: portions a week for so many weeks → kg → m² → rows → plants");
    ok(/Keep it:\s*Sack in garage/.test(hm), "with storage in a few words: Sack in garage");
    await p.screenshot({path:OUT + "/rows-" + label + "-crop.png"});
    /* bed by bed (on a phone, Walk the plot) shows rows */
    const ph = label === "phone"; let here = ".bed ";
    await p.click('.nav [data-view="garden"]'); await p.waitForTimeout(300); if(ph){ for(let i = 0; i < 5; i++){ await p.click('[data-act="ps-step"][data-d="1"]'); await p.waitForTimeout(80); } const id = await p.$$eval(".tile-card", t => t.find(x => x.querySelector(".tc-run:not(.free)")).dataset.bed); await p.click('.tile-card[data-bed="' + id + '"] button'); await p.waitForTimeout(500); here = '.wk-bed[data-bed="' + id + '"] '; } else { await p.click('[data-act="gview"][data-v="list"]'); await p.click('[data-act="month"] >> nth=9'); } await p.waitForTimeout(300);
    ok(await p.$$eval(ph ? ".wk-run small" : ".bed .part .letter", l => l.some(x => /\d+ rows?|whole bed/.test(x.textContent))), "beds show crops as rows, not parts");
    await p.screenshot({path:OUT + "/rows-" + label + "-beds.png"});
    /* crop sheet: choose a bed and a number of rows */
    await p.click(ph ? here + '.wk-run[data-act="edit"] >> nth=0' : '.bed .part[data-act="edit"] >> nth=0'); await p.waitForTimeout(300);
    ok(await p.isVisible("#c-rows") && !(await p.$$eval("#c-where option", l => l.some(o => /part [A-H]/.test(o.textContent)))), "a crop's sheet asks which bed and how many rows");
    await p.click('#sheet .sheet-h [data-act="close"]'); await p.waitForTimeout(200);
    /* readiness: four stages and covers */
    await p.click(here + '.prep-chip >> nth=0'); await p.waitForTimeout(300);
    ok(await p.$$eval(".prep-steps li", l => l.length) === 4, "readiness has four stages");
    await p.evaluate(() => { window.__sheetNode = document.querySelector("#sheet .sheet"); });
    await p.click('[data-act="prep-set"][data-i="3"]'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => document.querySelector("#sheet .sheet") === window.__sheetNode && /Getting it ready/.test(document.querySelector(".prep-steps li.cur").textContent)), "picking a stage updates the pop-up where it is, without it popping up again");
    await p.click('[data-act="prep-set"][data-i="5"]'); await p.waitForTimeout(300);
    const tomBed = await p.evaluate(() => { const q = window.__plan.P.plants.find(x => x.crop === "tomatoes" && x.bed); return q && q.bed; });
    await p.click('#sheet .sheet-h [data-act="close"]'); await p.waitForTimeout(200);
    if(tomBed){
      const before = await p.evaluate(id => window.__plan.datesOf(window.__plan.P.plants.find(x => x.crop === "tomatoes" && x.bed === id)).plant, tomBed);
      await p.evaluate(id => { document.querySelector('.prep-chip[data-bed="' + id + '"]').click(); }, tomBed); await p.waitForTimeout(300);
      await p.click('[data-act="bed-flag"][data-k="fleece"]'); await p.waitForTimeout(300);
      const after = await p.evaluate(id => window.__plan.datesOf(window.__plan.P.plants.find(x => x.crop === "tomatoes" && x.bed === id)).plant, tomBed);
      ok(after < before, "fleecing a bed lets tomatoes go out sooner (" + before + " → " + after + ")");
      await p.screenshot({path:OUT + "/rows-" + label + "-prep.png"});
      await p.click('#sheet .sheet-h [data-act="close"]'); await p.waitForTimeout(200);
    }
    const net = await p.evaluate(() => { const q = window.__plan.P.plants.find(x => x.crop === "kale" && x.bed); return q ? window.__plan.checks(q).map(x => x[1]).join(" ") : ""; });
    ok(/Net .* against pigeons/.test(net), "kale in a bed that isn't netted is reminded to net it");
    /* fruit */
    await p.click('.nav [data-view="crops"]'); await p.waitForTimeout(200); await p.click('[data-act="wants"] >> nth=0'); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelectorAll("#sheet details").forEach(d => { d.open = true; }));
    await p.click('#sheet .tile[data-crop="strawberries"]'); await p.click('[data-act="wants-done"]'); await p.waitForTimeout(500);
    const fr = await p.evaluate(() => { const A = window.__plan, q = A.P.plants.find(x => x.crop === "strawberries"); const d = A.datesOf(q); return {bed:!!q.bed, harvest:d.harvest, clear:d.clear, june:A.harvestDue("2028-06-12").some(x => /strawberries/.test(x.text)), nov:A.harvestDue("2028-11-06").some(x => /strawberries/.test(x.text))}; });
    ok(fr.bed && /-0[67]-/.test(fr.harvest) && fr.clear > "2035", "strawberries: planted once, first picking in June or July, and they stay (" + fr.harvest + ")");
    ok(fr.june && !fr.nov, "picking reminders only in their season, every year");
    await ctx.close();
  }
  console.log("errors", JSON.stringify(errs));
  await b.close();
})();
