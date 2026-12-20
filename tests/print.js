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
      // printed the way a browser does by default: its own paper size and half-inch margins, ignoring the page's own settings
      for(const [fmt, opts] of [["A4", {format:"A4"}], ["A4, small margins", {format:"A4", margin:{top:"6mm", bottom:"6mm", left:"6mm", right:"6mm"}}]]){
        await p.emulateMedia({media:"print"}); await p.pdf(Object.assign({path:OUT + "/plan-browser.pdf", printBackground:true, margin:{top:"12.7mm", bottom:"12.7mm", left:"12.7mm", right:"12.7mm"}}, opts)); await p.emulateMedia({media:"screen"});
        const k = +/Pages:\s+(\d+)/.exec(execFileSync("pdfinfo", [OUT + "/plan-browser.pdf"]).toString())[1];
        ok(k === 15, "with the browser's own page set-up (" + fmt + ") it's still one sheet a page (" + k + ")");
      }
      await p.emulateMedia({media:"print"});
      const spill = await p.$$eval(".pr-page", l => l.map((pg, i) => { const r = pg.getBoundingClientRect(); return [...pg.querySelectorAll(".pr-foot, .pr-cal, .pr-write, .pr-list li")].some(e => e.getBoundingClientRect().bottom > r.bottom + 1) ? i + 1 : 0; }).filter(Boolean));
      ok(!spill.length, "in print, nothing runs past the bottom of a page " + JSON.stringify(spill));
      ok(await p.$eval(".pr-cover .hero-art", e => !!e), "the cover leads with the opening picture");
      await p.emulateMedia({media:"screen"});
      for(const [what, n] of [["month", 1], ["year", 1]]){
        await p.click('[data-act="pr-what"][data-v="' + what + '"]'); await p.waitForTimeout(300);
        await p.emulateMedia({media:"print"}); await p.pdf({path:OUT + "/plan-" + what + ".pdf", preferCSSPageSize:true, printBackground:true}); await p.emulateMedia({media:"screen"});
        const k = +/Pages:\s+(\d+)/.exec(execFileSync("pdfinfo", [OUT + "/plan-" + what + ".pdf"]).toString())[1];
        ok(k === n, "print just " + (what === "month" ? "this month" : "the year at a glance") + ": " + n + " page (" + k + ")");
      }
      await p.click('[data-act="pr-what"][data-v="plan"]'); await p.waitForTimeout(300);
      await p.click('[data-act="pr-paper"][data-v="letter"]'); await p.waitForTimeout(300);
      await p.emulateMedia({media:"print"}); await p.pdf({path:OUT + "/plan-letter.pdf", preferCSSPageSize:true, printBackground:true}); await p.emulateMedia({media:"screen"});
      const info = execFileSync("pdfinfo", [OUT + "/plan-letter.pdf"]).toString();
      ok(/612 x 792/.test(info) && /Pages:\s+15/.test(info), "US Letter works too");
      await p.emulateMedia({media:"print"}); await p.pdf({path:OUT + "/plan-letter2.pdf", format:"Letter", printBackground:true, margin:{top:"12.7mm", bottom:"12.7mm", left:"12.7mm", right:"12.7mm"}}); await p.emulateMedia({media:"screen"});
      ok(/Pages:\s+15/.test(execFileSync("pdfinfo", [OUT + "/plan-letter2.pdf"]).toString()), "US Letter with the browser's own set-up: still 15 sheets");
      await p.click('[data-act="back"]'); await p.waitForTimeout(300);
      await p.click('.nav [data-view="garden"]'); await p.waitForTimeout(300); await p.click('.hero [data-act="print-go"]'); await p.waitForTimeout(400);
      ok(await p.$$eval(".pr-page", l => l.length) === 1 && await p.isVisible('[data-act="pr-what"][data-v="month"][aria-pressed="true"]'), "My plot's Print button opens the print page on this month");
      await p.click('[data-act="back"]'); await p.waitForTimeout(300);
      ok(await p.evaluate(() => !document.getElementById("pr-page")), "leaving takes the page size away again");
    }
    await ctx.close();
  }
  console.log("errors", JSON.stringify(errs)); await b.close();
})();
