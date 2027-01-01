/* The planner at its own web address (HOST in wrangler.jsonc).
   Each file is fetched from the GitHub Pages copy (UPSTREAM), so whatever is on main goes out here
   too, the weekly Real Seeds update included. On the way it:
   - sends everyone to one address: https, without "www."
   - adds the security headers GitHub Pages can't send (site/headers.js)
   - hides the repository's own working files (tests, scripts, notes), which visitors don't need.
   Deploy: see "Own web address" in CLAUDE.md. */
import {secure} from "./headers.js";

const HIDDEN = /^\/(tests|scripts|sync|site|\.github)(\/|$)|\.md$/i;
const DROP = ["x-github-request-id", "x-fastly-request-id", "x-served-by", "x-cache", "x-cache-hits", "x-timer", "via", "x-proxy-cache", "access-control-allow-origin", "set-cookie"];
const MISSING = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Not found</title></head><body style="font:18px/1.5 system-ui,sans-serif;max-width:32em;margin:3em auto;padding:0 1em"><h1>That page isn’t here</h1><p><a href="/">Go to the Allotment Planner</a></p></body></html>';

export default {
  async fetch(req, env){
    const url = new URL(req.url), host = env.HOST, connect = env.CONNECT || "";
    if(url.protocol !== "https:" || (host && url.hostname !== host)){
      url.protocol = "https:"; if(host) url.hostname = host; url.port = "";
      return Response.redirect(url.toString(), 301);
    }
    const page = (body, status, type) => new Response(req.method === "HEAD" ? null : body, {status, headers:secure(new Headers({"Content-Type":type || "text/html; charset=utf-8", "Cache-Control":"no-cache, no-transform"}), url.pathname, connect)});
    if(req.method !== "GET" && req.method !== "HEAD"){ const r = page("Not allowed", 405, "text/plain; charset=utf-8"); r.headers.set("Allow", "GET, HEAD"); return r; }
    if(HIDDEN.test(url.pathname)) return page(MISSING, 404);
    const up = String(env.UPSTREAM || "").replace(/\/+$/, "");
    const ask = new Headers();
    for(const k of ["accept", "if-none-match", "if-modified-since"]){ const v = req.headers.get(k); if(v) ask.set(k, v); }
    let r;
    try{ r = await fetch(up + url.pathname + url.search, {method:req.method, headers:ask, redirect:"manual", cf:{cacheTtl:60}}); }
    catch(e){ return page("The planner can’t be reached just now. Please try again in a minute.", 502, "text/plain; charset=utf-8"); }
    if(r.status === 404) return page(MISSING, 404);
    const res = new Response(r.body, r);
    const h = res.headers;
    DROP.forEach(k => h.delete(k));
    const loc = h.get("Location");
    if(loc){ const to = new URL(loc, up + url.pathname); if(to.href.startsWith(up + "/")) h.set("Location", to.href.slice(up.length)); }
    /* browsers check for a newer copy every time (cheap: GitHub answers "not changed"), so updates show at once; fonts keep */
    const ext = (url.pathname.match(/\.([a-z0-9]+)$/i) || [0, ""])[1].toLowerCase();
    /* "no-transform" on the pages themselves stops Cloudflare adding its own visitor-counting script to them */
    const html = /^text\/html/i.test(h.get("Content-Type") || "") || ext === "html" || ext === "";
    h.set("Cache-Control", ext === "woff2" ? "public, max-age=31536000, immutable" : html ? "no-cache, no-transform" : "no-cache");
    ["expires", "age"].forEach(k => h.delete(k));
    secure(h, url.pathname, connect);
    return res;
  }
};
