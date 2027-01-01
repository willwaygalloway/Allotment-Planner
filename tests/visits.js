/* The visitor count: each device adds one a day, nothing about anyone is sent, and only the owner sees the totals.
   Needs the site on :8766 and the local sync service on :8787 (node tests/sync-server.mjs). */
const {chromium, devices} = require("playwright"); const OUT = __dirname + "/shots"; require("fs").mkdirSync(OUT, {recursive:true});
const ok = (c, m) => { if(!c){ console.log("FAIL", m); process.exitCode = 1; } else console.log("ok  ", m); };
const OWNER = "test-owner-key-0123456789", SITE = "http://localhost:8766/", API = "http://localhost:8787/visits", KEY = "allotment-simple:plan", SEEN = KEY + ":seen";
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36", DESK = {viewport:{width:1200, height:900}, userAgent:UA};
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const KEYS = ["n", "fresh", "week", "month", "phone"];
(async () => {
  const b = await chromium.launch(), errs = [];
  /* saved = what this browser already has in its storage */
  const mk = async (opts, saved, more) => {
    const c = await b.newContext(opts);
    await c.route("**/data/sync-config.js", r => r.fulfill({contentType:"text/javascript", body:'window.SYNC_URL = "http://localhost:8787";'}));
    await c.addInitScript(s => { window.__count = true; if(!sessionStorage.in){ sessionStorage.in = 1; for(const k in s) localStorage.setItem(k, s[k]); } }, saved || {});
    if(more) await c.addInitScript(more);
    const p = await c.newPage(); p.sent = [];
    p.on("request", r => { if(r.url() === API && r.method() === "POST") p.sent.push(r); });
    p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if(m.type() === "error") errs.push(m.text()); });
    return p;
  };
  const get = async () => { const r = await (await fetch(API, {headers:{Origin:"http://localhost:8766", "X-Owner-Key":OWNER}})).json(); return r.days.find(x => x.day === day(0)) || {n:0, fresh:0, week:0, month:0, phone:0}; };
  const added = async f => { const a = await get(), v = await f(), z = await get(); return [KEYS.map(k => z[k] - a[k]).join(), v]; };
  const open = async (p, at) => { await p.goto(SITE + (at || "")); await p.waitForTimeout(700); return p; };
  const again = async p => { await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await p.waitForTimeout(500); };
  const privacy = async p => { await p.evaluate(() => document.querySelector('.fb-foot [data-act="privacy"]').click()); await p.waitForTimeout(900); };
  const seen = p => p.evaluate(k => localStorage.getItem(k), SEEN);

  let [d, ph] = await added(async () => open(await mk(devices["iPhone 13"])));
  ok(d === "1,1,1,1,1", "a new visitor on a phone is counted once, as new (" + d + ")");
  const r = ph.sent[0], body = JSON.parse(r.postData()), h = await r.allHeaders();
  ok(Object.keys(body).sort().join() === "fresh,month,phone,week" && Object.values(body).every(v => typeof v === "boolean"), "only four yes-or-no answers are sent: " + r.postData());
  ok(!h.cookie && !h["x-owner-key"], "with no cookie or code");
  ok((await seen(ph)) === day(0), "the device keeps only the date");
  [d] = await added(async () => { await ph.reload(); await ph.waitForTimeout(600); await again(ph); });
  ok(d === "0,0,0,0,0", "opening it again the same day adds nothing");
  [d] = await added(async () => { await ph.evaluate(k => localStorage.setItem(k, "2020-01-01"), SEEN); await again(ph); });
  ok(d === "1,0,1,1,1", "coming back to a tab left open counts for the new day, and isn't new (" + d + ")");
  [d] = await added(async () => open(await mk(DESK, {[SEEN]:day(-1)})));
  const mon = new Date().getUTCDay() === 1 ? 1 : 0, first = new Date().getUTCDate() === 1 ? 1 : 0;
  ok(d === [1, 0, mon, first, 0].join(), "back the next day on a computer: first this week or month only if it is (" + d + ")");
  const plan = JSON.stringify({app:"allotment-simple", v:3, year:2027, region:"midlands", lf:"2027-04-25", ff:"2027-10-20", sections:[], beds:[], plants:[], wants:[], setupDone:true});
  [d] = await added(async () => open(await mk(DESK, {[KEY]:plan})));
  ok(d === "1,0,1,1,0", "someone who already had a plan isn't called new (" + d + ")");

  /* saying no */
  await privacy(ph);
  ok(await ph.isVisible("#privacy >> text=Counting visits"), "Privacy, at the foot of the page, explains the count");
  ok(await ph.evaluate(() => { const q = document.querySelector("#privacy").getBoundingClientRect(); return q.top < innerHeight && q.bottom > 0; }), "and goes straight to it");
  await ph.screenshot({path:OUT + "/visits-privacy.png"});
  await ph.click('[data-act="count-off"]'); await ph.waitForTimeout(300);
  ok(await ph.isVisible("text=This device isn’t being counted"), "one tap stops it");
  [d] = await added(async () => { await ph.reload(); await ph.waitForTimeout(600); });
  ok(d === "0,0,0,0,0" && (await seen(ph)) === "off", "and it stays stopped");
  await privacy(ph); await ph.click('[data-act="count-on"]'); await ph.waitForTimeout(300);
  ok(await ph.isVisible('[data-act="count-off"]'), "and can be turned back on");
  [d] = await added(async () => open(await mk(DESK, {}, () => Object.defineProperty(Navigator.prototype, "globalPrivacyControl", {get:() => true}))));
  ok(d === "0,0,0,0,0", "a browser set to ask not to be tracked isn't counted");
  [d] = await added(async () => open(await mk({viewport:{width:1200, height:900}, userAgent:"Mozilla/5.0 (compatible; Googlebot/2.1)"})));
  ok(d === "0,0,0,0,0", "robots aren't counted");

  /* only the owner sees it */
  ok((await fetch(API, {headers:{Origin:"http://localhost:8766"}})).status === 403, "the totals can't be read without the owner key");
  ok(!(await ph.$(".visits-card")), "visitors don't see the card");
  const worker = (await import("../sync/worker.js")).default; let touched = false;
  const other = await worker.fetch(new Request("https://x/visits", {method:"POST", headers:{Origin:"https://elsewhere.example"}, body:"{}"}), {ALLOWED_ORIGIN:"https://allotmentplan.com", DB:{prepare(){ touched = true; }}});
  ok(other.status === 403 && !touched, "other websites can't add to the count");
  for(const [name, opts] of [["desk", DESK], ["phone", devices["iPhone 13"]]]){
    let o; [d, o] = await added(async () => open(await mk(opts, {[KEY]:plan}), "#owner=" + OWNER));
    ok(d === "0,0,0,0,0", name + ": the owner's own device isn't counted");
    await o.reload(); await o.waitForTimeout(700); await o.click('.nav [data-view="plan"]'); await o.waitForTimeout(500);
    const now = await get(), nums = await o.$$eval(".vs-nums b", l => l.map(x => +x.textContent.replace(/,/g, "")));
    ok(nums[0] === now.n && nums[2] >= now.month && nums[3] >= now.fresh, name + ": the Visitors card shows today, this week, this month and new: " + nums);
    ok((await o.$$(".vs-plot i")).length === 30, name + ": with the last 30 days drawn");
    await o.click(".vs-all summary"); await o.waitForTimeout(200);
    ok(/By month/.test(await o.textContent(".vs-all")), name + ": and all the numbers underneath");
    ok(await o.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ": nothing runs off the side");
    await o.locator(".visits-card").screenshot({path:OUT + "/visits-" + name + ".png"});
  }
  console.log("errors", JSON.stringify(errs)); if(errs.length) process.exitCode = 1; await b.close();
})();
