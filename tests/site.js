/* The planner's own web address: site/worker.js in front of a stand-in for GitHub Pages, and move.js
   bringing plans across from the old address. Self-contained: starts its own servers on :8768 (the new
   address, through the Worker) and :8769 (the stand-in for GitHub Pages, with the site under
   /Allotment-Planner/). Optional: node tests/sync-server.mjs on :8787 for the sync step. */
const {chromium, devices} = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path"), {pathToFileURL} = require("url");
const {onboard, openCrop, setting} = require("./helpers.js");
const ROOT = path.join(__dirname, ".."), OUT = __dirname + "/shots"; fs.mkdirSync(OUT, {recursive:true});
const ok = (cond, msg) => { if(!cond){ console.log("FAIL", msg); process.exitCode = 1; } else console.log("ok  ", msg); };
const OLD = "http://localhost:8769", NEW = "http://localhost:8768", BASE = OLD + "/Allotment-Planner";
const ENV = {HOST:"allotmentplan.com", UPSTREAM:BASE, CONNECT:"http://localhost:8787"};
const TYPES = {".html":"text/html; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".css":"text/css", ".svg":"image/svg+xml", ".woff2":"font/woff2", ".json":"application/json", ".md":"text/markdown"};

/* a stand-in for GitHub Pages: the repo under /Allotment-Planner/, absolute redirects, its own 404 page */
const upstream = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, OLD).pathname);
  if(!(p + "/").startsWith("/Allotment-Planner/")){ res.writeHead(404); return res.end("404"); }
  let f = path.join(ROOT, p.slice("/Allotment-Planner".length));
  if(!f.startsWith(ROOT)){ res.writeHead(404); return res.end("404"); }
  if(fs.existsSync(f) && fs.statSync(f).isDirectory()){ if(!p.endsWith("/")){ res.writeHead(301, {Location:OLD + p + "/"}); return res.end(); } f = path.join(f, "index.html"); }
  if(!fs.existsSync(f)){ res.writeHead(404, {"Content-Type":"text/html"}); return res.end("<h1>GitHub 404</h1>"); }
  res.writeHead(200, {"Content-Type":TYPES[path.extname(f)] || "application/octet-stream", "X-GitHub-Request-Id":"TEST", "Access-Control-Allow-Origin":"*", "Cache-Control":"max-age=600"});
  if(req.method === "HEAD") return res.end(); fs.createReadStream(f).pipe(res);
});

(async () => {
  const worker = (await import(pathToFileURL(path.join(ROOT, "site/worker.js")).href)).default;
  const W = (u, init) => worker.fetch(new Request(u, init), ENV);
  /* the new address, served by the Worker (the browser talks plain http to this test copy) */
  const edge = http.createServer(async (req, res) => {
    const r = await W("https://allotmentplan.com" + req.url, {method:req.method, headers:{accept:req.headers.accept || "*/*"}});
    const h = {}; r.headers.forEach((v, k) => { h[k] = v; });
    if(h.location) h.location = h.location.replace("https://allotmentplan.com", NEW);
    res.writeHead(r.status, h); res.end(Buffer.from(await r.arrayBuffer()));
  });
  await new Promise(r => upstream.listen(8769, r)); await new Promise(r => edge.listen(8768, r));
  const syncUp = await fetch("http://localhost:8787/").then(() => true, () => false);

  /* ---- the Worker on its own ---- */
  let r = await W("http://allotmentplan.com/crops?x=1");
  ok(r.status === 301 && r.headers.get("location") === "https://allotmentplan.com/crops?x=1", "plain http goes to https");
  r = await W("https://www.allotmentplan.com/");
  ok(r.status === 301 && r.headers.get("location") === "https://allotmentplan.com/", "www. goes to the bare address");
  r = await W("https://allotmentplan.com/", {method:"POST", body:"x"});
  ok(r.status === 405, "only reading is allowed");
  for(const p of ["/tests/flow.js", "/CLAUDE.md", "/sync/worker.js", "/scripts/deploy_trial.sh", "/site/wrangler.jsonc", "/.github/workflows/update-realseeds.yml"]){ r = await W("https://allotmentplan.com" + p); ok(r.status === 404, "working file hidden: " + p); }
  r = await W("https://allotmentplan.com/full");
  ok(r.status === 301 && r.headers.get("location") === "/full/", "GitHub's redirects point back at the new address");
  r = await W("https://allotmentplan.com/no-such-page.html");
  ok(r.status === 404 && /Go to the Allotment Planner/.test(await r.text()), "a friendly page for missing pages");
  r = await W("https://allotmentplan.com/");
  const csp = r.headers.get("content-security-policy") || "";
  ok(r.status === 200 && /Allotment Plan/.test(await r.text()), "the planner itself comes through");
  ok(/default-src 'self'/.test(csp) && /script-src 'self';/.test(csp) && /frame-ancestors 'none'/.test(csp) && csp.includes("connect-src 'self' http://localhost:8787"), "a strict content security policy");
  ok(/max-age=31536000/.test(r.headers.get("strict-transport-security") || "") && r.headers.get("x-content-type-options") === "nosniff" && r.headers.get("x-frame-options") === "DENY", "HTTPS-only, no sniffing, no framing");
  ok(!r.headers.get("x-github-request-id") && !r.headers.get("access-control-allow-origin"), "GitHub's own headers are dropped");
  ok(/script-src 'self' 'unsafe-inline'/.test((await W("https://allotmentplan.com/full/")).headers.get("content-security-policy")), "the older planner in full/ can run its inline script");

  /* ---- the whole planner through the Worker, watching for anything the security policy blocks ---- */
  const b = await chromium.launch(); const errs = [];
  const config = (extra) => 'window.SYNC_URL = "http://localhost:8787"; window.KOFI_URL = "https://ko-fi.com/exampleplanner";' + (extra || "");
  const mk = async (opts, extra) => {
    const ctx = await b.newContext(opts);
    await ctx.route("**/data/sync-config.js", q => q.fulfill({contentType:"text/javascript", body:ctx.__config || config(extra)}));
    const p = await ctx.newPage(); p.__ctx = ctx;
    p.on("pageerror", e => errs.push(e.message));
    p.on("console", m => { if(/Content Security Policy|Refused to/i.test(m.text())) errs.push("CSP: " + m.text().slice(0, 200)); });
    return p;
  };
  for(const [name, opts] of [["desk", {viewport:{width:1280, height:900}, acceptDownloads:true}], ["phone", devices["Pixel 7"]]]){
    const p = await mk(opts);
    const res = await p.goto(NEW + "/"); await p.waitForTimeout(400);
    ok(!!res.headers()["content-security-policy"], name + ": the page arrives with its security policy");
    await onboard(p, {aims:["most"]});
    for(const v of ["garden", "crops", "plan", "todo"]){ await p.click('.nav [data-view="' + v + '"]'); await p.waitForTimeout(250); }
    await p.click('.nav [data-view="garden"]'); await p.waitForTimeout(250);
    await p.click(name === "phone" ? ".tile-card button" : '[data-act="gview"][data-v="list"]'); await p.waitForTimeout(250);
    await p.click('.nav [data-view="crops"]'); await p.waitForTimeout(250);
    const first = await p.$eval(".crop-card", c => c.id.slice(3)); await openCrop(p, first);
    await p.click('.nav [data-view="plan"]'); await p.waitForTimeout(250);
    await setting(p, "look"); await p.click('[data-act="look"][data-look="seed"]'); await p.waitForTimeout(300);
    await p.reload(); await p.waitForTimeout(400);
    ok(await p.evaluate(() => document.documentElement.dataset.look) === "seed", name + ": the chosen look still applies before the page is drawn (look.js)");
    await setting(p, "look"); await p.click('[data-act="look"][data-look="soil"]'); await p.waitForTimeout(200); await p.click('[data-act="look"][data-look="bench"]'); await p.waitForTimeout(200);
    if(syncUp){ await setting(p, "sync"); await p.click('[data-act="sync-start"]'); await p.waitForTimeout(900); ok(await p.isVisible("text=/sync code|Scan|scan/i"), name + ": sync starts and shows its pairing code"); if(await p.isVisible("#sheet")) await p.click('#sheet .sheet-h [data-act="close"]'); await p.waitForTimeout(200); }
    if(name === "desk"){ await setting(p, "ics"); const [dl] = await Promise.all([p.waitForEvent("download", {timeout:4000}).catch(() => null), p.click('[data-act="ics"]')]); ok(!!dl, name + ": the calendar file still downloads"); }
    await p.click('.fb-foot [data-act="feedback"]'); await p.fill("#fb-text", "Testing through the new address"); await p.click('[data-act="fb-send"]'); await p.waitForTimeout(500);
    if(syncUp) ok(await p.isVisible("text=has been sent") || /a lot of messages in an hour/.test(await p.textContent("#fb-msg").catch(() => "")), name + ": feedback still reaches the service (sent, or the hourly limit from earlier runs)");
    await p.click('#sheet .foot [data-act="close"]').catch(() => {});
    await p.click('.nav [data-view="plan"]'); await p.waitForTimeout(250); await p.click('.hero [data-view="print"]'); await p.waitForTimeout(500);
    ok(await p.$$eval(".pr-page", l => l.length) === 15, name + ": the printed plan builds under the security policy");
    await p.click("#help"); await p.waitForTimeout(300);
    await p.screenshot({path:OUT + "/site-" + name + ".png"});
    await p.goto(NEW + "/full/"); await p.waitForTimeout(700);
    ok((await p.textContent("body")).length > 200, name + ": the older planner in full/ still opens");
    await p.__ctx.close();
  }

  /* ---- moving from the old address (GitHub Pages) to the new one ---- */
  const MOVE = 'window.SITE_HOME = "' + NEW + '"; window.MOVED_FROM = ["' + OLD + '"];';
  const dialogs = [];
  const p = await mk({viewport:{width:1280, height:900}});
  p.on("dialog", d => { dialogs.push(d.message()); d.accept(); });
  await p.goto(BASE + "/"); await p.waitForTimeout(400);
  await onboard(p, {aims:["balance"], beds:4});
  if(syncUp){ await setting(p, "sync"); await p.click('[data-act="sync-start"]'); await p.waitForTimeout(800); if(await p.isVisible("#sheet")) await p.click('#sheet .sheet-h [data-act="close"]'); }
  await p.evaluate(() => { localStorage.setItem("allotment-simple:look", "soil"); localStorage.setItem("allotment-simple:gview", "list"); });
  const before = await p.evaluate(() => ({beds:__plan.P.beds.length, wants:__plan.P.wants.map(w => w.crop).join(","), name:__plan.P.name}));
  /* the move goes live: the old address now forwards */
  p.__ctx.__config = config(MOVE);
  await p.goto("about:blank"); await p.goto(BASE + "/#guide"); await p.waitForURL(u => u.origin === NEW, {timeout:8000}); await p.waitForTimeout(900);
  ok(p.url() === NEW + "/#guide", "the old address forwards to the new one, keeping #guide (" + p.url() + ")");
  const after = await p.evaluate(() => ({beds:__plan.P.beds.length, wants:__plan.P.wants.map(w => w.crop).join(","), name:__plan.P.name}));
  ok(JSON.stringify(after) === JSON.stringify(before) && before.beds === 4, "the plan came too: " + after.beds + " beds, " + after.wants.split(",").length + " crops");
  ok(await p.evaluate(() => document.documentElement.dataset.look === "soil" && localStorage.getItem("allotment-simple:gview") === "list"), "the look and other settings came too");
  if(syncUp) ok(await p.evaluate(() => !!localStorage.getItem("allotment-simple:plan:sync")), "so did the sync code");
  ok(await p.isVisible("text=/new address, and your plan came with it/"), "a one-off note says the plan came along");
  ok(!/carry=/.test(p.url()) && dialogs.length === 0, "nothing was asked, and the link is tidied");
  await p.screenshot({path:OUT + "/site-moved.png"});
  /* a change at the new address isn't undone by opening the old bookmark again */
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem("allotment-simple:plan")); d.name = "New home"; d.updated = new Date().toISOString(); localStorage.setItem("allotment-simple:plan", JSON.stringify(d)); });
  await p.goto(BASE + "/"); await p.waitForURL(u => u.origin === NEW, {timeout:8000}); await p.waitForTimeout(900);
  ok(await p.evaluate(() => __plan.P.name) === "New home" && dialogs.length === 0, "opening the old address again keeps the newer plan here, without asking");
  await p.__ctx.close();

  /* a carry link from anywhere else is never taken in silently */
  const carry = updated => NEW + "/#carry=j" + Buffer.from(JSON.stringify({v:1, keys:{"allotment-simple:plan":JSON.stringify({app:"allotment-simple", v:2, name:"Somebody else's", setupDone:true, beds:[], plants:[], wants:[{crop:"lettuce"}], updated}), "allotment-simple:look":"seed", "other-site:key":"x"}})).toString("base64url");
  const link = carry("2030-01-01T00:00:00Z");
  for(const answer of [false, true]){
    const q = await mk({viewport:{width:1280, height:900}}, MOVE); const asked = [];
    q.on("dialog", d => { asked.push(d.message()); answer ? d.accept() : d.dismiss(); });
    await q.goto(link); await q.waitForTimeout(1200);
    const got = await q.evaluate(() => ({name:window.__plan && __plan.P.name, other:localStorage.getItem("other-site:key"), url:location.href}));
    ok(asked.length === 1 && /old address/.test(asked[0]), "a link that didn't come from the old address asks first");
    ok(answer ? got.name === "Somebody else's" : got.name !== "Somebody else's", answer ? "…and brings the plan in when you say OK" : "…and leaves things alone when you say no");
    ok(got.other === null && !/carry=/.test(got.url), "only the planner's own settings are taken, and the link is tidied");
    await q.__ctx.close();
  }
  /* an older plan from the old address never replaces a newer one here; a newer one asks first and keeps the other aside */
  const q = await mk({viewport:{width:1280, height:900}}, MOVE); const asked = []; q.on("dialog", d => { asked.push(d.message()); d.accept(); });
  await q.goto(NEW + "/"); await q.waitForTimeout(300); await onboard(q, {});
  const mine = await q.evaluate(() => __plan.P.name);
  await q.goto("about:blank"); await q.goto(carry("2001-01-01T00:00:00Z")); await q.waitForTimeout(1000);
  ok(await q.evaluate(() => __plan.P.name) === mine && asked.length === 0, "an older plan from a link is ignored");
  await q.goto("about:blank"); await q.goto(link); await q.waitForTimeout(1200);
  ok(asked.length === 1 && /more recently/.test(asked[0]) && await q.evaluate(() => __plan.P.name) === "Somebody else's", "a newer one asks, then swaps");
  ok(await q.evaluate(() => !!localStorage.getItem("allotment-simple:plan:before-move")), "the plan it replaced is kept aside");
  await q.__ctx.close();

  console.log("errors", JSON.stringify(errs));
  await b.close(); upstream.close(); edge.close();
})();
