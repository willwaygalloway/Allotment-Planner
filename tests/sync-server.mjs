import http from "node:http"; import {DatabaseSync} from "node:sqlite"; import fs from "node:fs";
const worker = (await import(new URL("../sync/worker.js", import.meta.url))).default;
const db = new DatabaseSync(":memory:"); db.exec(fs.readFileSync(new URL("../sync/schema.sql", import.meta.url), "utf8"));
const DB = {prepare(sql){ let args = []; const st = db.prepare(sql); const o = {bind(...a){ args = a; return o; }, async first(){ return st.get(...args) || null; }, async run(){ const r = st.run(...args); return {meta:{changes:Number(r.changes)}}; }, async all(){ return {results:st.all(...args)}; }}; return o; }};
/* the owner key for tests is "test-owner-key-0123456789" */
const HASH = (await import("node:crypto")).createHash("sha256").update("test-owner-key-0123456789").digest("hex");
http.createServer(async (req, res) => {
  let body = ""; for await (const c of req) body += c;
  const r = await worker.fetch(new Request("http://localhost:8787" + req.url, {method:req.method, headers:req.headers, body:["GET","HEAD","OPTIONS"].includes(req.method) ? undefined : body}), {DB, OWNER_KEY_HASH:process.env.OWNER_KEY_HASH || HASH});
  res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(await r.text());
}).listen(8787, () => console.log("sync on 8787"));
