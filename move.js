/* Moving to the planner's own web address.
   window.SITE_HOME (data/sync-config.js) is the new address; window.MOVED_FROM lists the old ones.
   - Opened at an old address, the page goes straight to the new one and takes along what this browser
     saved there (the plan, sync code, look and so on). It travels in the part of the link after "#",
     which browsers never send to any server.
   - The new address takes it in when it has no plan of its own yet. If it already has one, it only
     offers to swap when the old plan was changed more recently (the one here is kept aside). It asks
     first, too, unless the visit came straight from an old address, so a link from anyone else can't
     quietly replace a plan.
   While this runs, window.__moving tells app.js not to start; the page reloads once it's done. */
(function(){
  "use strict";
  const origin = u => { try{ return new URL(u).origin; }catch(e){ return ""; } };
  const HOME = window.SITE_HOME ? origin(window.SITE_HOME) : "";
  const OLD = (window.MOVED_FROM || []).map(origin).filter(Boolean);
  if(!HOME) return;
  const KEY = "allotment-simple:plan", OWN = /^allotment-/, MAX = 1500000;
  const ls = (() => { try{ return window.localStorage; }catch(e){ return null; } })();

  const toB64 = bytes => { let s = ""; for(let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const fromB64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  const pipe = (bytes, stream) => new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer().then(b => new Uint8Array(b));
  async function pack(text){
    const bytes = new TextEncoder().encode(text);
    if(window.CompressionStream){ try{ return "z" + toB64(await pipe(bytes, new CompressionStream("gzip"))); }catch(e){} }
    return "j" + toB64(bytes);
  }
  async function unpack(s){
    const bytes = fromB64(s.slice(1));
    return new TextDecoder().decode(s[0] === "z" ? await pipe(bytes, new DecompressionStream("gzip")) : bytes);
  }

  /* at an old address: go to the new one, bringing what's saved here */
  if(OLD.includes(location.origin) && location.origin !== HOME){
    window.__moving = true;
    const keep = location.hash.slice(1); /* e.g. "guide" */
    const go = data => location.replace(HOME + "/" + (data ? "#carry=" + data + (keep ? "&to=" + encodeURIComponent(keep) : "") : keep ? "#" + keep : ""));
    const saved = {};
    if(ls) for(let i = 0; i < ls.length; i++){ const k = ls.key(i); if(OWN.test(k)) saved[k] = ls.getItem(k); }
    if(!Object.keys(saved).length){ go(""); return; }
    pack(JSON.stringify({v:1, keys:saved})).then(d => go(d.length < MAX ? d : ""), () => go(""));
    return;
  }

  /* at the new address, arriving with a plan from the old one */
  const m = location.origin === HOME && location.hash.match(/^#carry=([zj][A-Za-z0-9_-]+)(?:&to=([^&]*))?$/);
  if(!m) return;
  window.__moving = true;
  const back = location.pathname + location.search + (m[2] ? "#" + decodeURIComponent(m[2]) : "");
  const fromOld = OLD.includes(origin(document.referrer));
  const plan = s => { try{ const d = JSON.parse(s || "null"); return d && d.app === "allotment-simple" ? d : null; }catch(e){ return null; } };
  const real = d => !!d && !!(d.setupDone || (d.beds || []).length || (d.plants || []).length || (d.wants || []).length);
  unpack(m[1]).then(text => {
    const keys = (JSON.parse(text) || {}).keys;
    if(!ls || !keys || typeof keys !== "object") return;
    const theirs = plan(keys[KEY]), mine = plan(ls.getItem(KEY));
    if(!real(theirs)) return;
    let ok;
    if(!real(mine)) ok = fromOld || confirm("Bring in the plan this browser saved at the planner’s old address?\n\nOnly choose OK if you’ve just come here from the old address.");
    else if(String(theirs.updated || "") > String(mine.updated || "")) ok = confirm("The plan from the planner’s old address was changed more recently than the one here. Use it instead?\n\nThe plan here is kept aside, so it isn’t lost.");
    if(!ok) return;
    if(real(mine)) ls.setItem(KEY + ":before-move", ls.getItem(KEY));
    Object.keys(keys).forEach(k => {
      if(!OWN.test(k) || typeof keys[k] !== "string" || /:before-move$/.test(k)) return;
      if(k === KEY || k === KEY + ":sync" || ls.getItem(k) === null) ls.setItem(k, keys[k]);
    });
    try{ sessionStorage.setItem("allotment-simple:moved", "1"); }catch(e){}
  }).catch(() => {}).then(() => { history.replaceState(null, "", back); location.reload(); });
})();
