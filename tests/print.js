/* The printed plan: an overview, the year at a glance, 12 months and a notes page, as a real PDF.
   Needs the site on :8766. Writes tests/shots/plan.pdf and a phone preview screenshot. */
const {chromium, devices} = require("playwright"); const {onboard} = require("./helpers.js");
const {execFileSync} = require("child_process"); const OUT = __dirname + "/shots"; require("fs").mkdirSync(OUT, {recursive:true});
const ok = (cond, msg) => { if(!cond){ console.log("FAIL", msg); process.exitCode = 1; } else console.log("ok  ", msg); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for(const [name, opts] of [["desk", {viewport:{width:1280, height:900}}], ["phone", devices["Pixel 7"]]]){
    const ctx = await b.newContext(opts); await ctx.addInitScript(() => { Date.now = (n => () => n)(new Date("2027-02-10T10:00:00").getTime()); });
    const p = await ctx.newPage(); p.on("pageerror", e => errs.push(name + ": " + e.message));
    await p.clock.install({time:new Date("2027-02-10T10:00:00")});
    await p.goto("http://localhost:8766/"); await p.waitForTimeout(300);
    await onboard(p, {aims:["most", "balance"], beds:6});
    await p.click('.nav [data-view="plan"]'); await p.waitForTimeout(300);
    await p.click('.hero [data-view="print"]'); await p.waitForTimeout(600);
    const pages = await p.$$eval(".pr-page", l => l.length);
    ok(pages === 15, name + ": 15 pages (" + pages + ")");
    ok(await p.$$eval(".pr-month", l => l.every(x => x.querySelector(".pr-fig svg, .pr-beds") && x.querySelector(".pr-cal") && x.querySelector(".pr-blank") && x.querySelector(".pr-lines"))), name + ": every month has a picture, a calendar, tick lines and notes");
    const busy = await p.$$eval(".pr-month", l => l.map(x => x.querySelectorAll(".pr-list li:not(.pr-blank li)").length));
    ok(busy.filter(n => n > 3).length >= 6, name + ": jobs on most months " + JSON.stringify(busy));
    const sowDays = await p.$$eval(".pr-cal-g span.s, .pr-cal-g span.p", l => l.length);
    ok(sowDays > 5, name + ": sowing and planting days marked on the calendars (" + sowDays + ")");
    const over = await p.$$eval(".pr-page", l => l.map((pg, i) => [...pg.querySelectorAll(".pr-foot, .pr-cal")].some(e => e.getBoundingClientRect().bottom > pg.getBoundingClientRect().bottom + 1) ? i + 1 : 0).filter(Boolean));
    ok(!over.length, name + ": nothing runs off the bottom of a page " + JSON.stringify(over));
    if(name === "phone"){ await p.screenshot({path:OUT + "/print-phone.png"}); await p.evaluate(() => document.querySelectorAll(".pr-page")[3].scrollIntoView()); await p.screenshot({path:OUT + "/print-phone-month.png"}); }
    if(name === "desk"){
      await p.emulateMedia({media:"print"}); await p.pdf({path:OUT + "/plan.pdf", preferCSSPageSize:true, printBackground:true}); await p.emulateMedia({media:"screen"});
      const n = +/Pages:\s+(\d+)/.exec(execFileSync("pdfinfo", [OUT + "/plan.pdf"]).toString())[1];
      ok(n === 15, "the PDF has 15 pages (" + n + ")");
      await p.click('[data-act="pr-paper"][data-v="letter"]'); await p.waitForTimeout(300);
      await p.emulateMedia({media:"print"}); await p.pdf({path:OUT + "/plan-letter.pdf", preferCSSPageSize:true, printBackground:true}); await p.emulateMedia({media:"screen"});
      const info = execFileSync("pdfinfo", [OUT + "/plan-letter.pdf"]).toString();
      ok(/612 x 792/.test(info) && /Pages:\s+15/.test(info), "US Letter works too");
      await p.click('[data-act="back"]'); await p.waitForTimeout(300);
      ok(await p.evaluate(() => !document.getElementById("pr-page")), "leaving takes the page size away again");
    }
    await ctx.close();
  }
  console.log("errors", JSON.stringify(errs)); await b.close();
})();
