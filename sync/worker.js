/* Allotment Planner sync: a tiny Cloudflare Worker that keeps one plan per sync code.
   Paste this into a Worker, bind a D1 database as DB, and run schema.sql once (see sync/README.md).
   The code itself is never stored: rows are keyed by its SHA-256 hash, so the database alone can't open a plan. */
const MAX_BYTES = 1_000_000;
const CODE_RE = /^[a-z0-9]{24,64}$/;

export default {
  async fetch(req, env){
    const origin = env.ALLOWED_ORIGIN || "*";
    const cors = {"Access-Control-Allow-Origin":origin, "Access-Control-Allow-Methods":"GET, PUT, OPTIONS", "Access-Control-Allow-Headers":"Content-Type", "Access-Control-Max-Age":"86400", "Vary":"Origin"};
    const json = (body, status = 200) => new Response(JSON.stringify(body), {status, headers:{...cors, "Content-Type":"application/json", "Cache-Control":"no-store"}});
    if(req.method === "OPTIONS") return new Response(null, {status:204, headers:cors});
    const url = new URL(req.url);
    if(url.pathname === "/" ) return json({ok:true, app:"allotment-sync"});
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
