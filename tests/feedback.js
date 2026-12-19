/* Feedback: a tester sends a problem report and an idea; the owner reads them in the inbox.
   Needs the site on :8766 and the local sync service on :8787 (node tests/sync-server.mjs). */
const {chromium, devices} = require("playwright"); const OUT = __dirname + "/shots"; require("fs").mkdirSync(OUT, {recursive:true});
const ok = (cond, msg) => { if(!cond){ console.log("FAIL", msg); process.exitCode = 1; } else console.log("ok  ", msg); };
const OWNER = "test-owner-key-0123456789";
(async () => {
  const b = await chromium.launch(); const errs = [];
  const KOFI = "https://ko-fi.com/exampleplanner";
  const mk = async (opts, kofi) => { const ctx = await b.newContext(opts); await ctx.route("**/data/sync-config.js", r => r.fulfill({contentType:"text/javascript", body:'window.SYNC_URL = "http://localhost:8787"; window.KOFI_URL = ' + JSON.stringify(kofi === undefined ? KOFI : kofi) + ';'})); const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if(m.type() === "error" && !/403|429/.test(m.text())) errs.push(m.text()); }); return p; };

  // a tester on a phone, straight from the shared guide link
  const t = await mk(devices["iPhone 13"]);
  await t.goto("http://localhost:8766/#guide"); await t.waitForTimeout(400);
  ok(await t.isVisible("text=Tell us what you think"), "the guide invites feedback");
  await t.click('[data-act="feedback"][data-k="bug"]');
  await t.fill("#fb-text", "The plot map was hard to use on my phone"); await t.fill("#fb-contact", "Sam");
  await t.screenshot({path:OUT + "/fb-phone-form.png"});
  await t.click('[data-act="fb-send"]'); await t.waitForTimeout(400);
  ok(await t.isVisible("text=Your report has been sent"), "a problem report is sent");
  ok(!(await t.isVisible("#sheet .kofi-a")), "no Ko-fi nudge after reporting a problem");
  await t.screenshot({path:OUT + "/fb-phone-thanks.png"});
  await t.click('#sheet [data-act="feedback"]'); await t.click('[data-act="fb-kind"][data-k="idea"]');
  await t.fill("#fb-text", "Please add a watering log"); await t.click('[data-act="fb-send"]'); await t.waitForTimeout(400);
  ok(await t.isVisible("text=Your idea has been sent"), "an idea is sent");
  ok(await t.isVisible("#sheet .kofi-a"), "after an idea, a gentle Ko-fi line");
  await t.click('#sheet .foot [data-act="close"]');
  ok(await t.isVisible(".fb-foot"), "every page has a feedback link at the bottom");
  const foot = await t.$eval(".fb-foot .kofi-a", a => [a.href, a.target, a.rel]);
  ok(foot[0] === KOFI + "" && foot[1] === "_blank" && /noopener/.test(foot[2]), "the foot of the page links to Ko-fi in a new tab");
  await t.evaluate(() => document.querySelector(".fb-foot").scrollIntoView()); await t.screenshot({path:OUT + "/fb-phone-kofi-foot.png"});
  await t.goto("about:blank"); await t.goto("http://localhost:8766/#guide"); await t.waitForTimeout(400);
  ok(await t.isVisible(".card .kofi-line .kofi-a"), "the guide's feedback card mentions Ko-fi");
  // an empty message isn't sent; a robot filling the hidden field is quietly ignored
  await t.click('.fb-foot [data-act="feedback"]'); await t.click('[data-act="fb-send"]');
  ok(/Write a few words/.test(await t.textContent("#fb-msg")), "an empty message asks for words first");
  await t.click('#sheet .foot [data-act="close"]');
  const robot = await t.evaluate(() => fetch("http://localhost:8787/feedback", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({kind:"idea", text:"buy cheap pills", website:"spam.example"})}).then(r => r.status));
  ok(robot === 200, "a robot gets a polite reply but nothing is stored");
  // nobody else can read the inbox
  const peek = await t.evaluate(() => fetch("http://localhost:8787/feedback").then(r => r.status));
  ok(peek === 403, "the inbox can't be read without the owner key");
  ok(!(await t.evaluate(() => !!document.querySelector(".inbox-card"))), "testers don't see an inbox");

  // print on demand: a tester presses "Get it printed and posted", picks options and leaves an email
  await t.goto("about:blank"); await t.goto("http://localhost:8766/"); await t.waitForTimeout(400);
  await t.click('[data-act="example"]'); await t.waitForTimeout(400);
  await t.click('.nav [data-view="plan"]'); await t.waitForTimeout(300); await t.click('.hero [data-view="print"]'); await t.waitForTimeout(500);
  await t.click('[data-act="pod"]'); await t.waitForTimeout(300);
  ok(await t.isVisible("#sheet >> text=Thanks for your interest"), "the button says thanks for your interest");
  await t.click('[data-act="pod-what"][data-v="book"]'); await t.click('[data-act="pod-price"] >> nth=1');
  await t.fill("#pod-email", "grower@example.com"); await t.click('[data-act="pod-send"]'); await t.waitForTimeout(200);
  ok(/Tick the box/.test(await t.textContent("#pod-msg")), "an email needs the tick to say they're happy to be emailed");
  await t.check("#pod-ok"); await t.screenshot({path:OUT + "/pod-phone.png"}); await t.click('[data-act="pod-send"]'); await t.waitForTimeout(500);
  ok(await t.isVisible("text=You’re on the list"), "they're told they're on the list");
  await t.click('#sheet .foot [data-act="close"]'); await t.waitForTimeout(200);
  await t.click('[data-act="pod"]'); await t.waitForTimeout(300);
  ok(await t.isVisible("text=already on the list"), "next time it remembers they're on the list");
  await t.click('#sheet .foot [data-act="close"]');

  // the owner opens the private link once, then reads the inbox
  const o = await mk({viewport:{width:1200, height:900}});
  await o.goto("http://localhost:8766/#owner=" + OWNER); await o.waitForTimeout(800);
  if(await o.isVisible("#sheet")) await o.click('#sheet .sheet-h [data-act="close"]');
  ok(!/owner=/.test(await o.evaluate(() => location.href)), "the owner key is wiped from the address bar");
  if(await o.isVisible('.ob-hello')){ await o.click('[data-act="example"]'); await o.waitForTimeout(400); }
  await o.click('.nav [data-view="plan"]'); await o.waitForTimeout(400);
  ok(await o.isVisible(".inbox-card >> text=2 new"), "My plan shows 2 new messages (not the robot's)");
  await o.click('[data-act="inbox"]'); await o.waitForTimeout(500);
  const items = await o.$$eval(".inbox:not(.pod-list) li .ib-text", l => l.map(x => x.textContent));
  ok(items.length === 2 && items.includes("Please add a watering log"), "both messages are in the inbox");
  ok(await o.isVisible(".inbox >> text=From: Sam"), "the tester's name shows");
  ok(await o.isVisible(".inbox >> text=phone or tablet"), "with which page and device it came from");
  ok(await o.isVisible("text=1 press of"), "the inbox counts presses of the print button");
  ok(await o.isVisible(".pod-sum >> text=grower@example.com") && await o.isVisible(".pod-sum >> text=A spiral-bound planner: 1"), "and lists who wants telling, what and for how much");
  ok(await o.isVisible('[data-act="pod-copy"]'), "with a button to copy all the emails");
  await o.screenshot({path:OUT + "/fb-desk-inbox.png"});
  await o.click('[data-act="ib-done"] >> nth=0'); await o.waitForTimeout(400);
  ok(await o.$$eval(".inbox:not(.pod-list) li.done", l => l.length) === 1, "a message can be marked as dealt with");
  await o.click('[data-act="ib-del"] >> nth=1'); await o.click('[data-act="ib-del"] >> nth=1'); await o.waitForTimeout(400);
  ok(await o.$$eval(".inbox:not(.pod-list) li", l => l.length) === 1, "a message can be deleted");
  await o.click('#sheet .sheet-h [data-act="close"]').catch(() => {}); await o.waitForTimeout(300);
  await o.evaluate(() => { const d = document.querySelector('details.set[data-keep="set-kofi"], details[data-keep="set-kofi"]'); if(d){ d.open = true; d.scrollIntoView(); } }); await o.waitForTimeout(200);
  ok(await o.isVisible('a.btn.kofi-a'), "Settings has a Help keep it free row with a Ko-fi button");
  await o.screenshot({path:OUT + "/fb-desk-kofi-settings.png"});
  // anything that isn't a ko-fi.com address is ignored, and with none set nothing shows
  for(const bad of ["javascript:alert(1)", "https://evil.example/ko-fi.com/x", ""]){
    const z = await mk(devices["iPhone 13"], bad); await z.goto("http://localhost:8766/#guide"); await z.waitForTimeout(300);
    ok(!(await z.evaluate(() => !!document.querySelector(".kofi-a"))), "no Ko-fi link for " + JSON.stringify(bad));
  }
  // a wrong owner link doesn't unlock anything
  const x = await mk({viewport:{width:1200, height:900}});
  await x.goto("http://localhost:8766/#owner=not-the-right-key-at-all-123"); await x.waitForTimeout(800);
  ok(!(await x.evaluate(() => !!localStorage.getItem("allotment-simple:plan:owner"))), "a wrong owner link isn't saved");
  console.log("errors", JSON.stringify(errs));
  await b.close();
})();
