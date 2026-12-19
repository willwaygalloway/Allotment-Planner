/* Pack the site's files into one Cloudflare Worker script that serves them, for the trial copy.
   Usage: node scripts/build_trial_worker.mjs <site folder> <output worker.js> [address it may talk to]
   It sends the same security headers as the planner's own address (site/headers.js). */
import {readFileSync, writeFileSync, readdirSync, statSync} from "node:fs";
import {join, relative, extname} from "node:path";
import {secure} from "../site/headers.js";
const [dir, out, connect] = process.argv.slice(2);
const TYPES = {".html":"text/html; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".css":"text/css; charset=utf-8", ".svg":"image/svg+xml", ".woff2":"font/woff2", ".json":"application/json", ".txt":"text/plain; charset=utf-8"};
const files = {};
(function walk(d){ for(const n of readdirSync(d)){ const p = join(d, n); if(statSync(p).isDirectory()) walk(p); else { const t = TYPES[extname(n)]; if(t) files["/" + relative(dir, p).split("\\").join("/")] = [t, readFileSync(p).toString("base64")]; } } })(dir);
const src = `/* Trial copy of the Allotment Planner: built by scripts/build_trial_worker.mjs, do not edit. */
const FILES = ${JSON.stringify(files)};
const bin = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
const CONNECT = ${JSON.stringify(connect || "")};
${secure.toString()}
export default {
  fetch(req){
    let path = new URL(req.url).pathname; if(path.endsWith("/")) path += "index.html";
    const f = FILES[decodeURIComponent(path)];
    if(!f) return new Response("Not found", {status:404, headers:secure(new Headers({"Content-Type":"text/plain"}), path, CONNECT)});
    return new Response(bin(f[1]), {headers:secure(new Headers({"Content-Type":f[0], "Cache-Control":/font/.test(f[0]) ? "public, max-age=31536000" : "no-cache", "X-Robots-Tag":"noindex"}), path, CONNECT)});
  }
};
`;
writeFileSync(out, src);
console.log(Object.keys(files).length + " files packed, " + Math.round(src.length / 1024) + " KB");
