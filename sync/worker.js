/* Allotment Planner sync: a tiny Cloudflare Worker that keeps one plan per sync code,
   collects feedback from people trying the planner, and keeps a daily tally of visits.
   Paste this into a Worker, bind a D1 database as DB, and run schema.sql once (see sync/README.md).
   The code itself is never stored: rows are keyed by its SHA-256 hash, so the database alone can't open a plan.
   Feedback: anyone can send it (POST /feedback); only the owner can read it, with the key whose SHA-256
   hash is in the OWNER_KEY_HASH secret (sent as the X-Owner-Key header).
   Visits: each device adds one to the day's total (POST /visits). Only totals are kept. */
const MAX_BYTES = 1_000_000;
const CODE_RE = /^[a-z0-9]{24,64}$/;
const KINDS = ["bug", "idea", "comment", "print"];
const PER_HOUR = 10;

export default {
  async fetch(req, env){
    /* ALLOWED_ORIGIN may list several sites, separated by commas */
    const allowed = String(env.ALLOWED_ORIGIN || "*").split(",").map(x => x.trim()), from = req.headers.get("Origin") || "";
    const origin = allowed.includes("*") ? "*" : allowed.includes(from) ? from : allowed[0];
    const cors = {"Access-Control-Allow-Origin":origin, "Access-Control-Allow-Methods":"GET, PUT, POST, PATCH, DELETE, OPTIONS", "Access-Control-Allow-Headers":"Content-Type, X-Owner-Key", "Access-Control-Max-Age":"86400", "Vary":"Origin"};
    const json = (body, status = 200) => new Response(JSON.stringify(body), {status, headers:{...cors, "Content-Type":"application/json", "Cache-Control":"no-store"}});
    if(req.method === "OPTIONS") return new Response(null, {status:204, headers:cors});
    const url = new URL(req.url);
    if(url.pathname === "/" ) return json({ok:true, app:"allotment-sync"});
    if(url.pathname === "/feedback" || url.pathname.startsWith("/feedback/")) return feedback(req, env, url, json);
    if(url.pathname === "/visits") return visits(req, env, json, allowed.includes("*") || allowed.includes(from) ? from : "");
    const m = /^\/plan\/([^/]+)$/.exec(url.pathname);
    if(!m || !CODE_RE.test(m[1])) return json({error:"not found"}, 404);
    const key = await sha256(m[1]);

    if(req.method === "GET"){
      const row = await env.DB.prepare("SELECT rev, updated, data FROM plans WHERE key = ?").bind(key).first();
      if(!row) return json({error:"not found"}, 404);
      return json({rev:row.rev, updated:row.updated, plan:JSON.parse(row.data)});
    }
    if(req.method === "PUT"){
      const text = await req.text();
      if(text.length > MAX_BYTES) return json({error:"too big"}, 413);
      let body; try{ body = JSON.parse(text); }catch(e){ return json({error:"bad json"}, 400); }
      if(!body || typeof body.plan !== "object" || !body.plan || body.plan.app !== "allotment-simple") return json({error:"not a plan"}, 400);
      const data = JSON.stringify(body.plan), updated = String(body.plan.updated || new Date().toISOString()), base = Number(body.baseRev || 0);
      const now = new Date().toISOString();
      if(base === 0){
        /* first upload for this code: only succeeds if nothing is there yet */
        const r = await env.DB.prepare("INSERT INTO plans (key, rev, updated, data, touched) VALUES (?, 1, ?, ?, ?) ON CONFLICT(key) DO NOTHING").bind(key, updated, data, now).run();
        if(r.meta.changes === 1) return json({rev:1});
      } else {
        /* only overwrite the version this device last saw; otherwise send back what's there */
        const r = await env.DB.prepare("UPDATE plans SET rev = rev + 1, updated = ?, data = ?, touched = ? WHERE key = ? AND rev = ?").bind(updated, data, now, key, base).run();
        if(r.meta.changes === 1) return json({rev:base + 1});
      }
      const row = await env.DB.prepare("SELECT rev, updated, data FROM plans WHERE key = ?").bind(key).first();
      if(!row) return json({error:"not found"}, 404);
      return json({conflict:true, rev:row.rev, updated:row.updated, plan:JSON.parse(row.data)}, 409);
    }
    return json({error:"method not allowed"}, 405);
  }
};
async function sha256(s){ const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }

/* ---------- feedback ---------- */
async function isOwner(req, env){
  const k = req.headers.get("X-Owner-Key") || "";
  if(!env.OWNER_KEY_HASH || k.length < 20) return false;
  const h = await sha256(k), want = String(env.OWNER_KEY_HASH).toLowerCase();
  let diff = h.length ^ want.length; for(let i = 0; i < h.length; i++) diff |= h.charCodeAt(i) ^ (want.charCodeAt(i) || 0);
  return diff === 0;
}
const clip = (v, n) => String(v == null ? "" : v).slice(0, n);
async function feedback(req, env, url, json){
  const id = url.pathname.split("/")[2] || "";
  if(req.method === "POST" && !id){
    const text = await req.text(); if(text.length > 20000) return json({error:"too big"}, 413);
    let b; try{ b = JSON.parse(text); }catch(e){ return json({error:"bad json"}, 400); }
    if(!b || b.website) return json({ok:true});                         /* a filled-in hidden field: a robot, quietly ignored */
    const kind = KINDS.includes(b.kind) ? b.kind : "comment", msg = clip(b.text, 4000).trim();
    if(msg.length < 2) return json({error:"empty"}, 400);
    const ip = await sha256((req.headers.get("CF-Connecting-IP") || "local") + new Date().toISOString().slice(0, 10));
    const since = new Date(Date.now() - 3600e3).toISOString();
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM feedback WHERE ip = ? AND created > ?").bind(ip, since).first();
    if(n && n.n >= PER_HOUR) return json({error:"slow down"}, 429);
    const fid = crypto.randomUUID(), now = new Date().toISOString();
    await env.DB.prepare("INSERT INTO feedback (id, created, kind, text, contact, context, done, ip) VALUES (?, ?, ?, ?, ?, ?, 0, ?)").bind(fid, now, kind, msg, clip(b.contact, 200).trim(), clip(JSON.stringify(b.context || {}), 1000), ip).run();
    return json({ok:true, id:fid});
  }
  if(!(await isOwner(req, env))) return json({error:"not allowed"}, 403);
  if(req.method === "GET" && !id){
    const r = await env.DB.prepare("SELECT id, created, kind, text, contact, context, done FROM feedback ORDER BY created DESC LIMIT 300").all();
    return json({items:(r.results || []).map(x => Object.assign(x, {done:!!x.done, context:safeJSON(x.context)}))});
  }
  if(req.method === "PATCH" && id){
    let b = {}; try{ b = JSON.parse(await req.text()); }catch(e){}
    const r = await env.DB.prepare("UPDATE feedback SET done = ? WHERE id = ?").bind(b.done ? 1 : 0, id).run();
    return r.meta.changes ? json({ok:true}) : json({error:"not found"}, 404);
  }
  if(req.method === "DELETE" && id){
    const r = await env.DB.prepare("DELETE FROM feedback WHERE id = ?").bind(id).run();
    return r.meta.changes ? json({ok:true}) : json({error:"not found"}, 404);
  }
  return json({error:"method not allowed"}, 405);
}

/* ---------- visits ----------
   The planner sends this once a day from each device. It says only whether it's that device's first
   visit ever, this week and this month (the device works that out itself) and whether it's a phone.
   No address, code or device is stored, so the totals can't be traced back to anyone. */
const ROBOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit/i;
async function visits(req, env, json, from){
  let site = ""; try{ site = new URL(from).host; }catch(e){}
  if(!site) return json({error:"not allowed"}, 403);
  if(req.method === "POST"){
    const text = await req.text(); if(text.length > 200) return json({error:"too big"}, 413);
    let b; try{ b = JSON.parse(text); }catch(e){ return json({error:"bad json"}, 400); }
    if(!b || ROBOT.test(req.headers.get("User-Agent") || "")) return json({ok:true});
    const f = b.fresh ? 1 : 0, w = f || b.week ? 1 : 0, m = f || b.month ? 1 : 0;
    await env.DB.prepare("INSERT INTO visits (site, day, n, fresh, week, month, phone) VALUES (?, ?, 1, ?, ?, ?, ?) ON CONFLICT(site, day) DO UPDATE SET n = n + 1, fresh = fresh + excluded.fresh, week = week + excluded.week, month = month + excluded.month, phone = phone + excluded.phone").bind(site, new Date().toISOString().slice(0, 10), f, w, m, b.phone ? 1 : 0).run();
    return json({ok:true});
  }
  if(!(await isOwner(req, env))) return json({error:"not allowed"}, 403);
  if(req.method !== "GET") return json({error:"method not allowed"}, 405);
  const r = await env.DB.prepare("SELECT day, n, fresh, week, month, phone FROM visits WHERE site = ? ORDER BY day DESC LIMIT 800").bind(site).all();
  return json({site, days:r.results || []});
}
function safeJSON(t){ try{ return JSON.parse(t || "{}"); }catch(e){ return {}; } }
