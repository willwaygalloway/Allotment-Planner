/* The opening questions, and how they tailor the planner, for three kinds of grower.
   Run with the site served on :8766 (python3 -m http.server 8766). */
const {chromium, devices} = require("playwright"); const {onboard} = require("./helpers"); const OUT = __dirname + "/shots"; require("fs").mkdirSync(OUT, {recursive:true});
const ok = (cond, msg) => { if(!cond){ console.log("FAIL", msg); process.exitCode = 1; } else console.log("ok  ", msg); };
const PEOPLE = [
  {label:"most", aims:["most", "balance"], exp:"some", time:"some", people:2},
  {label:"family", aims:["easy", "kids"], exp:"new", time:"little", people:4},
  {label:"store", aims:["store", "save"], exp:"lots", time:"lots", people:2}
];
(async () => {
  const b = await chromium.launch(); const errs = [];
  for(const who of PEOPLE){
    for(const [dev, opts] of [["phone", devices["iPhone 13"]], ["desk", {viewport:{width:1200, height:900}}]]){
      if(dev === "desk" && who.label !== "most") continue;
      const ctx = await b.newContext(opts); const page = await ctx.newPage();
      page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if(m.type() === "error") errs.push(m.text()); });
      await page.clock.install({time:new Date("2027-01-20T10:00:00")});
      const shot = async n => { await page.waitForTimeout(250); await page.screenshot({path:OUT + "/g-" + who.label + "-" + dev + "-" + n + ".png"}); };
      const P = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__plan.P)));
      const tag = who.label + "/" + dev + ": ";
      await page.goto("http://localhost:8766/"); await page.waitForTimeout(400);
      // goals are asked after the first visit now: My plan > What you want, then the crop chooser comes ready-ticked
      await onboard(page, {people:who.people, crops:[], place:false});
      await page.click('.nav [data-view="plan"]'); await page.waitForTimeout(400); await page.click('[data-act="goals-edit"]'); await page.waitForTimeout(300);
      for(const a of who.aims) await page.click('[data-act="g-aim"][data-a="' + a + '"]');
      await page.click('[data-act="g-step"][data-s="2"]'); await page.click('[data-act="g-exp"][data-v="' + who.exp + '"]'); await page.click('[data-act="g-time"][data-v="' + who.time + '"]'); await page.click('[data-act="g-people"][data-n="' + who.people + '"]'); await page.click('[data-act="g-done"]'); await page.waitForTimeout(400);
      await page.click('.nav [data-view="crops"]'); await page.waitForTimeout(400); await page.click('[data-act="wants"] >> nth=0'); await page.waitForTimeout(300);
      let p = await P(); ok(p.goals && p.goals.aims.join() === who.aims.join() && p.people === who.people, tag + "answers saved");
      const picked = await page.$$eval(".sug .tile[aria-pressed=true]", t => t.map(x => x.dataset.crop));
      const whys = await page.$$eval(".sug .tile small.muted", t => t.map(x => x.textContent));
      console.log("     suggested:", picked.join(", ")); console.log("     why:", whys.join(" / "));
      await shot("4chooser");
      const info = await page.evaluate(ids => ids.map(id => { const c = window.__plan.CROP[id]; return {id, fam:c.fam, level:c.level, keep:c.keep, uses:c.uses.length, flower:!!c.flower, har:c.huw.har}; }), picked);
      if(who.label === "most"){
        ok(picked.length >= 9 && picked.length <= 11, tag + "about 10 suggestions for half a day a week (" + picked.length + ")");
        ok(new Set(info.map(x => x.fam)).size >= 6, tag + "spread across at least 6 crop families");
        const months = new Set(info.flatMap(x => x.har)); ok(months.has(4) && months.has(5) && months.size === 12, tag + "something to pick every month, hungry gap included");
        ok(!info.some(x => x.flower), tag + "no flowers when they weren't asked for");
      }
      if(who.label === "family"){
        ok(picked.length <= 7, tag + "a short list for little time (" + picked.length + ")");
        ok(info.every(x => x.level !== "skill"), tag + "nothing tricky for a beginner");
        ok(picked.some(id => ["radish", "peas", "fl-sunflower", "potato-early"].includes(id)), tag + "includes something fun for children");
        ok(await page.isVisible("details.hard >> nth=0"), tag + "trickier crops tucked away");
      }
      if(who.label === "store"){
        ok(info.filter(x => x.keep > 0 || x.uses > 0).length >= picked.length * 0.6, tag + "mostly crops that store or freeze");
        ok(whys.some(w => /stores/.test(w)) && whys.some(w => /dear to buy/.test(w)), tag + "each with its reason");
        console.log("     reasons:", whys.join(" / "));
      }
      await page.click('[data-act="wants-done"]'); await page.waitForTimeout(400);
      await page.click('.nav [data-view="crops"]'); await page.waitForTimeout(400);
      p = await P(); ok(p.wants.length === picked.length, tag + "the suggestions become the plan");
      if(who.label === "most"){
        const lettuce = p.wants.find(w => ["lettuce", "rocket", "mustards", "spinach", "chard"].includes(w.crop));
        if(lettuce) ok(lettuce.amt.cut === 1 || ["rocket", "mustards"].includes(lettuce.crop), tag + "salad leaves default to cut-and-come-again");
        ok(await page.isVisible(".harvest-card"), tag + "Harvest through the year on the Crops tab");
        await page.locator(".harvest-card").screenshot({path:OUT + "/g-most-" + dev + "-5harvest.png"});
        const add = await page.$('.harvest-card [data-act="hm-add"]');
        if(add){ const n0 = p.wants.length; await add.click(); await page.waitForTimeout(300); ok((await P()).wants.length === n0 + 1, tag + "a crop to fill an empty month adds with one tap"); }
      }
      if(who.label === "store"){
        const potato = p.wants.find(w => w.crop === "potato-main" || w.crop === "onions-sets" || w.crop === "squash-winter");
        ok(!potato || potato.amt.use >= 1, tag + "storage picked as the way to use it");
      }
      if(who.label === "family"){
        await page.click('.nav [data-view="todo"]'); await page.waitForTimeout(400);
        ok(!(await page.isVisible('.gs-list [data-act="stock-edit"]')), tag + "a shorter Getting started list (no trays)");
      }
      // goals can be changed later from Settings
      if(who.label === "most" && dev === "phone"){
        await page.click('.nav [data-view="plan"]'); await page.waitForTimeout(300);
        ok(await page.isVisible(".plan-sum >> text=What you want"), tag + "goals shown in My plan");
        await page.click('.plan-sum [data-act="goals-edit"]'); await page.click('[data-act="g-aim"][data-a="flowers"]'); await page.click('[data-act="g-step"][data-s="2"]'); await page.click('[data-act="g-done"]'); await page.waitForTimeout(300);
        ok((await P()).goals.aims.includes("flowers"), tag + "goals changed later");
        await page.click('.nav [data-view="crops"]'); await page.waitForTimeout(400); await page.click('[data-act="wants"]'); await page.waitForTimeout(300);
        ok((await page.$$eval(".sug .tile", t => t.filter(x => x.dataset.crop.startsWith("fl-")).length)) >= 2, tag + "flowers now suggested");
        ok((await page.$$eval(".sug .tile[aria-pressed=true]", t => t.filter(x => x.dataset.crop.startsWith("fl-")).length)) === 0, tag + "but not ticked once a plan exists");
      }
      await ctx.close();
    }
  }
  console.log("errors", JSON.stringify(errs));
  await b.close();
})();
