/* Allotment Plan (allotmentplan.com). Everything runs in the browser; the plan is saved in this browser
   and, if you like, in a plan file you keep (Save plan file / Open plan file). */
(function(){
"use strict";
if(window.__moving) return; /* move.js is taking this browser to the planner's new address */
const KEY = "allotment-simple:plan", APP = "allotment-simple";
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const MONTH = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const CROP = Object.fromEntries(CROPS.map(c => [c.id, c]));
const RS = (window.REALSEEDS && window.REALSEEDS.varieties) || [];
const RSBASE = (window.REALSEEDS && window.REALSEEDS.base) || "https://realseeds.co.uk/";
const LETTER = "ABCDEFGHIJKLMNOP";
const VERSION = "2027-01-01d";   /* the app's version: saved with the plan, so an older copy left open in a tab knows to reload */
const SIZES = [["6 × 4 ft", 1.8, 1.2], ["8 × 4 ft", 2.4, 1.2], ["10 × 4 ft", 3.0, 1.2], ["12 × 4 ft", 3.6, 1.2]];
const r1 = n => Math.round(n * 10) / 10;
/* metres, or feet for people who think in them. A foot counts as 30 cm, so the 6 × 4 ft bed is the 1.8 × 1.2 m one, and sizes go back and forth without drifting.
   Plans always keep metres; only what's shown and typed changes */
const FT = 0.3, inFeet = () => !!P && P.units === "ft";
const unit = () => inFeet() ? "ft" : "m", unitWord = () => inFeet() ? "feet" : "metres";
const shown = m => inFeet() ? r1(m / FT) : m, typed = v => inFeet() ? Math.round(v * FT * 100) / 100 : +v;
const dimTxt = (l, w) => shown(l) + " × " + shown(w) + " " + unit();
const areaTxt = a => inFeet() ? (a && a < 0.9 ? r1(a / FT / FT) : Math.round(a / FT / FT)) + " sq ft" : r1(a) + " m²";
const yieldTxt = y => inFeet() ? Math.round(y * FT * FT * 1000) + " g a sq ft" : y + " kg a m²";
const unitSeg = () => '<div class="seg unit-seg" role="group" aria-label="Show sizes in"><button data-act="units" data-u="m" aria-pressed="' + !inFeet() + '">Metres</button><button data-act="units" data-u="ft" aria-pressed="' + inFeet() + '">Feet</button></div>';
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const plural = (n, w, ws) => n + " " + (n === 1 ? w : (ws || w + "s"));

/* ---------- dates (ISO yyyy-mm-dd) ---------- */
const pad = n => String(n).padStart(2, "0");
const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const parse = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + Math.round(n)); return iso(d); };
const addWeeks = (s, n) => addDays(s, n * 7);
const monday = s => { const d = parse(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); };
const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const fmt = s => { const d = parse(s); return d ? d.getDate() + " " + MON[d.getMonth()] : "—"; };
const fmtY = s => { const d = parse(s); return d ? d.getDate() + " " + MON[d.getMonth()] + (d.getFullYear() !== P.year ? " " + d.getFullYear() : "") : "—"; };
const fmtLong = s => { const d = parse(s); return d ? d.getDate() + " " + MONTH[d.getMonth()] + " " + d.getFullYear() : ""; };
const monthOf = s => parse(s).getMonth() + 1;
const maxD = (a, b) => a > b ? a : b;
let today = iso(new Date()), thisWeek = monday(today);

/* ---------- regions (rough average frost dates; local knowledge beats them) ---------- */
const REGIONS = [
  ["cornwall", "Cornwall, Scilly & mild coasts", "03-25", "11-25"],
  ["south", "South & South West England", "04-20", "11-01"],
  ["southeast", "London & South East England", "04-15", "11-05"],
  ["wales", "Wales", "05-01", "10-25"],
  ["midlands", "Midlands & East of England", "05-05", "10-20"],
  ["north", "North of England", "05-12", "10-15"],
  ["ni", "Northern Ireland", "05-01", "10-20"],
  ["scotland", "Scotland, lowlands", "05-18", "10-10"],
  ["highlands", "Scotland, highlands & hills", "06-01", "10-01"],
  ["custom", "Somewhere else: I'll type my dates", "05-01", "10-20"]
];
/* outside the UK: rough average frost dates for each hardiness zone (northern hemisphere) */
const ZONES = [[3, "06-01", "09-15", "long, very cold winters"], [4, "05-20", "09-25", "cold winters"], [5, "05-10", "10-05", "cold winters"], [6, "04-25", "10-20", "cool winters"], [7, "04-10", "10-30", "mild winters"], [8, "03-25", "11-15", "mild winters, like most of the UK"], [9, "03-01", "12-01", "warm, frost now and then"], [10, "02-01", "12-20", "frost is rare"]];
const whereText2 = () => { const reg = REGIONS.find(r => r[0] === P.region && r[0] !== "custom"); if(reg) return reg[1]; if(P.region === "intl" && P.zone) return "Zone " + P.zone + ", outside the UK"; return "Your own frost dates"; };
const REF_LF = "05-01", REF_FF = "10-25"; /* roughly where Huw Richards and Real Seeds garden (zone 8, west Wales) */

/* ---------- the plan ---------- */
let P = null, UNDO = [], view = "todo", gardenMonth = null, W = null, gardenView = (() => { try{ return localStorage.getItem("allotment-simple:gview") || "map"; }catch(e){ return "map"; } })();
function planYear(){ const d = new Date(); return d.getMonth() >= 8 ? d.getFullYear() + 1 : d.getFullYear(); }
function blank(){ const y = planYear(); return {app:APP, v:3, aut:1, autoPlace:false, name:"My plot", region:"", lf:y + "-" + REF_LF, ff:y + "-" + REF_FF, year:y, people:2, sections:[], beds:[], plants:[], stock:{cd60:2, hr20:2, pot7:12}, routine:{off:{}, done:{}, optIn:true}, wants:[], updated:""}; }
/* older plans: put beds in a section, turn "whole bed" into a run of parts */
function upgrade(d){
  if(!d) return d;
  d.custom = d.custom || []; registerOwn(d.custom);
  d.sections = d.sections || []; d.people = d.people || 2;
  if(!d.sections.length && d.beds.length) d.sections.push({id:"s1", name:"Section 1"});
  d.beds.forEach(b => { if(!b.section || !d.sections.some(s => s.id === b.section)) b.section = d.sections[0].id; });
  d.plants.forEach(p => { const b = d.beds.find(x => x.id === p.bed); if(p.part === -1){ p.part = 0; p.span = b ? b.parts : 1; } if(!p.span) p.span = 1; });
  d.stock = d.stock || {cd60:2, hr20:2, pot7:12}; d.routine = d.routine || {off:{}, done:{}};
  d.wants = d.wants || [];
  d.harvests = d.harvests || [];
  d.plants.forEach(p => { if(!d.wants.some(w => w.crop === p.crop) && CROP[p.crop] && !CROP[p.crop].gm){ const c = CROP[p.crop]; d.wants.push({crop:p.crop, variety:p.variety || "", amt:p.amount ? Object.assign({}, p.amount) : {pw:0, por:Math.round(c.eat[0] * d.people / 2 / 10) * 10 || c.eat[0], use:c.keep && c.uses.length ? 1 : 0}}); } });
  if((d.v || 1) < 3) d.beds.forEach(b => { if(b.prep === 1 || b.prep === 2) b.prep = 3; else if(b.prep === 4) b.prep = 5; });
  d.beds.forEach(b => reslice(b, d));
  /* plans whose map was arranged before "made" was kept count as drawn to scale */
  if(d.map && d.map.made == null && (d.tick || {}).map && (d.appV || "") < "2027-01-01") d.map.made = true;
  settleAutumn(d);
  d.v = 3; return d;
}
function load(){ try{ const d = JSON.parse(localStorage.getItem(KEY) || "null"); if(d && d.app === APP) return upgrade(d); }catch(e){} return null; }
function save(){ notePlot(); P.updated = new Date().toISOString(); if(!(P.appV > VERSION)) P.appV = VERSION; try{ localStorage.setItem(KEY, JSON.stringify(P)); }catch(e){} saveLinkedSoon(); markDirty(); showSaved(); }
function change(fn, msg){ UNDO.push(JSON.stringify(P)); if(UNDO.length > 40) UNDO.shift(); fn(); save(); render(); if(msg) toast(msg, true); }
function undo(){ if(!UNDO.length) return; P = JSON.parse(UNDO.pop()); save(); render(); toast("Undone"); }
function showSaved(){ const el = $("#saved"); if(el) el.textContent = syncOn() ? (SYNC.status || "Synced") : LINK.handle && LINK.ok ? "Saved to " + LINK.name : "Saved on this device"; }

/* ---------- crop timings ---------- */
const isTransplanted = c => !!(c.huw && c.huw.tp) && c.how !== "direct";
const tpWeeks = c => c.huw && c.huw.tp ? (c.huw.tp[0] + c.huw.tp[1]) / 2 : 0;
/* how many days a sowing moves from the guide's date for your frosts. Spring follows your last frost: a late spring means later
   (hardy crops move half as far as tender ones). That eases off through June, and from mid July on it follows your first frost
   instead: where autumn comes early, sow earlier, so the plants have grown enough before the cold; where it's mild, a little later */
let OLD_AUTUMN = false;
function shiftDays(c, day, asWas){
  const y = P.year, cl = n => clamp(n, -60, 60), d = cl(daysBetween(y + "-" + REF_LF, P.lf)), spring = c.tender ? d : d / 2, f = cl(daysBetween(y + "-" + REF_FF, P.ff));
  if(asWas || OLD_AUTUMN) return monthOf(day) <= 7 ? spring : f / -2;
  const past = daysBetween(day.slice(0, 4) + "-07-15", day);
  return past <= 0 ? spring * Math.min(1, -past / 45) : f / 2 * Math.min(1, past / 62);
}
const guideDay = p => (P.year + (p.yr || 0)) + "-" + pad(p.month) + "-" + (p.half === "b" ? "22" : "08");
function sowBase(p){ const day = guideDay(p); return monday(addDays(day, shiftDays(CROP[p.crop], day, p.asWas))); }
/* crops that stand through the winter are picked when spring comes, however early they went in */
function winterWait(c, p, from, to){
  if(p.asWas || OLD_AUTUMN || !p.month || c.gm || c.perennial || to.slice(0, 4) <= from.slice(0, 4) || monthOf(to) < 3 || monthOf(to) > 8) return 0;
  const day = guideDay(p); return Math.round(shiftDays(c, day.slice(0, 4) + "-04-01") - shiftDays(c, day));
}
/* plans saved before the autumn dates were put right: crops already started keep their dates, and so does any sowing
   whose better date would run into another crop in its bed */
function settleAutumn(d){
  if(d.aut) return; d.aut = 1; const was = P; P = d;
  try{
    const l = d.plants.filter(p => CROP[p.crop] && p.month && !p.existing); l.forEach(p => { if(started(p)) p.asWas = 1; });
    const look = () => l.map(p => [datesOf(p), clashes(p).length]), same = (a, b) => a.sow === b.sow && a.harvest === b.harvest && a.clear === b.clear;
    OLD_AUTUMN = true; const old = look(); OLD_AUTUMN = false;
    for(let n = 0; n < 6; n++){ const now = look(); let hit = false; l.forEach((p, i) => { if(!p.asWas && now[i][1] > old[i][1] && !same(now[i][0], old[i][0])){ p.asWas = 1; hit = true; } }); if(!hit) break; }
  }catch(e){} finally{ OLD_AUTUMN = false; P = was; }
}
/* the last frost in the year a date falls in: sowings put off to next spring wait for next year's */
const lfOf = s => s > P.year + "-12-31" ? (P.year + 1) + P.lf.slice(4) : P.lf;
/* long, hard winters (zones 3 to 6): the ground can't be worked until about four weeks before the last frost, so hardy crops wait as well */
const thawOf = s => P.region === "intl" && P.zone <= 6 ? monday(addDays(lfOf(s), -22)) : "";
const STAGES = ["sow","plant","harvest","clear"];
function stagesOf(c){ return isTransplanted(c) ? STAGES : ["sow","harvest","clear"]; }
/* the four dates: from what's been done, what you fixed, or the guide */
function datesOf(p){
  const c = CROP[p.crop], ks = stagesOf(c), fixed = Object.assign({}, p.dates || {}, p.done || {});
  const th = isCut(c, amtOf(c.id)) ? Math.max(3, c.th - 2) : c.th, gaps = isTransplanted(c) ? [tpWeeks(c), th, c.hw] : [th, c.hw];
  let ai = ks.findIndex(k => fixed[k]); const out = {};
  if(ai < 0){ ai = 0; out.sow = sowBase(p); } else out[ks[ai]] = fixed[ks[ai]];
  for(let i = ai + 1; i < ks.length; i++){ let t = addWeeks(out[ks[i-1]], gaps[i-1]); if(ks[i] === "harvest") t = addDays(t, winterWait(c, p, out.sow || out[ks[i-1]], t)); out[ks[i]] = fixed[ks[i]] || monday(t); }
  for(let i = ai - 1; i >= 0; i--) out[ks[i]] = monday(addWeeks(out[ks[i+1]], -gaps[i]));
  out.waited = false;
  const bed = bedById(p.bed), covered = c.cover || (bed && bed.cover);
  if(c.tender && !covered && !fixed.plant && !fixed.harvest && !fixed.clear){
    const key = ks.includes("plant") ? "plant" : "sow";
    const lf = addDays(lfOf(out[key]), -frostEarly(bed));
    if(out[key] < lf && !(fixed.sow && key === "sow")){ const shift = daysBetween(out[key], monday(addDays(lf, 6))); for(let i = ks.indexOf(key); i < ks.length; i++) if(!fixed[ks[i]]) out[ks[i]] = addDays(out[ks[i]], shift); out.waited = true; }
  }
  if(!c.tender && !covered && ai === 0 && !fixed.sow && !p.existing){
    const key = out.plant ? "plant" : "sow", t = monthOf(out[key]) <= 7 ? thawOf(out[key]) : "";
    if(t && out[key] < t && !ks.some(k => fixed[k])){ const n = daysBetween(out[key], t); ks.forEach(k => { out[k] = addDays(out[k], n); }); out.cold = true; }
  }
  if(c.perennial && !fixed.harvest){ let d = parse(addWeeks(out.in || out.sow, Math.round(c.th * 0.7))); for(let k = 0; k < 24 && !c.pick.includes(d.getMonth() + 1); k++) d = new Date(d.getFullYear(), d.getMonth() + 1, 1); out.harvest = monday(addDays(iso(d), 6)); if(!fixed.clear) out.clear = monday(addWeeks(out.harvest, c.hw)); }
  out.in = out.plant || out.sow;
  return out;
}
/* fruit is picked in its season every year once it's cropping */
const inPick = (c, s) => !c.perennial || c.pick.includes(monthOf(s));
const needsNet = (c, b) => !b.net && !b.cover && (c.fam === "brassicas" || (!!c.perennial && c.id !== "rhubarb"));
function checks(p){
  const c = CROP[p.crop], d = datesOf(p), out = [];
  if(c.gm){ const cl = clashes(p); if(cl.length) out.push(["bad", "Overlaps " + cl.map(q => CROP[q.crop].name).join(", ")]); return out; }
  if(!p.existing && !(p.dates && p.dates.sow) && !c.huw.sow.includes(p.month) && !(c.rs && halfIn(c.rs.sow + "," + c.rs.maybe, p.month)) && !halfIn(LATE_SOW[c.id], p.month)) out.push(["warn", "Unusual month to sow " + c.name.toLowerCase()]);
  const hm = monthOf(d.harvest);
  if(!p.existing && !d.cold && !c.huw.har.includes(hm) && !(c.rs && halfIn(c.rs.har + "," + c.rs.store, hm))) out.push(["warn", "Picking starts in " + MON[hm - 1] + ", outside the usual harvest months"]);
  if(c.tender && !c.cover && !(bedById(p.bed) || {}).cover && d.in < addDays(lfOf(d.in), -frostEarly(bedById(p.bed))) && !(p.done || {})[d.plant ? "plant" : "sow"]) out.push(["bad", "Goes out before your last frost (" + fmt(P.lf) + ")"]);
  { const nb = bedById(p.bed); if(nb && needsNet(c, nb)) out.push(["warn", "Net " + nb.name + (c.fam === "brassicas" ? " against pigeons and cabbage white butterflies" : " against birds before the fruit ripens")]); }
  const cl = clashes(p); if(cl.length) out.push(["bad", "Overlaps " + cl.map(q => CROP[q.crop].name).join(", ")]);
  const bf = bedById(p.bed); if(bf && bf.future && !(p.done || {})[d.plant ? "plant" : "sow"] && (!bf.buildBy || d.in < builtFrom(bf))) out.push(["bad", bf.name + " isn’t built yet" + (bf.buildBy ? ": planned for " + MONTH[+bf.buildBy.slice(5) - 1] : "")]);
  const bd = bedById(p.bed); if(bd && prepOf(bd) < 5 && !(p.done || {})[d.plant ? "plant" : "sow"]) out.push(["warn", bd.name + " isn’t ready yet (" + PREP[stageI(prepOf(bd))].name.toLowerCase() + "): " + PREP[nextPrep(bd)].job.toLowerCase() + " before " + fmt(d.in)]);
  if(bd){ const sn = bd.sun || "full"; if(c.sun === "full" && sn !== "full") out.push(["warn", c.name + " needs full sun, and " + bd.name + " is in " + (sn === "part" ? "part shade" : "shade")]); else if(sn === "shade" && c.sun !== "shade") out.push(["warn", bd.name + " is shady: leafy crops do better there"]); }
  const cr = trayCrunch(p); if(cr) out.push(["warn", "Trays full in the week of " + fmt(cr.week) + ": " + cr.used + " " + TRAYS[cr.type].short + " needed, you have " + cr.cap]);
  return out;
}
/* Real Seeds calendar: "3a-5b,9b" style half-month ranges */
function halves(spec){ const set = new Set(); String(spec || "").split(",").map(s => s.trim()).filter(Boolean).forEach(r => { const [a, b] = r.split("-"); const h = x => (parseInt(x) - 1) * 2 + (/b$/.test(x) ? 1 : 0); const s = h(a), e = b ? h(b) : (/[ab]$/.test(a) ? s : s + 1); let i = s; for(let n = 0; n < 24; n++){ set.add(i); if(i === e) break; i = (i + 1) % 24; } }); return set; }
const halfIn = (spec, m) => { const s = halves(spec); return s.has((m - 1) * 2) || s.has((m - 1) * 2 + 1); };
function nextSowMonth(c, from){
  const m0 = from || parse(today).getMonth() + 1, ord = m => (m - m0 + 12) % 12;
  let cands = c.huw.sow.filter(m => !c.rs || halfIn(c.rs.sow, m)); if(!cands.length) cands = c.huw.sow.slice();
  if(!c.tender && !c.cover && !P.indoors){ const out = cands.filter(m => !c.huw.cov.includes(m)); if(out.length) cands = out; }
  return cands.sort((a, b) => ord(a) - ord(b))[0];
}
function yrFor(c, m){ const now = new Date(); return (m >= 9 && !c.huw.sow.some(x => x < 9) && now.getMonth() + 1 >= 9 && now.getMonth() + 1 <= m && now.getFullYear() < P.year) ? -1 : 0; }
/* can this crop be sown in this month? (under-cover months need somewhere warm, unless it's a tender crop started on a windowsill anyway) */
function sowOK(c, m){ const inHuw = c.huw.sow.includes(m), inRs = !!(c.rs && halfIn(c.rs.sow + "," + c.rs.maybe, m)); if(!inHuw && !inRs) return false; if(!P.indoors && !c.tender && !c.cover && inHuw && c.huw.cov.includes(m) && !inRs) return false; return true; }
/* a new sowing never starts in the past: its usual month if that's still to come, else the next fortnight it can still go in, else next year */
function sowSlot(c){
  const when = t => datesOf(Object.assign({crop:c.id, dates:{}, done:{}}, t)), m = nextSowMonth(c), usual = {month:m, half:"a", yr:yrFor(c, m)}, u = when(usual).sow;
  /* in the autumn, quick crops can still go in before the winter */
  const soon = c.succ && parse(today).getFullYear() < P.year ? 16 : 44;
  if(u >= thisWeek && u <= addWeeks(thisWeek, soon)) return usual;
  const from = (parse(today).getFullYear() - P.year) * 24 + parse(today).getMonth() * 2, rs = halves([c.rs && c.rs.sow, c.rs && c.rs.maybe, LATE_SOW[c.id]].filter(Boolean).join(","));
  for(let i = from - 4; i < from + 8; i++){
    const yr = Math.floor(i / 24), h = i - yr * 24, t = {month:Math.floor(h / 2) + 1, half:h % 2 ? "b" : "a", yr}; if(!(c.huw.sow.includes(t.month) ? sowOK(c, t.month) : rs.has(h))) continue;
    const d = when(t); if(d.sow < thisWeek || d.sow > addWeeks(thisWeek, 8)) continue;
    /* too late to crop before the frost */
    if(c.tender && !c.cover && d.harvest > addDays(d.sow.slice(0, 4) + P.ff.slice(4), -14)) continue;
    return t;
  }
  return u >= thisWeek ? usual : Object.assign(usual, {yr:usual.yr + 1});
}
/* sowings that had to wait for next year, because it's too late for this one */
const nextYear = p => !!p.m && !started(p) && P.year === parse(today).getFullYear() && !CROP[p.crop].perennial && datesOf(p).sow > P.year + "-12-31";
function newPlant(cropId, month, yr){ const c = CROP[cropId], s = month ? {month, half:"a", yr:yrFor(c, month)} : sowSlot(c); return {id:uid("p"), crop:cropId, month:s.month, half:s.half, yr:yr == null ? s.yr : yr, bed:"", part:0, span:1, auto:true, variety:"", dates:{}, done:{}}; }

/* ---------- how much to grow (from the 2026 "How much food" sheet) ---------- */
/* kg a year = portion × meals a week × weeks you eat it ÷ 1000 × 1.2 buffer; space = kg ÷ yield per m² */
const BUFFER = 1.2, EXTRAS = [[1, "None"], [1.2, "A little"], [1.4, "Plenty"]], extraOf = () => P.extra || BUFFER;
/* cut-and-come-again leaves: about 100 plants a m², and the first cut comes a fortnight sooner */
const amtOf = id => (wantOf(id) || {}).amt;
const isCut = (c, a) => c.id in CUT_LEAF && (a && a.cut != null ? !!a.cut : CUT_LEAF[c.id]);
function density(c, a){ if(isCut(c, a)) return 100; return c.ppm || 1e4 / (c.sp * (c.sp >= 25 ? c.sp : 30)); }
const multiOf = id => isCut(CROP[id], amtOf(id)) ? 4 : MULTI[id];
const stdPortion = c => Math.max(5, Math.round(c.std * (P.people || 2) / 5) * 5);
function defaultAmount(c){
  if(c.flower) return {pw:1, n:10, por:0, use:0};
  if(c.perennial) return {pw:1, por:stdPortion(c), use:0};
  const a = {pw:c.eat[1], por:stdPortion(c), use:c.keep && c.uses.length ? 1 : 0};
  /* storing for winter: pick the way of keeping it that lasts longest; most from the space: cut-and-come-again leaves */
  if(P.goals && (P.goals.aims || []).includes("store") && c.uses.length){ let best = 0; c.uses.forEach((u, i) => { if(u[1] > (c.uses[best] || [0, 0])[1]) best = i; }); a.use = best + 1; }
  if(P.goals && (P.goals.aims || []).includes("most") && c.id in CUT_LEAF) a.cut = 1;
  return a;
}
/* the crop chooser's groups: easiest veg first, then cut flowers, then crops you added from a seed packet */
const GROUPS = () => LEVELS.concat([["flowers", "Cut flowers", "For the vase: annuals, bulbs and tubers that flower all the more for being cut."]], CROPS.some(c => c.level === "own") ? [["own", "Your own crops", "Added from a seed packet."]] : []);
function weeksOf(c, a){ if(a.use == null && a.weeks) return a.weeks; const u = a.use > 0 ? c.uses[a.use - 1] : null; return Math.min(52, c.fresh + (u ? Math.round(u[1] * 4.33) : 0)); }
/* kg wanted, the space it needs, and how many sowings to spread it over */
function amountPlan(c, a){
  if(c.flower){ const n = a.n || 10, sowings = c.succ ? clamp(c.sowings || 2, 1, 4) : 1, area = n / density(c, a); return {weeks:c.hw, kg:0, area, each:area / sowings, sowings, plants:Math.max(1, Math.round(n / sowings))}; }
  const weeks = weeksOf(c, a), kg = a.por * a.pw * weeks / 1000 * extraOf(), y = a.yield || c.eat[3] || 2;
  let sowings = 1;
  if(c.succ) sowings = clamp(Math.ceil(Math.min(weeks, c.fresh) / Math.max(1, c.hw)), 1, c.sowings || 3);
  const area = kg / y, each = area / sowings;
  return {weeks, kg, area, each, sowings, plants:Math.max(1, Math.round(each * density(c, a)))};
}
const STYLE_TEXT = {pick:"Picked little and often over several weeks", bulk:"Harvested in one go, then stored", ground:"Stays in the ground: lift it as you need it"};

/* ---------- what you want to grow, and putting it in the beds ---------- */
const wantOf = id => (P.wants || []).find(w => w.crop === id);
function ensureWant(id, variety){ let w = wantOf(id); if(!w){ w = {crop:id, variety:variety || "", amt:defaultAmount(CROP[id])}; P.wants.push(w); } return w; }
const started = p => Object.keys(p.done || {}).length > 0;
const kept = p => !p.m || p.pin || started(p);
const areaOf = p => p.area || (bedById(p.bed) ? partArea(bedById(p.bed)) * parts(p).length : 0);
/* rebuild the planner's own sowings of one crop; sowings you moved or started stay put */
/* square metres first: until the owner puts crops in beds (P.autoPlace), sowings are planned with their area but no bed */
const placing = () => P.autoPlace !== false;
const varsOf = w => w && w.vars && w.vars.length > 1 ? w.vars : (w && w.variety ? [{name:w.variety, share:1}] : []);
const varTotal = w => varsOf(w).reduce((a, v) => a + (+v.share || 0), 0) || 1;
const varPct = (w, v) => Math.round((+v.share || 0) / varTotal(w) * 100);
/* the planner's own sowing of a crop that's already behind us. Changing an amount later in the year keeps its dates, as it may well have been sown and not ticked */
const pastSowing = id => P.plants.filter(p => p.crop === id && !kept(p) && datesOf(p).sow < thisWeek).sort((a, b) => datesOf(a).sow < datesOf(b).sow ? -1 : 1)[0];
function replanCrop(id, keepOld, was){
  const w = wantOf(id); if(!w) return; const c = CROP[id]; if(!keepOld) was = pastSowing(id);
  if(!keepOld) P.plants = P.plants.filter(p => p.crop !== id || kept(p));
  const mine = P.plants.filter(p => p.crop === id);
  const r = amountPlan(c, w.amt); if(!w.amt.pw) return;
  let left = r.area - mine.reduce((a, p) => a + areaOf(p), 0); if(left < r.area * 0.15) return;
  const first = newPlant(id); first.variety = w.variety; first.m = true; if(was) Object.assign(first, {month:was.month, half:was.half, yr:was.yr});
  const want = Math.max(1, r.sowings - mine.length);
  const list = sowingsFor(first, r.sowings).filter(q => !mine.some(p => Math.abs(daysBetween(datesOf(p).sow, datesOf(q).sow)) < 14)).slice(0, want);
  const each = left / list.length;
  const vs = varsOf(w), tot = varTotal(w);
  list.forEach(q => { (vs.length > 1 ? vs : [null]).forEach((v, k) => { const qq = k ? Object.assign(JSON.parse(JSON.stringify(q)), {id:uid("p"), done:{}}) : q, ar = v ? each * (+v.share || 0) / tot : each; if(v) qq.variety = v.name; if(ar <= 0) return; qq.m = true; P.plants.push(qq); if(!placing()){ qq.area = Math.round(ar * 100) / 100; delete qq.auto; return; } if(!placeShifted(qq, ar)) placeAll(qq, ar).forEach(x => x.m = true); }); });
}
/* if a sowing has no room on its date, try a fortnight or a month either side, within the crop's sowing months */
function placeShifted(q, area){
  const s0 = findSpace(q, area); if(s0.bed && s0.got >= area * 0.8) return false;
  const c = CROP[q.crop], keep = {month:q.month, half:q.half, yr:q.yr}, idx0 = (q.month - 1) * 2 + (q.half === "b" ? 1 : 0) + q.yr * 24;
  for(const off of [1, -1, 2, -2, 3, 4]){
    const i = idx0 + off, yr = Math.floor(i / 24), m = Math.floor((i - yr * 24) / 2) + 1, half = i % 2 ? "b" : "a";
    if(!sowOK(c, m)) continue; Object.assign(q, {month:m, half, yr});
    if(datesOf(q).sow < thisWeek) continue;
    const sp = findSpace(q, area); if(sp.bed && sp.got >= Math.min(area * 0.8, s0.got + 0.01) && sp.got > s0.got){ placeAll(q, area).forEach(x => x.m = true); return true; }
  }
  Object.assign(q, keep); return false;
}
/* clear every planner-made sowing, then place the biggest crops first so small ones fill the gaps */
function fillAll(){
  const ids = P.wants.map(w => w.crop), was = {}; ids.forEach(id => { was[id] = pastSowing(id); });
  P.plants = P.plants.filter(p => !ids.includes(p.crop) || kept(p));
  ids.slice().sort((a, b) => amountPlan(CROP[b], wantOf(b).amt).area - amountPlan(CROP[a], wantOf(a).amt).area).forEach(id => replanCrop(id, true, was[id]));
}
const readyArea = () => P.beds.filter(b => prepOf(b) >= 3 && !b.future).reduce((a, b) => a + bedArea(b), 0);
function issuesOf(id){ const seen = new Set(), out = []; P.plants.filter(p => p.crop === id).forEach(p => { if(!bedById(p.bed) && placing()){ const t = "A sowing (" + fmt(datesOf(p).sow) + ") has no space yet"; if(!seen.has(t)){ seen.add(t); out.push(["bad", t]); } } checks(p).forEach(x => { const t = x[1].replace(/ before \d+ \w+$/, ""); if(!seen.has(t)){ seen.add(t); out.push([x[0], t]); } }); }); return out; }

function amountControls(c, a){
  if(c.flower){ const n = a.pw ? a.n || 10 : 0; return '<div class="amount"><div><span class="small muted">How many plants</span><div class="chips">' + [0, 5, 10, 20, 40].map(v => '<button class="chip" data-act="amt" data-crop="' + c.id + '" data-k="' + (v ? "n" : "pw") + '" data-v="' + v + '" aria-pressed="' + (n === v) + '">' + (v || "None") + "</button>").join("") + '<input type="number" min="1" class="chip-num" data-fn="' + c.id + '" value="' + (n && ![5, 10, 20, 40].includes(n) ? n : "") + '" placeholder="Other" aria-label="Another number of plants"></div></div>' + (c.stems ? '<p class="small muted">Roughly ' + esc(c.stems) + ".</p>" : "") + "</div>"; }
  const chip = (k, v, label) => '<button class="chip" data-act="amt" data-crop="' + c.id + '" data-k="' + k + '" data-v="' + v + '" aria-pressed="' + (a[k] === v) + '">' + label + "</button>";
  const useOpts = [[0, "Eat fresh <small>" + c.fresh + " wks</small>"]].concat(c.uses.map((u, i) => [i + 1, esc(u[2] || u[0]) + " <small>+" + u[1] + " months</small>"]));
  return '<div class="amount"><div class="por"><label class="small muted" for="por-' + c.id + '">One portion</label><span><input type="number" min="5" step="10" id="por-' + c.id + '" data-por="' + c.id + '" value="' + a.por + '"> g</span><span class="small">' + (a.por === stdPortion(c) ? "standard portion: " + c.std + " g a person" : '<button class="linkish" data-act="por-std" data-crop="' + c.id + '">Use the standard ' + stdPortion(c) + " g</button>") + (c.portion ? '<span class="muted"> · for two, roughly ' + esc(c.portion.replace(/^about /, "")) + "</span>" : "") + "</span></div>" +
    '<div><span class="small muted">Meals a week</span><div class="chips">' + [0, 0.5, 1, 2, 3].map(v => chip("pw", v, v === 0 ? "None" : v === 0.5 ? "½" : String(v))).join("") + '</div></div>' +
    (a.pw && c.id in CUT_LEAF ? '<div><span class="small muted">How you’ll grow it</span><div class="chips">' + [[0, "Whole plants <small>" + c.sp + " cm apart</small>"], [1, "Cut-and-come-again <small>" + (inFeet() ? "about 9 a sq ft" : "about 100 a m²") + "</small>"]].map(x => '<button class="chip" data-act="amt" data-crop="' + c.id + '" data-k="cut" data-v="' + x[0] + '" aria-pressed="' + (isCut(c, a) === !!x[0]) + '">' + x[1] + "</button>").join("") + "</div></div>" : "") +
    (a.pw ? '<div><span class="small muted">How you’ll keep it</span><div class="chips">' + useOpts.map(u => chip("use", u[0], u[1])).join("") + "</div></div>" : "") + "</div>";
}
/* ---------- harvest log: what you actually picked, and what that says about your yields ---------- */
const kgTxt = g => g >= 1000 ? r1(g / 1000) + " kg" : Math.round(g) + " g";
const logsOf = (id, yr) => (P.harvests || []).filter(h => h.crop === id && (yr == null || h.date.slice(0, 4) === String(yr)));
/* finished plantings and the harvests that belong to them (linked, or picked while it was cropping) */
function myYield(id){
  const hs = logsOf(id), done = P.plants.filter(p => p.crop === id && bedById(p.bed) && (datesOf(p).clear <= today || (p.done || {}).clear));
  let g = 0, area = 0;
  done.forEach(p => { const d = datesOf(p); const mine = hs.filter(h => h.plant === p.id || (!h.plant && h.date >= addWeeks(d.harvest, -2) && h.date <= addWeeks(d.clear, 2))); const got = mine.reduce((a, h) => a + h.g, 0); if(got){ g += got; area += areaOf(p); } });
  return g >= 300 && area > 0 ? {kgm2:r1(g / 1000 / area), g, area} : null;
}
function harvestLine(c, w){
  if(c.flower) return "";
  if(!logsOf(c.id).length && !w.amt.yield && !P.plants.some(p => p.crop === c.id && bedById(p.bed) && datesOf(p).harvest <= addWeeks(today, 1))) return "";
  const yr = P.year, got = logsOf(c.id, yr).reduce((a, h) => a + h.g, 0), r = amountPlan(c, w.amt), my = myYield(c.id);
  if(!got && !my && !w.amt.yield) return '<p class="small cc-log"><button class="linkish" data-act="log" data-crop="' + c.id + '">Log a harvest</button></p>';
  return '<p class="small cc-log">' + (got ? "Picked so far in " + yr + ": <b>" + kgTxt(got) + "</b>" + (w.amt.pw ? " of about " + r1(r.kg) + " kg planned" : "") + ". " : "") + '<button class="linkish" data-act="log" data-crop="' + c.id + '">Log a harvest</button>' +
    (w.amt.yield ? '<br>Planning with your own yield, ' + yieldTxt(w.amt.yield) + " (the guide says " + yieldTxt(c.eat[3]) + '). <button class="linkish" data-act="yield-guide" data-crop="' + c.id + '">Use the guide’s</button>' : my && Math.abs(my.kgm2 - c.eat[3]) / c.eat[3] > 0.15 ? '<br>Your ' + esc(c.name.toLowerCase()) + " gave " + yieldTxt(my.kgm2) + " (" + kgTxt(my.g) + " from " + areaTxt(my.area) + "); the guide says " + yieldTxt(c.eat[3]) + '. <button class="linkish" data-act="yield-mine" data-crop="' + c.id + '" data-y="' + my.kgm2 + '">Plan with mine</button>' : "") + "</p>";
}
function logSheet(cropId, plantId){
  const ids = Array.from(new Set((P.wants || []).map(w => w.crop).concat(P.plants.map(p => p.crop)))).filter(id => CROP[id] && !CROP[id].gm && !CROP[id].flower).sort((a, b) => CROP[a].name.localeCompare(CROP[b].name));
  ED = {type:"log", crop:cropId || ids[0] || "", plant:plantId || "", unit:"g"};
  sheet("Log a harvest",
    '<p class="small muted" style="margin-bottom:12px">Weigh what you pick, even roughly. Over a season the planner learns how much your plot really gives, and plans next year with your own figures.</p>' +
    '<div class="field"><label for="lg-crop">Crop</label><select id="lg-crop">' + ids.map(id => '<option value="' + id + '"' + (id === ED.crop ? " selected" : "") + ">" + esc(CROP[id].name) + "</option>").join("") + "</select></div>" +
    '<div class="grid2"><div class="field"><label for="lg-amt">How much</label><div class="row" style="gap:6px;flex-wrap:nowrap"><input type="number" id="lg-amt" min="0" step="any" inputmode="decimal" style="flex:1;min-width:0"><div class="seg" id="lg-unit"><button data-act="lg-unit" data-u="g" aria-pressed="true">g</button><button data-act="lg-unit" data-u="kg" aria-pressed="false">kg</button></div></div></div><div class="field"><label for="lg-date">Picked on</label><input type="date" id="lg-date" value="' + today + '"></div></div>' +
    '<div class="field"><label for="lg-plant">From</label><select id="lg-plant"></select></div><div id="lg-recent"></div>',
    '<span style="flex:1"></span><button class="btn" data-act="lg-save" data-more="1">Save, log another</button><button class="btn primary" data-act="lg-save">Save</button>');
  logPlants();
}
function logPlants(){
  const id = $("#lg-crop").value, ps = P.plants.filter(p => p.crop === id && bedById(p.bed)).sort((a, b) => datesOf(a).harvest < datesOf(b).harvest ? -1 : 1);
  const now = ps.find(p => { const d = datesOf(p); return d.harvest <= addWeeks(today, 2) && today <= addWeeks(d.clear, 2); });
  $("#lg-plant").innerHTML = '<option value="">Not sure which</option>' + ps.map(p => '<option value="' + p.id + '"' + ((ED.plant ? ED.plant === p.id : now === p) ? " selected" : "") + ">" + esc(whereText(p)) + " · sown " + fmt(datesOf(p).sow) + "</option>").join("");
  const hs = logsOf(id).slice().sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 6), tot = logsOf(id, P.year).reduce((a, h) => a + h.g, 0);
  $("#lg-recent").innerHTML = hs.length ? '<p class="label" style="margin:12px 0 6px">Logged ' + (tot ? "this year: " + kgTxt(tot) : "") + '</p><ul class="log-list">' + hs.map(h => "<li><span>" + fmt(h.date) + " " + h.date.slice(0, 4) + "</span><b>" + kgTxt(h.g) + '</b><button class="btn small ghost danger" data-act="lg-del" data-id="' + h.id + '" aria-label="Delete this entry">×</button></li>').join("") + "</ul>" : "";
}
function logSave(more){
  const id = $("#lg-crop").value, v = +$("#lg-amt").value; if(!id || !(v > 0)){ $("#lg-amt").focus(); toast("Type how much you picked"); return; }
  const g = Math.round(ED.unit === "kg" ? v * 1000 : v), date = $("#lg-date").value || today;
  change(() => { P.harvests = P.harvests || []; P.harvests.push({id:uid("h"), crop:id, date, g, plant:$("#lg-plant").value || ""}); }, "Logged " + kgTxt(g) + " of " + CROP[id].name.toLowerCase());
  if(more){ $("#lg-amt").value = ""; $("#lg-amt").focus(); logPlants(); } else closeSheet();
}

/* ---------- your own crops: typed in from the back of a seed packet ---------- */
/* turn packet months into the same shape as the guide's crops */
const mDiff = (a, b) => ((b - a) % 12 + 12) % 12;
function buildOwn(d){
  const indoor = d.indoor || [], outdoor = d.outdoor || [], plant = d.plant || [], har = d.har || [], first = ms => ms.length ? monthSpanFirst(ms) : null;
  const sow = Array.from(new Set(indoor.concat(outdoor))).sort((a, b) => a - b);
  const fi = first(indoor), fp = first(plant), fo = first(outdoor), fh = first(har);
  const tp = indoor.length ? Math.max(3, Math.round((fp ? mDiff(fi, fp) || 1 : 1.3) * 4.33)) : 0;
  const start = indoor.length ? (fp || ((fi + Math.round(tp / 4.33) - 1) % 12) + 1) : fo;
  const th = fh && start ? Math.max(3, Math.round((mDiff(start, fh) || 1) * 4.33)) : 8;
  const hw = Math.max(2, Math.round(Math.max(1, har.length) * 4.33));
  const kind = d.kind || "veg", fam = kind === "flower" ? "flowers" : kind === "herb" ? "herbs" : (d.fam || "other");
  const c = {id:d.id, name:d.name, fam, how:indoor.length ? "module" : "direct", sp:+d.sp || 30, th, hw, tender:!!d.tender, own:true, flower:kind === "flower",
    huw:{sow, cov:indoor.filter(m => !outdoor.includes(m)), tp:indoor.length ? [tp, tp] : null, har, harCov:[]},
    tip:"Your own crop, from the seed packet" + (d.note ? ": " + d.note : "."), level:"own", eat:[80, 1, hw, kind === "flower" ? 2 : 2], keep:0, follows:[], timing:"",
    style:"pick", portion:"", fresh:hw, uses:[], std:80, sun:"any"};
  return c;
}
/* the first month of a run that may wrap round the new year */
function monthSpanFirst(ms){ const o = Array.from(new Set(ms)).sort((a, b) => a - b); if(o.length >= 12) return 1; let gap = -1, at = 0; o.forEach((m, i) => { const g = (o[(i + 1) % o.length] - m + 12) % 12; if(g > gap){ gap = g; at = (i + 1) % o.length; } }); return o[at]; }
function registerOwn(list){ (list || []).forEach(d => { const c = buildOwn(d), i = CROPS.findIndex(x => x.id === c.id); if(i >= 0) CROPS[i] = c; else CROPS.push(c); CROP[c.id] = c; }); }
const KINDS = [["veg", "Vegetable"], ["flower", "Cut flower"], ["herb", "Herb"]];
function packetSheet(opts){
  opts = opts || {}; const d0 = opts.id ? (P.custom || []).find(x => x.id === opts.id) : null;
  const d = d0 ? JSON.parse(JSON.stringify(d0)) : {id:"", kind:opts.kind || "veg", name:opts.name || "", variety:opts.variety || "", indoor:[], outdoor:[], plant:[], har:[], sp:"", tender:false, seeds:opts.seeds || ""};
  ED = {type:"packet", d, back:opts.back || null};
  const months = f => '<div class="mgrid" role="group">' + MON.map((m, i) => '<button class="mchip" data-act="pk-m" data-f="' + f + '" data-m="' + (i + 1) + '" aria-pressed="' + d[f].includes(i + 1) + '" aria-label="' + MONTH[i] + '">' + m + "</button>").join("") + "</div>";
  sheet(d0 ? "Packet details: " + d.name : "Add a crop from its seed packet",
    '<p class="small muted" style="margin-bottom:12px">Copy what’s on the back of the packet. Tap the months for each line; leave a line blank if the packet doesn’t mention it.</p>' +
    '<div class="field"><span class="label">What is it?</span><div class="chips" style="margin-top:6px">' + KINDS.map(k => '<button class="chip" data-act="pk-kind" data-k="' + k[0] + '" aria-pressed="' + (d.kind === k[0]) + '">' + k[1] + "</button>").join("") + "</div></div>" +
    '<div class="grid2"><div class="field"><label for="pk-name">Name</label><input type="text" id="pk-name" value="' + esc(d.name) + '" placeholder="e.g. Shallots from seed"></div><div class="field"><label for="pk-var">Variety</label><input type="text" id="pk-var" value="' + esc(d.variety) + '" placeholder="e.g. Zebrune"></div></div>' +
    '<div class="field"><span class="label">Sow indoors <span class="muted small">(or under cover)</span></span>' + months("indoor") + "</div>" +
    '<div class="field"><span class="label">Sow outdoors <span class="muted small">(straight in the ground)</span></span>' + months("outdoor") + "</div>" +
    '<div class="field"><span class="label">Plant out</span>' + months("plant") + "</div>" +
    '<div class="field"><span class="label" id="pk-har-l">' + (d.kind === "flower" ? "Flowers" : "Harvest") + "</span>" + months("har") + "</div>" +
    '<div class="grid2"><div class="field"><label for="pk-sp">Space between plants (cm)</label><input type="number" id="pk-sp" min="2" value="' + esc(d.sp) + '" placeholder="e.g. 20"></div><div class="field"><label for="pk-seeds">Seeds in the packet</label><input type="number" id="pk-seeds" min="0" value="' + esc(d.seeds) + '" placeholder="if it says"></div></div>' +
    '<label class="small" style="display:flex;gap:8px;align-items:center;margin:4px 0 12px"><input type="checkbox" id="pk-tender"' + (d.tender ? " checked" : "") + "> Frost-tender: the packet says plant out after the last frost</label>" +
    '<div id="pk-sum"></div>',
    '<button class="btn" data-act="pk-cancel">' + (opts.back ? "Back to my order" : "Cancel") + '</button><span style="flex:1"></span><button class="btn primary" data-act="pk-save">' + (d0 ? "Save" : "Add this crop") + "</button>", true);
  pkSum();
}
function readPacket(){ const d = ED.d; d.name = $("#pk-name").value.trim(); d.variety = $("#pk-var").value.trim(); d.sp = Math.round(+$("#pk-sp").value || 0) || ""; d.seeds = Math.round(+$("#pk-seeds").value || 0) || ""; d.tender = $("#pk-tender").checked; return d; }
function pkSum(){
  const d = readPacket(), el = $("#pk-sum"); if(!el) return;
  const sowMs = d.indoor.concat(d.outdoor);
  if(!sowMs.length || !d.har.length){ el.innerHTML = '<p class="small muted">Tap at least one sowing month and one ' + (d.kind === "flower" ? "flowering" : "harvest") + " month.</p>"; return; }
  const c = buildOwn(Object.assign({}, d, {id:"preview"})), firstSow = monthSpanFirst(sowMs);
  el.innerHTML = '<p class="note small">' + (d.indoor.length ? "Sow indoors " + monthSpan(d.indoor) + (d.plant.length ? ", plant out " + monthSpan(d.plant) : ", plant out about " + c.huw.tp[0] + " weeks later") : "") + (d.indoor.length && d.outdoor.length ? "; or s" : d.outdoor.length ? "S" : "") + (d.outdoor.length ? "ow outdoors " + monthSpan(d.outdoor) : "") + ". " + (d.kind === "flower" ? "Flowers " : "Ready ") + monthSpan(d.har) + ": about " + Math.round(((c.huw.tp ? c.huw.tp[0] : 0) + c.th)) + " weeks from sowing" + (d.tender ? ", once the frosts are over" : "") + ".</p>";
}
function savePacket(){
  const d = readPacket();
  if(!d.name){ $("#pk-name").focus(); toast("Give it a name"); return; }
  if(!(d.indoor.length || d.outdoor.length) || !d.har.length){ toast("Tap at least one sowing month and one " + (d.kind === "flower" ? "flowering" : "harvest") + " month"); return; }
  const isNew = !d.id; if(isNew) d.id = "own-" + uid("").slice(-8);
  const back = ED.back;
  change(() => {
    P.custom = P.custom || []; const i = P.custom.findIndex(x => x.id === d.id); if(i >= 0) P.custom[i] = d; else P.custom.push(d);
    registerOwn([d]);
    if(!back){ const w = ensureWant(d.id, d.variety); if(isNew && d.seeds) w.seeds = +d.seeds; if(P.beds.length) replanCrop(d.id); }
  }, isNew ? d.name + " added to your crops" : "Packet details saved");
  if(back){ const r = back.rows[back.row]; r.crop = d.id; r.variety = r.variety || d.variety; if(!r.seeds && d.seeds) r.seeds = +d.seeds; r.use = true; orderSheet(back.rows); return; }
  closeSheet(); view = "crops"; render();
}

/* ---------- seeds: how many to sow, and what you've got ---------- */
/* direct sowings are thinned, so sow about twice what you need; in modules allow a third extra for failures; sets, cloves and tubers almost all grow */
const seedWord = c => c.id === "fl-tulip" ? ["bulb", "bulbs"] : c.id === "fl-dahlia" ? ["tuber", "tubers"] : /^potato/.test(c.id) ? ["seed potato", "seed potatoes"] : c.id === "garlic" ? ["clove", "cloves"] : c.id === "oca" ? ["tuber", "tubers"] : c.how === "sets" ? ["set", "sets"] : ["seed", "seeds"];
function seedsFor(c, r){ const plants = r.plants * r.sowings; const f = c.how === "sets" ? 1.1 : c.how === "direct" ? 2 : 1.3; return {plants, seeds:Math.ceil(plants * f)}; }
const packetSeeds = v => { const m = /(\d[\d,]*)/.exec((v && v.seeds) || ""); return m ? +m[1].replace(/,/g, "") : 0; };
function seedLine(c, w, r){
  if(!w.amt.pw) return ""; const n = seedsFor(c, r), word = seedWord(c), have = w.seeds || 0;
  let t = "Sow about <b>" + plural(n.seeds, word[0], word[1]) + "</b> for " + plural(n.plants, "plant") + (c.how === "sets" ? "" : c.how === "direct" ? " (sown thinly, then thinned)" : " (a few spare for gaps)") + ". ";
  if(have) t += have >= n.seeds * 3 ? "You have " + have + ": plenty, with some left for next year." : have >= n.seeds ? "You have " + have + ": enough." : '<span class="bad">You have ' + have + ": about " + (n.seeds - have) + " short.</span>";
  else { const v = RS.find(x => x.crop === c.id && x.name === w.variety) || null, pk = packetSeeds(v); if(pk) t += "A Real Seeds packet of " + esc(v.name) + " has about " + pk + (pk >= n.seeds ? ": one is enough." : ": you’d need " + Math.ceil(n.seeds / pk) + " packets."); }
  return '<div class="seed-line small"><p>' + t + '</p><label>' + esc(word[1][0].toUpperCase() + word[1].slice(1)) + ' you have <input type="number" min="0" data-seeds="' + c.id + '" value="' + (have || "") + '" placeholder="0"></label>' + (w.packets && w.packets.length ? '<span class="muted"> · ' + esc(w.packets.join(", ")) + "</span>" : "") + "</div>";
}
/* paste a seed order: match each line to a Real Seeds variety, or failing that to a crop name */
const ALIAS = {"courgette":"courgettes","zucchini":"courgettes","tomato":"tomatoes","broad bean":"bean-broad","fava":"bean-broad","runner bean":"bean-runner","french bean":"bean-bush","dwarf bean":"bean-bush","bush bean":"bean-bush","climbing bean":"bean-climbing","climbing french":"bean-climbing","pea":"peas","mangetout":"peas","sugar snap":"peas","onion set":"onions-sets","onion":"onions-seed","leek":"leeks","carrot":"carrots","parsnip":"parsnips","squash":"squash-winter","pumpkin":"squash-winter","summer squash":"squash-summer","cucumber":"cucumbers","pepper":"peppers","chilli":"peppers","chili":"peppers","kale":"kale","cavolo nero":"kale","cavolo":"kale","borecole":"kale","cabbage":"cabbage-summer","spring cabbage":"cabbage-spring","savoy":"cabbage-winter","brussels":"sprouts","sprout":"sprouts","broccoli":"calabrese","calabrese":"calabrese","sprouting":"psb-early","spinach":"spinach","chard":"chard","beetroot":"beetroot","beet":"beetroot","radish":"radish","winter radish":"radish-winter","mooli":"radish-winter","lettuce":"lettuce","rocket":"rocket","garlic":"garlic","shallot":"shallots","potato":"potato-main","first early":"potato-early","second early":"potato-second","sweetcorn":"sweetcorn","sweet corn":"sweetcorn","turnip":"turnips","swede":"swede","celeriac":"celeriac","celery":"celery","fennel":"fennel","kohl rabi":"kohlrabi","kohlrabi":"kohlrabi","pak choi":"pak-choi","bok choy":"pak-choi","mizuna":"mustards","mibuna":"mustards","mustard":"mustards","coriander":"coriander","cilantro":"coriander","dill":"dill","parsley":"parsley","basil":"basil","aubergine":"aubergine","eggplant":"aubergine","cauliflower":"cauliflower","spring onion":"spring-onion","salad onion":"spring-onion","scallion":"spring-onion","chicory":"chicory","radicchio":"chicory","endive":"chicory","chinese cabbage":"napa","oca":"oca","salsify":"salsify",
  /* everyday names */
  "spud":"potato-main","tattie":"potato-main","tom":"tomatoes","green bean":"bean-bush","string bean":"bean-bush","haricot":"bean-bush","pole bean":"bean-climbing","borlotti":"bean-climbing","mange tout":"peas","snow pea":"peas","snap pea":"peas","petit pois":"peas","purple sprouting":"psb-early","purple sprouting broccoli":"psb-early","psb":"psb-early","tenderstem":"calabrese","romanesco":"cauliflower","spring green":"cabbage-spring","red cabbage":"cabbage-summer","salad":"lettuce","salad leaf":"lettuce","salad leaves":"lettuce","mixed leaves":"lettuce","arugula":"rocket","rainbow chard":"chard","perpetual spinach":"chard","bell pepper":"peppers","sweet pepper":"peppers","capsicum":"peppers","chilli pepper":"peppers","chili pepper":"peppers","jalapeno":"peppers","marrow":"courgettes","patty pan":"squash-summer","butternut":"squash-winter","winter squash":"squash-winter","gherkin":"cucumbers","corn on the cob":"sweetcorn","neep":"swede","rutabaga":"swede","daikon":"radish-winter","winter cabbage":"cabbage-winter","savoy cabbage":"cabbage-winter","celery root":"celeriac","bulb fennel":"fennel","pot marigold":"fl-calendula"};
/* named in a list, but not in the guide: say so, rather than guess at something that sounds like it */
const NOT_IN = ["sweet potato","artichoke","globe artichoke","jerusalem artichoke","asparagus","mint","sage","thyme","rosemary","oregano","chive","garlic chive","wild garlic","lemon balm","tarragon","apple","pear","plum","cherry","damson","fig","grape","blackcurrant","redcurrant","whitecurrant","currant","blackberry","loganberry","tayberry","cape gooseberry","okra","methi","fenugreek","melon","watermelon","watercress","cress","corn salad","lamb’s lettuce","pea shoot","horseradish","horse radish","yacon","soya bean","edamame","marigold","nasturtium","borage","lavender","sea kale","sorrel","tomatillo","quinoa","welsh onion","tree onion"];
/* words are compared by their stems, so "potatoes", "Potato" and "chillies", "chilli" all match */
const stem = w => { w = w.normalize("NFD").replace(/[\u0300-\u036f’'`]/g, "").toLowerCase(); if(w.length > 3) w = /(oes|shes|ches|xes|ies)$/.test(w) ? w.slice(0, -2) : /(ss|us)$/.test(w) ? w : /s$|oe$/.test(w) ? w.slice(0, -1) : w; return w.replace(/y$/, "i"); };
const wordsOf = t => Array.from(String(t).matchAll(/[\p{L}\p{N}’'`]+/gu), m => ({a:m.index, z:m.index + m[0].length, s:stem(m[0])})).filter(x => x.s);
const stemsOf = t => wordsOf(t).map(x => x.s);
const sameName = (a, b) => stemsOf(a).join(" ") === stemsOf(b).join(" ");
const findRun = (ws, pat) => { for(let i = 0; pat.length && i + pat.length <= ws.length; i++) if(pat.every((p, k) => ws[i + k].s === p)) return i; return -1; };
const longest = l => l.reduce((a, x) => !a || x.len > a.len ? x : a, null);
const RS_WORDS = RS.map(v => ({v, w:stemsOf(v.name)})).map(x => Object.assign(x, {len:x.w.join("").length})).filter(x => x.len > 2);
/* every name we know a crop by: our own names and everyday ones */
let NAMES = null, namesFor = 0;
function cropNames(){
  if(NAMES && namesFor === CROPS.length) return NAMES;
  const all = {}; NOT_IN.forEach(n => { all[n] = ""; }); Object.assign(all, ALIAS); CROPS.filter(c => !c.gm).forEach(c => { all[c.name.toLowerCase().replace(/\s*\(.*\)/, "")] = c.id; });
  namesFor = CROPS.length; return NAMES = Object.keys(all).map(n => ({id:all[n], w:stemsOf(n)})).map(x => Object.assign(x, {len:x.w.join("").length})).sort((a, b) => b.len - a.len);
}
/* how many letters need changing to turn one word into another (two swapped letters count as one) */
function editsApart(a, b){ const d = Array.from({length:a.length + 1}, (_, i) => [i]); for(let j = 1; j <= b.length; j++) d[0][j] = j; for(let i = 1; i <= a.length; i++) for(let j = 1; j <= b.length; j++){ d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if(i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); } return d[a.length][b.length]; }
/* prices, packet counts and seed counts, taken out of a line before looking for names in it */
function takeNumbers(raw){
  let t = " " + raw + " ", qty = 1, seeds = 0;
  t = t.replace(/[£$€]\s*\d+(?:\.\d\d)?/g, " ").replace(/\b\d+(?:\.\d\d)?\s*(?:gbp|p)\b/gi, " ").replace(/\b\d+\.\d\d\b/g, " ");
  const q = /(?:qty|quantity)\s*:?\s*(\d+)|(?:^|\s)(\d+)\s*x\s|\sx\s*(\d+)\b|\b(\d+)\s*(?:packets?|pkts?|packs?)\b/i.exec(t); if(q){ qty = +(q[1] || q[2] || q[3] || q[4]) || 1; t = t.replace(q[0], " "); }
  const n = /(\d[\d,]*)\s*(?:seeds?|sds|cloves|sets|tubers|bulbs|plants|plugs|crowns|runners|canes|bushes)\b/i.exec(t); if(n){ seeds = +n[1].replace(/,/g, ""); t = t.replace(n[0], " "); }
  return {t:t.replace(/^\s*\d+\s+(?=\p{L})/u, " "), qty, seeds};
}
const FILLER = /(^|[^\p{L}])(?:seeds?|sets?|tubers?|bulbs?|plants?|plugs?|organic|packets?|pkts?|packs?|variety|f1|mixed|some|few|and|of)(?![\p{L}])/giu;
/* one crop, as someone might write it: which crop, which variety, how many seeds. `word` means the crop itself was named, not only a variety */
function readCrop(raw){
  const {t, qty, seeds} = takeNumbers(raw), ws = wordsOf(t), has = (...l) => l.some(x => ws.some(w => w.s === x)), known = ws.length ? cropNames() : [];
  let cm = known.find(x => findRun(ws, x.w) >= 0) || null, id = cm ? cm.id : "";
  /* a likely slip of the finger, if nothing matches as it stands */
  if(!cm){ let near = null; ws.forEach((w, i) => { if(w.s.length < 6) return; known.forEach(x => { if(x.w.length > 1 || !x.id || x.w[0].length < 5) return; const d = editsApart(w.s, x.w[0]); if(d <= (w.s.length < 8 ? 1 : 2) && (!near || d < near.d)) near = {d, i, x}; }); }); if(near){ ws[near.i].s = near.x.w[0]; cm = near.x; id = cm.id; } }
  const spud = POTATOES.map(p => ({id:p[0], name:p[1].find(n => findRun(ws, stemsOf(n)) >= 0)})).find(p => p.name);
  if(/^potato-/.test(id)) id = has("second") ? "potato-second" : has("first", "earli", "new") ? "potato-early" : has("main", "maincrop") ? "potato-main" : spud ? spud.id : id;
  if(id === "onions-seed" && /\bsets?\b/i.test(raw)) id = "onions-sets";
  let rv = longest(RS_WORDS.filter(x => CROP[x.v.crop] && findRun(ws, x.w) >= 0)); if(rv && cm && (!id || CROP[rv.v.crop].fam !== CROP[id].fam || (id === "onions-sets" && rv.v.crop !== id))) rv = null;
  if(rv) return {line:raw, crop:rv.v.crop, variety:rv.v.name, rs:true, word:!!cm, seeds:(seeds || packetSeeds(rv.v)) * qty, sure:true};
  if(!cm && spud) return {line:raw, crop:spud.id, variety:spud.name, word:false, seeds:seeds * qty, sure:true};
  if(!id) return {line:raw, crop:"", variety:"", word:!!cm, known:!!cm, seeds:seeds * qty, sure:false};
  /* what's left once the crop's own names and the small words are gone is the variety */
  let v = t; const cut = w => { const l = wordsOf(v); for(let i = findRun(l, w); i >= 0; i = findRun(l, w)){ v = v.slice(0, l[i].a) + " ".repeat(l[i + w.length - 1].z - l[i].a) + v.slice(l[i + w.length - 1].z); l.splice(i, w.length); } };
  if(ws.some(w => w.s === cm.w[0]) && !wordsOf(t).some(w => w.s === cm.w[0])) v = v.split(/\s+/).filter(x => !x || editsApart(stem(x), cm.w[0]) > 2).join(" ");
  known.filter(x => x.id && CROP[x.id].fam === CROP[id].fam).forEach(x => cut(x.w));
  if(/^potato-/.test(id)) v = v.replace(/\b(first|second|early|earlies|new|main|crop|maincrop)\b/gi, " ");
  v = v.replace(FILLER, "$1 ").replace(FILLER, "$1 ").replace(/(^|\s)['‘’]([^'‘’]+)['’](?=\s|$)/g, "$1$2").replace(/[()[\]"“”:;,/|+&]/g, " ").replace(/\s+[-–•*.]+(?=\s)/g, " ").replace(/\s+/g, " ").replace(/^[\s\-–.]+|[\s\-–.]+$/g, "");
  const nice = cm.w.length && /^(cavolo nero|butternut|savoi|romanesco|borlotti|jalapeno|patti pan)$/.test(cm.w.join(" ")) && !v ? {"savoi":"Savoy", "patti pan":"Patty pan"}[cm.w.join(" ")] || cm.w.join(" ") : v;
  return {line:raw, crop:id, variety:nice.length > 1 && nice.length < 40 && !/^(early|late|spring|summer|autumn|winter|baby|big|small|fresh)$/i.test(nice) ? (/\p{Lu}/u.test(nice) ? nice : nice.replace(/(^|[\s-])\p{L}/gu, x => x.toUpperCase())) : "", word:true, seeds:id === "garlic" && /\bbulbs?\b/i.test(raw) ? 0 : seeds * qty, sure:true};
}
/* headings and totals from a pasted spreadsheet or order aren't crops */
const HEADINGS = new Set(stemsOf("crop crops variety varieties packet pkt quantity qty seed seeds name item product description price cost supplier notes type date total subtotal order postage delivery sown sow when number no amount veg vegetable vegetables fruit flower flowers my list plan for to grow and the of"));
/* a typed or pasted list, a seed order, or rows copied from a spreadsheet: one row for each crop and variety */
function readList(text){
  const out = [], flat = t => wordsOf(t).map(w => w.s).join(" "), own = new Map(CROPS.filter(c => !c.gm).map(c => [flat(c.name), c]));
  String(text).split(/\n/).forEach(l => {
    let line = l.replace(/^\s*(?:[-–*•·]+|\d+[.)])\s*/, "").trim();
    /* the planner's own name for a crop, commas and all ("Potatoes, first early"), is that one crop */
    const exact = own.get(flat(line)); if(exact) return out.push({line, crop:exact.id, variety:"", word:true, seeds:0, sure:true});
    line = line.replace(/\bpotato(?:es)?\s*[,:–-]\s*((?:first|second) earl(?:y|ies)|main ?crop)\b/i, "$1 potatoes");
    if(line.length < 3 || wordsOf(takeNumbers(line).t).every(w => HEADINGS.has(w.s) || /^\d+$/.test(w.s))) return;
    /* "Tomatoes: Marmande, Gardener's Delight" and "Tomato, Marmande, 30 seeds": varieties of the first crop */
    const colon = /^[^:,;\t|]+:/.test(line), bits = line.replace(colon ? ":" : /$^/, ",").split(/[,;\t|]/).map(x => x.trim()).filter(Boolean), num = bits.map(takeNumbers);
    const real = bits.filter((x, i) => wordsOf(num[i].t.replace(FILLER, "$1 ")).some(w => !/^\d+$/.test(w.s))), rs = real.map(readCrop), a = rs[0];
    const each = () => out.push(...rs);
    if(real.length > 1){
      if(rs.every(x => x.crop) && (rs.every(x => x.word) || rs.every(x => !x.word))) return each();
      if(a.crop && a.word && rs.slice(1).every(x => !x.word || x.crop === a.crop)){
        const more = real.slice(1).filter((x, i) => colon || rs[i + 1].crop === a.crop || (!i && !a.variety)), count = num.reduce((t, n) => t + n.seeds, 0), q = num.reduce((t, n) => t * n.qty, 1);
        const rows = more.map(x => readCrop(bits[0] + (/\bsets?\b/i.test(line) ? " sets " : " ") + x)).map(x => x.crop ? x : a); if(a.variety || !rows.length) rows.unshift(a);
        rows.forEach((x, i) => out.push(Object.assign({}, x, {line, seeds:i ? 0 : count ? count * q : x.seeds})));
        return;
      }
      if(rs.every(x => x.crop) || rs.filter(x => x.word).length > 1) return each();
    }
    /* "leeks and kale" is two crops; "peppers and chillies" is one */
    const two = line.split(/\s+(?:and|&|\+)\s+/i).map(readCrop); if(two.length > 1 && two.every(x => x.word) && new Set(two.map(x => x.crop)).size > 1) return out.push(...two);
    out.push(Object.assign(readCrop(line), {line}));
  });
  return out;
}
/* put the rows of a list into the plan: every variety is kept, sharing the crop's one amount */
function addRows(rows){
  const fresh = new Set();
  rows.forEach(r => { if(!wantOf(r.crop)){ ensureWant(r.crop, r.variety); fresh.add(r.crop); } const w = wantOf(r.crop); w.seeds = (w.seeds || 0) + (r.seeds || 0); if(!r.variety) return;
    if(!w.variety) setVarietyQuiet(r.crop, r.variety);
    else if(fresh.has(r.crop) && !varsOf(w).some(v => sameName(v.name, r.variety))) w.vars = varsOf(w).concat({name:r.variety, share:1});
    if(!(w.packets || []).some(x => sameName(x, r.variety))) w.packets = (w.packets || []).concat(r.variety); });
  rows.forEach(r => { const w = wantOf(r.crop); if(!w.seeds) delete w.seeds; });
  return fresh;
}
/* lines we couldn't place, kept until they're added from their packet or dismissed */
const leftLines = () => (P.leftOut || []).filter(l => !(P.custom || []).some(c => sameName(c.name, l)));
function leftCard(){
  const l = leftLines(); if(!l.length) return "";
  return '<div class="card left-card"><h3>Left out of your list</h3><p class="small" style="margin:4px 0 10px">' + (l.length === 1 ? "This isn’t" : "These aren’t") + ' in our guide, or we didn’t recognise ' + (l.length === 1 ? "it" : "them") + '. Tap one to add it from its seed packet.</p><div class="chips">' + l.map((x, i) => '<button class="chip" data-act="left-add" data-i="' + i + '">+ ' + esc(x) + "</button>").join("") + '</div><button class="btn small ghost" data-act="left-done" style="margin-top:8px">Leave ' + (l.length === 1 ? "it" : "them") + " out</button></div>";
}
function orderSheet(rows){
  ED = {type:"order", rows:rows || null};
  sheet("Add your seed order",
    '<p style="margin-bottom:10px">Paste your seed order, one item to a line: from the order email, the shop’s website, or typed out like <i>Lettuce Little Gem 500 seeds</i>. The planner matches each line to a crop and variety and works out whether you’ve got enough seed.</p>' +
    '<div class="field"><label for="so-text">Your order</label><textarea id="so-text" rows="8" placeholder="Little Gem Lettuce&#10;Boltardy beetroot, 200 seeds&#10;Garlic Germidour x 2"></textarea></div>' +
    '<div id="so-rows"></div>',
    '<button class="btn" data-act="so-read">Read my list</button><span style="flex:1"></span><button class="btn primary" data-act="so-add" disabled>Add to my crops</button>', true);
  if(rows){ $("#so-text").value = rows.map(r => r.line).join("\n"); orderRows(); }
}
function orderRows(){
  const crops = CROPS.slice().sort((a, b) => a.name.localeCompare(b.name));
  $("#so-rows").innerHTML = ED.rows.length ? '<p class="label" style="margin:6px 0 8px">Check these before adding</p><div class="so-list">' + ED.rows.map((r, i) => '<div class="so-row' + (r.crop ? "" : " unmatched") + '" data-row="' + i + '"><label class="so-use"><input type="checkbox" data-sorow="use"' + (r.crop ? " checked" : "") + ' aria-label="Add this line"></label><div class="so-main"><span class="small muted so-line">' + esc(r.line) + '</span><div class="so-fields"><select data-sorow="crop" aria-label="Crop"><option value="">Skip this line</option>' + crops.map(c => '<option value="' + c.id + '"' + (r.crop === c.id ? " selected" : "") + ">" + esc(c.name) + "</option>").join("") + '</select><input type="text" data-sorow="variety" value="' + esc(r.variety) + '" placeholder="Variety" aria-label="Variety"><input type="number" min="0" data-sorow="seeds" value="' + (r.seeds || "") + '" placeholder="Seeds" aria-label="How many seeds"></div>' + (r.crop ? "" : '<p class="small so-new">Not recognised. Is it a crop? <button class="btn small" data-act="so-packet">Enter details</button> from the packet, or leave it to skip it.</p>') + "</div></div>").join("") + "</div>" : '<p class="muted">Nothing to read yet: paste your order above.</p>';
  const add = $('#sheet [data-act="so-add"]'); if(add) add.disabled = !ED.rows.some(r => r.crop && r.use !== false);
}
function orderAdd(){
  const rows = ED.rows.filter(r => r.crop && r.use !== false && CROP[r.crop]); if(!rows.length) return;
  const added = new Set();
  closeSheet();
  change(() => {
    addRows(rows).forEach(id => added.add(id));
    if(added.size && P.beds.length) added.forEach(id => replanCrop(id));
  }, plural(rows.length, "packet") + " added" + (added.size ? " · " + plural(added.size, "new crop") : ""));
  view = "crops"; render();
}
function setVarietyQuiet(id, v){ wantOf(id).variety = v; P.plants.forEach(p => { if(p.crop === id && !started(p)) p.variety = v; }); }

/* crops that don't keep, or come in a rush, are better sown a little at a time */
/* first and last month of a run that may wrap round the new year: start after the longest break */
function monthSpan(ms){ const o = Array.from(new Set(ms)).sort((a, b) => a - b); if(o.length >= 12) return "all year round"; let gap = -1, at = 0; o.forEach((m, i) => { const nx = o[(i + 1) % o.length], g = (nx - m + 12) % 12; if(g > gap){ gap = g; at = (i + 1) % o.length; } }); const first = o[at], last = o[(at - 1 + o.length) % o.length]; return MON[first - 1] + " to " + MON[last - 1]; }
function successionNote(c, r){
  if(!c.succ) return "";
  return '<p class="note succ small"><b>' + (c.flower ? "Sow more than once:" : "Sow little and often:") + "</b> a small batch every " + c.succ + " weeks, " + monthSpan(c.huw.sow) + (r && r.sowings > 1 ? " (" + r.sowings + " sowings planned)" : "") + ".</p>";
}
function successionWhy(c){
  if(!c.succ) return "";
  if(c.flower) return '<p class="small muted" style="margin-top:8px">Each sowing flowers for about ' + plural(c.hw, "week") + ", so sowing again keeps flowers coming all summer.</p>";
  const why = c.keep ? "It comes all at once and only keeps a few weeks" : c.style === "pick" ? "It doesn’t keep, and each sowing only crops for " + plural(c.hw, "week") : "It doesn’t keep long once it’s ready";
  return '<p class="small muted" style="margin-top:8px">Why little and often: ' + why.charAt(0).toLowerCase() + why.slice(1) + ", so small batches give a steady supply, not one big glut." + (c.timing ? " " + esc(c.timing) : "") + "</p>";
}
function successionNoteOld(c, r){
  if(!c.succ) return "";
  if(c.flower) return '<p class="note succ small"><b>Sow more than once.</b> Each sowing flowers for about ' + plural(c.hw, "week") + ", so sow again every " + c.succ + " weeks for flowers all summer." + (r && r.sowings > 1 ? " The planner has spread it over " + r.sowings + " sowings." : "") + "</p>";
  const why = c.keep ? "It comes all at once and only keeps a few weeks" : c.style === "pick" ? "It doesn’t keep, and each sowing only crops for " + plural(c.hw, "week") : "It doesn’t keep long once it’s ready";
  return '<p class="note succ small"><b>Sow little and often.</b> ' + why + ", so sow a small batch every " + c.succ + " weeks from " + monthSpan(c.huw.sow) + " for a steady supply, not one big glut." + (r && r.sowings > 1 ? " The planner has spread it over " + r.sowings + " sowings." : "") + (c.timing ? " " + esc(c.timing) : "") + "</p>";
}
/* how much to grow, as a chain: portions a week for so many weeks → kilos → space → rows → plants, and how to keep it */
const portionsTxt = v => v === 0.5 ? "A portion a fortnight" : v === 1 ? "1 portion a week" : v + " portions a week";
const bedWid = () => { const ws = P.beds.filter(b => !b.future).map(b => b.wid).sort(); return ws.length ? ws[Math.floor(ws.length / 2)] : 1.2; };
function howMuch(c, a, r){
  const wid = bedWid(), rows = rowsFor(c, {wid}, r.each), plants = Math.max(1, Math.round(r.each * density(c, a))), use = a.use > 0 ? c.uses[a.use - 1] : null, y = a.yield || c.eat[3];
  const step = (big, small) => "<span><b>" + big + "</b><small>" + small + "</small></span>";
  return '<div class="howm"><p class="howm-q"><b>' + portionsTxt(a.pw) + "</b> of " + esc(lname(c)) + " for <b>" + r.weeks + " weeks</b> <span class=\"small muted\">(" + a.por + " g a portion, for " + plural(P.people || 2, "person", "people") + ")</span></p>" +
    '<div class="howm-eq">' + step(r1(r.kg) + " kg", "to grow") + "<i aria-hidden=\"true\">›</i>" + step(areaTxt(r.area), "at " + yieldTxt(y) + ", " + shareWords(r.area, stdBedArea())) + "<i aria-hidden=\"true\">›</i>" + step(rowWord(rows), rowCm(c) + " cm apart" + (r.sowings > 1 ? ", each sowing" : "")) + "<i aria-hidden=\"true\">›</i>" + step(plants, (plants === 1 ? "plant" : "plants") + (c.clump ? ", " + esc(c.clump) : ", " + c.sp + " cm apart") + (r.sowings > 1 ? ", each sowing" : "")) + "</div>" +
    (r.sowings > 1 ? '<p class="small">Sown ' + r.sowings + " times, " + c.succ + " weeks apart, so it keeps coming.</p>" : "") +
    '<p class="howm-store"><span class="small muted">Keep it:</span> <b>' + (use ? esc(use[2]) : "Eat fresh") + "</b>" + (use ? ' <span class="small muted">for ' + use[1] + " more months</span>" : c.uses.length ? ' <span class="small muted">(or ' + c.uses.map(u => esc(u[2]).toLowerCase()).join(", ") + ", in Change amounts)</span>" : "") + (c.perennial ? ' <span class="small muted">· crops every year once it’s settled in</span>' : "") + "</p></div>";
}
function varsHTML(c, w){
  if(!w.variety || c.gm) return "";
  const vs = varsOf(w), r = amountPlan(c, w.amt);
  if(vs.length < 2) return '<p class="small" style="margin:-2px 0 10px"><button class="linkish" data-act="var-add" data-crop="' + c.id + '">+ Grow another variety too</button></p>';
  return '<div class="vars"><p class="small muted" style="margin-bottom:6px">Sharing ' + (c.flower ? plural(w.amt.n || 10, "plant") : "the " + r1(r.kg) + " kg") + " between " + vs.length + " varieties:</p><ul>" + vs.map((v, i) => '<li><b>' + esc(v.name) + '</b><label class="small"><input type="number" min="0" max="100" step="5" data-vshare="' + c.id + "|" + i + '" value="' + varPct(w, v) + '" aria-label="' + esc(v.name) + ' share in per cent"> %</label>' + (c.flower ? "" : '<span class="small muted">' + r1(r.kg * varPct(w, v) / 100) + " kg</span>") + (i ? '<button class="btn small ghost danger" data-act="var-del" data-crop="' + c.id + '" data-i="' + i + '" aria-label="Stop growing ' + esc(v.name) + '">×</button>' : '<span class="small muted">main</span>') + "</li>").join("") + '</ul><button class="linkish small" data-act="var-add" data-crop="' + c.id + '">+ Add another</button></div>';
}
function varAddSheet(id){
  ED = {type:"varadd", crop:id}; const c = CROP[id];
  sheet("Another " + lname(c) + " variety", '<p class="small muted" style="margin-bottom:12px">It shares the ' + lname(c) + ' you’re growing: half each to start, and you can change the split.</p><div class="field"><label for="va-sel">Variety</label>' + varietySelect("va-sel", id, "").replace(' data-variety="' + id + '"', "") + '<input type="text" id="va-other" placeholder="Type the variety" style="margin-top:8px"></div>',
    '<button class="btn" data-act="close">Cancel</button><span style="flex:1"></span><button class="btn primary" data-act="var-save">Add</button>');
}
/* fruit takes a while: when to plant it, and when the first picking comes */
const firstPick = p => { const d = datesOf(p), my = s => MONTH[monthOf(s) - 1] + " " + s.slice(0, 4); return "Plant in " + my(d.in) + ". First picking " + my(d.harvest) + ", then every year."; };
function cropCard(w){
  const c = CROP[w.crop], a = w.amt, r = amountPlan(c, a), ps = P.plants.filter(p => p.crop === c.id).sort((x, y) => datesOf(x).sow < datesOf(y).sow ? -1 : 1), iss = issuesOf(c.id);
  const beds = Array.from(new Set(ps.filter(p => bedById(p.bed)).map(p => bedById(p.bed).name)));
  const got = ps.reduce((s, p) => s + (bedById(p.bed) ? areaOf(p) : 0), 0);
  const needs = iss.some(x => x[0] === "bad") || (placing() && a.pw && ps.length && got < r.area * 0.8) || (a.pw && !ps.length);
  return '<div class="card crop-card" style="--fam:var(--fam-' + c.fam + ')" id="cc-' + c.id + '"><details class="cc-wrap"' + keep("cc-" + c.id) + '><summary class="cc-title"><span class="dot fam-' + c.fam + '"></span><b>' + esc(c.name) + "</b>" + (w.variety ? '<span class="small muted">' + esc(varsOf(w).map(v => v.name).join(" + ")) + "</span>" : "") + (a.pw && !c.flower ? '<span class="cc-m2">' + areaTxt(r.area) + "</span>" : "") + (needs ? '<span class="cc-flag" title="Needs a look">needs a look</span>' : "") + '</summary><div class="cc-body"><div class="cc-head">' + varietySelect("cv-" + c.id, c.id, w.variety) + '<button class="btn small ghost danger" data-act="want-del" data-crop="' + c.id + '" aria-label="Stop growing ' + esc(c.name) + '">×</button></div>' + (c.own ? '<p class="small" style="margin:-4px 0 8px">Your own crop, from the seed packet. <button class="linkish" data-act="pk-edit" data-crop="' + c.id + '">Change the packet details</button></p>' : "") +
    '<input type="text" id="cv-other-' + c.id + '" data-cvother="' + c.id + '" placeholder="Type the variety" hidden>' + varsHTML(c, w) +
    (c.flower ? '<p class="cc-sum">' + (a.pw ? "Grow <b>" + plural(a.n || 10, "plant") + "</b>: about " + areaTxt(r.area) + (r.sowings > 1 ? ", sown in " + r.sowings + " batches " + c.succ + " weeks apart" : "") + ". Flowers " + monthSpan(c.huw.har) + " if you keep cutting." : "Not planned: only the sowings you added yourself.") + "</p>" :
    (a.pw ? howMuch(c, a, r) : '<p class="cc-sum">Not planned: only the sowings you added yourself.</p>')) + '<p class="small muted">' + (c.flower ? "Cut flowers: the more you cut, the more they flower" : esc(STYLE_TEXT[c.style])) + (c.sun === "full" ? " · needs full sun" : c.sun === "shade" ? " · copes with some shade" : "") + "</p>" + (a.pw ? successionNote(c, r) : "") +
    '<p class="small cc-where">' + (ps.length ? (beds.length ? "In " + esc(beds.join(", ")) + " · " + areaTxt(got) : placing() ? "Not in a bed yet" : "Not in a bed yet: that comes later, with Put my crops in beds") + (placing() && a.pw && got < r.area * 0.8 && ps.length ? ' · <span class="bad">' + areaTxt(r.area - got) + " short</span>" : "") : "Not in your beds yet") + "</p>" +
    (ps.length && ps.every(nextYear) ? '<p class="note small late-note">Too late to start in ' + P.year + ", so it’s planned for " + MONTH[monthOf(datesOf(ps[0]).sow) - 1] + " " + datesOf(ps[0]).sow.slice(0, 4) + "." + (P.beds.length ? ' Already got some growing? <button class="linkish" data-act="grow-now" data-crop="' + c.id + '">Tell the planner</button>' : "") + "</p>" : "") +
    (c.perennial && ps.length && !started(ps[0]) && !ps[0].existing ? '<p class="small">' + firstPick(ps[0]) + "</p>" : "") +
    harvestLine(c, w) + iss.slice(0, 4).map(x => '<p class="note small ' + (x[0] === "bad" ? "warn" : "") + '" style="margin-top:6px">' + esc(x[1]) + "</p>").join("") +
    '<details class="cc-amt"' + keep("amt-" + c.id) + '><summary class="small">Change amounts</summary>' + amountControls(c, a) +
      (a.pw && isCut(c, a) ? '<p class="small muted" style="margin-top:6px">Sow thickly in rows, or 4 seeds to a module. Cut leaves 3–5 cm above the base every 2–3 weeks and they grow back.</p>' : "") + seedLine(c, w, r) + (a.pw ? successionWhy(c) : "") +
      (c.flower ? "" : '<p class="small" style="margin-top:8px"><button class="linkish" data-act="log" data-crop="' + c.id + '">Log a harvest</button></p>') + "</details>" +
    (ps.length ? '<details class="cc-sow"' + keep("sow-" + c.id) + '><summary class="small">' + plural(ps.length, "sowing") + ": dates and beds</summary><ul class=\"plist compact\">" + ps.map((p, i) => { const d = datesOf(p); return '<li><button class="pcard" data-act="edit" data-id="' + p.id + '"><b>' + (bedById(p.bed) ? esc(whereText(p)) : "No space yet") + "</b>" + (p.pin || !p.m ? '<span class="flag">You placed it</span>' : "") + '<span class="when">Sow ' + fmt(d.sow) + (d.plant ? " · plant " + fmt(d.plant) : "") + " · " + (c.style === "bulk" ? "harvest " : "pick ") + fmtY(d.harvest) + " · clear " + fmtY(d.clear) + "</span></button></li>"; }).join("") + "</ul>" + (c.succ ? '<button class="btn small" data-act="again" data-id="' + ps[ps.length - 1].id + '">Add another sowing</button>' : "") + "</details>" : "") + "</div></details></div>";
}
/* how many crops you'll be picking each month: shows gaps like the hungry gap, with crops to fill them */
function harvestMonths(){
  const y = P.year, cnt = Array(12).fill(0), names = Array.from({length:12}, () => new Set());
  P.plants.forEach(p => { const c = CROP[p.crop]; if(!c || c.gm || c.flower || (placing() && !bedById(p.bed))) return; const d = datesOf(p); for(let m = 0; m < 12; m++) if(midsOf(m).some(mid => d.harvest <= mid.slice(0, 8) + "28" && d.clear > mid.slice(0, 8) + "01")) names[m].add(c.name); });
  /* stored crops count too, for the months they keep */
  (P.wants || []).forEach(w => { const c = CROP[w.crop]; if(!c || c.flower || !w.amt.pw || !(w.amt.use > 0)) return; const u = c.uses[w.amt.use - 1]; const last = P.plants.filter(p => p.crop === c.id && bedById(p.bed)).map(p => datesOf(p).clear).sort().pop(); if(!last || !u) return; for(let k = 0; k < Math.round(u[1]); k++){ const dt = parse(addDays(last, 30 * k)); if(dt.getFullYear() === y) names[dt.getMonth()].add(c.name + " (stored)"); else if(dt.getFullYear() === y + 1) names[dt.getMonth()].add(c.name + " (stored)"); } });
  return names.map(s => Array.from(s));
}
function harvestCard(){
  if(!P.plants.length || !(hasAim("balance") || hasAim("most") || hasAim("store"))) return "";
  const hm = harvestMonths(), empty = hm.map((l, i) => l.length ? -1 : i).filter(i => i >= 0);
  const fill = empty.length ? CROPS.filter(c => !c.gm && !c.flower && c.level !== "own" && !wantOf(c.id) && empty.some(m => c.huw.har.includes(m + 1)) && !((P.goals || {}).exp === "new" && c.level === "skill")).map(c => ({c, n:empty.filter(m => c.huw.har.includes(m + 1)).length + (c.level === "easy" ? 0.5 : 0)})).sort((a, b) => b.n - a.n).slice(0, 4) : [];
  return '<div class="card harvest-card"><div class="card-h"><h3>Harvest through the year</h3><span class="small muted">' + (12 - empty.length) + " of 12 months</span></div>" +
    '<div class="hm-strip">' + hm.map((l, i) => '<div class="hm' + (l.length ? "" : " none") + '" title="' + esc(MONTH[i] + ": " + (l.length ? l.join(", ") : "nothing to pick")) + '"><b>' + l.length + "</b><span>" + MON[i] + "</span></div>").join("") + "</div>" +
    '<p class="small muted" style="margin-top:6px">How many of your crops you’ll be picking, or eating from store, each month.</p>' +
    (empty.length ? '<p class="small" style="margin-top:8px"><b>Nothing to pick in ' + esc(empty.map(i => MON[i]).join(", ")) + ".</b>" + (empty.some(i => i === 3 || i === 4) ? " April and May are the “hungry gap”, when winter crops end and summer ones aren’t ready." : "") + (fill.length ? " These would help:" : "") + "</p>" + (fill.length ? '<div class="chips" style="margin-top:6px">' + fill.map(x => '<button class="chip" data-act="hm-add" data-crop="' + x.c.id + '">+ ' + esc(x.c.name) + "</button>").join("") + "</div>" : "") : '<p class="small" style="margin-top:8px">Something to pick every month of the year.</p>') + "</div>";
}
/* square metres in the ground each month (crops overlap as one follows another), from every sowing, placed or not */
const midsOf = i => [P.year, P.year + 1].map(y => y + "-" + pad(i + 1) + "-15").filter((d, k) => !k || P.year + "-" + pad(i + 1) < today.slice(0, 7));   /* for a month that's gone by, next year's as well */
function spaceByMonth(){
  return MON.map((m, i) => Math.max(...midsOf(i).map(mid => P.plants.reduce((a, q) => { const d = datesOf(q), area = areaOf(q) || 0; return d.in <= mid && mid < d.clear ? a + area : a; }, 0))));
}
function spaceCard(){
  const need = spaceByMonth(), peak = Math.max.apply(null, need), pm = need.indexOf(peak), built = P.beds.filter(b => !b.future), have = built.reduce((a, b) => a + bedArea(b), 0);
  const per = built.length ? have / built.length : 2.16, top = Math.max(peak, have, 0.1), spare = MON.filter((m, i) => i >= 2 && i <= 9 && need[i] < have * 0.6);
  const bars = '<div class="space-chart" role="img" aria-label="Space needed each month">' + need.map((v, i) => '<span class="sc-col' + (i === pm ? " peak" : "") + '" title="' + MONTH[i] + ": " + areaTxt(v) + '"><i style="height:' + Math.round(v / top * 84) + 'px"></i><small>' + MON[i][0] + "</small></span>").join("") + (have ? '<b class="sc-have" style="bottom:' + (16 + Math.round(have / top * 84)) + 'px"><span>your beds ' + areaTxt(have) + "</span></b>" : "") + "</div>";
  let advice;
  if(peak > have) advice = "At the busiest time you’ll need <b>" + areaTxt(peak) + "</b> but your beds are " + areaTxt(have) + ". Grow a little less of the space-hungry crops (potatoes, squash, onions), or plan " + plural(Math.ceil((peak - have) / per), "more bed") + ".";
  else if(hasAim("most") || hasAim("balance")) advice = "At the busiest time (" + MONTH[pm] + ") your crops need <b>" + areaTxt(peak) + "</b> of your " + areaTxt(have) + "." + (spare.length ? " Beds sit part-empty in " + spare.join(", ") + ": add a crop or sow little and often to keep them full." : " Your beds are well used all season.");
  else advice = "At the busiest time (" + MONTH[pm] + ") your crops need <b>" + areaTxt(peak) + "</b>, about " + plural(Math.ceil(peak / per), "bed") + " of " + areaTxt(per) + ". " + (peak < have * 0.75 ? "That leaves " + areaTxt(have - peak) + " you needn’t dig this year: room for fruit, perennials, or a rest." : "That’s most of your beds.");
  return '<div class="space-top"><p class="label" style="margin-bottom:6px">Space you need, month by month</p>' + bars + '<p class="small" style="margin-top:8px">' + advice + "</p>" +
    (placing() ? '<div class="row" style="margin-top:10px"><button class="btn" data-act="fill">Fill my beds again</button><button class="btn ghost" data-act="nav" data-view="garden">See them on my plot</button></div>' + (P.plants.some(q => !bedById(q.bed)) ? '<p class="note warn small" style="margin-top:10px">' + plural(P.plants.filter(q => !bedById(q.bed)).length, "sowing") + " didn’t fit. Eat a little less of something, get another bed ready, or open the sowing and pick a space.</p>" : "")
      : '<p class="small muted" style="margin-top:8px">You’re planning by space for now. When the amounts look right, put the crops in your beds; you can also place them one at a time from each crop.</p><div class="row" style="margin-top:10px"><button class="btn primary" data-act="fill">Put my crops in beds</button></div>') + "</div>";
}
function viewCrops(){
  const ws = P.wants || [], st = STAGES_PLOT.find(s => s[0] === (P.stage || 3));
  const need = ws.reduce((a, w) => a + amountPlan(CROP[w.crop], w.amt).area, 0), have = totalArea(), ready = readyArea();
  const unplaced = P.plants.filter(p => !bedById(p.bed)).length, dirty = P.plants.some(p => p.m && !bedById(p.bed));
  return '<div class="hero"><div><p class="eyebrow">' + P.year + ' growing season</p><h1>What you’ll grow</h1></div><div class="row"><button class="btn" data-act="seed-order">Seed order</button><button class="btn primary" data-act="wants">+ Choose crops</button></div></div>' +
    '<div class="card crops-top"><p class="small muted">For ' + plural(P.people || 2, "person", "people") + (aims().length ? ", aiming for " + esc(aims().map(a => AIM_SHORT[a]).join(", ")) : "") + '. <button class="linkish" data-act="nav" data-view="plan">Change in My plan</button></p>' +
    (st && !P.goals ? '<p class="small" style="margin-top:6px"><b>' + esc(st[1]) + ".</b> " + esc(st[2]) + ' <button class="btn small ghost" data-act="stage-edit">Change</button></p>' : "") +
    (ws.some(w => !CROP[w.crop].flower && w.amt.por !== stdPortion(CROP[w.crop])) ? '<p class="small" style="margin-top:6px">' + (P.beds.some(b => b.pot) ? "Portions are cut down to fit your pots." : 'Some portions are your own sizes. <button class="btn small ghost" data-act="por-std-all">Use standard portions for all</button>') + "</p>" : "") +
    (ws.length ? spaceCard() : "") + "</div>" + leftCard() + harvestCard() +
    (ws.length ? ws.slice().sort((a, b) => CROP[a.crop].name.localeCompare(CROP[b.crop].name)).map(cropCard).join("") : '<div class="card empty"><h2>Choose what to grow</h2><p>Start with what you like to eat. The planner works out how much of each to grow, then fills your beds.</p><button class="btn primary big" data-act="wants">Choose crops</button></div>');
}
/* the crop chooser: easy crops first, the rest tucked away in year 1 */
const LEVEL_TAG = {easy:"easy", try:"a bit more care", skill:"for confident growers"};
/* a crop as an amount, from its default: "Onions for 2, 9 months · Hang in garage" */
function cropTile(c, why){
  const sub = why || (c.flower ? "flowers " + monthSpan(c.huw.har) : c.perennial ? "plant once, first picking the year after" : {pick:"pick over weeks", bulk:"harvest and store", ground:"lift as needed"}[c.style]) + (c.succ ? " · sow every few weeks" : "");
  return '<button class="tile" data-act="want-toggle" data-crop="' + c.id + '" data-q="' + esc((c.name + " " + (FAMILIES[c.fam] || "")).toLowerCase()) + '" aria-pressed="' + !!ED.picks[c.id] + '"><span class="dot fam-' + c.fam + '"></span><span>' + esc(c.name) + '<small class="muted" style="display:block;font-weight:400">' + esc(sub) + "</small>" + (c.level && LEVEL_TAG[c.level] && c.level !== "easy" ? '<small class="lvl lvl-' + c.level + '">' + LEVEL_TAG[c.level] + "</small>" : "") + "</span></button>";
}
/* the crop chooser: suggested for you first, then everything by type, with how easy each is on the crop */
function wantsSheet(opts){
  const pre = opts && opts.picks, first = !(P.wants || []).length && !pre, g = P.goals || null, sug = suggestions(), sugIds = sug.map(x => x.c.id);
  ED = {type:"wants", ob:!!pre, picks:Object.fromEntries((pre || (P.wants || []).map(w => w.crop)).map(id => [id, true]))};
  if(first && g && (g.aims || []).length) sugIds.forEach(id => { ED.picks[id] = true; });
  const hideHard = g && g.exp === "new";
  const typeOf = c => c.level === "own" ? "own" : c.fam;
  const groups = TYPES.concat(CROPS.some(c => c.level === "own") ? [["own", "Your own crops"]] : []).map(T => {
    const cs = CROPS.filter(c => !c.gm && typeOf(c) === T[0] && !sugIds.includes(c.id)).sort((a, b) => a.name.localeCompare(b.name)); if(!cs.length) return "";
    const easy = cs.filter(c => !hideHard || c.level !== "skill"), hard = hideHard ? cs.filter(c => c.level === "skill") : [];
    return '<details class="level"' + (T[0] === "flowers" && g && (g.aims || []).length && !(g.aims || []).some(a => ["flowers", "wildlife", "kids"].includes(a)) ? "" : " open") + '><summary><h3>' + esc(T[1]) + ' <small class="muted">' + cs.length + '</small></h3></summary><div class="tiles">' + easy.map(c => cropTile(c)).join("") + "</div>" + (hard.length ? '<details class="hard"><summary class="small">' + plural(hard.length, "trickier crop") + ' for later</summary><div class="tiles">' + hard.map(c => cropTile(c)).join("") + "</div></details>" : "") + "</details>";
  }).join("");
  const sugBlock = '<div class="sug"><div class="sug-h"><h3>Suggested for you</h3>' + (g ? '<span class="small muted">Based on ' + esc(aims().map(a => AIM_SHORT[a]).join(", ") || "your answers") + (pre ? "" : ' · <button class="linkish" data-act="goals-edit">Change</button>') + '</span>' : pre ? "" : '<button class="linkish small" data-act="goals-edit">Tell it what you want from your plot</button>') + "</div>" +
    (first && g && (g.aims || []).length ? '<p class="small muted" style="margin:4px 0 8px">These are ticked to start you off. Untick any you don’t fancy, and add others below.</p>' : '<p class="small muted" style="margin:4px 0 8px">' + (g ? "Tap any you’d like to add." : "Popular, easy crops.") + "</p>") +
    '<div class="tiles">' + sug.map(x => cropTile(x.c, x.why)).join("") + "</div></div>";
  sheet("What would you like to grow?", '<p style="margin-bottom:10px">Next you’ll say how much you eat, and the planner works out the space.' + ((g && g.exp === "new") || P.stage === 1 ? " In your first year, 6–10 crops is plenty." : "") + '</p><div class="field"><label for="q">Search</label><input type="search" id="q" placeholder="e.g. beans, kale, sweet peas" autocomplete="off"></div>' + sugBlock + '<p class="label" style="margin:18px 0 6px">Everything else</p>' + groups + '<div class="own-add"><p class="small">Not in the list? Shallots from seed, an unusual flower, something from a seed swap…</p><button class="btn" data-act="packet">+ Add your own from the seed packet</button></div>', '<span class="small muted" id="pick-n">' + plural(Object.keys(ED.picks).length, "crop") + ' chosen</span><span style="flex:1"></span><button class="btn primary" data-act="wants-done">Done</button>', true);
}
function wantsDone(){
  if(ED.ob){ W.ob.picks = Object.keys(ED.picks); closeSheet(); render(); return; }
  const picks = ED.picks; const before = (P.wants || []).map(w => w.crop);
  const added = Object.keys(picks).filter(id => !before.includes(id)), gone = before.filter(id => !picks[id]);
  closeSheet(); if(!added.length && !gone.length){ render(); return; }
  change(() => { gone.forEach(id => { P.wants = P.wants.filter(w => w.crop !== id); P.plants = P.plants.filter(p => p.crop !== id || started(p)); }); added.forEach(id => ensureWant(id)); if(P.beds.length) fillAll(); }, (added.length ? plural(added.length, "crop") + " added" : "") + (gone.length ? (added.length ? ", " : "") + plural(gone.length, "crop") + " removed" : "") + (P.beds.length ? " · beds filled" : ""));
  view = "crops"; render();
}
function stageSheet(){ ED = {type:"stage"}; sheet("How long have you had your plot?", stageHTML(), '<span style="flex:1"></span><button class="btn primary" data-act="close">Done</button>'); }
function stageHTML(){ return '<div class="region-list">' + STAGES_PLOT.map(s => '<button class="chip stage-chip" data-act="stage" data-n="' + s[0] + '" aria-pressed="' + ((P.stage || 0) === s[0]) + '"><span><b>' + esc(s[1]) + '</b><small style="display:block;font-weight:400">' + esc(s[2]) + "</small></span></button>").join("") + "</div>"; }

/* ---------- beds & space ---------- */
const bedById = id => P.beds.find(b => b.id === id);
const sectionById = id => P.sections.find(s => s.id === id);
const partArea = b => b.len * b.wid / b.parts;
/* rows: each bed is cut into 10 cm strips across its width (b.parts = how many strips). A crop takes whole rows at its
   own row gap (c.row, worked out from the spacing sheet in data/crops.js), so "3 rows of carrots" is 60 cm of bed. */
const SLICE = 0.1;
const slicesOfBed = b => Math.max(1, Math.round((+b.len || 1) / SLICE));
const rowCm = c => c.row || Math.max(c.sp || 30, 30);
const slicesForRows = (c, rows) => Math.max(1, Math.ceil(rows * rowCm(c) / (SLICE * 100) - 1e-6));
const rowsIn = (c, n) => Math.max(1, Math.floor(n * SLICE * 100 / rowCm(c) + 1e-6));
const rowsFor = (c, b, area) => Math.max(1, Math.ceil(area / (rowCm(c) / 100 * (b.wid || 1.2)) - 0.15));
const rowsOf = p => rowsIn(CROP[p.crop], parts(p).length);
const rowWord = n => n + (n === 1 ? " row" : " rows");
const cmTxt = m => inFeet() ? shown(m) + " ft" : m >= 1 ? r1(m) + " m" : Math.round(m * 100) + " cm";
/* plants in a run of rows, from the plants-per-m² figure */
const plantsInRows = (c, b, rows) => Math.max(1, Math.round(rows * rowCm(c) / 100 * (b.wid || 1.2) * density(c, amtOf(c.id))));
/* when a bed's length changes (or an older plan had parts A–H), keep each crop in the same place and share of the bed */
function reslice(b, d){ const n0 = b.parts || 1, n1 = slicesOfBed(b); if(n0 === n1) return; (d || P).plants.forEach(p => { if(p.bed !== b.id) return; const st = Math.min(n1 - 1, Math.round((p.part || 0) * n1 / n0)); p.part = st; p.span = Math.max(1, Math.min(n1 - st, Math.round((p.span || 1) * n1 / n0))); }); b.parts = n1; }
/* the bed on a date as runs along its length: a crop's rows, or free ground */
function runsAt(b, date){ const out = []; for(let i = 0; i < b.parts; i++){ const q = cropAt(b, i, date) || null, last = out[out.length - 1]; if(last && last.p === q) last.n++; else out.push({s:i, n:1, p:q}); } return out; }
function parts(p){ const b = bedById(p.bed); if(!b) return []; const s = clamp(p.part || 0, 0, b.parts - 1), n = clamp(p.span || 1, 1, b.parts - s); return Array.from({length:n}, (_, i) => s + i); }
function span(p){ const d = datesOf(p); return [d.in, d.clear]; }
function overlaps(p){ if(!p.bed) return []; const [a, z] = span(p), mine = parts(p); return P.plants.filter(q => q.id !== p.id && q.bed === p.bed && parts(q).some(x => mine.includes(x)) && (() => { const [b, y] = span(q); return a < y && b < z; })()); }
function peakArea(p, ov){ const [a] = span(p); const pts = [a].concat(ov.map(q => span(q)[0]).filter(x => x > a)); return Math.max(...pts.map(t => p.area + ov.filter(q => { const [b, y] = span(q); return b <= t && t < y; }).reduce((s, q) => s + q.area, 0))); }
/* small sowings (a few lettuces, a row of radish) can share one part if their areas add up */
function clashes(p){ const ov = overlaps(p); if(!ov.length) return ov; const b = bedById(p.bed);
  if((p.span || 1) === 1 && p.area && ov.every(q => (q.span || 1) === 1 && q.area && q.part === p.part) && peakArea(p, ov) <= partArea(b) * 1.05) return [];
  return ov; }
function fits(p){ return !!bedById(p.bed) && !clashes(p).length; }
/* find free parts for a planting: enough area if we know how much is needed */
function findSpace(p, area, rows, only){
  const c = CROP[p.crop]; let best = null;
  for(const b of (only ? [only] : P.beds)){
    const t0 = Object.assign({}, p, {bed:b.id, part:0, span:1});
    if(b.future && (!b.buildBy || datesOf(t0).in < builtFrom(b))) continue;
    const [a, z] = span(t0), busy = new Array(b.parts).fill(false);
    P.plants.forEach(q => { if(q.id === p.id || q.bed !== b.id) return; const [qa, qz] = span(q); if(qa < z && a < qz) parts(q).forEach(i => { if(i < b.parts) busy[i] = true; }); });
    const one = Math.min(b.parts, slicesForRows(c, 1)), need = Math.min(b.parts, rows ? slicesForRows(c, rows) : area ? slicesForRows(c, rowsFor(c, b, area)) : one), pa = partArea(b), pen = spacePenalty(p, b);
    let st = 0;
    for(let i = 0; i <= b.parts; i++){
      if(i < b.parts && !busy[i]) continue;
      const len = i - st;
      if(len >= one){ const n = Math.min(need, len), got = n * pa, want = rows ? need * pa : area;
        const score = (want ? (got >= want * 0.8 ? 1000 - Math.abs(got - want) : got) : 1000) - pen - st * 0.001;
        if(!best || score > best.score) best = {bed:b.id, part:st, span:n, got, score}; }
      st = i + 1;
    }
  }
  return best ? {bed:best.bed, part:best.part, span:best.span, got:best.got} : {bed:"", part:0, span:1, got:0};
}
/* prefer ready beds, and sun for crops that need it */
function spacePenalty(p, b){ const c = CROP[p.crop], sn = b.sun || "full"; let pen = Math.max(0, 5 - prepOf(b)) * 60; if(c.sun === "full" && sn !== "full") pen += 500; else if(sn === "shade" && c.sun !== "shade") pen += 250; if(needsWhat(b)) pen += 800; return pen; }
/* place a planting; if it needs more room than one free run, split it across beds */
function placeAll(p, area){
  const out = []; let left = area || 0, q = p;
  for(let i = 0; i < 4; i++){
    const s = findSpace(q, left); Object.assign(q, {bed:s.bed, part:s.part, span:s.span}); delete q.auto;
    q.area = area ? r1(Math.min(left, s.got || left)) : q.area; out.push(q);
    if(!s.bed || !area || s.got >= left * 0.8) break;
    left -= s.got; q = Object.assign(JSON.parse(JSON.stringify(p)), {id:uid("p"), done:{}}); P.plants.push(q);
  }
  return out;
}
function whereText(p){ const b = bedById(p.bed); if(!b) return "No space yet"; if(parts(p).length >= b.parts) return b.name + " (whole bed)"; const fr = fracTxt(parts(p).length, b.parts); return b.name + ", " + (fr ? fr + ", " : "") + rowWord(rowsOf(p)); }
function cropsAt(b, part, date){ return P.plants.filter(p => p.bed === b.id && parts(p).includes(part) && (() => { const [a, z] = span(p); return a <= date && date < z; })()); }
function cropAt(b, part, date){ return cropsAt(b, part, date)[0]; }
function sectionPrefix(sec){ const m = /(\d+)/.exec(sec.name); return m ? m[1] : String(P.sections.indexOf(sec) + 1); }
function nextBedName(sec){ const pre = sectionPrefix(sec); const used = new Set(P.beds.map(b => b.name)); for(let i = 0; i < LETTER.length; i++){ const n = pre + LETTER[i]; if(!used.has(n)) return n; } return pre + "-" + (P.beds.length + 1); }
function addSection(){ const n = P.sections.length + 1; const sec = {id:uid("s"), name:"Section " + n}; P.sections.push(sec); for(let i = 0; i < 4; i++) addBed(sec); return sec; }
function addBed(sec, like){ const last = like || P.beds.filter(b => b.section === sec.id).slice(-1)[0]; const b = {id:uid("b"), section:sec.id, name:nextBedName(sec), len:last ? last.len : 1.8, wid:last ? last.wid : 1.2, parts:Math.round((last ? last.len : 1.8) / SLICE), cover:false, sun:last ? last.sun || "full" : "full"}; if(P.stage === 1 && !last) b.prep = 0; else if(last && last.prep != null) b.prep = last.prep; P.beds.push(b); return b; }
const bedsIn = sec => P.beds.filter(b => b.section === sec.id);
const totalArea = () => P.beds.reduce((a, b) => a + b.len * b.wid, 0);

/* ---------- jobs ---------- */
function jobsOf(p){
  const c = CROP[p.crop], d = datesOf(p), placed = !!bedById(p.bed), where = placed ? whereText(p) : "no space chosen yet", v = p.variety ? " (" + p.variety + ")" : "", inW = placed ? " in " + where : "";
  if(c.gm){ const nx = P.plants.filter(q => q.bed === p.bed && q.id !== p.id && parts(q).some(x => parts(p).includes(x)) && span(q)[0] >= d.clear).sort((a, z) => span(a)[0] < span(z)[0] ? -1 : 1)[0];
    return [{key:"sow", date:d.sow, kind:"sow", text:"Sow " + c.name.toLowerCase().replace(/ \(green manure\)/, "") + " as a green manure" + inW, meta:"scatter thickly and rake in lightly"},
      {key:"harvest", date:d.harvest, kind:"clear", text:"Cut down the " + c.name.toLowerCase().replace(/ \(green manure\)/, ""), meta:where + " · cut at soil level before it seeds; leave the tops as a mulch or compost them, no need to dig in"},
      {key:"clear", date:d.clear, kind:"clear", text:where + " ready to plant", meta:nx ? CROP[nx.crop].name + " goes in next" : "plant straight into the mulch, or add compost first"}].map(j => Object.assign(j, {p, week:monday(j.date), done:!!(p.done || {})[j.key]})); }
  const under = c.huw.cov.includes(monthOf(d.sow)) || c.cover || c.tender;
  const sowWord = c.start ? c.start + v + (isTransplanted(c) ? "" : inW) : {module:"Sow " + c.name + v + " in modules", pot:"Sow " + c.name + v + " in pots", direct:"Sow " + c.name + v + inW, sets:(isTransplanted(c) ? "Start " + c.name + v + " in modules" : "Plant " + c.name + v + inW)}[c.how];
  const nextSow = c.succ ? P.plants.filter(q => q.crop === p.crop && q.id !== p.id && datesOf(q).sow > d.sow).map(q => datesOf(q).sow).sort()[0] : null;
  const out = [{key:"sow", date:d.sow, kind:c.how === "sets" && !isTransplanted(c) ? "plant" : "sow", text:sowWord, meta:(isTransplanted(c) ? (under ? "under cover" + (c.tender ? ", with warmth" : "") : "outside or under cover") + " · ready to plant in about " + Math.round(tpWeeks(c)) + " weeks" : where) + (nextSow ? " · next sowing " + fmt(nextSow) : "")}];
  if(d.plant) out.push({key:"plant", date:d.plant, kind:"plant", text:"Plant out " + c.name + v, meta:where + (under ? " · harden off for a week first" : "") + (d.waited ? " · waits for the last frost" : "")});
  const w = wantOf(p.crop), use = w && w.amt.use > 0 ? c.uses[w.amt.use - 1] : null;
  const winter = monthOf(d.clear) <= 3 || monthOf(d.clear) >= 11;
  if(c.style === "bulk") out.push({key:"harvest", date:d.harvest, kind:"harvest", text:"Harvest all the " + c.name.toLowerCase() + v, meta:where + " · " + (use ? use[0].toLowerCase() : "eat fresh, and share the glut")});
  else if(c.style === "ground") out.push({key:"harvest", date:d.harvest, kind:"harvest", text:c.name + v + " ready to lift", meta:where + " · lift as you need it" + (winter ? ", it can stay in the ground over winter" : " until " + fmt(d.clear))});
  else if(c.flower) out.push({key:"harvest", date:d.harvest, kind:"harvest", text:"First flowers: start cutting " + c.name.toLowerCase().replace(/ \(.*\)/, "") + v, meta:where + " · cut every few days and they keep coming"});
  else out.push({key:"harvest", date:d.harvest, kind:"harvest", text:"Start picking " + c.name + v, meta:where + " · then pick every few days"});
  const follow = c.follows.filter(id => CROP[id]).map(id => CROP[id].name.toLowerCase()).slice(0, 2);
  if(!c.perennial) out.push({key:"clear", date:d.clear, kind:"clear", text:"Clear " + c.name + v, meta:where + " is free" + (follow.length ? " · " + follow.join(" or ") + " follow well" : "")});
  return out.map(j => Object.assign(j, {p, week:monday(j.date), done:!!(p.done || {})[j.key]}));
}
const allJobs = () => P.plants.flatMap(jobsOf);
const RANK = {sow:1, plant:2, harvest:3, clear:4};
const byDate = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : RANK[a.kind] - RANK[b.kind];

/* ---------- bed readiness (no-dig: clear, cover, cardboard, compost) ---------- */
/* minutes per m², and weeks to wait after the step: rough figures for one person */
/* readiness, shown as four stages: Needs clearing (0) → Getting it ready (3) → Ready to plant (5) → Planted (6).
   1–4 are older plans' in-between steps and all read as "Getting it ready". */
const PREP = [
  {k:"wild", name:"Needs clearing", short:"Needs clearing", col:"#C8442F", job:"Clear and weed", min:30, tip:"Cut down the growth and dig out perennial roots (brambles, docks, nettles). Annual weeds can stay: the cardboard will smother them."},
  {k:"getting", name:"Getting it ready", short:"Getting ready", col:"#E0A030", job:"Lay cardboard and spread compost", min:13, tip:"Plain brown cardboard over the weeds, tape removed, overlapped by 15 cm and soaked; then about 10 cm of compost on top (100 litres a m², roughly two 50-litre bags), raked level. Very weedy ground can go under black sheeting for six weeks first."},
  {k:"getting", name:"Getting it ready", short:"Getting ready", col:"#E0A030", job:"Lay cardboard and spread compost", min:13, tip:"Plain brown cardboard over the weeds, tape removed, overlapped by 15 cm and soaked; then about 10 cm of compost on top (100 litres a m², roughly two 50-litre bags), raked level. Very weedy ground can go under black sheeting for six weeks first."},
  {k:"getting", name:"Getting it ready", short:"Getting ready", col:"#E0A030", job:"Lay cardboard and spread compost", min:13, tip:"Plain brown cardboard over the weeds, tape removed, overlapped by 15 cm and soaked; then about 10 cm of compost on top (100 litres a m², roughly two 50-litre bags), raked level. Very weedy ground can go under black sheeting for six weeks first."},
  {k:"getting", name:"Getting it ready", short:"Getting ready", col:"#E0A030", job:"Lay cardboard and spread compost", min:13, tip:"Plain brown cardboard over the weeds, tape removed, overlapped by 15 cm and soaked; then about 10 cm of compost on top (100 litres a m², roughly two 50-litre bags), raked level. Very weedy ground can go under black sheeting for six weeks first."},
  {k:"ready", name:"Ready to plant", short:"Ready", col:"#2E8B4E"},
  {k:"planted", name:"Planted", short:"Planted", col:"#6A4C93"}
];
const READY = [[0, "Needs clearing", "Weeds, grass or brambles to deal with first"], [3, "Getting it ready", "Cleared, with cardboard and compost to go on"], [5, "Ready to plant", "Compost on and raked level"], [6, "Planted", "Something’s growing in it now"]];
const stageI = i => i === 0 ? 0 : i < 5 ? 3 : i;
/* covers: any mix, at any stage. Fleece or hoops let tender crops go out a fortnight before the last frost */
const COVERS = [["net", "Netted", "against birds and butterflies"], ["fleece", "Fleeced", "tender crops out 2 weeks sooner"], ["hoop", "Hoop bed", "hoops for net, fleece or plastic"], ["cover", "Under glass", "greenhouse or polytunnel"]];
const coversTxt = b => COVERS.filter(x => b[x[0]]).map(x => x[1].toLowerCase()).join(" · ");
const frostEarly = b => b && (b.fleece || b.hoop) ? 14 : 0;
/* "Planted" (6) works like "Ready" for the planner; the chip shows Planted whenever something is growing now */
const growingNow = b => P.plants.some(p => p.bed === b.id && (p.existing || started(p)) && (() => { const [a, z] = span(p); return a <= today && today < z; })());
const prepShown = b => { const i = prepOf(b); if(i === 6) return P.plants.some(p => p.bed === b.id && p.existing) && !growingNow(b) ? 5 : 6; return i === 5 && growingNow(b) ? 6 : i; };
const needsWhat = b => prepOf(b) === 6 && !P.plants.some(p => p.bed === b.id && p.existing);
const SUNS = [["full", "full sun"], ["part", "part shade"], ["shade", "shady"]];
const SUN_COL = {full:"#F2C14E", part:"#C9D88C", shade:"#9AA79C"};
const prepOf = b => b.prep == null ? 5 : b.prep;
const bedArea = b => b.len * b.wid;
const compostL = b => Math.round(bedArea(b) * 100);
/* minutes of work left, and litres of compost still needed, to get a bed to ready */
function prepLeft(b){ const i = prepOf(b); if(i >= 5) return {min:0, litres:0}; return {min:Math.round(Math.max(5, ((i === 0 ? PREP[0].min : 0) + PREP[3].min) * bedArea(b))), litres:compostL(b)}; }
const hrs = m => m < 60 ? m + " min" : (Math.round(m / 30) / 2) + " h";
const nextPrep = b => prepOf(b) === 0 ? 0 : 3;
function prepChip(b){ const s = PREP[prepShown(b)]; return '<button class="prep-chip" style="--c:' + s.col + '" data-act="prep" data-bed="' + b.id + '" title="Tap to update"><i></i>' + esc(s.short) + "</button>"; }
function firstPlanting(b){ return P.plants.filter(p => p.bed === b.id && !(p.done || {})[datesOf(p).plant ? "plant" : "sow"]).map(p => datesOf(p).in).sort()[0]; }
function prepSheet(b){
  ED = {type:"prep", bed:b.id}; const cur = prepOf(b), st = stageI(cur), left = prepLeft(b), need = firstPlanting(b);
  const opt = x => '<li class="' + (st === x[0] ? "cur done" : x[0] < st ? "done" : "") + (x[0] === 6 ? " planted-step" : "") + '" style="--c:' + PREP[x[0]].col + '"><button data-act="prep-set" data-bed="' + b.id + '" data-i="' + x[0] + '"><i></i><span><b>' + x[1] + '</b><small class="muted">' + x[2] + "</small></span></button></li>";
  sheet(b.name + ": how ready is it?",
    '<p class="small muted" style="margin-bottom:12px">' + dimTxt(b.len, b.wid) + " (" + areaTxt(bedArea(b)) + ")" + (need ? " · first crop goes in " + fmtY(need) : "") + "</p>" +
    '<ol class="prep-steps">' + READY.map(opt).join("") + "</ol>" +
    '<p class="label" style="margin:14px 0 6px">Covers <span class="muted small">tick any that apply</span></p><div class="chips cover-chips">' + COVERS.map(x => '<button class="chip" data-act="bed-flag" data-bed="' + b.id + '" data-k="' + x[0] + '" aria-pressed="' + !!b[x[0]] + '">' + x[1] + " <small>" + x[2] + "</small></button>").join("") + "</div>" +
    existingList(b) + (cur < 5 ? '<p class="note small" style="margin-top:12px">Next: <b>' + esc(PREP[nextPrep(b)].job) + "</b>. " + esc(PREP[nextPrep(b)].tip) + '</p><p class="small" style="margin-top:8px">Left to do: about ' + hrs(left.min) + (left.litres ? ", plus " + left.litres + " litres of compost (" + Math.ceil(left.litres / 50) + " × 50 L bags)" : "") + ".</p>" : '<p class="note small" style="margin-top:12px">Ready to plant. Top it up with 2–3 cm of compost each winter.</p>'),
    '<span style="flex:1"></span><button class="btn primary" data-act="close">Done</button>');
}
function prepSummary(){
  const n = P.beds.length, area = totalArea(), ready = P.beds.filter(b => prepOf(b) >= 5), left = P.beds.reduce((a, b) => { const l = prepLeft(b); a.min += l.min; a.l += l.litres; return a; }, {min:0, l:0});
  const counts = PREP.map((s, i) => P.beds.filter(b => !b.future && stageI(prepShown(b)) === i).length);
  return '<div class="card cap"><div class="cap-row"><div><small>Beds</small><b>' + n + '</b></div><div><small>Growing space</small><b>' + areaTxt(area) + '</b></div><div><small>Ready</small><b>' + ready.length + " <span class=\"muted small\">(" + areaTxt(ready.reduce((a, b) => a + bedArea(b), 0)) + ')</span></b></div><div><small>Work left</small><b>' + (left.min ? hrs(left.min) : "none") + "</b></div></div>" +
    '<div class="prep-bar">' + counts.map((c, i) => c ? '<i style="flex:' + c + ";background:" + PREP[i].col + '" title="' + esc(PREP[i].name) + ": " + c + '"></i>' : "").join("") + "</div>" +
    '<div class="legend">' + PREP.map((s, i) => counts[i] ? '<span><i style="background:' + s.col + '"></i>' + esc(s.short) + " " + counts[i] + "</span>" : "").join("") + (left.l ? "<span>Compost still needed: " + left.l + " L (~" + Math.ceil(left.l / 50) + " bags)</span>" : "") + "</div></div>";
}
function prepJobs(){
  const build = P.beds.filter(b => b.future).map(b => { const need = b.buildBy ? b.buildBy + "-01" : firstPlanting(b); return {b, need, build:true, text:"Build bed " + b.name, meta:dimTxt(b.len, b.wid) + (b.buildBy ? " · planned for " + MONTH[+b.buildBy.slice(5) - 1] : " · no date yet") + " · then about " + compostL(b) + " L of compost to fill it", late:!!(b.buildBy && b.buildBy + "-01" <= addWeeks(thisWeek, 4))}; });
  return build.concat(P.beds.filter(b => prepOf(b) < 5 && !b.future).map(b => { const need = firstPlanting(b), i = nextPrep(b); return {b, need, text:PREP[i].job + " " + b.name, meta:"about " + hrs(Math.round(Math.max(5, PREP[i].min * bedArea(b)))) + (i === 3 ? " · " + compostL(b) + " L compost" : "") + (need ? " · first crop goes in " + fmtY(need) : ""), late:need && need <= addWeeks(thisWeek, 3)}; })).sort((a, z) => (a.need || "9") < (z.need || "9") ? -1 : 1);
}

/* ---------- gaps: bed space sitting empty in the growing season ---------- */
/* start the next crop in modules so it's ready to plant the week the last one comes out */
function freeRuns(b, i, from, to){
  const busy = P.plants.filter(p => p.bed === b.id && parts(p).includes(i)).map(span).filter(s => s[1] > from && s[0] < to).sort((a, z) => a[0] < z[0] ? -1 : 1);
  const out = []; let t = from;
  busy.forEach(s => { if(s[0] > t) out.push([t, s[0]]); if(s[1] > t) t = s[1]; }); if(t < to) out.push([t, to]); return out;
}
function gapIdeas(g, n){
  const wanted = new Set((P.wants || []).filter(w => w.amt.pw).map(w => w.crop));
  const before = P.plants.filter(p => p.bed === g.bed && parts(p).includes(g.part) && span(p)[1] <= g.from).sort((a, z) => span(z)[1] < span(a)[1] ? -1 : 1)[0];
  const likes = before ? CROP[before.crop].follows : [], b = bedById(g.bed), out = [];
  for(const c of CROPS){
    if(c.gm || c.perennial) continue;
    if(g.span && slicesForRows(c, 1) > g.span) continue;
    if(c.sun === "full" && (b.sun || "full") !== "full") continue;
    const tries = [];
    if(isTransplanted(c)) tries.push({crop:c.id, bed:g.bed, part:g.part, span:1, dates:{plant:g.from}});
    const f0 = parse(g.from); [0, 1, 2].forEach(k => { const i = f0.getMonth() * 2 + (f0.getDate() > 15 ? 1 : 0) + k, m = Math.floor(i / 2) % 12 + 1, yr = f0.getFullYear() + Math.floor(i / 24) - P.year; tries.push(Object.assign(newPlant(c.id, m, yr), {bed:g.bed, part:g.part, span:1, half:i % 2 ? "b" : "a", dates:{}})); });
    const long = daysBetween(g.from, g.to) > 84 && wanted.has(c.id);
    for(const t of tries){ const d = datesOf(t); if(t.dates.plant){ t.month = monthOf(d.sow); t.half = parse(d.sow).getDate() > 15 ? "b" : "a"; t.yr = parse(d.sow).getFullYear() - P.year; } if(d.sow < thisWeek || !sowOK(c, monthOf(d.sow)) || d.in < g.from || daysBetween(g.from, d.in) > (long ? 70 : 21) || d.clear > g.to) continue;
      if(c.tender && !b.cover && !c.cover && d.in < P.lf) continue;
      const score = (wanted.has(c.id) ? 100 : 0) + (likes.includes(c.id) ? 30 : 0) + (c.level === "easy" ? 10 : 0) + Math.min(16, daysBetween(d.in, d.clear) / 7) - daysBetween(g.from, d.in) / 3;
      out.push({c, d, t, before, score, wanted:wanted.has(c.id)}); break; }
  }
  return out.sort((a, z) => z.score - a.score).slice(0, n || 3);
}
/* a green manure to cover the soil for (most of) the gap; not mustard before brassicas */
function gmIdea(g){
  if((bedById(g.bed) || {}).pot) return null;
  const nextP = P.plants.filter(p => p.bed === g.bed && parts(p).includes(g.part) && span(p)[0] >= g.to).sort((a, z) => span(a)[0] < span(z)[0] ? -1 : 1)[0], nextC = nextP && CROP[nextP.crop];
  const hungry = nextC && ["brassicas", "cucurbits", "solanaceae"].includes(nextC.fam) || (nextC && nextC.id === "sweetcorn"), f0 = parse(g.from); let best = null;
  CROPS.filter(c => c.gm).forEach(c => { if(c.id === "gm-mustard" && nextC && nextC.fam === "brassicas") return;
    for(let k = 0; k < 3; k++){ const i = f0.getMonth() * 2 + (f0.getDate() > 15 ? 1 : 0) + k, m = Math.floor(i / 2) % 12 + 1, yr = f0.getFullYear() + Math.floor(i / 24) - P.year;
      const t = Object.assign(newPlant(c.id, m, yr), {bed:g.bed, part:g.part, span:1, half:i % 2 ? "b" : "a", dates:{}}); const d = gmFix(c, t);
      if(d.sow < thisWeek || d.sow < g.from || !sowOK(c, m) || d.clear > g.to || daysBetween(g.from, d.sow) > 21) continue;
      if(c.tender && d.sow < P.lf) continue;
      const score = daysBetween(d.sow, d.clear) + (c.fam === "legumes" ? (hungry ? 40 : 10) : 0) - daysBetween(g.from, d.sow);
      if(!best || score > best.score) best = {c, d, t, score, nextC}; break; } });
  return best;
}
/* winter green manures stand until the start of March, whenever they were sown */
function gmFix(c, t){ if(!c.winter) return datesOf(t); const d0 = datesOf(t); t.dates = {sow:d0.sow, harvest:(parse(d0.sow).getFullYear() + 1) + "-03-01"}; return datesOf(t); }
function gmIdeaFor(g, c){ const f0 = parse(g.from); for(let k = 0; k < 3; k++){ const i = f0.getMonth() * 2 + (f0.getDate() > 15 ? 1 : 0) + k, m = Math.floor(i / 2) % 12 + 1, yr = f0.getFullYear() + Math.floor(i / 24) - P.year; const t = Object.assign(newPlant(c.id, m, yr), {bed:g.bed, part:g.part, span:1, half:i % 2 ? "b" : "a", dates:{}}); const d = gmFix(c, t); if(d.sow < thisWeek || d.sow < g.from || !sowOK(c, m) || d.clear > g.to) continue; if(c.tender && d.sow < P.lf) continue; return {c, d, t}; } return null; }
function seasonGaps(){
  const s0 = maxD(thisWeek, P.year + "-03-01"), lastIn = P.year + "-10-15", out = [];
  P.beds.filter(b => prepOf(b) >= 3 && !needsWhat(b)).forEach(b => {
    const per = []; for(let i = 0; i < b.parts; i++) per.push(freeRuns(b, i, s0, (P.year + 1) + "-04-01").map(r => [monday(r[0]), r[1]]).filter(r => !(r[0] > lastIn || daysBetween(r[0], minD(r[1], P.year + "-11-01")) < 42)).map(r => r[0] + "|" + r[1]));
    const used = per.map(() => new Set());
    for(let i = 0; i < b.parts; i++) per[i].forEach(k => { if(used[i].has(k)) return; let n = 1; while(i + n < b.parts && per[i + n].includes(k)){ used[i + n].add(k); n++; } if(n * SLICE >= 0.2) out.push({bed:b.id, part:i, span:n, from:k.split("|")[0], to:k.split("|")[1]}); });
  });
  return out.sort((a, z) => a.from < z.from ? -1 : 1);
}
const minD = (a, b) => a < b ? a : b;
function useShare(){
  const a = P.year + "-03-01", z = P.year + "-11-01", len = daysBetween(a, z); let tot = 0, used = 0;
  P.beds.forEach(b => { for(let i = 0; i < b.parts; i++){ const pa = partArea(b); tot += pa * len; freeRuns(b, i, a, z).forEach(r => { used -= pa * daysBetween(r[0], r[1]); }); used += pa * len; } });
  return tot ? used / tot : 0;
}
const lc = t => t.split(" ").map(w => /^[A-Z][a-z]/.test(w) && !/^(French|Brussels|Little|Real)$/.test(w) ? w.toLowerCase() : w).join(" ");
/* crops planned but not in beds yet: say that first, rather than calling every bed free */
const toPlace = () => placing() ? [] : P.plants.filter(p => !bedById(p.bed) && !CROP[p.crop].gm);
function placeCard(){
  const l = toPlace(), n = new Set(l.map(p => p.crop)).size, pots = P.beds.length && P.beds.every(b => b.pot), them = pots ? "pots" : "beds"; if(!n || !P.beds.length) return "";
  return '<div class="card place-card no-print"><h3>Your ' + (n === 1 ? "crop isn’t" : plural(n, "crop") + " aren’t") + " in your " + them + ' yet</h3><p class="small">Put ' + (n === 1 ? "it" : "them") + " in to see what’s growing where each month. You can move anything afterwards.</p>" + '<button class="btn primary" data-act="fill">Put my crops in ' + them + "</button></div>";
}
function gapCard(){
  if(!P.beds.length || toPlace().length) return "";
  const gaps = seasonGaps().filter(g => gapIdeas(g, 1).length || gmIdea(g) || daysBetween(g.from, g.to) >= 70), share = useShare(), shown = gaps.slice(0, 6);
  const label = g => { const b = bedById(g.bed); const fr = fracTxt(g.span || 1, b.parts); return b.name + ((g.span || 1) >= b.parts ? " (whole bed)" : ", " + (fr || cmTxt((g.span || 1) * SLICE))); };
  return '<div class="card gaps"><div class="card-h"><h3>Gaps to fill</h3><span class="small muted">beds in use ' + Math.round(share * 100) + '% of Mar–Oct</span></div>' +
    (shown.length ? '<p class="small muted" style="margin-bottom:8px">Space that sits empty for 6 weeks or more. Starting the next crop in modules means it goes in the week the last one comes out.</p><ul class="gap-list">' + shown.map(g => { const ideas = gapIdeas(g, 1), x = ideas[0], weeks = Math.round(daysBetween(g.from, minD(g.to, (P.year + 1) + "-03-01")) / 7);
      return '<li><div><b>' + esc(label(g)) + '</b> <span class="small muted">free ' + fmtY(g.from) + " to " + (g.to >= (P.year + 1) + "-03-01" ? "next spring" : fmtY(g.to)) + " · " + weeks + " weeks</span>" +
        (() => { const gm = gmIdea(g); g.gm = gm; return ""; })() +
        (x ? '<p class="small">' + (x.d.plant ? "Start <b>" + esc(lc(x.c.name)) + "</b> in modules on " + fmt(x.d.sow) + ", plant out " + fmt(x.d.plant) : "Sow <b>" + esc(lc(x.c.name)) + "</b> " + fmt(x.d.sow)) + (x.before ? ", straight after the " + esc(CROP[x.before.crop].name.toLowerCase()) : "") + "; picking from " + fmt(x.d.harvest) + "." + (x.wanted ? "" : ' <span class="muted">Not on your list yet.</span>') + "</p>" : "") + (g.gm ? '<p class="small' + (x ? " muted" : "") + '">' + (x ? "Or cover the soil with a green manure: " : "Too short for a crop, but a green manure keeps the soil covered: ") + "<b>" + esc(lc(g.gm.c.name.replace(/ \(green manure\)/, ""))) + "</b>, sow " + fmt(g.gm.d.sow) + ", cut " + fmt(g.gm.d.harvest) + (g.gm.c.fam === "legumes" && g.gm.nextC ? ", adds nitrogen for the " + esc(lc(g.gm.nextC.name)) : "") + ".</p>" : (x ? "" : '<p class="small muted">Nothing fits neatly. Mulch it with compost to keep the soil covered.</p>')) +
        '</div><div class="row">' + (x ? '<button class="btn small primary" data-act="gap-add" data-bed="' + g.bed + '" data-part="' + g.part + '" data-span="' + g.span + '" data-crop="' + x.c.id + '" data-plant="' + (x.t.dates.plant || "") + '" data-month="' + x.t.month + '" data-half="' + (x.t.half || "a") + '" data-yr="' + (x.t.yr || 0) + '">Add ' + esc(lc(x.c.name)) + "</button>" : "") + (g.gm ? '<button class="btn small' + (x ? "" : " primary") + '" data-act="gap-add" data-bed="' + g.bed + '" data-part="' + g.part + '" data-span="' + g.span + '" data-crop="' + g.gm.c.id + '" data-plant="" data-sow="' + (g.gm.t.dates.sow || "") + '" data-cut="' + (g.gm.t.dates.harvest || "") + '" data-month="' + g.gm.t.month + '" data-half="' + g.gm.t.half + '" data-yr="' + g.gm.t.yr + '">Sow ' + esc(lc(g.gm.c.name.replace(/ \(green manure\)/, ""))) + "</button>" : "") + '<button class="btn small" data-act="gap-more" data-bed="' + g.bed + '" data-part="' + g.part + '" data-span="' + g.span + '" data-from="' + g.from + '" data-to="' + g.to + '">Other ideas</button></div></li>'; }).join("") + "</ul>" + (gaps.length > shown.length ? '<p class="small muted">' + plural(gaps.length - shown.length, "more gap") + " later in the year.</p>" : "")
    : '<p class="small">No long gaps: your beds are busy all season.</p>') + "</div>";
}

/* ---------- running late: knock-on effects on the next crop in the bed, and ways to fix them ---------- */
const lname = c => c.name.toLowerCase().replace(/ \(.*\)/, "");
/* the dates as they now stand: an overdue sowing or planting that isn't ticked is assumed to happen this week */
function actualOf(p){
  const c = CROP[p.crop], ks = stagesOf(c).filter(k => k === "sow" || k === "plant"), d0 = datesOf(p), done = p.done || {};
  const k = ks.find(x => !done[x]); if(!k || monday(d0[k]) >= addWeeks(thisWeek, -1)) return {d:d0, overdue:null};
  const q = JSON.parse(JSON.stringify(p)); q.dates = Object.assign({}, q.dates, {[k]:thisWeek});
  ["harvest", "clear"].forEach(x => { if(q.dates[x] && q.dates[x] < datesOf(q)[x]) delete q.dates[x]; });
  return {d:datesOf(q), overdue:k, q};
}
/* the planned dates: what the plan said before anything was ticked */
function plannedOf(p){ return datesOf(Object.assign({}, p, {done:{}})); }
function lateIssues(only){
  const out = [];
  P.plants.forEach(p => {
    if(only && p.id !== only) return; const b = bedById(p.bed); if(!b || p.existing && !(p.done || {}).plant && !(p.done || {}).sow) return;
    const a = actualOf(p), pl = plannedOf(p), late = daysBetween(pl.clear, a.d.clear);
    if(late < 7 || (p.done || {}).clear) return;
    const mine = parts(p);
    P.plants.filter(q => q.id !== p.id && q.bed === p.bed && parts(q).some(x => mine.includes(x)) && !started(q) && span(q)[0] >= pl.in && span(q)[0] < a.d.clear && !(q.ack || []).includes(p.id)).forEach(q => out.push({p, q, a, pl, late:Math.round(late / 7)}));
  });
  return out;
}
function lateFixes(x){
  const {p, q, a} = x, c = CROP[p.crop], qc = CROP[q.crop], qd = datesOf(q), free = monday(addDays(a.d.clear, 1)), fixes = [];
  /* keep the next crop in its modules (or pot it on) and plant it once the bed is free */
  if(isTransplanted(qc) && !(q.done || {}).plant){
    const t = Object.assign({}, q, {dates:Object.assign({}, q.dates, {plant:free})}); const td = datesOf(t);
    const hold = Math.round(daysBetween(qd.plant, free) / 7);
    if((q.done || {}).sow || qd.sow < thisWeek) fixes.push({k:"hold", v:free, text:(hold <= 3 ? "Keep the " + lname(qc) + " in their modules " + plural(hold, "week") + " longer" : "Pot the " + lname(qc) + " on into bigger pots") + " and plant out " + fmt(free)});
    else { const s2 = datesOf(Object.assign({}, q, {dates:{plant:free}})).sow; if(s2 >= thisWeek && sowOK(qc, monthOf(s2))) fixes.push({k:"later", v:free, text:"Sow the " + lname(qc) + " " + plural(Math.round(daysBetween(qd.sow, s2) / 7), "week") + " later (" + fmt(s2) + ") so they’re ready to plant " + fmt(free)}); else fixes.push({k:"hold", v:free, text:"Sow the " + lname(qc) + " as planned, pot them on, and plant out " + fmt(free)}); }
    void td;
  } else if(!isTransplanted(qc) && !(q.done || {}).sow){
    if(sowOK(qc, monthOf(free))) fixes.push({k:"sowlater", v:free, text:"Sow the " + lname(qc) + " " + fmt(free) + " instead, once the bed is free"});
  }
  /* or move the next crop somewhere free */
  const area = areaOf(q) || 0, sp = findSpace(Object.assign({}, q, {bed:"", auto:true}), area);
  if(sp.bed && !(sp.bed === q.bed && sp.part === q.part)){ const t = Object.assign({}, q, {bed:sp.bed, part:sp.part, span:sp.span}); fixes.push({k:"move", v:sp.bed + ":" + sp.part + ":" + sp.span, text:"Move the " + lname(qc) + " to " + whereText(t) + ", which is free then"}); }
  /* or finish the late crop early, if there's still some picking before the next crop is due */
  if(daysBetween(a.d.harvest, qd.in) >= 14 && c.style !== "bulk") fixes.push({k:"finish", v:monday(qd.in), text:"Pull the " + lname(c) + " " + fmt(monday(qd.in)) + ", " + plural(Math.round(daysBetween(qd.in, a.d.clear) / 7), "week") + " early, to make room"});
  return fixes;
}
function lateCard(){
  const L = lateIssues(); if(!L.length) return "";
  return '<div class="card late-card"><div class="card-h"><h3>Running late</h3></div>' + L.slice(0, 5).map((x, i) => { const c = CROP[x.p.crop], qc = CROP[x.q.crop], qd = datesOf(x.q), b = bedById(x.p.bed);
    return '<div class="late-item"><p><b>' + esc(c.name) + " in " + esc(whereText(x.p)) + "</b> " + (x.a.overdue ? "isn’t " + (x.a.overdue === "sow" ? "sown" : "planted out") + " yet, so it" : "went in late, so it") + " will now finish about " + fmt(x.a.d.clear) + ", " + plural(x.late, "week") + " later than planned. The " + esc(lname(qc)) + " " + (isTransplanted(qc) ? "were due to go in" : "were due to be sown") + " there " + fmt(qd.in) + ".</p>" +
      '<div class="late-fixes">' + lateFixes(x).map(f => '<button class="btn small" data-act="late-fix" data-k="' + f.k + '" data-p="' + x.p.id + '" data-q="' + x.q.id + '" data-v="' + f.v + '">' + esc(f.text) + "</button>").join("") + '<button class="btn small ghost" data-act="late-ok" data-p="' + x.p.id + '" data-q="' + x.q.id + '">Leave it, I’ll sort it out</button></div></div>'; }).join("") + "</div>";
}
function applyLateFix(k, pid, qid, v){
  const p = P.plants.find(x => x.id === pid), q = P.plants.find(x => x.id === qid); if(!p || !q) return;
  const qc = CROP[q.crop], c = CROP[p.crop], qs = datesOf(q).sow;
  change(() => {
    q.pin = true;
    if(k === "hold" && !(q.done || {}).sow) q.dates = Object.assign({}, q.dates, {sow:qs});
    if(k === "hold" || k === "later"){ q.dates = Object.assign({}, k === "later" ? {} : q.dates, {plant:v}); delete q.dates.harvest; delete q.dates.clear; if(k === "later"){ const s2 = datesOf(q).sow; q.month = monthOf(s2); q.half = parse(s2).getDate() > 15 ? "b" : "a"; q.yr = parse(s2).getFullYear() - P.year; } }
    if(k === "sowlater"){ q.dates = {sow:v}; q.month = monthOf(v); q.half = parse(v).getDate() > 15 ? "b" : "a"; q.yr = parse(v).getFullYear() - P.year; }
    if(k === "move"){ const [b, i, n] = v.split(":"); q.bed = b; q.part = +i; q.span = +n; }
    if(k === "finish"){ p.dates = Object.assign({}, p.dates, {clear:v}); }
  }, {hold:"The " + lname(qc) + " now go in " + fmt(v), later:"The " + lname(qc) + " are now sown later", sowlater:"The " + lname(qc) + " are now sown " + fmt(v), move:"The " + lname(qc) + " have moved", finish:"The " + lname(c) + " now come out " + fmt(v)}[k]);
}

/* ---------- entering dates: month and early / mid / late, or exact dates if switched on ---------- */
/* the value lives in an input with the given id (hidden in month mode), so everything that reads dates is unchanged */
const PARTS = [["e", "early", 5], ["m", "mid", 15], ["l", "late", 25]];
const dLabel = id => P.exactDates ? id : id + "-p";
function dateField(id, value, extra){
  value = value || ""; extra = extra || "";
  if(P.exactDates) return '<input type="date" id="' + id + '"' + extra + ' value="' + esc(value) + '">';
  const months = []; for(let i = -4; i < 21; i++){ const d = new Date(P.year, i, 1); months.push(d.getFullYear() + "-" + pad(d.getMonth() + 1)); }
  const ym = value.slice(0, 7), dd = +value.slice(8, 10) || 0, part = !value ? "m" : dd <= 10 ? "e" : dd <= 20 ? "m" : "l";
  if(ym && !months.includes(ym)) months.push(ym), months.sort();
  return '<span class="mdate"><input type="hidden" id="' + id + '"' + extra + ' value="' + esc(value) + '"><select id="' + id + '-p" data-dfor="' + id + '" aria-label="Early, mid or late">' + PARTS.map(x => '<option value="' + x[0] + '"' + (x[0] === part ? " selected" : "") + ">" + x[1] + "</option>").join("") + '</select><select id="' + id + '-m" data-dfor="' + id + '" aria-label="Month"><option value="">' + (value ? "—" : "let the planner decide") + "</option>" + months.map(m => { const [y, mo] = m.split("-").map(Number); return '<option value="' + m + '"' + (m === ym ? " selected" : "") + ">" + MONTH[mo - 1] + (y !== P.year ? " " + y : "") + "</option>"; }).join("") + "</select></span>";
}
function syncDate(id){
  const h = $("#" + id), m = $("#" + id + "-m"), pt = $("#" + id + "-p"); if(!h || !m) return;
  h.value = m.value ? m.value + "-" + pad(PARTS.find(x => x[0] === pt.value)[2]) : "";
}
function setDateUI(id){ const h = $("#" + id), m = $("#" + id + "-m"); if(h && m && !h.value) m.value = ""; }
const dateModeLink = () => '<button class="linkish small date-mode" data-act="date-mode">' + (P.exactDates ? "Use months instead (early, mid or late)" : "Use exact dates") + "</button>";

/* ---------- what's already growing (a "Planted" bed) ---------- */
function existingList(b){ const ps = P.plants.filter(p => p.bed === b.id && p.existing); if(!ps.length && prepOf(b) !== 6) return "";
  return '<div class="ex-list"><p class="label" style="margin:12px 0 6px">Growing here now</p>' + (ps.length ? '<ul class="plist compact">' + ps.map(p => { const d = datesOf(p), c = CROP[p.crop]; return '<li><button class="pcard" data-act="ex-edit" data-id="' + p.id + '"><b>' + esc(c.name) + (p.variety ? " · " + esc(p.variety) : "") + '</b><span class="when">' + esc(whereText(p)) + " · " + (c.style === "bulk" ? "harvest " : "picking from ") + fmtY(d.harvest) + " · clear " + fmtY(d.clear) + "</span></button></li>"; }).join("") + "</ul>" : '<p class="small muted">Nothing entered yet.</p>') + '<button class="btn small" data-act="ex-add" data-bed="' + b.id + '">+ Add what’s growing</button></div>'; }
function existingSheet(b, p, forceNew, crop){
  const isNew = forceNew != null ? forceNew : !p; const free = Array.from({length:b.parts}, (_, i) => i).filter(i => !P.plants.some(q => q.bed === b.id && q.existing && parts(q).includes(i)));
  p = p ? JSON.parse(JSON.stringify(p)) : {id:uid("p"), crop:crop || "", bed:b.id, part:free.length ? free[0] : 0, span:free.length === b.parts ? b.parts : 1, variety:"", dates:{}, done:{}, existing:true, pin:true, yr:0, half:"a"};
  ED = {type:"existing", bed:b.id, p, isNew};
  const c = CROP[p.crop], planted = (p.done || {}).plant || (p.done || {}).sow || "";
  const crops = CROPS.slice().sort((x, y) => x.name.localeCompare(y.name));
  const curRows = c && p.bed && (p.span || 1) < b.parts ? rowsOf(p) : 0;
  const where = '<option value="all"' + (!curRows ? " selected" : "") + ">The whole bed</option>" + [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20].map(n => '<option value="' + n + '"' + (curRows === n ? " selected" : "") + ">" + rowWord(n) + "</option>").join("") + (curRows && ![1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20].includes(curRows) ? '<option value="' + curRows + '" selected>' + rowWord(curRows) + "</option>" : "");
  sheet("What’s growing in " + b.name + "?",
    '<p class="small muted" style="margin-bottom:12px">Add each crop that’s in the ground now. The planner keeps that space for it and plans the next crop to follow on.</p>' +
    '<div class="field"><label for="ex-crop">Crop</label><select id="ex-crop"><option value="">Choose a crop…</option>' + GROUPS().map(L => '<optgroup label="' + esc(L[1]) + '">' + crops.filter(x => x.level === L[0]).map(x => '<option value="' + x.id + '"' + (p.crop === x.id ? " selected" : "") + ">" + esc(x.name) + "</option>").join("") + "</optgroup>").join("") + '<optgroup label="Green manures">' + crops.filter(x => x.gm).map(x => '<option value="' + x.id + '"' + (p.crop === x.id ? " selected" : "") + ">" + esc(x.name) + "</option>").join("") + "</optgroup></select></div>" +
    '<div class="field"><label for="ex-var">Variety <span class="muted small">if you know it</span></label><input type="text" id="ex-var" list="ex-vlist" value="' + esc(p.variety || "") + '" autocomplete="off"><datalist id="ex-vlist">' + (c ? varietiesOf(c.id).map(v => '<option value="' + esc(v.name) + '">').join("") : "") + "</datalist></div>" +
    '<div class="grid2"><div class="field"><label for="ex-where">How much of the bed</label><select id="ex-where">' + where + '</select></div><div class="field"><label for="ex-count">How many plants</label><input type="number" id="ex-count" min="1" value="' + (p.count || "") + '" placeholder="not sure"></div></div>' +
    '<div class="grid2"><div class="field"><label for="' + dLabel("ex-planted") + '">Planted or sown</label>' + dateField("ex-planted", planted) + '</div><div class="field"><label for="' + dLabel("ex-har") + '">First harvest <span class="muted small">expected</span></label>' + dateField("ex-har", (p.dates || {}).harvest) + "</div></div>" +
    '<div class="grid2"><div class="field"><label for="' + dLabel("ex-clear") + '">Finished, bed free <span class="muted small">expected</span></label>' + dateField("ex-clear", (p.dates || {}).clear) + '</div><div class="field"><label for="ex-note">Notes</label><input type="text" id="ex-note" value="' + esc(p.note || "") + '" placeholder="e.g. under fleece, netted"></div></div>' +
    '<p style="margin:-4px 0 10px">' + dateModeLink() + '</p><div id="ex-preview"></div>',
    (isNew ? "" : '<button class="btn danger" data-act="ex-del">Remove</button>') + '<span style="flex:1"></span>' + (isNew ? '<button class="btn" data-act="ex-again">Save, add another</button>' : "") + '<button class="btn primary" data-act="ex-save">Save</button>');
  exPreview();
}
function readExisting(){
  const p = ED.p, b = bedById(ED.bed); p.crop = $("#ex-crop").value; const c = CROP[p.crop];
  const wv = $("#ex-where").value;
  if(wv === "all" || !c){ p.part = 0; p.span = b.parts; }
  else { const n = Math.min(b.parts, slicesForRows(c, +wv)); const others = P.plants.filter(q => q.bed === b.id && q.id !== p.id && q.existing); const free = i => !others.some(q => parts(q).includes(i)); let st = (p.span || 1) < b.parts && Array.from({length:n}, (_, k) => p.part + k).every(k => k < b.parts && free(k)) ? p.part : -1; for(let k = 0; st < 0 && k + n <= b.parts; k++) if(Array.from({length:n}, (_, m) => k + m).every(free)) st = k; p.part = Math.max(0, st); p.span = n; }
  p.area = r1(partArea(b) * p.span);
  p.variety = $("#ex-var").value.trim(); const cnt = Math.round(+$("#ex-count").value || 0); if(cnt > 0) p.count = cnt; else delete p.count;
  const note = $("#ex-note").value.trim(); if(note) p.note = note; else delete p.note;
  const pl = $("#ex-planted").value, har = $("#ex-har").value, cl = $("#ex-clear").value;
  p.done = {}; p.dates = {};
  if(c){ const k = isTransplanted(c) ? "plant" : "sow"; if(pl) p.done[k] = pl; if(har) p.dates.harvest = har; if(cl) p.dates.clear = cl;
    if(!pl && !har && !cl) p.done[k] = monday(addWeeks(today, -Math.round(c.th / 2)));
    const d = datesOf(p); const ks = stagesOf(c); ks.slice(0, ks.indexOf(k) + 1).forEach(x => { if(!p.done[x] && d[x] <= today) p.done[x] = d[x]; });
    const s = p.done.sow || d.sow; p.month = monthOf(s); p.half = parse(s).getDate() > 15 ? "b" : "a"; p.yr = parse(s).getFullYear() - P.year; }
  return p;
}
function exPreview(){
  const p = readExisting(), c = CROP[p.crop], el = $("#ex-preview"); if(!el) return;
  if(!c){ el.innerHTML = ""; return; }
  const d = datesOf(p), b = bedById(ED.bed);
  if(P.exactDates){ $("#ex-har").placeholder = d.harvest; $("#ex-clear").placeholder = d.clear; }
  const est = !$("#ex-har").value || !$("#ex-clear").value;
  const after = P.plants.filter(q => q.id !== p.id && q.bed === b.id && parts(q).some(x => parts(p).includes(x)) && span(q)[0] < d.clear && span(q)[1] > d.in);
  el.innerHTML = '<div class="dates"><div><small>' + (isTransplanted(c) ? "Planted out" : "Sown") + "</small><b>" + fmtY(d.in) + "</b></div><div><small>" + (c.style === "bulk" ? "Harvest" : "Picking from") + "</small><b>" + fmtY(d.harvest) + "</b></div><div><small>Bed free</small><b>" + fmtY(d.clear) + "</b></div></div>" +
    (est ? '<p class="small muted" style="margin-bottom:8px">Dates you leave blank are worked out from ' + esc(c.name.toLowerCase()) + "’s usual timings. Change them if you know better.</p>" : "") +
    (!$("#ex-count").value ? '<p class="small muted" style="margin-bottom:8px">That space usually holds about ' + Math.max(1, Math.round(areaOf(p) * density(c))) + " plants.</p>" : "") +
    (after.length ? '<p class="note warn small">The planner had ' + esc(Array.from(new Set(after.map(q => CROP[q.crop].name))).join(", ")) + " planned here then. Saving moves " + (after.length === 1 ? "it" : "them") + " to another space.</p>" : "");
}
function saveExisting(another){
  const p = readExisting(); if(!CROP[p.crop]){ $("#ex-crop").focus(); toast("Choose the crop first"); return; }
  const b = bedById(ED.bed), isNew = ED.isNew;
  change(() => {
    const i = P.plants.findIndex(x => x.id === p.id); if(i >= 0) P.plants[i] = p; else P.plants.push(p);
    b.prep = 6;
    if(!wantOf(p.crop) && !CROP[p.crop].gm){ const w = ensureWant(p.crop, p.variety); w.amt.pw = 0; }
    const moved = P.plants.filter(q => q.id !== p.id && q.bed === b.id && !q.existing && !started(q) && clashes(q).length);
    moved.forEach(q => { q.bed = ""; if(q.m && !q.pin){ placeAll(q, q.area || 0); q.m = true; } });
  }, CROP[p.crop].name + (isNew ? " added to " : " saved in ") + b.name);
  if(another){ existingSheet(b); } else { closeSheet(); prepSheet(b); }
}

/* ---------- seed trays & pots ---------- */
const TRAYS = {
  cd60:{name:"Charles Dowding 60-cell trays", short:"CD60 cells", per:60, unit:"tray", note:"small cells (about 3 cm, 21 cm³): lettuce, onions, beetroot, leeks, brassicas, herbs"},
  hr20:{name:"Huw Richards 20-cell trays", short:"HR20 cells", per:20, unit:"tray", note:"bigger cells, same as the 40L tray: beans, squash, courgettes, sweetcorn, onion sets"},
  pot7:{name:"7 cm pots", short:"7 cm pots", per:1, unit:"pot", note:"for tomatoes, peppers, aubergines, and potting on"}
};
const TRAY_KEYS = ["cd60", "hr20", "pot7"];
/* how many seeds share a cell (Dowding multisowing) and which container suits each crop */
const MULTI = {"onions-seed":5, "leeks":4, "spring-onion":10, "beetroot":3, "peas":3, "spinach":2, "turnips":3, "swede":1, "chard":1, "coriander":4, "dill":3, "parsley":3, "rocket":3, "mustards":2, "pak-choi":1, "kohlrabi":1};
const BIG = ["bean-broad","bean-bush","bean-climbing","bean-runner","courgettes","cucumbers","squash-summer","squash-winter","sweetcorn","onions-sets","shallots"];
const POTS = ["tomatoes","peppers","aubergine"];
const defaultTray = c => POTS.includes(c.id) ? "pot7" : BIG.includes(c.id) ? "hr20" : "cd60";
const SPARE = 1.2;
function plantsOf(p){ const c = CROP[p.crop]; if(p.count) return p.count; if(p.amount) return amountPlan(c, p.amount).plants; const b = bedById(p.bed); const a = p.area || (b ? partArea(b) * parts(p).length : 1); return Math.max(1, Math.round(a * density(c, amtOf(c.id)))); }
/* the planting's trays: what it's started in and how many cells, from the log or a sensible default */
function startOf(p){ const c = CROP[p.crop]; if(!isTransplanted(c) || p.existing) return null; if(p.start && p.start.type) return p.start; const t = defaultTray(c); return {type:t, cells:Math.max(1, Math.ceil(plantsOf(p) * SPARE / (t === "pot7" ? 1 : multiOf(c.id) || 1))), auto:true}; }
function trayWindow(p){ const d = datesOf(p); return d.plant ? [monday(d.sow), monday(d.plant)] : null; }
const capOf = t => (P.stock && P.stock[t] || 0) * TRAYS[t].per;
/* cells in use each week: {week: {cd60:n, hr20:n, pot7:n, list:[...]}} */
function trayUse(plants){
  const use = {};
  (plants || P.plants).forEach(p => { const s = startOf(p), w = trayWindow(p); if(!s || !w) return; for(let k = w[0]; k < w[1]; k = addWeeks(k, 1)){ const u = use[k] = use[k] || {cd60:0, hr20:0, pot7:0, list:[]}; u[s.type] += s.cells; u.list.push(p); } });
  return use;
}
function trayCrunch(p){ const s = startOf(p), w = trayWindow(p); if(!s || !w || !capOf(s.type)) return null; const use = trayUse(); let worst = null; for(let k = w[0]; k < w[1]; k = addWeeks(k, 1)){ const u = (use[k] || {})[s.type] || 0; if(u > capOf(s.type) && (!worst || u > worst.u)) worst = {k, u}; } return worst ? {type:s.type, week:worst.k, used:worst.u, cap:capOf(s.type)} : null; }
function freeCells(type, from, to, exclude){ const use = trayUse(P.plants.filter(q => q !== exclude && q.id !== (exclude || {}).id)); let min = capOf(type); for(let k = from; k < to; k = addWeeks(k, 1)) min = Math.min(min, capOf(type) - ((use[k] || {})[type] || 0)); return min; }
function stockHTML(){
  return '<div class="stock">' + TRAY_KEYS.map(t => '<div class="stock-row"><div><b>' + esc(TRAYS[t].name) + '</b><small class="muted">' + esc(TRAYS[t].note) + '</small></div><div class="stepper"><button class="btn small" data-act="stock" data-t="' + t + '" data-d="-1" aria-label="One fewer">−</button><input type="number" min="0" data-stock="' + t + '" value="' + ((P.stock || {})[t] || 0) + '" aria-label="How many ' + esc(TRAYS[t].name) + '"><button class="btn small" data-act="stock" data-t="' + t + '" data-d="1" aria-label="One more">+</button></div><small class="muted cells">= ' + capOf(t) + " " + (t === "pot7" ? "pots" : "cells") + "</small></div>").join("") + "</div>";
}
function viewTrays(){
  const use = trayUse(), weeks = []; const first = Object.keys(use).sort()[0]; let w = monday(first && first < P.year + "-01-04" ? first : P.year + "-01-04"); const end = P.year + "-09-01"; for(; w < end; w = addWeeks(w, 1)) weeks.push(w);
  const peak = t => weeks.reduce((m, k) => { const u = (use[k] || {})[t] || 0; return u > m.u ? {u, k} : m; }, {u:0, k:null});
  const nowU = use[thisWeek] || {cd60:0, hr20:0, pot7:0, list:[]};
  const cell = (t, k) => { const u = (use[k] || {})[t] || 0, cap = capOf(t); const r = cap ? u / cap : (u ? 2 : 0); const cls = !u ? "" : r > 1 ? "over" : r > 0.8 ? "high" : "ok"; return '<td class="' + cls + '" title="' + esc(TRAYS[t].short + ", week of " + fmt(k) + ": " + u + " of " + cap) + '">' + (u || "") + "</td>"; };
  const buy = TRAY_KEYS.map(t => { const pk = peak(t), short = pk.u - capOf(t); return short > 0 ? {t, n:Math.ceil(short / TRAYS[t].per), pk} : null; }).filter(Boolean);
  return '<button class="back-link no-print" data-act="back" data-parent="plan">← Back</button><div class="hero"><div><p class="eyebrow">Seed trays &amp; pots</p><h1>What’s in your trays</h1></div><button class="btn no-print" data-act="stock-edit">My trays</button></div>' +
    (TRAY_KEYS.every(t => !capOf(t)) ? '<p class="note warn" style="margin-bottom:14px">Tell the planner how many trays and pots you have, and it will warn you before you sow more than fits. <button class="btn small" data-act="stock-edit">Add my trays</button></p>' : "") +
    '<div class="tray-sum">' + TRAY_KEYS.map(t => { const pk = peak(t), cap = capOf(t), u = nowU[t]; return '<div class="card tcard"><small>' + esc(TRAYS[t].short) + '</small><b>' + u + " <span class=\"muted\">/ " + cap + '</span></b><small class="muted">in use this week</small><div class="meter"><i style="width:' + Math.min(100, cap ? u / cap * 100 : 0) + '%"></i></div><small class="' + (pk.u > cap ? "bad" : "muted") + '">' + (pk.u ? "Busiest: " + pk.u + " in week of " + fmt(pk.k) : "Not used yet") + "</small></div>"; }).join("") + "</div>" +
    (buy.length ? '<p class="note warn" style="margin:12px 0">' + buy.map(b => "You’re short of " + TRAYS[b.t].short + " in the week of " + fmt(b.pk.k) + " (" + b.pk.u + " needed, " + capOf(b.t) + " available). That’s " + plural(b.n, TRAYS[b.t].unit) + " more, or move a sowing a week or two.").join(" ") + "</p>" : '<p class="note" style="margin:12px 0">Everything fits in the trays you have.</p>') +
    '<div class="card cal-card"><h3 style="margin-bottom:8px">Cells in use, week by week</h3><div class="cal-wrap"><table class="year trays"><thead><tr><th></th>' + weeks.map(k => "<th>" + (parse(k).getDate() <= 7 ? MON[parse(k).getMonth()] : "") + "</th>").join("") + "</tr></thead><tbody>" + TRAY_KEYS.map(t => "<tr><th>" + esc(TRAYS[t].short) + ' <small class="muted">' + capOf(t) + "</small></th>" + weeks.map(k => cell(t, k)).join("") + "</tr>").join("") + '</tbody></table></div><div class="legend"><span><i class="lg tk-ok"></i>room to spare</span><span><i class="lg tk-high"></i>nearly full</span><span><i class="lg tk-over"></i>more than you have</span></div></div>' +
    '<div class="card"><h3>Sowings in trays</h3><ul class="plist compact" style="margin-top:8px">' + P.plants.filter(p => startOf(p) && trayWindow(p)).sort((a, b) => datesOf(a).sow < datesOf(b).sow ? -1 : 1).map(p => { const s = startOf(p), w = trayWindow(p), cr = trayCrunch(p); return '<li><button class="pcard" data-act="edit" data-id="' + p.id + '"><b>' + esc(CROP[p.crop].name) + (p.variety ? " · " + esc(p.variety) : "") + "</b>" + (cr ? '<span class="flag bad">Trays full</span>' : "") + '<span class="small muted" style="display:block">' + s.cells + " " + esc(TRAYS[s.type].short) + (multiOf(p.crop) && s.type !== "pot7" ? " (" + multiOf(p.crop) + " seeds a cell)" : "") + (s.auto ? " · suggested" : "") + '</span><span class="when">In trays ' + fmt(w[0]) + " to " + fmt(w[1]) + "</span></button></li>"; }).join("") + "</ul></div>";
}
const indoorsHTML = () => '<div class="chips">' + [["0", "Not really", "the planner waits for outdoor sowing times"], ["1", "Yes: a greenhouse, cold frame or bright windowsill", "hardy crops can start a few weeks earlier under cover"]].map(x => '<button class="chip stage-chip" data-act="indoors" data-v="' + x[0] + '" aria-pressed="' + (!!P.indoors === (x[0] === "1")) + '"><span><b>' + x[1] + '</b><small style="display:block;font-weight:400">' + x[2] + "</small></span></button>").join("") + "</div>";
function stockSheet(){ ED = {type:"stock"}; sheet("My seed trays & pots", '<p style="margin-bottom:12px">How many of each do you have? The planner counts cells week by week, so you can reuse trays instead of buying one for every crop.</p>' + stockHTML(), '<span style="flex:1"></span><button class="btn primary" data-act="close">Done</button>'); }

/* ---------- regular jobs ---------- */
const has = ids => P.plants.some(p => ids.includes(p.crop));
const hasFam = f => P.plants.some(p => CROP[p.crop].fam === f);
const SEASONS = [["all", "All year", null], ["grow", "Growing season (Mar–Oct)", [3,4,5,6,7,8,9,10]], ["spring", "Spring (Mar–May)", [3,4,5]], ["summer", "Summer (Jun–Aug)", [6,7,8]], ["autumn", "Autumn (Sep–Nov)", [9,10,11]], ["winter", "Winter (Dec–Feb)", [12,1,2]]];
const EVERY = [[1, "Weekly"], [2, "Every 2 weeks"], [4, "Every 4 weeks"], [8, "Every 8 weeks"], [13, "Every 3 months"], [26, "Twice a year"], [52, "Once a year"]];
const ROUTINE = [
  {id:"seedlings", every:1, text:"Check and water seedlings in trays", meta:"most days while trays are full", when:w => (trayUse()[w] || {list:[]}).list.length > 0},
  {id:"weed", every:1, months:[3,4,5,6,7,8,9,10], text:"Quick weed and hoe", meta:"ten minutes a bed while weeds are tiny"},
  {id:"slugs", every:1, months:[3,4,5,6,7,8,9,10], text:"Slug patrol", meta:"after rain or at dusk, especially round new plantings"},
  {id:"water", every:1, months:[5,6,7,8,9], text:"Water beds in dry spells", meta:"a good soak twice a week beats a sprinkle every day"},
  {id:"feed", every:1, months:[7,8,9], text:"Feed tomatoes, peppers and cucumbers", meta:"liquid feed once fruit sets", when:() => has(["tomatoes","peppers","aubergine","cucumbers"])},
  {id:"tomato", every:1, months:[6,7,8,9], text:"Pinch out tomato side shoots and tie in", meta:"cordon tomatoes", when:() => has(["tomatoes"])},
  {id:"vent", every:1, months:[3,4,5,6,7,8,9], text:"Open the greenhouse or tunnel on warm days", meta:"and close it at night in spring", when:() => P.beds.some(b => b.cover) || P.plants.some(p => CROP[p.crop].cover)},
  {id:"nets", every:2, months:[4,5,6,7,8,9,10], text:"Check the netting on brassicas", meta:"for gaps, pigeons and caterpillar eggs", when:() => hasFam("brassicas")},
  {id:"compost", every:4, text:"Turn the compost heap", meta:"and add browns if it’s wet"},
  {id:"trays", every:4, months:[2,3,4,5,6,7,8], text:"Clean empty trays and restock compost", meta:"so the next sowing is quick"},
  {id:"store", every:4, months:[10,11,12,1,2,3], text:"Check stored crops for rot", meta:"onions, squash, potatoes", when:() => P.plants.some(p => CROP[p.crop].style === "bulk")},
  {id:"mulch", every:4, months:[11,12,1,2], text:"Mulch empty beds with compost", meta:"2–3 cm on beds you’ve cleared"},
  /* suggestions: off until you switch them on */
  {id:"thin", sug:1, every:1, months:[4,5,6,7], text:"Thin direct-sown seedlings", meta:"carrots, parsnips, radish, beetroot", when:() => P.plants.some(p => CROP[p.crop].how === "direct")},
  {id:"harden", sug:1, every:1, months:[3,4,5,6], text:"Harden off seedlings", meta:"out by day, in at night, for a week before planting", when:w => (trayUse()[w] || {list:[]}).list.length > 0},
  {id:"earthup", sug:1, every:2, months:[5,6], text:"Earth up potatoes", meta:"or mulch round them, to keep tubers in the dark", when:() => hasFam("potatoes")},
  {id:"climbers", sug:1, every:1, months:[6,7,8], text:"Tie in climbing beans and peas", meta:"and pinch out the tops at the top of the canes", when:() => has(["bean-climbing","bean-runner","peas"])},
  {id:"pests", sug:1, every:2, months:[5,6,7,8,9], text:"Check for aphids, whitefly and caterpillars", meta:"under leaves; squash or wash off early"},
  {id:"edges", sug:1, every:4, months:[4,5,6,7,8,9,10], text:"Trim bed edges and weed the paths", meta:"stops weeds creeping in from the sides"},
  {id:"green", sug:1, every:4, months:[8,9,10], text:"Sow green manure on beds left empty", meta:"for a month or more; or mulch them"},
  {id:"butts", sug:1, every:4, text:"Check water butts and gutters", meta:"clear leaves so they fill"},
  {id:"frost", sug:1, every:1, months:[10,11,12,1,2,3,4], text:"Check fleece and cloches before frosty nights", meta:"weigh down the edges"},
  {id:"seeds", sug:1, every:4, months:[11,12,1,2], text:"Check your seed stock and order seeds", meta:"seed packets older than 2–3 years germinate poorly"},
  {id:"tools", sug:1, every:8, text:"Clean and sharpen tools", meta:"hoe, secateurs and spade"},
  {id:"leaves", sug:1, every:1, months:[11], text:"Collect leaves for leaf mould", meta:"bag them damp and leave for a year"},
  {id:"glass", sug:1, every:52, months:[10,11], text:"Clean the greenhouse glass and staging", meta:"lets in winter light and clears pests", when:() => P.beds.some(b => b.cover)},
  {id:"plan", sug:1, every:4, text:"Look ahead at next month’s sowings", meta:"check seeds, compost and trays are ready"},
  {id:"photo", sug:1, every:4, text:"Take a photo of the plot", meta:"handy for next year’s plan"}
];
const R0 = () => { const R = P.routine = P.routine || {}; R.off = R.off || {}; R.on = R.on || {}; R.done = R.done || {}; R.every = R.every || {}; R.custom = R.custom || []; return R; };
const allRoutine = () => ROUTINE.concat(R0().custom.map(c => Object.assign({own:1, meta:"your own job"}, c)));
/* new plans start with no regular jobs (optIn); older plans keep the built-in ones on */
const isOn = r => { const R = R0(); return r.sug || R.optIn ? !!R.on[r.id] : !R.off[r.id]; };
const everyOf = r => R0().every[r.id] || r.every;
const seasonOf = m => (SEASONS.find(s => JSON.stringify(s[2]) === JSON.stringify(m || null)) || [null, (m || []).map(x => MON[x - 1]).join(", ")])[1];
const dueBy = (id, every, w) => { const last = R0().done[id]; return !last || last === w || daysBetween(last, w) >= every * 7; };
function routineDue(w){
  const R = R0(), m = parse(w).getMonth() + 1;
  return allRoutine().filter(r => isOn(r) && (!r.months || r.months.includes(m)) && (!r.when || r.when(w)) && dueBy(r.id, everyOf(r), w)).map(r => Object.assign({}, r, {every:everyOf(r), done:R.done[r.id] === w}));
}
/* picking and lifting, worked out from what's in the ground: one line per crop */
function harvestDue(w){
  const R = R0(), by = {};
  P.plants.forEach(p => { const c = CROP[p.crop]; if(c.style === "bulk" || c.gm) return; const d = datesOf(p); if(!(monday(d.harvest) < w && w < monday(d.clear)) || (p.done || {}).clear || !inPick(c, addDays(w, 3))) return; (by[p.crop] = by[p.crop] || []).push(p); });
  return Object.keys(by).map(id => { const c = CROP[id], every = c.style === "pick" ? 1 : 2, key = "h:" + id, beds = Array.from(new Set(by[id].map(p => bedById(p.bed) ? bedById(p.bed).name : ""))).filter(Boolean);
    return {id:key, every, harvest:true, flower:!!c.flower, text:c.flower ? "Cut " + c.name.toLowerCase().replace(/ \(.*\)/, "") + " for the house" : (c.style === "pick" ? "Pick " : "Lift ") + c.name.toLowerCase() + (c.style === "ground" ? " as you need it" : ""), meta:(beds.length ? beds.join(", ") + " · " : "") + (c.flower ? "cutting often keeps them flowering" : c.style === "pick" ? "picking often keeps it coming" : monthOf(datesOf(by[id][0]).clear) <= 3 || monthOf(datesOf(by[id][0]).clear) >= 11 ? "can stay in the ground over winter" : "until " + fmt(datesOf(by[id][0]).clear)), done:R.done[key] === w}; }).filter(r => dueBy(r.id, r.every, w));
}
function routineRow(r){ const R = R0(); return '<li class="rrow' + (isOn(r) ? "" : " off") + '"><label class="rcheck"><input type="checkbox" data-routine="' + r.id + '"' + (isOn(r) ? " checked" : "") + "><span><b>" + esc(r.text) + '</b><small class="muted">' + esc(seasonOf(r.months)) + (r.own ? "" : " · " + esc(r.meta)) + '</small></span></label><select data-revery="' + r.id + '" aria-label="How often: ' + esc(r.text) + '">' + EVERY.map(e => '<option value="' + e[0] + '"' + (everyOf(r) === e[0] ? " selected" : "") + ">" + e[1] + "</option>").join("") + "</select>" + (r.own ? '<button class="btn small ghost danger" data-act="rdel" data-id="' + r.id + '" aria-label="Delete ' + esc(r.text) + '">×</button>' : "") + "</li>"; }
function routineSheet(){
  ED = {type:"routine"}; const list = allRoutine();
  const mine = list.filter(r => !r.sug && !r.own), sug = list.filter(r => r.sug), own = list.filter(r => r.own);
  sheet("Regular jobs", '<p style="margin-bottom:12px">These appear on your To do list when they’re due. Tick to switch a job on or off, and change how often it comes round. Picking and lifting jobs are added for you from what’s growing.</p>' +
    '<h3 class="rh">Your own jobs</h3><ul class="vlist rlist">' + own.map(routineRow).join("") + "</ul>" +
    '<div class="radd"><input type="text" id="r-text" placeholder="e.g. Feed the fruit trees" aria-label="New job"><select id="r-every" aria-label="How often">' + EVERY.map(e => '<option value="' + e[0] + '"' + (e[0] === 4 ? " selected" : "") + ">" + e[1] + '</option>').join("") + '</select><select id="r-when" aria-label="When in the year">' + SEASONS.map(s => '<option value="' + s[0] + '">' + s[1] + "</option>").join("") + '</select><button class="btn small primary" data-act="radd">Add</button></div>' +
    '<h3 class="rh">The usual jobs</h3><ul class="vlist rlist">' + mine.map(routineRow).join("") + "</ul>" +
    '<h3 class="rh">More ideas</h3><p class="small muted">Off until you tick them.</p><ul class="vlist rlist">' + sug.map(routineRow).join("") + "</ul>",
    '<span style="flex:1"></span><button class="btn primary" data-act="close">Done</button>', true);
}

/* ---------- plot map: beds and features placed to scale, in metres ---------- */
const FEATURES = {
  path:{name:"Path", w:0.6, h:4, col:"#D9CBB5"}, shed:{name:"Shed", w:2, h:1.8, col:"#A88B6E"}, compost:{name:"Compost bays", w:2.4, h:1, col:"#7A5C43"},
  water:{name:"Water butt", w:0.6, h:0.6, col:"#6FA7CC"}, tree:{name:"Tree", w:3, h:3, col:"#9BC59A", round:true}, perennial:{name:"Perennials", w:1.5, h:1.5, col:"#B9D8A2"},
  greenhouse:{name:"Greenhouse", w:2.4, h:1.8, col:"#CFE6EE"}, other:{name:"Other", w:1, h:1, col:"#CFC8BE"}
};
let mapSel = null, mapMode = "crops", mapMove = false, mapZoom = 1, mapMenu = false, mapLayer = (() => { try{ return localStorage.getItem("allotment-simple:mlayer") || "now"; }catch(e){ return "now"; } })();
/* planned beds and features: not built yet; shown on the "Plan" map, and a planned bed takes crops only from its build-by month */
const isFuture = o => !!(o && o.future);
const shownOnMap = o => mapLayer === "plan" || !isFuture(o);
const builtFrom = b => b.buildBy ? b.buildBy + "-15" : null;
const ZOOMS = [1, 1.5, 2, 3];
const MAPGAP = 0.5;
const fp = b => b.rot ? {w:b.len, h:b.wid} : {w:b.wid, h:b.len};
function mapInit(){
  P.map = P.map || {w:0, h:0, north:0, items:[]};
  if(!P.map.w){ const pos = autoLayout(P.beds, 0); P.map.w = Math.max(6, Math.ceil(pos.w + 1)); P.map.h = Math.max(6, Math.ceil(pos.h + 1)); save(); }
}
/* sections as rows, beds side by side with paths between, wrapping at the plot width */
function autoLayout(beds, width){
  let y = MAPGAP, maxW = 0; const W0 = width || 9;
  P.sections.forEach(sec => { const bs = beds.filter(b => b.section === sec.id); if(!bs.length) return; let x = MAPGAP, rowH = 0;
    bs.forEach(b => { const f = fp(b); if(x + f.w > W0 && x > MAPGAP){ x = MAPGAP; y += rowH + MAPGAP; rowH = 0; } b.x = r1(x); b.y = r1(y); x += f.w + MAPGAP; rowH = Math.max(rowH, f.h); maxW = Math.max(maxW, x); });
    y += rowH + MAPGAP * 2; });
  return {w:maxW, h:y};
}
function onMap(b){ return b.x != null && b.y != null; }
function freeSpot(w, h){
  const M = P.map, boxes = P.beds.filter(onMap).map(b => Object.assign({x:b.x, y:b.y}, fp(b))).concat(M.items);
  for(let y = 0.3; y + h <= M.h; y += 0.3) for(let x = 0.3; x + w <= M.w; x += 0.3){ if(!boxes.some(o => x < o.x + o.w + 0.2 && o.x < x + w + 0.2 && y < o.y + o.h + 0.2 && o.y < y + h + 0.2)) return {x:r1(x), y:r1(y)}; }
  return {x:0.3, y:0.3};
}
function overlapsOnMap(b){ const a = Object.assign({x:b.x, y:b.y}, fp(b)); return P.beds.some(o => o !== b && onMap(o) && (() => { const f = fp(o); return a.x < o.x + f.w - 0.01 && o.x < a.x + a.w - 0.01 && a.y < o.y + f.h - 0.01 && o.y < a.y + a.h - 0.01; })()); }
function mapSVG(sel){
  const marked = new Set(phoneMark && !phone() ? plotDiff().ids : []);
  const M = P.map, pad = 0.4, fs = Math.max(0.22, Math.min(0.4, Math.max(M.w, M.h) / 40));
  const grid = [], sq = inFeet() ? 5 * FT : 1; for(let x = sq; x < M.w; x += sq) grid.push('<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + M.h + '"/>'); for(let y = sq; y < M.h; y += sq) grid.push('<line x1="0" y1="' + y + '" x2="' + M.w + '" y2="' + y + '"/>');
  const feats = M.items.filter(shownOnMap).map(f => { const t = FEATURES[f.kind] || FEATURES.other; const s = mapSel === "f:" + f.id;
    return '<g class="mi' + (s ? " sel" : "") + (f.future ? " future" : "") + '" data-mi="f:' + f.id + '" transform="translate(' + f.x + " " + f.y + ')">' + (t.round ? '<ellipse cx="' + f.w / 2 + '" cy="' + f.h / 2 + '" rx="' + f.w / 2 + '" ry="' + f.h / 2 + '" fill="' + t.col + '"/>' : '<rect width="' + f.w + '" height="' + f.h + '" rx="0.08" fill="' + t.col + '"/>') + '<text x="' + f.w / 2 + '" y="' + f.h / 2 + '" font-size="' + fs * 0.9 + '" class="ft">' + esc(f.label || t.name) + "</text></g>"; }).join("");
  const beds = P.beds.filter(b => onMap(b) && shownOnMap(b)).sort((a, z) => (mapSel === "b:" + a.id) - (mapSel === "b:" + z.id)).map(b => { const f = fp(b), st = PREP[prepShown(b)], s = mapSel === "b:" + b.id, bad = overlapsOnMap(b);
    let inner = "";
    if(mapMode === "crops"){ runsAt(b, sel).forEach(r => { const q = r.p, f0 = r.s / b.parts, f1 = r.n / b.parts; const seg = b.rot ? {x:f.w * f0, y:0, w:f.w * f1, h:f.h} : {x:0, y:f.h * f0, w:f.w, h:f.h * f1}; inner += '<rect x="' + seg.x + '" y="' + seg.y + '" width="' + seg.w + '" height="' + seg.h + '" style="fill:' + (q ? "var(--fam-" + CROP[q.crop].fam + ")" : "var(--map-soil)") + '"/>'; if(!q) return; const rw = rowsIn(CROP[q.crop], r.n); for(let k = 1; k < rw; k++) inner += b.rot ? '<line class="rl" x1="' + (seg.x + seg.w * k / rw) + '" y1="0" x2="' + (seg.x + seg.w * k / rw) + '" y2="' + f.h + '"/>' : '<line class="rl" x1="0" y1="' + (seg.y + seg.h * k / rw) + '" x2="' + f.w + '" y2="' + (seg.y + seg.h * k / rw) + '"/>'; if((b.rot ? seg.w : seg.h) >= fs * 1.1) inner += '<text x="' + (seg.x + seg.w / 2) + '" y="' + (seg.y + seg.h / 2 + fs * 0.9) + '" font-size="' + fs * 0.75 + '" class="ct">' + esc(CROP[q.crop].name.split(/[ ,(]/)[0]) + "</text>"; }); }
    else inner = '<rect width="' + f.w + '" height="' + f.h + '" fill="' + (mapMode === "sun" ? SUN_COL[b.sun || "full"] : st.col) + '" opacity=".85"/>';
    if(mapMode === "crops") runsAt(b, sel).slice(1).forEach(r => { const f0 = r.s / b.parts; inner += b.rot ? '<line class="pl" x1="' + f.w * f0 + '" y1="0" x2="' + f.w * f0 + '" y2="' + f.h + '"/>' : '<line class="pl" x1="0" y1="' + f.h * f0 + '" x2="' + f.w + '" y2="' + f.h * f0 + '"/>'; });
    if(b.future) inner = '<rect width="' + f.w + '" height="' + f.h + '" class="future-fill"/>' + (mapMode === "crops" ? inner : "");
    return '<g class="mi bed-mi' + (s ? " sel" : "") + (bad ? " bad" : "") + (b.future ? " future" : "") + (marked.has(b.id) ? " changed" : "") + '" data-mi="b:' + b.id + '" transform="translate(' + b.x + " " + b.y + ')">' + inner + '<rect class="edge" width="' + f.w + '" height="' + f.h + '" rx="0.04"/><text x="' + f.w / 2 + '" y="' + (f.h / 2 - (mapMode === "crops" ? fs * 0.3 : 0)) + '" font-size="' + fs * 1.3 + '" class="bt">' + esc(b.name) + "</text>" + (b.future ? '<text x="' + f.w / 2 + '" y="' + (f.h / 2 + fs * 1.1) + '" font-size="' + fs * 0.75 + '" class="ft">' + (b.buildBy ? "build by " + MON[+b.buildBy.slice(5) - 1] : "planned") + "</text>" : "") + "</g>"; }).join("");
  const n = '<g transform="translate(' + (M.w - 0.6) + ' 0.7) rotate(' + (M.north || 0) + ')" class="north"><path d="M0 -0.45 L0.2 0.25 L0 0.12 L-0.2 0.25 Z"/><text y="-0.55" font-size="' + fs + '">N</text></g>';
  return '<svg class="plotmap" id="plotmap" viewBox="' + (-pad) + " " + (-pad) + " " + (M.w + pad * 2) + " " + (M.h + pad * 2) + '" role="img" aria-label="Map of your plot, ' + shown(M.w) + " by " + shown(M.h) + " " + unitWord() + '"><rect class="ground" width="' + M.w + '" height="' + M.h + '"/><g class="grid">' + grid.join("") + "</g>" + feats + beds + n +
    '<text class="scale" x="0" y="' + (M.h + pad * 0.75) + '" font-size="' + fs * 0.8 + '">' + dimTxt(M.w, M.h) + " · squares are " + (inFeet() ? "5 ft" : "1 m") + "</text></svg>";
}
const nudgePad = () => '<div class="nudge" role="group" aria-label="Move it 10 cm at a time"><span class="small muted">Move it</span>' + [["l", "←", "left"], ["u", "↑", "up"], ["d", "↓", "down"], ["r", "→", "right"]].map(x => '<button class="btn small" data-act="map-nudge" data-d="' + x[0] + '" aria-label="Move ' + x[2] + ' 10 cm">' + x[1] + "</button>").join("") + "</div>";
/* the next year and a half, to choose a planned bed's build-by month from */
const buildMonths = () => { const out = []; for(let i = -1; i < 18; i++){ const d = new Date(new Date().getFullYear(), new Date().getMonth() + i, 1); out.push(d.getFullYear() + "-" + pad(d.getMonth() + 1)); } return out; };
const buildSelect = o => '<label class="small">Build by <select data-buildby="' + o.id + '"><option value="">no date yet</option>' + buildMonths().map(m => '<option value="' + m + '"' + (o.buildBy === m ? " selected" : "") + ">" + MONTH[+m.slice(5) - 1] + " " + m.slice(0, 4) + "</option>").join("") + "</select></label>";
function mapPanel(){
  if(!mapSel) return '<p class="small muted">' + (mapMove ? "Drag beds and features into place, or tap one and use the arrows." : "Tap a bed to open it: what’s in it through the year, and its size, sun and covers. To move things, open <b>Map options</b> and switch on <b>Move things</b>.") + "</p>";
  const [k, id] = mapSel.split(":");
  const futureBox = (o, key) => '<div class="future-box"><span class="small"><b>Planned:</b> not built yet.</span>' + (key === "b" ? buildSelect(o) : "") + '<button class="btn small primary" data-act="map-built">It’s built</button>' + (key === "b" ? '<span class="small muted">Crops go in from its build-by month.</span>' : "") + "</div>";
  if(k === "b"){ const b = bedById(id); if(!b) return ""; return '<div class="map-panel"><b>' + esc(b.name) + '</b>' + (b.future ? futureBox(b, "b") : "") + '<span class="small muted">' + dimTxt(b.len, b.wid) + (overlapsOnMap(b) ? ' · <span class="bad">overlaps another bed</span>' : "") + '</span>' + (mapMove ? nudgePad() : "") + '<div class="row"><button class="btn small" data-act="map-rot">Rotate</button><button class="btn small" data-act="prep" data-bed="' + b.id + '">' + '<i class="dotc" style="background:' + PREP[prepShown(b)].col + '"></i>' + esc(PREP[prepShown(b)].short) + '</button><select data-bsun="' + b.id + '" aria-label="Sun for ' + esc(b.name) + '">' + SUNS.map(x => '<option value="' + x[0] + '"' + ((b.sun || "full") === x[0] ? " selected" : "") + ">" + x[1] + "</option>").join("") + '</select><button class="btn small ghost" data-act="map-unplace">Take off map</button></div>' + (() => { const ps = P.plants.filter(p => p.bed === b.id); const iss = ps.flatMap(p => checks(p).filter(x => /sun|shady/.test(x[1])).map(x => x[1])); return ps.length ? '<p class="small" style="flex-basis:100%">Growing here: ' + esc(Array.from(new Set(ps.map(p => CROP[p.crop].name))).join(", ")) + "</p>" + Array.from(new Set(iss)).map(t => '<p class="note warn small" style="flex-basis:100%">' + esc(t) + "</p>").join("") : ""; })() + "</div>"; }
  const f = P.map.items.find(x => x.id === id); if(!f) return ""; const t = FEATURES[f.kind] || FEATURES.other;
  return '<div class="map-panel"><b>' + esc(f.label || t.name) + '</b>' + (f.future ? futureBox(f, "f") : "") + '<div class="row" style="align-items:flex-end"><div class="field" style="margin:0"><label class="small" for="mf-label">Label</label><input type="text" id="mf-label" data-mf="label" value="' + esc(f.label || t.name) + '" style="max-width:150px"></div><div class="field" style="margin:0"><label class="small" for="mf-w">Width (' + unit() + ')</label><input type="number" step="0.1" min="0.2" id="mf-w" data-mf="w" value="' + shown(f.w) + '" style="max-width:80px"></div><div class="field" style="margin:0"><label class="small" for="mf-h">Length (' + unit() + ')</label><input type="number" step="0.1" min="0.2" id="mf-h" data-mf="h" value="' + shown(f.h) + '" style="max-width:80px"></div><button class="btn small" data-act="map-rot">Rotate</button><button class="btn small ghost danger" data-act="map-del">Remove</button></div>' + nudgePad() + '</div>';
}
function viewMap(sel){
  mapInit(); const M = P.map, off = P.beds.filter(b => !onMap(b));
  const nFuture = P.beds.filter(b => b.future).length + M.items.filter(f => f.future).length;
  return '<div class="card map-card">' + (M.made ? "" : '<div class="note small made-note no-print"><span>Move your beds to where they really are. Then your phone can show your plot to scale too.</span><button class="btn small" data-act="map-made">My plot is laid out</button></div>') + '<div class="map-layer no-print"><div class="seg big"><button data-act="map-layer" data-l="now" aria-pressed="' + (mapLayer === "now") + '">Your plot now</button><button data-act="map-layer" data-l="plan" aria-pressed="' + (mapLayer === "plan") + '">Your plan' + (nFuture ? " (" + nFuture + " to build)" : "") + "</button></div><p class=\"small muted\">" + (mapLayer === "now" ? "What’s there today. Switch to <b>Your plan</b> to sketch beds, a shed or a greenhouse you want to build." : "Everything now, plus what you plan to build (dashed). Give a planned bed a build-by month and the planner starts using it from then.") + '</p></div><div class="map-tools no-print"><button class="btn small map-menu-btn" data-act="map-menu" aria-expanded="' + mapMenu + '">Map options <span aria-hidden="true">' + (mapMenu ? "▴" : "▾") + "</span></button>" + (mapMove ? '<button class="btn small move-tog" data-act="map-move" aria-pressed="true">Done moving</button>' : "") + '<span class="small muted map-now">' + {prep:"Showing how ready each bed is", crops:"Showing crops in " + MON[parse(sel).getMonth()], sun:"Showing sun and shade"}[mapMode] + (mapZoom > 1 ? " · zoomed in" : "") + "</span></div>" +
    (mapMenu ? '<div class="map-menu no-print">' +
      '<div class="mm-row"><span class="mm-l">Show</span><div class="seg"><button data-act="map-mode" data-m="prep" aria-pressed="' + (mapMode === "prep") + '">Readiness</button><button data-act="map-mode" data-m="crops" aria-pressed="' + (mapMode === "crops") + '">Crops in ' + MON[parse(sel).getMonth()] + '</button><button data-act="map-mode" data-m="sun" aria-pressed="' + (mapMode === "sun") + '">Sun</button></div></div>' +
      '<div class="mm-row"><span class="mm-l">Move</span><button class="btn small move-tog" data-act="map-move" aria-pressed="' + mapMove + '">' + (mapMove ? "Done moving" : "Move things") + '</button><span class="zoom"><button class="btn small" data-act="map-zoom" data-d="-1" aria-label="Zoom out"' + (mapZoom <= ZOOMS[0] ? " disabled" : "") + '>−</button><button class="btn small" data-act="map-zoom" data-d="1" aria-label="Zoom in"' + (mapZoom >= ZOOMS[ZOOMS.length - 1] ? " disabled" : "") + '>+</button></span></div>' +
      '<div class="mm-row"><span class="mm-l">' + (mapLayer === "plan" ? "Plan something new" : "Add to the map") + '</span><div class="chips"><button class="chip" data-act="map-newbed">' + (mapLayer === "plan" ? "A new bed to build" : "A bed") + "</button>" + Object.keys(FEATURES).map(k => '<button class="chip" data-act="map-add" data-k="' + k + '">' + FEATURES[k].name + "</button>").join("") + "</div></div>" +
      '<div class="mm-row"><span class="mm-l">Plot size</span><div class="row" style="align-items:flex-end"><div class="field" style="margin:0"><label class="small" for="m-w">Width (' + unit() + ')</label><input type="number" step="0.5" min="2" id="m-w" data-mapsize="w" value="' + shown(M.w) + '" style="max-width:90px"></div><div class="field" style="margin:0"><label class="small" for="m-h">Length (' + unit() + ')</label><input type="number" step="0.5" min="2" id="m-h" data-mapsize="h" value="' + shown(M.h) + '" style="max-width:90px"></div><button class="btn small" data-act="map-north">Turn north arrow</button><button class="btn small ghost" data-act="map-auto">Lay out beds again</button></div></div>' +
      "</div>" : "") +
    (off.length ? '<p class="small" style="margin:8px 0">Not on the map yet: ' + off.map(b => '<button class="chip small-chip" data-act="map-place" data-bed="' + b.id + '">+ ' + esc(b.name) + "</button>").join(" ") + "</p>" : "") +
    '<div class="map-wrap' + (mapMove ? " moving" : "") + (mapZoom > 1 ? " zoomed" : "") + '" style="--zoom:' + mapZoom + '">' + mapSVG(sel) + '</div><div id="map-panel">' + mapPanel() + "</div>" +
    (mapMode === "prep" ? '<div class="legend">' + PREP.map(s => '<span><i style="background:' + s.col + '"></i>' + esc(s.short) + "</span>").join("") + "</div>" : mapMode === "sun" ? '<div class="legend">' + SUNS.map(x => '<span><i style="background:' + SUN_COL[x[0]] + '"></i>' + x[1] + "</span>").join("") + "<span>Tap a bed to open it and change its sun. Squash, beans, tomatoes and sweetcorn need full sun.</span></div>" : "") + "</div>";
}
/* dragging: move the SVG group directly, save on release; a tap without movement selects */
let DRAG = null;
function svgPt(e){ const svg = $("#plotmap"); const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); }
function mapObj(key){ const [k, id] = key.split(":"); return k === "b" ? bedById(id) : P.map.items.find(x => x.id === id); }
function objSize(key, o){ return key[0] === "b" ? fp(o) : {w:o.w, h:o.h}; }
/* on a touch screen the map scrolls like the rest of the page and a tap selects; dragging needs "Move things" on */
document.addEventListener("pointerdown", e => {
  const g = e.target.closest && e.target.closest("#plotmap .mi"); if(!g) return;
  const key = g.dataset.mi, o = mapObj(key); if(!o) return; const p = svgPt(e);
  const canDrag = !phone() && (e.pointerType === "mouse" || mapMove);
  DRAG = {key, g, o, dx:p.x - o.x, dy:p.y - o.y, sx:e.clientX, sy:e.clientY, moved:false, x:o.x, y:o.y, canDrag};
  if(canDrag){ g.setPointerCapture(e.pointerId); e.preventDefault(); }
});
document.addEventListener("pointercancel", () => { if(DRAG && DRAG.moved) render(); DRAG = null; });
document.addEventListener("pointermove", e => {
  if(!DRAG) return; const far = Math.hypot(e.clientX - DRAG.sx, e.clientY - DRAG.sy);
  if(!DRAG.canDrag){ if(far > 10) DRAG = null; return; }
  if(!DRAG.moved && far < 5) return; DRAG.moved = true;
  const p = svgPt(e), s = objSize(DRAG.key, DRAG.o);
  DRAG.x = clamp(Math.round((p.x - DRAG.dx) * 10) / 10, 0, Math.max(0, P.map.w - s.w)); DRAG.y = clamp(Math.round((p.y - DRAG.dy) * 10) / 10, 0, Math.max(0, P.map.h - s.h));
  DRAG.g.setAttribute("transform", "translate(" + DRAG.x + " " + DRAG.y + ")"); DRAG.g.classList.add("dragging");
});
document.addEventListener("pointerup", () => {
  if(!DRAG) return; const d = DRAG; DRAG = null;
  if(phone()){ if(d.key[0] === "b") openWalk(d.o.id); return; }
  if(!d.moved && !mapMove && d.key[0] === "b" && !d.o.future){ openBed(d.o.id); return; }
  if(d.moved){ UNDO.push(JSON.stringify(P)); d.o.x = d.x; d.o.y = d.y; mapSel = d.key; plotMade(); save(); } else mapSel = mapSel === d.key ? null : d.key;
  render();
  if(!d.moved && mapSel){ const pn = $("#map-panel"); if(pn){ const r = pn.getBoundingClientRect(); if(r.bottom > innerHeight - 90) pn.scrollIntoView({block:"end", behavior:calm() ? "auto" : "smooth"}); } }
});

/* ---------- rendering ---------- */
function render(){
  registerOwn(P.custom);
  today = iso(new Date()); thisWeek = monday(today);
  if(view === "more") view = "plan";
  plotBase();
  /* the walk and the look-only plot are for phones; on a wider screen they become the bed's page and the map */
  if(!phone()){ if(view === "walk") view = "bed"; if(view === "scale"){ view = "garden"; gardenView = "map"; } }
  $$(".nav button, #help").forEach(b => b.setAttribute("aria-current", b.dataset.view === (["bed", "walk", "scale"].includes(view) ? "garden" : view) ? "page" : "false"));
  $("#plan-name").textContent = view === "start" && !P.setupDone ? "Allotment Plan" : P.name || "My plot";
  const main = $("#main");
  document.body.classList.toggle("onboarding", view === "start");
  $$(".nav button").forEach(b => b.classList.toggle("tour-on", TOUR != null && TOURS[TOUR][0] === b.dataset.view));
  main.innerHTML = view === "start" ? viewStart() : view === "garden" ? viewGarden() : view === "bed" ? viewBed() : view === "walk" ? viewWalk() : view === "scale" ? viewScale() : view === "crops" ? viewCrops() : view === "cal" ? viewCalendar() : view === "trays" ? viewTrays() : view === "more" || view === "plan" ? viewPlan() : view === "help" ? viewHelp() : view === "print" ? viewPrint() : viewTodo();
  document.body.classList.toggle("printview", view === "print");
  if(view === "print") prFit(); else { const st = $("#pr-page"); if(st) st.remove(); }
  main.insertAdjacentHTML("beforeend", view === "print" ? "" : fbFoot() + tourCard());
  if(P.appV && P.appV > VERSION) main.insertAdjacentHTML("afterbegin", '<div class="note warn stale-bar no-print"><span>This page is an older copy of Allotment Plan, and your plan has been saved by a newer one. Reload to get the latest, so everything shows properly.</span><button class="btn small primary" data-act="reload">Reload</button></div>');
  showSaved(); linkBanner(); if(view === "walk") walkTo(bedOpen, true);
}
/* one job with its tick box: This week, and each bed in Walk the plot */
function jobLi(j){ return '<li class="job' + (j.done ? " done" : "") + '"><input type="checkbox" id="j-' + j.p.id + "-" + j.key + '" data-job="' + j.p.id + '" data-key="' + j.key + '"' + (j.done ? " checked" : "") + '><label for="j-' + j.p.id + "-" + j.key + '"><b><span class="kind ' + j.kind + '">' + {sow:"Sow", plant:"Plant", harvest:"Pick", clear:"Clear"}[j.kind] + "</span>" + esc(j.text) + '</b><span class="meta">' + esc(j.meta) + (j.week !== thisWeek ? " · week of " + fmt(j.week) : "") + "</span></label>" + (j.kind === "harvest" && j.week <= thisWeek && !CROP[j.p.crop].flower ? '<button class="btn small" style="margin-left:auto;flex:none" data-act="log" data-crop="' + j.p.crop + '" data-id="' + j.p.id + '">Log</button>' : !j.done && (j.key === "sow" || j.key === "plant") && !j.p.existing && j.week <= addWeeks(thisWeek, 3) ? '<button class="btn small ghost later-btn" data-act="job-later" data-id="' + j.p.id + '" data-key="' + j.key + '" title="Move this job to the following week">Next week</button>' : "") + "</li>"; }
function viewTodo(){
  const rj = harvestDue(thisWeek).concat(routineDue(thisWeek)), pj = prepJobs();
  const anyRoutine = allRoutine().some(isOn);
  const routineCard = !rj.length && !anyRoutine ? "" : '<div class="card routine"><div class="card-h"><h3>' + (anyRoutine ? "Regular jobs" : "Picking") + '</h3><button class="btn small ghost" data-act="routine-edit">Change</button></div>' + (rj.length ? '<ul class="jobs">' + rj.map(r => '<li class="job' + (r.done ? " done" : "") + '"><input type="checkbox" id="r-' + r.id + '" data-rjob="' + r.id + '"' + (r.done ? " checked" : "") + '><label for="r-' + r.id + '"><b><span class="kind ' + (r.harvest ? "harvest" : "routine") + '">' + (r.every === 1 ? "Weekly" : r.every >= 52 ? "Yearly" : "Every " + r.every + " wks") + "</span>" + esc(r.text) + '</b><span class="meta">' + esc(r.meta) + "</span></label>" + (r.harvest && !r.flower ? '<button class="btn small" style="margin-left:auto;flex:none" data-act="log" data-crop="' + r.id.slice(2) + '">Log</button>' : "") + "</li>").join("") + "</ul>" : '<p class="small muted">Nothing regular due this week.</p>') + "</div>";
  const prepCard = pj.length ? '<div class="card"><div class="card-h"><h3>Get your beds ready</h3><button class="btn small" data-act="nav" data-view="garden">Beds</button></div><ul class="jobs">' + pj.map(j => '<li class="job"><button class="prep-dot" style="--c:' + PREP[prepOf(j.b)].col + '" data-act="prep" data-bed="' + j.b.id + '" aria-label="Update ' + esc(j.b.name) + '"></button><span class="lbl"><b>' + esc(j.text) + (j.late ? ' <span class="flag bad">Soon</span>' : "") + '</b><span class="meta">' + esc(j.meta) + '</span></span><button class="btn small" style="margin-left:auto;flex:none" data-act="' + (j.build ? "map-built" : "prep-next") + '" data-bed="' + j.b.id + '">' + (j.build ? "Built" : "Done") + "</button></li>").join("") + "</ul></div>" : "";
  const nw = P.beds.filter(needsWhat);
  const whatCard = nw.length ? '<div class="card what-card"><div class="card-h"><h3>What’s growing in your planted beds?</h3></div><p class="small" style="margin-bottom:10px">Tell the planner what’s in the ground now, when it went in and when you expect to pick it. It keeps that space and plans the next crop to follow straight on.</p><div class="row">' + nw.map(b => '<button class="btn small" data-act="ex-add" data-bed="' + b.id + '">' + esc(b.name) + "</button>").join("") + "</div></div>" : "";
  const steps = (P.plants.length ? "" : phoneCard()) + lateCard() + stepsCard() + (ownerKey && newCount() ? '<p class="note small" style="margin-bottom:14px"><b>' + plural(newCount(), "new feedback message") + '.</b> <button class="linkish" data-act="inbox">Read ' + (newCount() === 1 ? "it" : "them") + "</button></p>" : "");
  if(!P.plants.length) return steps + whatCard + prepCard + '<div class="card empty"><h2>Nothing planned yet</h2><p>Choose the crops you like to eat. The planner works out how much to grow and how much space it takes, then tells you when to sow, plant and pick.</p><button class="btn primary big" data-act="wants">Choose what to grow</button></div>' + routineCard;
  const jobs = allJobs(); const lfw = Math.round(daysBetween(today, P.lf) / 7);
  const late = jobs.filter(j => !j.done && j.week < thisWeek && j.week >= addWeeks(thisWeek, -6)).sort(byDate);
  const now = jobs.filter(j => j.week === thisWeek).sort(byDate);
  const soon = [1, 2, 3].map(i => ({w:addWeeks(thisWeek, i), list:jobs.filter(j => j.week === addWeeks(thisWeek, i)).sort(byDate)}));
  const next = jobs.filter(j => !j.done && j.week > thisWeek).sort(byDate)[0];
  const li = jobLi;
  return '<div class="hero"><div><p class="eyebrow">This week</p><h1>Week of ' + fmt(thisWeek) + '</h1><p class="small muted" style="margin-top:4px">' + (lfw > 0 ? lfw + " week" + (lfw === 1 ? "" : "s") + " to your last frost (" + fmt(P.lf) + ")" : "Past your last frost") + '</p></div><button class="btn small" data-act="nav" data-view="cal">Whole year</button></div>' +
    phoneCard() + stepsCard() + lateCard() + awayCard() +
    '<div class="card"><div class="card-h"><h3>To do this week</h3></div>' + (now.length ? '<ul class="jobs">' + now.map(li).join("") + "</ul>" : '<p class="muted">Nothing this week.' + (next ? " Next up: " + esc(next.text.charAt(0).toLowerCase() + next.text.slice(1)) + ", week of " + fmtY(next.week) + "." : "") + "</p>" + (P.quick && !P.hideSteps ? '<p class="small" style="margin:10px 0 4px"><b>Good things to do now</b></p><ul class="plain week-ideas">' + weekIdeas().map(x => "<li>" + esc(x) + "</li>").join("") + "</ul>" : "")) + '<p class="small muted" style="margin-top:10px">Tick a job when you do it. If you’re early or late, the rest of that crop’s dates move to match.' + ((P.tick || {}).remind ? "" : ' <button class="linkish" data-act="remind">Get a weekly reminder on your phone</button>') + "</p></div>" +
    yearStrip() +
    (late.length ? '<div class="card"><div class="card-h"><h3>Still to do</h3><span class="small muted">from the last few weeks</span></div><ul class="jobs">' + late.map(li).join("") + "</ul></div>" : "") +
    steps.replace(lateCard(), "").replace(stepsCard(), "") + whatCard + routineCard + prepCard +
    '<div class="card"><div class="card-h"><h3>Coming up</h3><button class="btn small" data-act="nav" data-view="cal">Whole year</button></div>' + soon.map(s => '<p class="week-h">Week of ' + fmt(s.w) + (isAway(s.w) ? " · you’re away" : freeLeft().includes(s.w) ? " · more time" : "") + "</p>" + (s.list.length ? '<ul class="jobs">' + s.list.map(li).join("") + "</ul>" : '<p class="small muted">Nothing planned.</p>')).join("") + "</div>";
}
/* where you are in the year: each month's sowing and planting, what's being picked, weeks with more time, weeks away, and today */
function yearStrip(){
  const y = parse(today).getFullYear(), jobs = allJobs(), free = P.freeWeeks || [], more = freeLeft().length, m0 = parse(today).getMonth();
  const cols = MON.map((m, i) => { const a = y + "-" + pad(i + 1) + "-01", z = i === 11 ? (y + 1) + "-01-01" : y + "-" + pad(i + 2) + "-01", n = jobs.filter(j => (j.kind === "sow" || j.kind === "plant") && j.date >= a && j.date < z).length, pick = harvestMonths ? P.plants.some(q => { const c = CROP[q.crop], d = datesOf(q); return !c.gm && d.harvest < z && d.clear > a && inPick(c, y + "-" + pad(i + 1) + "-15"); }) : false, fw = free.filter(w => w >= a && w < z).length, aw = (P.away || []).filter(w => w >= a && w < z).length;
    return '<button class="ys-m' + (i === m0 ? " now" : "") + (pick ? " pick" : "") + '" data-act="nav" data-view="cal" title="' + MONTH[i] + ": " + plural(n, "sowing or planting job") + (fw ? ", " + plural(fw, "week with more time", "weeks with more time") : "") + (aw ? ", " + plural(aw, "week away", "weeks away") : "") + '"><i style="height:' + Math.min(100, n * 12) + '%"></i>' + (fw || aw ? '<em aria-hidden="true">' + "<i></i>".repeat(Math.min(3, fw)) + '<i class="aw"></i>'.repeat(Math.min(3, aw)) + "</em>" : "") + "<small>" + m[0] + "</small></button>"; }).join("");
  const wk = Math.ceil((daysBetween(y + "-01-01", today) + 1) / 7), pos = (daysBetween(y + "-01-01", today) / (daysBetween(y + "-01-01", (y + 1) + "-01-01"))) * 100;
  return '<div class="card yearstrip"><div class="card-h"><h3>Where you are in the year</h3><span class="small muted">week ' + wk + " of 52</span></div>" +
    '<p class="small" style="margin:2px 0 10px">' + PR_SEASON[m0] + "</p>" +
    '<div class="ys">' + cols + '<span class="ys-today" style="left:' + pos + '%" aria-hidden="true"></span></div>' +
    '<p class="ys-key small muted"><span><i class="k-jobs"></i>sowing and planting</span><span><i class="k-pick"></i>picking</span>' + (free.some(w => w.slice(0, 4) === String(y)) ? '<span><i class="k-wk"></i>more time</span>' : "") + ((P.away || []).some(w => w.slice(0, 4) === String(y)) ? '<span><i class="k-wk aw"></i>weeks away</span>' : "") + "</p>" +
    '<div class="row" style="margin-top:8px"><button class="btn small" data-act="free-weeks">' + (more ? "More time (" + more + ")" : "Weeks you have more time") + '</button><button class="btn small" data-act="away-weeks">' + (awayLeft().length ? "Weeks away (" + awayLeft().length + ")" : "Weeks you’re away") + "</button></div></div>";
}
/* weeks with more time (P.freeWeeks) and weeks away (P.away), both kept as Mondays and picked on the same sheet; a week is one or the other */
const WEEKS = {
  free:{key:"freeWeeks", title:"Weeks you have more time", word:"more time", text:"Tap the weeks when you’ll have more time for the plot: a week off, a quiet weekend. The planner can then gather nearby sowings into those weeks, so you do a big batch at once.", btn:"Move sowings into these weeks"},
  away:{key:"away", title:"Weeks you’re away", word:"away", text:"Tap the weeks you’ll be away for most of. The planner can then move sowing and planting to weeks you’re here, and reminds you what to do before you go.", btn:"Move these jobs"}
};
function weeksSheet(kind){
  ED = {type:"weeks", kind}; const K = WEEKS[kind], o = WEEKS[kind === "free" ? "away" : "free"], mine = new Set(P[K.key] || []), other = new Set(P[o.key] || []), start = monday(today);
  const months = []; for(let i = 0; i < 12; i++){ const d = new Date(parse(start).getFullYear(), parse(start).getMonth() + i, 1); months.push(d); }
  const weeksIn = d => { const out = []; let w = monday(iso(d)); if(parse(w).getMonth() !== d.getMonth()) w = addWeeks(w, 1); while(parse(w).getMonth() === d.getMonth()){ if(w >= start) out.push(w); w = addWeeks(w, 1); } return out; };
  const jobsByWeek = {}; allJobs().forEach(j => { if(!j.done && (j.kind === "sow" || j.kind === "plant")) jobsByWeek[j.week] = (jobsByWeek[j.week] || 0) + 1; });
  const note = w => [jobsByWeek[w] ? plural(jobsByWeek[w], "job") : "", other.has(w) ? o.word : ""].filter(Boolean).join(", ");
  sheet(K.title, '<p class="small muted" style="margin-bottom:12px">' + K.text + " Each number is the Monday the week starts on.</p>" +
    '<div class="fw-grid">' + months.map(d => '<div class="fw-m"><b>' + MON[d.getMonth()] + (d.getMonth() === 0 || d === months[0] ? " ’" + String(d.getFullYear()).slice(2) : "") + '</b><div class="chips">' + weeksIn(d).map(w => '<button class="chip" data-act="fw-toggle" data-w="' + w + '" aria-pressed="' + mine.has(w) + '" aria-label="Week of ' + fmt(w) + (note(w) ? ", " + note(w) : "") + '">' + parse(w).getDate() + (note(w) ? "<small>" + note(w) + "</small>" : "") + "</button>").join("") + "</div></div>").join("") + "</div>",
    '<p class="small" id="aw-line" role="status" hidden></p>' + '<button class="btn" data-act="close">Done</button><span style="flex:1"></span><button class="btn primary" data-act="' + kind + '-plan">' + K.btn + "</button>");
  weeksLine();
}
function weekToggle(el){
  const K = WEEKS[ED.kind], o = WEEKS[ED.kind === "free" ? "away" : "free"], w = el.dataset.w, set = new Set(P[K.key] || []), on = !set.has(w);
  if(on) set.add(w); else set.delete(w);
  P[K.key] = Array.from(set).sort();
  if(on && (P[o.key] || []).includes(w)){ P[o.key] = P[o.key].filter(x => x !== w); const sm = $("small", el); if(sm){ const t = sm.textContent.split(", ").filter(x => x !== o.word).join(", "); if(t) sm.textContent = t; else sm.remove(); } }
  save(); el.setAttribute("aria-pressed", on); weeksLine();
}
/* ---- weeks away ---- */
const isAway = w => (P.away || []).includes(w);
const awayLeft = () => (P.away || []).filter(w => w >= thisWeek), freeLeft = () => (P.freeWeeks || []).filter(w => w >= thisWeek);
/* sowing and planting still to do in a week you're away */
const awayJobs = () => awayLeft().length ? allJobs().filter(j => !j.done && !j.p.existing && (j.key === "sow" || j.key === "plant") && j.week >= thisWeek && isAway(j.week)).sort(byDate) : [];
/* weeks one after another, as one trip (or one stretch with more time) */
function awayRuns(list){ const out = []; (list || awayLeft()).slice().sort().forEach(w => { const r = out[out.length - 1]; if(r && addWeeks(r.to, 1) === w){ r.to = w; r.weeks.push(w); } else out.push({from:w, to:w, weeks:[w]}); }); return out; }
const runTxt = r => fmt(r.from) + " to " + fmt(addDays(r.to, 6));
/* the sheet's foot: what falls in the weeks picked, or could move into them, and the button that moves it */
function weeksLine(){
  const el = $("#aw-line"), away = ED.kind === "away", b = $('#sheet [data-act="' + ED.kind + '-plan"]'), ws = away ? awayLeft() : freeLeft(), n = away ? awayJobs().length : planIntoFreeWeeks(true), those = ws.length === 1 ? "that week" : "those weeks"; if(!el) return;
  el.hidden = !ws.length; b.hidden = !n; b.textContent = "Move " + (n === 1 ? "it" : plural(n, away ? "job" : "sowing"));
  el.textContent = away ? (n ? plural(n, "sowing or planting job falls", "sowing and planting jobs fall") + " in " + those + "." : "No sowing or planting falls in " + those + ".") : n ? plural(n, "sowing") + " from the weeks nearby can move into " + those + "." : "There’s nothing nearby to move into " + those + ".";
}
/* little and often: would week w already have another sowing of this crop and variety, from a different week to this one? */
function twinAt(q, w){ const cur = monday(datesOf(q).sow); return P.plants.some(x => { if(x === q || x.crop !== q.crop || (x.variety || "") !== (q.variety || "") || x.existing) return false; const sw = monday(datesOf(x).sow); return sw === w && sw !== cur; }); }
/* find the nearest dates that keep a sowing and its planting out of your weeks away. What's already sown stays sown, and waits in its
   modules or goes out a little early. Later is better than the week before you go, when nobody's there to water it in.
   Nothing that would clash, risk a frost or overfill the trays. Leaves the sowing on its new dates (or as it was, if keep is false). */
function awayShift(q, keep){
  const c = CROP[q.crop], done = q.done || {}, d = datesOf(q), sw = monday(d.sow), pw = d.plant ? monday(d.plant) : null, was = {dates:q.dates, month:q.month, half:q.half, yr:q.yr, pin:q.pin};
  const fixed = !!done.sow || sw < thisWeek, bad = () => [clashes(q).length, checks(q).length], b0 = bad(), rush = w => isAway(addWeeks(w, 1)) ? 1.5 : 0, tries = [];
  (fixed ? [0] : [0, 1, -1, 2, -2, 3, -3, 4, -4]).forEach(a => [0, 1, -1, 2, 3].forEach(b => { if(b && (!pw || done.plant)) return; if(a || b) tries.push([a, b, Math.abs(a) + Math.abs(b) * 1.3 + (a ? rush(addWeeks(sw, a)) : 0)]); }));
  const twin = {}; tries.forEach(t => { if(t[1]) t[2] += rush(addWeeks(pw, t[0] + t[1])); if(t[0]){ if(!(t[0] in twin)) twin[t[0]] = twinAt(q, addWeeks(sw, t[0])); if(twin[t[0]]) t[2] += 1.5; } });
  for(const [a, b] of tries.sort((x, y) => x[2] - y[2])){
    const s2 = addWeeks(sw, a); if(!fixed && (s2 < thisWeek || isAway(s2) || (a && monthOf(s2) !== monthOf(sw) && !sowOK(c, monthOf(s2))))) continue;
    q.dates = Object.assign({}, was.dates || {}); delete q.dates.harvest; delete q.dates.clear;
    if(a){ delete q.dates.plant; q.dates.sow = s2; }
    if(b){ const p2 = addWeeks(monday(datesOf(q).plant), b); if(!done.sow) q.dates.sow = a ? s2 : d.sow; q.dates.plant = p2; }
    const n = datesOf(q), np = n.plant && !done.plant ? monday(n.plant) : null;
    if(!(np && (np < thisWeek || isAway(np)))){
      if(a){ q.month = monthOf(s2); q.half = parse(s2).getDate() > 15 ? "b" : "a"; q.yr = parse(s2).getFullYear() - P.year; }
      q.pin = true; const b1 = bad();
      if(b1[0] <= b0[0] && b1[1] <= b0[1]){ if(!keep) Object.assign(q, was); return true; }
    }
    Object.assign(q, was);
  }
  return false;
}
const awayStuck = () => { const seen = new Set(); return awayJobs().filter(j => !seen.has(j.p.id) && seen.add(j.p.id) && !awayShift(j.p, false)); };
function planRoundAway(){ const ids = Array.from(new Set(awayJobs().map(j => j.p.id))); return ids.filter(id => awayShift(P.plants.find(q => q.id === id), true)).length; }
/* before you go: what will be ready to pick, seedlings to water, and the beds */
function awayTips(run, here){
  const low = id => CROP[id].name.toLowerCase().replace(/ \(.*\)/, ""), due = w => harvestDue(w).filter(r => CROP[r.id.slice(2)].style !== "ground").map(r => r.id.slice(2)), m = monthOf(run.from), use = trayUse();
  const first = allJobs().filter(j => j.key === "harvest" && !j.done && run.weeks.includes(j.week) && !CROP[j.p.crop].gm && CROP[j.p.crop].style === "pick").map(j => j.p.crop);
  const pick = Array.from(new Set(run.weeks.flatMap(due).concat(first))).map(low), names = pick.length > 4 ? pick.slice(0, 4).join(", ") + " and " + (pick.length - 4) + " more" : pick.length > 1 ? pick.slice(0, -1).join(", ") + " and " + pick[pick.length - 1] : pick[0];
  const trays = run.weeks.some(w => ((use[w] || {}).list || []).some(q => (q.done || {}).sow || monday(datesOf(q).sow) < run.from));
  const beds = m >= 4 && m <= 9 && P.plants.some(q => { const [a, z] = span(q); return a < run.from && z > run.from; });
  if(here) return pick.length ? ["Still cropping: " + names + ". If a neighbour can pick them, they’ll keep going."] : [];
  return [pick.length ? "Pick whatever’s ready the day before, even if it’s small. These will be cropping while you’re away: " + names + ". If a neighbour can pick them, they’ll keep going." : "",
    trays ? "Ask someone to water your seedlings, or stand the trays on damp matting out of the sun." : "",
    beds ? "Water the beds well the evening before, and put some mulch round the plants." : ""].filter(Boolean);
}
/* on This week: jobs still in a trip within the next six weeks, and what to do the week before */
function awayCard(){
  return awayRuns().filter(r => r.from <= addWeeks(thisWeek, 6)).map(r => {
    const js = awayJobs().filter(j => r.weeks.includes(j.week)), here = r.from === thisWeek, tips = r.from <= addWeeks(thisWeek, 1) ? awayTips(r, here) : []; if(!js.length && !tips.length && !here) return "";
    const stuck = js.length ? awayStuck().filter(j => js.some(x => x.p === j.p)) : [], can = js.some(j => !stuck.some(x => x.p === j.p));
    return '<div class="card away-card"><div class="card-h"><h3>' + (here ? "You’re away this week" : "You’re away " + runTxt(r)) + '</h3><button class="btn small ghost" data-act="away-weeks">Change</button></div>' + (here ? '<p class="small muted">Until ' + fmt(addDays(r.to, 6)) + ".</p>" : "") +
      (js.length ? '<p class="small"><b>' + plural(js.length, "job falls", "jobs fall") + ' while you’re away</b></p><ul class="plain week-ideas">' + js.slice(0, 5).map(j => "<li>" + esc(j.text) + "</li>").join("") + (js.length > 5 ? "<li>and " + (js.length - 5) + " more</li>" : "") + "</ul>" +
        (can ? '<button class="btn small primary" data-act="away-plan">Move these jobs</button>' : "") + (stuck.length ? '<p class="small muted" style="margin-top:8px">There’s no other good week nearby for ' + esc(Array.from(new Set(stuck.map(j => CROP[j.p.crop].name.toLowerCase()))).join(", ")) + ", so ask a friend to do it, or leave it out this time.</p>" : "") : "") +
      (tips.length ? '<p class="small" style="margin-top:10px"><b>' + (here ? "While you’re away" : "Before you go") + '</b></p><ul class="plain week-ideas">' + tips.map(t => "<li>" + esc(t) + "</li>").join("") + "</ul>" : "") + "</div>";
  }).find(Boolean) || "";
}
function awaySet(){
  const rs = awayRuns(), n = awayJobs().length;
  return '<p class="small" style="margin-bottom:10px">' + (rs.length ? "You’re away " + esc(rs.map(runTxt).join(", ")) + "." : "Tell the planner when you’ll be on holiday. It can move sowing and planting to weeks you’re here, and reminds you what to do before you go.") + (n ? " " + plural(n, "sowing or planting job still falls", "sowing and planting jobs still fall") + " then." : "") + "</p>" +
    '<div class="row"><button class="btn small" data-act="away-weeks">' + (rs.length ? "Change the weeks" : "Choose weeks") + "</button>" + (n ? '<button class="btn small primary" data-act="away-plan">Move these jobs</button>' : "") + "</div>";
}
function moreSet(){
  const rs = awayRuns(freeLeft()), n = planIntoFreeWeeks(true);
  return '<p class="small" style="margin-bottom:10px">' + (rs.length ? "You have more time " + esc(rs.map(runTxt).join(", ")) + "." : "A week off, or a quiet weekend? Tell the planner, and it can gather nearby sowings into those weeks, so you do a big batch at once.") + (n ? " " + plural(n, "sowing") + " from the weeks nearby can move then." : "") + "</p>" +
    '<div class="row"><button class="btn small" data-act="free-weeks">' + (rs.length ? "Change the weeks" : "Choose weeks") + "</button>" + (n ? '<button class="btn small primary" data-act="free-plan">' + (n === 1 ? "Move it" : "Move these sowings") + "</button>" : "") + "</div>";
}
/* move each sowing (or planting from sets) not yet done to the nearest week with more time, up to three weeks either way, keeping to its
   sowing months. Like weeks away: nothing that would clash, risk a frost or overfill the trays. count = only say how many could move */
function planIntoFreeWeeks(count){
  const free = freeLeft(), was = []; if(!free.length) return 0;
  const bad = q => [clashes(q).length, checks(q).length], from = {}; P.plants.forEach(q => { from[q.id] = monday(datesOf(q).sow); });
  /* sowings of one crop meant for different weeks stay in different weeks */
  const twin = (q, w, cur) => P.plants.some(x => x !== q && x.crop === q.crop && (x.variety || "") === (q.variety || "") && !x.existing && from[x.id] !== cur && monday(datesOf(x).sow) === w);
  P.plants.forEach(q => { if(q.existing || started(q)) return; const c = CROP[q.crop], cur = monday(datesOf(q).sow); if(cur < thisWeek || free.includes(cur)) return;
    const near = free.map(w => [w, Math.abs(daysBetween(cur, w))]).filter(x => x[1] <= 21 && sowOK(c, monthOf(x[0]))).sort((a, z) => a[1] - z[1]); if(!near.length) return;
    const o = {dates:q.dates, month:q.month, half:q.half, yr:q.yr, pin:q.pin}, b0 = bad(q);
    for(const [w] of near){ if(twin(q, w, cur)) continue; Object.assign(q, {dates:{sow:w}, pin:true, month:monthOf(w), half:parse(w).getDate() > 15 ? "b" : "a", yr:parse(w).getFullYear() - P.year});
      const pl = datesOf(q).plant, b1 = bad(q); if(!(pl && isAway(monday(pl))) && b1[0] <= b0[0] && b1[1] <= b0[1]){ was.push([q, o]); return; } Object.assign(q, o); } });
  if(count) was.reverse().forEach(([q, o]) => Object.assign(q, o));
  return was.length;
}
function seasonMonths(){ const out = []; for(let i = 0; i < 15; i++){ const m = (9 + i) % 12, y = P.year - 1 + Math.floor((9 + i) / 12); out.push({y, m, d:y + "-" + pad(m + 1) + "-15"}); } return out; }
function bedCard(b, sel, x, ms){
  const runs = runsAt(b, sel), n = b.parts;
  const tiles = runs.map(r => { const q = r.p; if(!q) return '<button class="part free' + (r.n / n < 0.2 ? " narrow" : "") + '" style="flex-grow:' + r.n + '" data-act="part" data-bed="' + b.id + '" data-part="' + r.s + '" data-span="' + r.n + '"><span class="letter">' + (fracTxt(r.n, n) || cmTxt(r.n * SLICE)) + "</span>Free<small>+ add</small></button>"; const c = CROP[q.crop], d = datesOf(q), fr = fracTxt(r.n, n); const picking = sel >= d.harvest; const also = Array.from(new Set(cropsAt(b, r.s, sel).filter(o => o !== q).map(o => CROP[o.crop].name))).filter(nm => nm !== c.name); return '<button class="part fam-' + c.fam + (picking ? " picking" : "") + (r.n / n < 0.2 ? " narrow" : "") + '" style="flex-grow:' + r.n + '" data-act="edit" data-id="' + q.id + '"><span class="letter">' + (fr ? fr + (fr === "whole bed" ? "" : ", " + rowWord(rowsIn(c, r.n))) : rowWord(rowsIn(c, r.n))) + "</span><b>" + esc(c.name) + (also.length ? " + " + esc(also.join(" + ")) : "") + "</b><small>" + (picking ? "picking" : sel < d.in ? "in trays" : "growing") + "</small></button>"; }).join("");
  const groups = []; P.plants.filter(q => q.bed === b.id).sort((a, z) => (a.part || 0) - (z.part || 0) || (span(a)[0] < span(z)[0] ? -1 : 1)).forEach(q => { const k = (q.part || 0) + ":" + parts(q).length; let g = groups.find(o => o.k === k); if(!g) groups.push(g = {k, list:[]}); g.list.push(q); });
  const strips = (groups.length ? groups : [{list:[]}]).map(g => '<div class="strip-row"><span></span><div class="track">' + g.list.map(q => { const [st, e] = span(q); const c = CROP[q.crop]; return '<i class="fam-' + c.fam + '" style="left:' + x(st) + "%;width:" + Math.max(1, x(e) - x(st)) + '%" title="' + esc(c.name + ", " + whereText(q) + ": " + fmt(st) + " to " + fmtY(e)) + '"></i>'; }).join("") + '<span class="now" style="left:' + x(sel) + '%"></span></div></div>').join("");
  return '<div class="bed' + (b.future ? " future" : "") + '"><div class="bed-h"><h3><button class="bed-open" data-act="bed-open" data-bed="' + b.id + '" aria-label="Open bed ' + esc(b.name) + '">' + esc(b.name) + ' <span aria-hidden="true">›</span></button></h3>' + (b.future ? '<span class="prep-chip planned-chip"><i></i>' + (b.buildBy ? "Build by " + MON[+b.buildBy.slice(5) - 1] : "Planned") + "</span>" : prepChip(b)) + '<span class="small muted" style="margin-left:auto">' + dimTxt(b.len, b.wid) + (coversTxt(b) ? " · " + coversTxt(b) : "") + '</span></div>' + (needsWhat(b) ? '<button class="btn small what-btn" data-act="ex-add" data-bed="' + b.id + '">What’s growing here?</button>' : "") + '<div class="plot' + (runs.length >= 4 ? " many" : "") + '">' + tiles + '</div><div class="strip">' + strips + '</div><div class="months">' + ms.map(m => "<span>" + MON[m.m][0] + "</span>").join("") + "</div></div>";
}
function viewGarden(){
  if(!P.beds.length) return '<div class="card empty"><h2>No beds yet</h2><p>Set up your sections and beds.</p><button class="btn primary big" data-act="beds-edit">Set up beds</button></div>';
  const ms = seasonMonths(); const cur = gardenMonth || (today.slice(0, 7) + "-15"); const sel = ms.find(x => x.d === cur) ? cur : ms[3].d;
  if(phone()) return viewTiles(sel, ms);
  const a = ms[0].y + "-10-01", z = (P.year + 1) + "-01-01", total = daysBetween(a, z); const x = s => clamp(daysBetween(a, s) / total * 100, 0, 100);
  const seg = '<div class="seg no-print view-seg" style="margin-bottom:12px"><button data-act="gview" data-v="map" aria-pressed="' + (gardenView === "map") + '">Plot map</button><button data-act="gview" data-v="list" aria-pressed="' + (gardenView !== "map") + '">Bed by bed</button></div>';
  const gaps = P.plants.length ? gapCard() : "";
  return '<div class="hero"><div><p class="eyebrow">Your beds</p><h1>' + MONTH[parse(sel).getMonth()] + " " + parse(sel).getFullYear() + '</h1></div><div class="row no-print"><button class="btn small" data-act="beds-edit">Edit beds</button><button class="btn small" data-act="print-go" data-what="month">Print</button></div></div>' + phoneCard() + placeCard() + seg + (gardenView === "map" ? "" : prepSummary() + gaps) +
    '<div class="scroll-x no-print" style="margin-bottom:16px" id="months">' + ms.map(m => '<button class="chip" data-act="month" data-d="' + m.d + '" aria-pressed="' + (m.d === sel) + '">' + MON[m.m] + (m.m === 0 || m === ms[0] ? " ’" + String(m.y).slice(2) : "") + "</button>").join("") + "</div>" +
    (gardenView === "map" ? viewMap(sel) + prepSummary() + gaps : P.sections.map(sec => { const bs = bedsIn(sec); if(!bs.length) return ""; return '<h2 class="section-h">' + esc(sec.name) + '</h2><div class="beds">' + bs.map(b => bedCard(b, sel, x, ms)).join("") + "</div>"; }).join("")) +
    '<p class="small muted" style="margin-top:14px">Tap a free space to see what would fit there, or a crop to change it. Striped means it’s ready to pick. The bars under each bed show its whole season.</p>';
}
/* ---------- one bed, in depth: tap a bed on the map, or its name in Bed by bed ---------- */
let bedOpen = null;
function openBed(id){ if(phone()){ openWalk(id); return; } bedOpen = id; mapSel = "b:" + id; go("bed"); }
/* a share of a bed in plain words: whole, ¾, ⅔, ½, ⅓, ¼ (null when it's none of those) */
function fracTxt(n, total){ if(n >= total) return "whole bed"; const f = n / total, tol = 0.5 / total + 0.03; for(const [v, t] of [[3 / 4, "¾ bed"], [2 / 3, "⅔ bed"], [1 / 2, "½ bed"], [1 / 3, "⅓ bed"], [1 / 4, "¼ bed"]]) if(Math.abs(f - v) <= tol) return t; return null; }
/* how much of a bed some square metres are: "half a bed", "about 2 beds" */
function shareWords(m2, area){ const f = m2 / (area || 2.16); if(f > 1.15) return "about " + (f < 3 ? r1(f) : Math.round(f)) + " beds"; const o = [[1, "a whole bed"], [0.75, "¾ of a bed"], [0.5, "half a bed"], [0.25, "a quarter of a bed"], [0.125, "an eighth of a bed"]]; let best = o[0]; o.forEach(x => { if(Math.abs(Math.log(f / x[0])) < Math.abs(Math.log(f / best[0]))) best = x; }); return f < 0.09 ? "a small corner of a bed" : (Math.abs(f - best[0]) > 0.03 ? "about " : "") + best[1]; }
const stdBedArea = () => { const bs = P.beds.filter(b => !b.future); return bs.length ? bs.reduce((a, b) => a + bedArea(b), 0) / bs.length : 2.16; };
function viewBed(){
  const b = bedById(bedOpen); if(!b){ view = "garden"; return viewGarden(); }
  const sec = P.sections.find(x => x.id === b.section), all = P.beds.slice().sort((a, z) => a.name.localeCompare(z.name, undefined, {numeric:true})), k = all.indexOf(b), prev = all[k - 1], next = all[k + 1];
  const ms = seasonMonths(), cur = gardenMonth || (today.slice(0, 7) + "-15"), sel = ms.find(x => x.d === cur) ? cur : ms[3].d;
  const n = b.parts, runs = runsAt(b, sel);
  /* the bed to scale, its length left to right; each crop's rows are drawn across it */
  const pic = runs.map(r => { const q = r.p, fr = fracTxt(r.n, n), thin = r.n / n < 0.2 ? " thin" : "";
    if(!q) return '<button class="bp-run free' + thin + '" style="flex-grow:' + r.n + '" data-act="part" data-bed="' + b.id + '" data-part="' + r.s + '" data-span="' + r.n + '"><b>Free</b><span>' + (fr || cmTxt(r.n * SLICE)) + "</span><small>+ add a crop</small></button>";
    const c = CROP[q.crop], d = datesOf(q), rw = rowsIn(c, r.n), picking = sel >= d.harvest;
    return '<button class="bp-run fam-' + c.fam + (picking ? " picking" : "") + thin + '" style="flex-grow:' + r.n + ";--rows:" + rw + '" data-act="edit" data-id="' + q.id + '"><b>' + esc(c.name.replace(/ \(.*\)/, "")) + "</b><span>" + (fr ? fr + " · " : "") + rowWord(rw) + "</span><small>" + plural(plantsInRows(c, b, rw), "plant") + " · " + (picking ? "picking" : sel < d.in ? "in trays" : "growing") + "</small></button>"; }).join("");
  const used = runs.filter(r => r.p).reduce((a, r) => a + r.n, 0);
  /* crops on your plan that aren't in a bed yet: drop them in here */
  const waiting = P.plants.filter(p => !bedById(p.bed) && !CROP[p.crop].gm).map(p => { const c = CROP[p.crop], area = p.area || partArea(b), rows = rowsFor(c, b, area), sp = findSpace(p, 0, rows, b); return {p, c, d:datesOf(p), area, rows, sp}; }).sort((a, z) => a.d.in < z.d.in ? -1 : 1);
  const wList = waiting.slice(0, 10).map(x => '<li><span class="dot fam-' + x.c.fam + '"></span><span class="bw-t"><b>' + esc(x.c.name) + (x.p.variety ? " · " + esc(x.p.variety) : "") + '</b><small class="muted">' + areaTxt(x.area) + ", " + shareWords(x.area, bedArea(b)) + " · in the ground " + fmt(x.d.in) + " to " + fmtY(x.d.clear) + "</small></span>" + (x.sp.bed ? '<button class="btn small" data-act="bed-put" data-bed="' + b.id + '" data-id="' + x.p.id + '">Put it here</button>' : '<span class="small muted">no room then</span>') + "</li>").join("");
  const a0 = ms[0].y + "-10-01", z0 = (P.year + 1) + "-01-01", tot = daysBetween(a0, z0), xp = s => clamp(daysBetween(a0, s) / tot * 100, 0, 100);
  const mine = P.plants.filter(q => q.bed === b.id).sort((a, z) => span(a)[0] < span(z)[0] ? -1 : 1);
  const year = mine.map(q => { const c = CROP[q.crop], [st, e] = span(q), fr = fracTxt(parts(q).length, n); return '<li><button data-act="edit" data-id="' + q.id + '"><span class="by-t"><b>' + esc(c.name) + "</b><small>" + (fr || rowWord(rowsOf(q))) + " · " + fmt(st) + " to " + fmtY(e) + '</small></span><span class="by-track"><i class="fam-' + c.fam + '" style="left:' + xp(st) + "%;width:" + Math.max(1.5, xp(e) - xp(st)) + '%"></i><span class="now" style="left:' + xp(sel) + '%"></span></span></button></li>'; }).join("");
  const field = (lab, inner) => '<div class="field" style="margin:0"><label class="small">' + lab + "</label>" + inner + "</div>";
  return '<button class="back-link no-print" data-act="back" data-parent="garden">← My plot</button>' +
    '<div class="hero"><div><p class="eyebrow">' + esc(sec ? sec.name : "Bed") + '</p><h1>Bed ' + esc(b.name) + '</h1><p class="small muted" style="margin-top:4px">' + dimTxt(b.len, b.wid) + " · " + areaTxt(bedArea(b)) + " · " + (SUNS.find(x => x[0] === (b.sun || "full")) || SUNS[0])[1] + (coversTxt(b) ? " · " + coversTxt(b) : "") + '</p></div><div class="row no-print">' + (prev ? '<button class="btn small" data-act="bed-open" data-bed="' + prev.id + '" aria-label="Previous bed">‹ ' + esc(prev.name) + "</button>" : "") + (next ? '<button class="btn small" data-act="bed-open" data-bed="' + next.id + '" aria-label="Next bed">' + esc(next.name) + " ›</button>" : "") + "</div></div>" +
    '<div class="scroll-x no-print" style="margin-bottom:12px" id="months">' + ms.map(m => '<button class="chip" data-act="month" data-d="' + m.d + '" aria-pressed="' + (m.d === sel) + '">' + MON[m.m] + (m.m === 0 || m === ms[0] ? " ’" + String(m.y).slice(2) : "") + "</button>").join("") + "</div>" +
    '<div class="card bed-page"><div class="card-h"><h3>In ' + MONTH[parse(sel).getMonth()] + "</h3>" + (b.future ? '<span class="prep-chip planned-chip"><i></i>' + (b.buildBy ? "Build by " + MON[+b.buildBy.slice(5) - 1] : "Planned") + "</span>" : prepChip(b)) + "</div>" +
      (needsWhat(b) ? '<button class="btn small what-btn" data-act="ex-add" data-bed="' + b.id + '">What’s growing here?</button>' : "") +
      '<div class="bp" style="aspect-ratio:' + clamp(b.len / b.wid, 1.2, 4) + '">' + pic + "</div>" +
      '<p class="bp-ruler small muted"><span>' + shown(b.len) + " " + unit() + " long</span><span>" + (used ? fracTxt(used, n) ? fracTxt(used, n) + " in use" : Math.round(used / n * 100) + "% in use" : "empty this month") + "</span><span>rows run across the " + shown(b.wid) + " " + unit() + " width</span></p>" +
      '<p class="small muted">Tap a crop to change it, how many rows it takes or when it goes in. Tap free ground to see what fits there.</p></div>' +
    (waiting.length ? '<div class="card"><div class="card-h"><h3>Waiting for a bed</h3><span class="small muted">' + plural(waiting.length, "sowing") + '</span></div><p class="small muted" style="margin-bottom:8px">Crops on your plan that aren’t in a bed yet, and how much of a bed each needs. Put one here and it takes the rows it needs, at the right time.</p><ul class="bed-wait">' + wList + "</ul>" + (waiting.length > 10 ? '<p class="small muted">and ' + (waiting.length - 10) + " more</p>" : "") + '<button class="btn small" data-act="fill" style="margin-top:8px">Put all my crops in beds for me</button></div>' : "") +
    '<div class="card"><div class="card-h"><h3>Through the year</h3><span class="small muted">' + plural(mine.length, "planting") + "</span></div>" + (mine.length ? '<ul class="bed-year">' + year + "</ul>" : '<p class="small muted">Nothing planned in this bed yet. Tap the free ground above to add a crop.</p>') + "</div>" +
    '<div class="card bed-about" data-bed="' + b.id + '"><div class="card-h"><h3>About this bed</h3></div>' +
      '<div class="grid2">' + field("Name", '<input type="text" data-bf="name" value="' + esc(b.name) + '">') + field("Size (" + unitWord() + ")", '<span class="dim"><input type="number" step="0.1" min="0.2" data-bf="len" value="' + shown(b.len) + '" aria-label="Length in ' + unitWord() + '"> long × <input type="number" step="0.1" min="0.2" data-bf="wid" value="' + shown(b.wid) + '" aria-label="Width in ' + unitWord() + '"> wide</span>') + "</div>" +
      '<p class="label" style="margin:12px 0 6px">Sun</p><div class="chips">' + SUNS.map(x => '<button class="chip" data-act="bed-sun" data-bed="' + b.id + '" data-v="' + x[0] + '" aria-pressed="' + ((b.sun || "full") === x[0]) + '">' + x[1] + "</button>").join("") + "</div>" +
      '<p class="label" style="margin:12px 0 6px">Covers <span class="muted small">tick any that apply</span></p><div class="chips cover-chips">' + COVERS.map(x => '<button class="chip" data-act="bed-flag" data-bed="' + b.id + '" data-k="' + x[0] + '" aria-pressed="' + !!b[x[0]] + '">' + x[1] + " <small>" + x[2] + "</small></button>").join("") + "</div>" +
      '<p class="label" style="margin:12px 0 6px">How ready it is</p><div class="row">' + (b.future ? '<span class="small">Planned, not built yet.</span>' + buildSelect(b) + '<button class="btn small primary" data-act="map-built" data-bed="' + b.id + '">It’s built</button>' : prepChip(b) + '<button class="btn small" data-act="prep" data-bed="' + b.id + '">Change</button>') + "</div>" +
      existingList(b) +
      '<div class="field" style="margin:12px 0 0"><label class="small" for="bed-note">Notes</label><textarea id="bed-note" data-bf="note" rows="2" placeholder="Soil, what did well, what to try next year">' + esc(b.note || "") + "</textarea></div>" +
      '<div class="row" style="margin-top:12px"><button class="btn small" data-act="bed-map" data-bed="' + b.id + '">Show it on the map</button><button class="btn small" data-act="beds-edit">All beds and sections</button></div></div>';
}
/* ---------- My plot on a phone: tiles, Walk the plot, and the plot to scale (drawn on a computer, looked at here) ---------- */
const PHONE = window.matchMedia("(max-width:759.98px)");
function phone(){ return PHONE.matches; }
PHONE.addEventListener("change", () => { if(P && ["garden", "walk", "scale", "bed", "todo"].includes(view)) render(); });
let tileArr = false, phoneMark = false;
const tileOrder = () => P.sections.flatMap(bedsIn);
const cropShort = c => c.name.replace(/ \(.*\)/, "");
/* ---- what the phone changed: the beds as they were before the first change there, compared with now ---- */
let PLOT_P = null, PLOT_WAS = [];
const plotNow = () => P.sections.flatMap(sec => bedsIn(sec).map(b => ({id:b.id, name:b.name, sec:sec.id, len:b.len, wid:b.wid})));
function plotBase(){ if(PLOT_P !== P){ PLOT_P = P; PLOT_WAS = plotNow(); } }
function plotMade(){ mapInit(); P.map.made = true; tick("map"); }
/* runs at every save, so it sees every way of changing a bed. Undo and syncing swap the whole plan, which isn't a change here */
function notePlot(){
  if(PLOT_P !== P) plotBase();
  else { const now = plotNow();
    if(JSON.stringify(now) !== JSON.stringify(PLOT_WAS)){
      if(phone()){ if(!P.phonePlot && P.map && P.map.made) P.phonePlot = PLOT_WAS; }
      else if(P.phonePlot) P.phonePlot = plotFold(P.phonePlot, PLOT_WAS, now);
      PLOT_WAS = now; } }
  if(P.phonePlot && !plotDiff().words.length) delete P.phonePlot;
}
/* changes made on the computer go into the snapshot, so the list only ever holds the phone's */
function plotFold(snap, was, now){
  const get = (l, id) => l.find(x => x.id === id);
  let out = snap.filter(x => get(now, x.id) || !get(was, x.id)).map(x => { const w = get(was, x.id), n = get(now, x.id); if(!w || !n) return x; return Object.assign({}, x, w.sec !== n.sec ? {sec:n.sec} : {}, w.len !== n.len || w.wid !== n.wid ? {len:n.len, wid:n.wid} : {}); });
  now.forEach(n => { if(!get(was, n.id) && !get(out, n.id)) out.push(n); });
  const moved = P.sections.filter(s => orderOf(was, now, s.id).length).map(s => s.id), at = id => now.findIndex(x => x.id === id);
  moved.forEach(sid => { const inS = out.filter(x => x.sec === sid).sort((a, z) => at(a.id) - at(z.id)); out = out.map(x => x.sec === sid ? inS.shift() : x); });
  return out;
}
/* the beds whose place in an area's order differs between two lists, counting only beds that were in that area both times */
function orderOf(a, z, sid){ const ids = l => l.filter(x => x.sec === sid).map(x => x.id), A = ids(a), Z = ids(z), a2 = A.filter(x => Z.includes(x)), z2 = Z.filter(x => A.includes(x)); return z2.filter((x, i) => a2[i] !== x); }
function plotDiff(){
  const was = P.phonePlot, words = [], ids = []; if(!was) return {words, ids};
  const now = plotNow(), area = id => (sectionById(id) || {}).name || "another area";
  now.forEach(n => { const w = was.find(x => x.id === n.id); if(!w) words.push("added " + n.name); else { if(w.sec !== n.sec) words.push("moved " + n.name + " to " + area(n.sec)); if(w.len !== n.len || w.wid !== n.wid) words.push("resized " + n.name); if(w.sec === n.sec && w.len === n.len && w.wid === n.wid) return; } ids.push(n.id); });
  was.forEach(w => { if(!now.some(n => n.id === w.id)) words.push("removed " + w.name); });
  P.sections.forEach(s => { const o = orderOf(was, now, s.id); if(o.length){ words.push("changed the order in " + s.name); ids.push(...o); } });
  return {words, ids};
}
/* on a computer: what was changed on the phone, and a way to the map */
function phoneCard(){
  if(phone() || !P.phonePlot || !(P.map && P.map.made)) return ""; const w = plotDiff().words; if(!w.length) return "";
  const list = w.length > 6 ? w.slice(0, 5).concat(w.length - 5 + " more changes") : w, txt = list.length > 1 ? list.slice(0, -1).join(", ") + " and " + list[list.length - 1] : list[0], on = phoneMark && view === "garden";
  return '<div class="card phone-card no-print"><p><b>On your phone you ' + esc(txt) + ".</b> " + (on ? "Changed beds have an orange edge: drag them to where they are now. New beds wait above the map until you add them." : "Update your plot to scale?") + '</p><div class="row">' + (on ? '<button class="btn small primary" data-act="phone-clear">Done</button>' : '<button class="btn small primary" data-act="phone-update">Update it</button><button class="btn small" data-act="phone-clear">Leave it as it is</button>') + "</div></div>";
}
/* ---- pieces both phone views share ---- */
function pmStep(sel, ms){ const i = ms.findIndex(m => m.d === sel), m = ms[i]; return '<div class="ps-step no-print"><button data-act="ps-step" data-d="-1" aria-label="Month before"' + (i <= 0 ? " disabled" : "") + '>‹</button><b class="ps-now" data-m="' + sel.slice(0, 7) + '" aria-live="polite">' + MON[m.m] + " " + m.y + '</b><button data-act="ps-step" data-d="1" aria-label="Month after"' + (i >= ms.length - 1 ? " disabled" : "") + ">›</button></div>"; }
const phoneSeg = w => '<div class="seg no-print view-seg phone-seg"><button data-act="gtiles" aria-pressed="' + !w + '">Plot designer</button><button data-act="gwalk" aria-pressed="' + !!w + '">Walk the plot</button></div>';
function phoneSel(){ const ms = seasonMonths(), cur = gardenMonth || (today.slice(0, 7) + "-15"); return [ms.find(x => x.d === cur) ? cur : ms[3].d, ms]; }
/* this bed's jobs in the month shown; in the current month, also anything left from the last few weeks */
function bedJobs(b, sel){ const m = sel.slice(0, 7), isNow = m === today.slice(0, 7); return P.plants.filter(p => p.bed === b.id).flatMap(jobsOf).filter(j => j.date.slice(0, 7) === m || (isNow && !j.done && j.week < thisWeek && j.week >= addWeeks(thisWeek, -6))).sort(byDate); }
function bedFlag(b, sel){
  if(b.future) return ""; if(needsWhat(b)) return "What’s in it?";
  const j = bedJobs(b, sel).find(x => !x.done && !(x.key === "sow" && isTransplanted(CROP[x.p.crop]))); if(j) return {sow:"Sow", plant:"Plant", harvest:"Pick", clear:"Clear"}[j.kind];
  if(runsAt(b, sel).some(x => x.p && needsNet(CROP[x.p.crop], b))) return "Net it";
  return prepOf(b) < 5 ? "Get ready" : "";
}
const freeWords = (n, total) => n >= total ? (toPlace().length ? "Nothing in it yet" : "All free") : (fracTxt(n, total) || Math.max(1, Math.round(n / total * 100)) + "% bed").replace(" bed", "") + " free";
const buildWords = b => b.buildBy ? "Build by " + MON[+b.buildBy.slice(5) - 1] : "Planned";
/* ---- tiles ---- */
function viewTiles(sel, ms){
  const tile = (b, bs, i) => {
    const runs = []; runsAt(b, sel).forEach(x => { const k = x.p ? x.p.crop : "", l = runs[runs.length - 1]; if(l && l.k === k) l.n += x.n; else runs.push({k, n:x.n}); });
    const name = '<span class="tc-name">' + esc(b.name) + "</span>";
    if(tileArr) return '<div class="tile-card arr' + (b.future ? " future" : "") + '" data-bed="' + b.id + '">' + name + '<div class="tc-mv"><button class="btn" data-act="tile-move" data-bed="' + b.id + '" data-d="-1" aria-label="Move ' + esc(b.name) + ' earlier"' + (i ? "" : " disabled") + '>←</button><button class="btn" data-act="tile-move" data-bed="' + b.id + '" data-d="1" aria-label="Move ' + esc(b.name) + ' later"' + (i < bs.length - 1 ? "" : " disabled") + '>→</button></div><select data-tilesec="' + b.id + '" aria-label="Area for ' + esc(b.name) + '">' + P.sections.map(x => '<option value="' + x.id + '"' + (x.id === b.section ? " selected" : "") + ">" + esc(x.name) + "</option>").join("") + "</select></div>";
    const fl = b.future ? buildWords(b) : bedFlag(b, sel);
    return '<div class="tile-card' + (b.future ? " future" : "") + '" data-bed="' + b.id + '"><button data-act="walk-open" data-bed="' + b.id + '"><span class="tc-h">' + name + (fl ? '<span class="tc-flag' + (b.future ? " plan" : "") + '">' + fl + "</span>" : "") + '</span><span class="tc-bed">' + runs.map(x => '<span class="tc-run ' + (x.k ? "fam-" + CROP[x.k].fam : "free") + '" style="flex-grow:' + x.n + '">' + (x.k ? esc(cropShort(CROP[x.k])) : freeWords(x.n, b.parts)) + "</span>").join("") + "</span></button></div>"; };
  const built = P.beds.filter(b => !b.future), room = built.filter(b => runsAt(b, sel).some(x => !x.p)).length;
  const secs = P.sections.map(sec => { const bs = bedsIn(sec); if(!bs.length && !tileArr) return "";
    return '<section class="tile-sec">' + (tileArr ? '<div class="tc-area"><input type="text" data-secname="' + sec.id + '" value="' + esc(sec.name) + '" aria-label="Name of this area">' + (!bs.length && P.sections.length > 1 ? '<button class="btn ghost danger" data-act="tile-area-del" data-sec="' + sec.id + '">Remove</button>' : "") + "</div>" : '<h2 class="section-h">' + esc(sec.name) + "</h2>") +
      '<div class="tile-grid">' + bs.map((b, i) => tile(b, bs, i)).join("") + "</div>" + (tileArr ? '<button class="btn tc-add" data-act="tile-bed" data-sec="' + sec.id + '">+ Add a bed here</button><button class="btn ghost tc-add" data-act="tile-bed" data-plan="1" data-sec="' + sec.id + '">+ A bed I plan to build</button>' : "") + "</section>"; }).join("");
  return '<div class="hero"><div><p class="eyebrow">Your beds</p><h1>My plot</h1></div>' + pmStep(sel, ms) + "</div>" + phoneSeg(false) + (tileArr ? "" : placeCard()) +
    '<div class="plot-tiles"><div class="tiles-top"><span class="small muted">' + (tileArr ? "Put your beds in the order you walk round them." : toPlace().length ? plural(built.length, P.beds.some(b => b.pot) ? "pot" : "bed") : room + " of " + plural(built.length, "bed") + (room === 1 ? " has" : " have") + " room in " + MONTH[parse(sel).getMonth()]) + '</span><button class="btn' + (tileArr ? " primary" : "") + '" data-act="tile-arr" aria-pressed="' + tileArr + '">' + (tileArr ? "Done" : "Arrange") + "</button></div>" + secs +
    (tileArr ? '<button class="btn tc-add" data-act="tile-area">+ Add an area</button>' : "") + '<div class="tile-links"><button class="btn" data-act="scale">See it to scale</button><button class="btn" data-act="beds-edit">Edit beds</button><button class="btn" data-act="print-go" data-what="month">Print</button></div></div>' +
    prepSummary() + (P.plants.length ? gapCard() : "");
}
/* ---- Walk the plot: a bed a screen, in the tiles' order ---- */
function openWalk(id){ bedOpen = id; mapSel = null; go("walk"); }
function viewWalk(){
  const beds = tileOrder(); if(!beds.length){ view = "garden"; return viewGarden(); }
  if(!beds.some(b => b.id === bedOpen)) bedOpen = beds[0].id;
  const [sel, ms] = phoneSel();
  const slide = b => { const sec = sectionById(b.section), n = b.parts, jobs = bedJobs(b, sel), prep = prepJobs().find(j => j.b.id === b.id);
    const pic = runsAt(b, sel).map(x => { const q = x.p, fr = fracTxt(x.n, n);
      if(!q) return '<button class="wk-run free" style="flex-grow:' + x.n + '" data-act="part" data-bed="' + b.id + '" data-part="' + x.s + '" data-span="' + x.n + '"><b>' + freeWords(x.n, n) + "</b><small>+ add a crop</small></button>";
      const c = CROP[q.crop], d = datesOf(q), rw = rowsIn(c, x.n); return '<button class="wk-run fam-' + c.fam + '" style="flex-grow:' + x.n + '" data-act="edit" data-id="' + q.id + '"><b>' + esc(cropShort(c)) + "</b><small>" + (fr ? fr + " · " : "") + rowWord(rw) + " · " + (sel >= d.harvest ? "picking" : sel < d.in ? "in trays" : "growing") + "</small></button>"; }).join("");
    return '<section class="wk-bed" data-bed="' + b.id + '" aria-label="Bed ' + esc(b.name) + '"><div class="wk-h"><h2>' + esc(b.name) + '</h2><span class="small muted">' + esc(sec ? sec.name : "") + "<br>" + dimTxt(b.len, b.wid) + (coversTxt(b) ? " · " + coversTxt(b) : "") + "</span>" + (b.future ? '<span class="tc-flag plan">' + buildWords(b) + "</span>" : prepChip(b)) + "</div>" +
      '<div class="wk-pic' + (b.future ? " future" : "") + '">' + pic + "</div>" +
      (needsWhat(b) ? '<button class="btn what-btn" data-act="ex-add" data-bed="' + b.id + '">What’s growing here?</button>' : "") +
      '<div class="card wk-jobs"><h3>To do in ' + MONTH[parse(sel).getMonth()] + "</h3>" + (jobs.length || prep ? '<ul class="jobs">' + (prep ? '<li class="job"><span class="lbl"><b>' + esc(prep.text) + '</b><span class="meta">' + esc(prep.meta) + '</span></span><button class="btn small" style="margin-left:auto;flex:none" data-act="' + (prep.build ? "map-built" : "prep-next") + '" data-bed="' + b.id + '">' + (prep.build ? "Built" : "Done") + "</button></li>" : "") + jobs.map(jobLi).join("") + "</ul>" : '<p class="small muted">Nothing for this bed this month.</p>') + "</div>" +
      '<button class="btn wk-more" data-act="bed-more" data-bed="' + b.id + '">More about this bed</button></section>'; };
  return '<div class="hero"><div><p class="eyebrow">Your beds</p><h1>Walk the plot</h1></div>' + pmStep(sel, ms) + "</div>" + phoneSeg(true) + (toPlace().length ? '<button class="btn primary wk-place" data-act="fill">Put my crops in ' + (beds.every(b => b.pot) ? "pots" : "beds") + "</button>" : "") +
    '<div class="wk-strip" role="group" aria-label="Go to a bed">' + beds.map(b => '<button data-act="wk-go" data-bed="' + b.id + '" aria-current="' + (b.id === bedOpen) + '">' + esc(b.name) + "</button>").join("") + '</div><div class="wk-scroll">' + beds.map(slide).join("") + "</div>" +
    (beds.length > 1 ? '<div class="wk-foot"><button class="btn wk-prev" data-act="wk-go"></button><button class="btn primary wk-next" data-act="wk-go"></button></div>' : "");
}
/* mark bed i as the one in view: the strip and the two buttons */
function walkMark(i){
  const beds = tileOrder(), b = beds[i]; if(!b) return; bedOpen = b.id; const strip = $(".wk-strip"); if(!strip) return;
  $$(".wk-strip button").forEach((x, k) => x.setAttribute("aria-current", k === i)); const on = strip.children[i]; strip.scrollLeft = on.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2;
  const set = (q, k, t) => { const e = $(q); if(!e) return; e.dataset.bed = beds[k].id; e.textContent = t; }, N = beds.length, pv = (i + N - 1) % N, nx = (i + 1) % N; set(".wk-prev", pv, "← " + beds[pv].name); set(".wk-next", nx, beds[nx].name + " →");
}
function walkTo(id, jump){ const s = $(".wk-scroll"), i = tileOrder().findIndex(b => b.id === id); if(!s || i < 0) return; if(jump) walkMark(i); s.scrollTo({left:i * s.clientWidth, behavior:jump || calm() ? "auto" : "smooth"}); }
document.addEventListener("scroll", e => { const s = e.target; if(!s.classList || !s.classList.contains("wk-scroll") || !s.clientWidth) return; const i = Math.round(s.scrollLeft / s.clientWidth), b = tileOrder()[i]; if(b && b.id !== bedOpen) walkMark(i); }, true);
/* ---- the plot to scale, to look at ---- */
function viewScale(){
  const back = '<button class="back-link no-print" data-act="back" data-parent="garden">← My plot</button>', [sel, ms] = phoneSel();
  if(!(P.map && P.map.made)) return back + '<div class="hero"><h1>Your plot to scale</h1></div><div class="card scale-msg"><h2>Move to your computer to make your whole plot to scale</h2><p>There’s room there to drag your beds, paths and shed to where they really are. When you’ve laid it out, it shows here on your phone too.</p>' +
    (!SYNC.url ? '<p class="note small">Sharing a plan between devices is switched off in this copy, so for now your computer keeps its own plan.</p>' : syncOn() ? '<p>Your plan is shared already. On your computer, open <b>' + esc(location.host) + '</b> and go to <b>My plot</b>.</p><button class="btn" data-act="sync-pair">Show my code again</button>'
      : '<p>Your computer needs the same plan first. Sharing it gives you a private link and code to use there.</p><button class="btn primary" data-act="sync-start">Share it with my computer</button>') + "</div>";
  const was = [mapMode, mapSel, mapLayer]; let svg; mapMode = "crops"; mapSel = null; mapLayer = "plan"; try{ svg = mapSVG(sel); } finally { [mapMode, mapSel, mapLayer] = was; }
  const off = P.beds.filter(b => !onMap(b));
  return back + '<div class="hero"><div><p class="eyebrow">Your beds</p><h1>To scale</h1></div>' + pmStep(sel, ms) + '</div><div class="card map-card"><div class="tiles-top"><span class="small muted">Tap a bed to open it. To move things, use your computer.</span><span class="zoom scale-zoom"><button class="btn" data-act="map-zoom" data-d="-1" aria-label="Zoom out"' + (mapZoom <= ZOOMS[0] ? " disabled" : "") + '>−</button><button class="btn" data-act="map-zoom" data-d="1" aria-label="Zoom in"' + (mapZoom >= ZOOMS[ZOOMS.length - 1] ? " disabled" : "") + ">+</button></span></div>" +
    '<div class="map-wrap' + (mapZoom > 1 ? " zoomed" : "") + '" style="--zoom:' + mapZoom + '">' + svg + "</div>" + (off.length ? '<p class="small muted" style="margin-top:8px">Not on the map yet: ' + off.map(b => esc(b.name)).join(", ") + ". Add " + (off.length === 1 ? "it" : "them") + " on your computer.</p>" : "") + "</div>";
}
/* ---------- printable calendar ---------- */
/* ---------- the printed plan: overview, year at a glance, a page per month with room to write, notes ----------
   Built as A4 (or US Letter) pages in the page itself; "Print or save as PDF" uses the browser's own print,
   which every phone and computer can turn into a PDF. No PDF library, nothing sent anywhere. */
let PR = {start:"jan", paper:"a4", what:"plan"};
const PR_SEASON = ["Deep winter. Plan the year, order seeds and keep off wet soil.", "The days are lengthening. First sowings under cover; get beds composted.", "Spring is starting. The soil warms slowly: sow hardy crops and watch for frost.", "The busiest sowing month. Nights can still be frosty, so harden off seedlings.", "Frosts are ending. Tender plants go out once the last one has passed.", "Long days and fast growth. Water, weed, and keep sowing salads.", "High summer. Pick often, water in dry spells, sow for autumn and winter.", "Harvest time. Keep picking, store the gluts, sow winter crops and green manures.", "The main crops come in. Lift and store, clear beds and cover what’s empty.", "Autumn. Plant garlic, mulch finished beds and collect leaves.", "Winter jobs. Mulch, check stored crops, tidy and mend.", "Rest and plan. Pick winter veg, clean tools, look back at the year."];
const PR_AROUND = ["weed", "water", "slugs", "harden", "thin", "earthup", "feed", "tomato", "climbers", "nets", "compost", "mulch", "store", "green", "frost", "leaves", "seeds", "vent", "pests", "trays"];
const prWhen = s => { const d = parse(s).getDate(); return d <= 10 ? "early" : d <= 20 ? "mid" : "late"; };
function prMonths(){ const now = new Date(), s = PR.start === "now" ? new Date(now.getFullYear(), now.getMonth(), 1) : new Date(P.year, 0, 1); return Array.from({length:12}, (_, i) => new Date(s.getFullYear(), s.getMonth() + i, 1)); }
const prMid = d => iso(new Date(d.getFullYear(), d.getMonth(), 15));
const prRange = d => [iso(d), iso(new Date(d.getFullYear(), d.getMonth() + 1, 1))];
/* what's in the ground on a date: the plot map, or a simple row of beds if they aren't on the map */
function prPicture(date){
  if(P.map && P.beds.some(onMap)){ const was = [mapMode, mapSel]; mapMode = "crops"; mapSel = null; try{ return mapSVG(date).replace(' id="plotmap"', ""); } finally { mapMode = was[0]; mapSel = was[1]; } }
  /* beds not on the map: drawn to scale in a tidy grid, each part coloured by what's in it */
  const bs = P.beds.filter(b => !b.future); if(!bs.length) return '<div class="pr-beds"></div>';
  const cols = Math.max(1, Math.round(Math.sqrt(bs.length * 1.4))), L = Math.max.apply(null, bs.map(b => b.len)), Wd = Math.max.apply(null, bs.map(b => b.wid)), gx = L * 0.18, gy = Wd * 0.55, fs = Math.max(L, Wd) * 0.085;
  const rows = Math.ceil(bs.length / cols);
  const g = bs.map((b, k) => { const x = (k % cols) * (L + gx), y = Math.floor(k / cols) * (Wd + gy), pw = b.len / b.parts;
    let inner = ""; runsAt(b, date).forEach((r, ri) => { const q = r.p, x0 = x + pw * r.s, w = pw * r.n, nm = q ? CROP[q.crop].name.replace(/ \(.*\)|,.*/, "") : "";
      inner += '<rect x="' + x0 + '" y="' + y + '" width="' + w + '" height="' + b.wid + '" style="fill:' + (q ? "var(--fam-" + CROP[q.crop].fam + ")" : "var(--map-soil)") + '"/>' + (ri ? '<line class="pl" x1="' + x0 + '" y1="' + y + '" x2="' + x0 + '" y2="' + (y + b.wid) + '"/>' : "");
      if(q){ const rw = rowsIn(CROP[q.crop], r.n); for(let k2 = 1; k2 < rw; k2++) inner += '<line class="rl" x1="' + (x0 + w * k2 / rw) + '" y1="' + y + '" x2="' + (x0 + w * k2 / rw) + '" y2="' + (y + b.wid) + '"/>'; }
      if(nm && w > fs * 1.2) inner += '<text x="' + (x0 + w / 2) + '" y="' + (y + b.wid / 2) + '" font-size="' + Math.min(fs, w / Math.max(4, nm.length) * 1.7) + '" class="ct">' + esc(nm) + "</text>"; });
    return inner + '<rect class="edge" x="' + x + '" y="' + y + '" width="' + b.len + '" height="' + b.wid + '" rx=".04"/><text class="bt" x="' + (x + b.len / 2) + '" y="' + (y + b.wid + fs * 1.1) + '" font-size="' + fs * 1.1 + '">' + esc(b.name) + "</text>"; }).join("");
  const W = cols * L + (cols - 1) * gx, H = rows * Wd + (rows - 1) * gy + fs * 1.8;
  return '<svg class="plotmap pr-sch" viewBox="-.05 -.05 ' + (W + .1) + " " + (H + .1) + '" role="img" aria-label="Your beds">' + g + "</svg>";
}
const prGrowing = date => { const ids = []; P.plants.forEach(p => { const [a, z] = span(p); if(bedById(p.bed) && a <= date && date < z && !ids.includes(p.crop)) ids.push(p.crop); }); return ids; };
/* the month's jobs, one line per crop and kind: "mid, late · Sow lettuce · 1A, 2B" */
function prJobs(a, z){
  const g = {};
  allJobs().filter(j => j.date >= a && j.date < z).sort(byDate).forEach(j => {
    const b = bedById(j.p.bed), t = j.text.replace(" in " + whereText(j.p), ""), k = j.kind + "|" + t;
    const e = g[k] = g[k] || {kind:j.kind, text:t, when:[], where:[], fam:CROP[j.p.crop].fam, crop:j.p.crop};
    const w = prWhen(j.date); if(!e.when.includes(w)) e.when.push(w); if(b && !e.where.includes(b.name)) e.where.push(b.name);
  });
  return Object.values(g);
}
const prLine = (when, text, where, fam) => '<li><i class="pr-box"></i><span class="pr-w">' + esc(when) + "</span><span>" + (fam ? '<i class="pr-dot fam-' + fam + '"></i>' : "") + esc(text) + (where ? ' <small>' + esc(where) + "</small>" : "") + "</span></li>";
const prList = (items, cap, empty) => items.length ? '<ul class="pr-list">' + items.slice(0, cap).join("") + (items.length > cap ? '<li class="pr-more">and ' + (items.length - cap) + " more: see This week in the app</li>" : "") + "</ul>" : '<p class="pr-none">' + empty + "</p>";
const prLines = n => '<div class="pr-lines">' + "<i></i>".repeat(n) + "</div>";
const prTicks = n => '<ul class="pr-list pr-blank">' + '<li><i class="pr-box"></i><span class="pr-w"></span><span></span></li>'.repeat(n) + "</ul>";
function prCal(d0){
  const y = d0.getFullYear(), m = d0.getMonth(), days = new Date(y, m + 1, 0).getDate(), lead = (d0.getDay() + 6) % 7, [a, z] = prRange(d0), mk = {};
  allJobs().forEach(j => { if(j.date >= a && j.date < z && (j.kind === "sow" || j.kind === "plant")){ const k = parse(j.date).getDate(); mk[k] = (mk[k] || "") + " " + j.kind; } });
  const frost = [P.lf, P.ff].filter(s => s && parse(s).getMonth() === m).map(s => parse(s).getDate());
  let cells = "<span></span>".repeat(lead);
  for(let d = 1; d <= days; d++) cells += '<span class="' + (isAway(monday(iso(new Date(y, m, d)))) ? "aw " : "") + (/sow/.test(mk[d] || "") ? "s " : "") + (/plant/.test(mk[d] || "") ? "p" : "") + '">' + d + (frost.includes(d) ? "<em>❄</em>" : "") + "</span>";
  return '<div class="pr-cal"><div class="pr-cal-h">' + MONTH[m] + " " + y + '</div><div class="pr-cal-g">' + ["M", "T", "W", "T", "F", "S", "S"].map(x => "<b>" + x + "</b>").join("") + cells + '</div><div class="pr-key"><span><i class="s"></i>Sow</span><span><i class="p"></i>Plant out</span>' + (frost.length ? "<span>❄ Frost date</span>" : "") + (/class="aw /.test(cells) ? '<span><i class="aw"></i>Away</span>' : "") + "</div></div>";
}
const prFoot = (n, label) => '<div class="pr-foot"><span>' + esc(P.name || "My plot") + " · " + label + "</span><span>allotmentplan.com · " + n + "</span></div>";
function prCover(months){
  const built = P.beds.filter(b => !b.future), ids = []; P.plants.forEach(p => { if(!ids.includes(p.crop) && !CROP[p.crop].gm) ids.push(p.crop); });
  const busy = months.map(d => P.beds.reduce((n, b) => n + Array.from({length:b.parts}, (_, i) => cropAt(b, i, prMid(d)) ? 1 : 0).reduce((x, y) => x + y, 0), 0));
  const peak = months[busy.indexOf(Math.max.apply(null, busy))];
  const stat = (n, t) => '<div class="pr-stat"><b>' + n + "</b><span>" + t + "</span></div>";
  return '<section class="pr-page pr-cover"><div class="pr-brand">Allotment Plan</div><div class="pr-art">' + PLOT_ART + '</div><h1>' + esc(P.name || "My plot") + '</h1><p class="pr-sub">Growing plan, ' + MONTH[months[0].getMonth()] + " " + months[0].getFullYear() + " to " + MONTH[months[11].getMonth()] + " " + months[11].getFullYear() + "</p>" +
    '<p class="pr-where">' + esc(whereText2()) + " · last spring frost about " + fmt(P.lf) + " · first autumn frost about " + fmt(P.ff) + "</p>" +
    '<div class="pr-stats">' + stat(built.length, built.length === 1 ? "bed" : "beds") + stat(areaTxt(built.reduce((a, b) => a + bedArea(b), 0)), "growing space") + stat(ids.length, ids.length === 1 ? "crop" : "crops") + stat(P.plants.length, P.plants.length === 1 ? "sowing" : "sowings") + "</div>" +
    '<figure class="pr-fig pr-fig-big">' + prPicture(prMid(peak)) + "<figcaption>Your plot in mid-" + MONTH[peak.getMonth()] + ", its fullest month</figcaption></figure>" +
    '<h2>What you’re growing</h2><ul class="pr-crops">' + ids.map(id => { const c = CROP[id], w = wantOf(id), beds = Array.from(new Set(P.plants.filter(p => p.crop === id && bedById(p.bed)).map(p => bedById(p.bed).name))); return '<li><i class="pr-dot fam-' + c.fam + '"></i><b>' + esc(c.name) + "</b>" + (w && w.variety ? " " + esc(w.variety) : "") + (beds.length ? " <small>" + esc(beds.join(", ")) + "</small>" : "") + "</li>"; }).join("") + "</ul>" +
    '<div class="pr-how"><b>Using this plan.</b> There’s a page for each month: what to sow, plant out, pick and clear, with tick boxes, a picture of the plot, the month’s calendar, and space to add your own jobs and notes. Dates are early, mid or late in the month; the weather may move them a week or two.</div>' + prFoot(1, "Overview") + "</section>";
}
function prYear(months, n){
  const ids = []; P.plants.forEach(p => { if(!ids.includes(p.crop)) ids.push(p.crop); });
  const s0 = months[0], hIdx = s => { const d = parse(s); return (d.getFullYear() - s0.getFullYear()) * 24 + (d.getMonth() - s0.getMonth()) * 2 + (d.getDate() > 15 ? 1 : 0); };
  const rows = ids.map(id => { const c = CROP[id], cells = Array(24).fill(""), mark = Array(24).fill("");
    P.plants.filter(p => p.crop === id).forEach(p => { const d = datesOf(p), s = hIdx(d.sow), pl = d.plant ? hIdx(d.plant) : null, h = hIdx(d.harvest), e = hIdx(d.clear);
      for(let i = Math.max(0, pl == null ? s : pl); i < Math.min(24, h); i++) if(!cells[i]) cells[i] = "g";
      for(let i = Math.max(0, h); i <= Math.min(23, e); i++) cells[i] = c.perennial && !c.pick.includes((s0.getMonth() + Math.floor(i / 2)) % 12 + 1) ? (cells[i] || "g") : "h";
      if(s >= 0 && s < 24) mark[s] = "S"; if(pl != null && pl >= 0 && pl < 24) mark[pl] = mark[pl] === "S" ? "S" : "P"; });
    return '<tr><th><i class="pr-dot fam-' + c.fam + '"></i>' + esc(c.name) + "</th>" + cells.map((x, i) => '<td class="' + x + (mark[i] ? " m" + mark[i] : "") + '">' + mark[i] + "</td>").join("") + "</tr>"; }).join("");
  const fs = ids.length > 30 ? " pr-tight" : "";
  return '<section class="pr-page pr-year' + fs + '"><h1>The year at a glance</h1><p class="pr-sub">Each row is a crop, each column half a month.</p><table class="pr-yt"><thead><tr><th></th>' + months.map(d => '<th colspan="2">' + MON[d.getMonth()] + "</th>").join("") + "</tr></thead><tbody>" + (rows || '<tr><th>Add some crops to fill this in</th>' + "<td></td>".repeat(24) + "</tr>") + "</tbody></table>" +
    '<div class="pr-key pr-key-y"><span><b class="mS">S</b> Sow</span><span><b class="mP">P</b> Plant out</span><span><i class="g"></i>Growing</span><span><i class="h"></i>Picking</span></div>' + prDates(ids.length) + prFoot(n || 2, "The year at a glance") + "</section>";
}
/* every sowing with its dates, under the year chart, as many as fit */
function prDates(nCrops){
  const ps = P.plants.filter(p => !CROP[p.crop].gm).sort((a, b) => datesOf(a).sow < datesOf(b).sow ? -1 : 1), room = Math.max(0, Math.floor((205 - (nCrops + 1) * (nCrops > 30 ? 4 : 5.4)) / 5.2));
  if(!ps.length || room < 4) return "";
  const dw = s => s ? prWhen(s) + " " + MON[parse(s).getMonth()] : "–";
  return '<h2 style="margin-top:5mm">Sowing dates</h2><table class="pr-dt"><thead><tr><th>Crop</th><th>Where</th><th>Sow</th><th>Plant out</th><th>First pick</th><th>Clear</th></tr></thead><tbody>' +
    ps.slice(0, room).map(p => { const c = CROP[p.crop], d = datesOf(p); return '<tr><td><i class="pr-dot fam-' + c.fam + '"></i>' + esc(c.name) + (p.variety ? " <small>" + esc(p.variety) + "</small>" : "") + "</td><td>" + esc(bedById(p.bed) ? whereText(p) : "no space yet") + "</td><td>" + dw(d.sow) + "</td><td>" + (d.plant ? dw(d.plant) : c.how === "sets" ? "planted in place" : "sown in place") + "</td><td>" + dw(d.harvest) + "</td><td>" + dw(d.clear) + "</td></tr>"; }).join("") +
    "</tbody></table>" + (ps.length > room ? '<p class="pr-more">and ' + (ps.length - room) + " more sowings: see the Calendar in the app</p>" : "");
}
function prMonth(d0, n){
  const m = d0.getMonth() + 1, [a, z] = prRange(d0), mid = prMid(d0), wk = monday(mid), js = prJobs(a, z);
  const line = e => prLine(e.when.join(", "), e.text, e.where.join(", "), e.fam);
  const sow = js.filter(e => e.kind === "sow" || e.kind === "plant").map(line);
  const picking = js.filter(e => e.kind === "harvest"), pickIds = picking.map(e => e.crop);
  const ongoing = harvestDue(wk).filter(r => !pickIds.includes(r.id.slice(2))).map(r => prLine("all month", r.text.replace(/ every few days| as you need it/, ""), "", CROP[r.id.slice(2)] ? CROP[r.id.slice(2)].fam : ""));
  const pick = picking.map(line).concat(ongoing, js.filter(e => e.kind === "clear").map(line));
  const around = ROUTINE.filter(r => PR_AROUND.includes(r.id) && (!r.months || r.months.includes(m)) && (() => { try{ return !r.when || r.when(wk); }catch(e){ return false; } })()).sort((x, y) => PR_AROUND.indexOf(x.id) - PR_AROUND.indexOf(y.id))
    .map(r => prLine(r.every === 1 ? "weekly" : r.every === 2 ? "fortnight" : "monthly", r.text, "", ""));
  const prep = prepJobs().filter(j => { const due = j.need ? addDays(j.need, -30) : a; return n === 3 ? due < z : due >= a && due < z; }).map(j => prLine(j.need ? "by " + fmt(j.need) : "soon", j.text, "", ""));
  const grow = prGrowing(mid);
  return '<section class="pr-page pr-month"><header class="pr-mh"><div><span class="pr-brand">' + d0.getFullYear() + "</span><h1>" + MONTH[d0.getMonth()] + '</h1></div><p>' + PR_SEASON[d0.getMonth()] + "</p></header>" +
    '<div class="pr-top"><figure class="pr-fig">' + prPicture(mid) + '<figcaption>Mid-' + MONTH[d0.getMonth()] + ": " + (grow.length ? grow.slice(0, 10).map(id => '<span><i class="pr-dot fam-' + CROP[id].fam + '"></i>' + esc(CROP[id].name.replace(/ \(.*\)/, "")) + "</span>").join("") + (grow.length > 10 ? "<span>+" + (grow.length - 10) + " more</span>" : "") : "<span>beds resting or being got ready</span>") + "</figcaption></figure>" +
      '<div class="pr-box-sec"><h2>Sow and plant</h2>' + prList(sow, 13, "Nothing to sow or plant this month.") + "</div></div>" +
    '<div class="pr-mid"><div class="pr-box-sec"><h2>Pick and clear</h2>' + prList(pick, 9, "Nothing ready to pick yet.") + '</div><div class="pr-box-sec"><h2>Around the plot</h2>' + prList(prep.concat(around), 8, "A quiet month: a good time to plan.") + "</div></div>" +
    '<div class="pr-bot"><div class="pr-box-sec pr-write"><h2>Your own jobs</h2>' + prTicks(5) + "<h2>Notes</h2>" + prLines(5) + "</div>" + prCal(d0) + "</div>" + prFoot(n, MONTH[d0.getMonth()] + " " + d0.getFullYear()) + "</section>";
}
function prNotes(n){
  return '<section class="pr-page pr-notes"><h1>Notes for next year</h1><p class="pr-sub">What did well, what didn’t, and what to grow more or less of.</p>' +
    '<div class="pr-two"><div class="pr-box-sec"><h2>Grow more of</h2>' + prLines(6) + '</div><div class="pr-box-sec"><h2>Grow less of, or try instead</h2>' + prLines(6) + "</div></div>" +
    '<div class="pr-box-sec"><h2>What I picked</h2><table class="pr-log"><thead><tr><th>Date</th><th>Crop</th><th>How much</th><th>Notes</th></tr></thead><tbody>' + "<tr><td></td><td></td><td></td><td></td></tr>".repeat(14) + "</tbody></table></div>" +
    '<div class="pr-box-sec"><h2>Other notes</h2>' + prLines(7) + "</div>" + prFoot(n, "Notes") + "</section>";
}
function viewPrint(){
  const months = prMonths(), chip = (act, v, cur, label) => '<button class="chip" data-act="' + act + '" data-v="' + v + '" aria-pressed="' + (cur === v) + '">' + label + "</button>";
  const now = new Date(), nowLabel = "From " + MONTH[now.getMonth()];
  return '<div class="no-print"><button class="back-link" data-act="back" data-parent="plan">← Back</button><div class="hero"><div><p class="eyebrow">Print</p><h1>Your plan on paper</h1></div></div>' +
    '<div class="card pr-opts"><p style="margin-bottom:12px">Your plan on paper: the whole thing (an overview, the year at a glance, a page for each month with tick boxes and room to write, and a notes page), or just one page. Print it, or save it as a PDF to print later or send to someone.</p>' +
    '<div class="pr-opt"><span class="label">What</span><span class="chips">' + chip("pr-what", "plan", PR.what, "The whole plan <small>15 pages</small>") + chip("pr-what", "month", PR.what, "This month <small>1 page</small>") + chip("pr-what", "year", PR.what, "Year at a glance <small>1 page</small>") + "</span></div>" +
    (PR.what === "plan" ? '<div class="pr-opt"><span class="label">Months</span><span class="chips">' + chip("pr-start", "jan", PR.start, "January to December " + P.year) + (now.getFullYear() !== P.year || now.getMonth() ? chip("pr-start", "now", PR.start, nowLabel + " for a year") : "") + "</span></div>" : "") +
    '<div class="pr-opt"><span class="label">Paper</span><span class="chips">' + chip("pr-paper", "a4", PR.paper, "A4") + chip("pr-paper", "letter", PR.paper, "US Letter") + "</span></div>" +
    '<button class="btn primary big" data-act="print">Print or save as PDF</button>' +
    '<p class="small muted" style="margin-top:10px">To get a PDF, choose <b>Save as PDF</b> as the printer. On an iPhone, tap <b>Print</b> in the share menu, then share the preview to save it. The pages fit inside ordinary printer margins, so the usual settings work: if your browser offers them, turn off headers and footers and leave the scale at 100%.</p></div>' +
    (P.plants.length ? "" : '<p class="note warn">Add some crops first, so there’s something to print.</p>') + podCard() + "</div>" +
    '<div class="pr-pages pr-' + PR.paper + '">' + (PR.what === "month" ? prMonth(new Date(parse(today).getFullYear(), parse(today).getMonth(), 1), 1) : PR.what === "year" ? prYear(months, 1) : prCover(months) + prYear(months) + months.map((d, i) => prMonth(d, i + 3)).join("") + prNotes(15)) + "</div>";
}
function prFit(){
  const el = $(".pr-pages"); if(!el) return;
  el.style.zoom = ""; const pw = PR.paper === "letter" ? 816 : 794, w = $("#main").clientWidth;
  el.style.zoom = Math.min(1, (w - 4) / pw);
  let st = $("#pr-page"); if(!st){ st = document.createElement("style"); st.id = "pr-page"; document.head.appendChild(st); }
  st.textContent = "@page{size:" + (PR.paper === "letter" ? "letter" : "A4") + " portrait;margin:12.7mm}";
}
addEventListener("resize", () => { if(view === "print") prFit(); });
/* My plan: the plot month by month (the same picture as the printed plan), stepping through the season */
let planMonth = null;
function monthCard(){
  if(!P.beds.length) return "";
  const ms = seasonMonths(), cur = planMonth || today.slice(0, 7) + "-15"; let i = ms.findIndex(x => x.d === cur); if(i < 0) i = cur < ms[0].d ? 0 : cur > ms[ms.length - 1].d ? ms.length - 1 : 3;
  const d = ms[i].d, grow = prGrowing(d);
  return '<div class="card month-card"><div class="card-h"><h3>Your plot month by month</h3></div>' +
    '<div class="mc-nav"><button class="btn small" data-act="pm-step" data-d="-1"' + (i ? "" : " disabled") + ' aria-label="Previous month">‹</button><b>' + MONTH[ms[i].m] + " " + ms[i].y + '</b><button class="btn small" data-act="pm-step" data-d="1"' + (i < ms.length - 1 ? "" : " disabled") + ' aria-label="Next month">›</button></div>' +
    '<div class="mc-pic">' + prPicture(d) + "</div>" +
    '<p class="small mc-grow">' + (grow.length ? grow.map(id => '<span><i class="dot fam-' + CROP[id].fam + '"></i>' + esc(CROP[id].name) + "</span>").join("") : '<span class="muted">Nothing in the ground this month.</span>') + "</p>" +
    '<button class="btn small" data-act="pm-open" data-d="' + d + '">Open ' + MONTH[ms[i].m] + " in My plot</button></div>";
}
/* each time the planner opens (once set up): the growing bed, quicker, then it fades to the page you start on.
   Tap or any key skips it. Not for links (#guide, #sync…), reduced motion, or test browsers unless window.__splash. */
function splash(){
  if(!P.setupDone || location.hash || calm() || dev("splash") === "off" || (navigator.webdriver && !window.__splash)) return;
  const el = document.createElement("div"); el.id = "splash"; el.setAttribute("aria-hidden", "true");
  el.innerHTML = PLOT_ART + '<p class="splash-skip">Tap to skip</p>';
  document.body.appendChild(el); document.body.classList.add("splashing");
  let gone = false; const end = () => { if(gone) return; gone = true; el.classList.add("out"); document.body.classList.remove("splashing"); document.removeEventListener("keydown", end); setTimeout(() => el.remove(), 550); };
  el.addEventListener("click", end); document.addEventListener("keydown", end);
  setTimeout(end, 3300);
}
/* "You’re away: weeks of 5 Jul, 12 Jul" and "More time: …" on a month's card */
function awayIn(y, name){ const i = MONTH.indexOf(name), line = (list, t) => { const ws = i < 0 ? [] : (list || []).filter(w => w.slice(0, 7) === y + "-" + pad(i + 1)); return ws.length ? '<p class="small muted away-in">' + t + ": week" + (ws.length > 1 ? "s" : "") + " of " + ws.map(fmt).join(", ") + "</p>" : ""; }; return line(P.away, "You’re away") + line(P.freeWeeks, "More time"); }
function viewCalendar(){
  const y = P.year, ps = P.plants.slice().sort((a, b) => datesOf(a).sow < datesOf(b).sow ? -1 : 1);
  const hIdx = s => { const d = parse(s); if(d.getFullYear() < y) return -1; if(d.getFullYear() > y) return 24; return d.getMonth() * 2 + (d.getDate() > 15 ? 1 : 0); };
  const rows = ps.map(p => { const c = CROP[p.crop], d = datesOf(p); const s = hIdx(d.sow), pl = d.plant ? hIdx(d.plant) : null, h = hIdx(d.harvest), e = hIdx(d.clear), i0 = pl == null ? s : pl;
    const cells = Array.from({length:24}, (_, i) => { let cls = "", t = ""; if(i >= i0 && i < h) cls = "g"; if(i >= h && i <= Math.min(23, e)) cls = c.perennial && !c.pick.includes(Math.floor(i / 2) + 1) ? "g" : "h"; if(i === s){ cls += " s"; t = "S"; } if(pl != null && i === pl){ cls += " p"; t = "P"; } return '<td class="' + cls.trim() + '">' + t + "</td>"; }).join("");
    return '<tr data-act="edit" data-id="' + p.id + '"><th><span class="dot fam-' + c.fam + '"></span>' + esc(c.name) + (p.variety ? ' <small>' + esc(p.variety) + "</small>" : "") + '<small class="where">' + esc(bedById(p.bed) ? whereText(p) : "no space yet") + "</small></th>" + cells + "</tr>"; }).join("");
  const sowW = c => c.how === "sets" ? (isTransplanted(c) ? "Start " + c.name + " in modules" : "Plant " + c.name) : "Sow " + c.name;
  const byMonth = [{m:"Autumn " + (y - 1), i:-1}].concat(MONTH.map((m, i) => ({m, i}))).map(({m, i}) => { const items = []; ps.forEach(p => { const c = CROP[p.crop], d = datesOf(p); const inM = s => s && (i < 0 ? parse(s).getFullYear() === y - 1 : parse(s).getFullYear() === y && parse(s).getMonth() === i); if(inM(d.sow)) items.push(["sow", sowW(c), d.sow]); if(inM(d.plant)) items.push(["plant", "Plant out " + c.name, d.plant]); if(inM(d.harvest)) items.push(["harvest", "Start picking " + c.name, d.harvest]); }); items.sort((a, b) => a[2] < b[2] ? -1 : 1); const seen = new Set(); return {m, items:items.filter(it => { const k = it[1] + it[2]; return !seen.has(k) && seen.add(k); })}; });
  return '<button class="back-link no-print" data-act="back" data-parent="todo">← Back</button><div class="hero"><div><p class="eyebrow">' + y + ' at a glance</p><h1>Sowing calendar</h1></div><button class="btn primary no-print" data-act="print-go" data-what="year">Print</button></div>' +
    (ps.length ? '<div class="card cal-card"><div class="cal-wrap"><table class="year"><thead><tr><th></th>' + MON.map(m => '<th colspan="2">' + m + "</th>").join("") + "</tr></thead><tbody>" + rows + '</tbody></table></div><div class="legend"><span><i class="lg s"></i>S sow</span><span><i class="lg p"></i>P plant out</span><span><i class="lg g"></i>growing</span><span><i class="lg h"></i>picking</span><span class="no-print">Tap a row to change it.</span></div></div>' +
      '<div class="months-list">' + byMonth.filter(x => x.items.length).map(x => '<div class="card mcard"><h3>' + x.m + "</h3>" + awayIn(y, x.m) + "<ul>" + x.items.map(it => '<li><span class="kind ' + it[0] + '">' + {sow:"Sow", plant:"Plant", harvest:"Pick"}[it[0]] + "</span>" + esc(it[1]) + ' <span class="muted small">' + fmt(it[2]) + "</span></li>").join("") + "</ul></div>").join("") + "</div>"
      : '<div class="card empty"><p>Add some crops to see your calendar.</p><button class="btn primary big" data-act="add">Add a crop</button></div>');
}
function viewPlan(){
  const reg = REGIONS.find(r => r[0] === P.region), g = P.goals || {}, ws = P.wants || [];
  const built = P.beds.filter(b => !b.future), planned = P.beds.filter(b => b.future), ready = built.filter(b => prepOf(b) >= 5).length;
  const packets = ws.reduce((a, w) => a + (w.packets || []).length, 0) || ws.filter(w => w.seeds).length;
  const row = (k, v, btns) => '<div class="pl-row"><div class="pl-v"><span class="pl-k">' + k + "</span><span>" + v + '</span></div><div class="pl-b">' + btns + "</div></div>";
  const btn = (act, label, extra) => '<button class="btn small" data-act="' + act + '"' + (extra || "") + ">" + label + "</button>";
  const set = (k, title, desc, value, inner) => '<details class="set card"' + keep("set-" + k) + '><summary><span class="set-t"><b>' + title + "</b>" + (desc ? '<span class="small muted">' + desc + "</span>" : "") + "</span>" + (value ? '<span class="set-v small">' + value + "</span>" : "") + "</summary>" + inner + "</details>";
  return '<div class="hero"><div><p class="eyebrow">My plan</p><h1>' + esc(P.name || "My plot") + " " + P.year + '</h1></div><div class="row"><button class="btn small primary" data-act="nav" data-view="print">Print my plan</button><button class="btn small" data-act="nav" data-view="help">Guide</button></div></div>' +
    '<div class="card plan-sum">' +
      row("What you want", esc(goalsText()), btn("goals-edit", "Change")) +
      row("Cooking for", '<span class="chips">' + [1, 2, 3, 4, 5, 6].map(n => '<button class="chip" data-act="people" data-n="' + n + '" aria-pressed="' + ((P.people || 2) === n) + '">' + n + (n === 6 ? "+" : "") + "</button>").join("") + "</span>", "") +
      row("Where", esc(whereText2()) + " · last frost about " + fmt(P.lf), btn("region", "Change")) +
      row("Your plot", plural(built.length, "bed") + ", " + areaTxt(built.reduce((a, b) => a + bedArea(b), 0)) + (built.length ? " · " + (ready === built.length ? "all ready" : ready + " ready, " + (built.length - ready) + " still to get ready") : "") + (planned.length ? " · " + planned.length + " planned" : ""), btn("beds-edit", "Edit beds") + btn("nav-map", "Map")) +
      row("What you’re growing", ws.length ? plural(ws.length, "crop") : "Nothing chosen yet", btn("nav", "Crops", ' data-view="crops"')) +
      row("Seed order", packets ? plural(packets, "packet") + " added" : "Not added yet", btn("seed-order", packets ? "Add more" : "Add")) +
      row("Seed trays & pots", TRAY_KEYS.filter(t => capOf(t)).map(t => capOf(t) + " " + (t === "pot7" ? "pots" : TRAYS[t].short)).join(", ") || "None yet", btn("nav", "Trays", ' data-view="trays"')) +
      row("Weekly reminder", (P.tick || {}).remind ? "Added to your phone’s calendar" : "Not set up", btn("remind", (P.tick || {}).remind ? "Change" : "Set up")) +
      row("The whole year", "A calendar of every sowing, to print", btn("nav", "Calendar", ' data-view="cal"')) +
      row("Finding your way", "A quick tour of the four tabs and the extras", btn("tour", "Take the tour")) +
      row("On paper", "Your plan as a printed planner, or a PDF: a page for each month", btn("nav", "Print my plan", ' data-view="print"') + btn("pod", "Printed and posted")) +
    "</div>" +
    (P.hideSteps && nextSteps().some(x => !x[3]) ? '<p class="small" style="margin:-4px 0 14px"><button class="linkish" data-act="steps-show">Show the Getting started list again</button></p>' : "") +
    inboxCard() + visitsCard() +
    monthCard() +
    '<h2 class="set-h">Settings</h2>' +
    '<h3 class="set-g">How it looks</h3>' +
    set("look", "Colours and style", "How the planner looks on this device", (LOOKS.find(l => l[0] === getLook()) || LOOKS[0])[1], '<div class="looks">' + LOOKS.map(l => '<button class="look-opt" data-act="look" data-look="' + l[0] + '" aria-pressed="' + (getLook() === l[0]) + '"><span class="look-sw look-' + l[0] + '" aria-hidden="true"><i></i><i></i><i></i></span><b>' + l[1] + '</b><span class="small muted">' + l[2] + "</span></button>").join("") + "</div>") +
    set("text", "Text size", "On this device", (TEXTS.find(t => t[0] === dev("text")) || TEXTS[0])[1], '<div class="seg" role="group" aria-label="Text size">' + TEXTS.map(t => '<button data-act="text-size" data-t="' + t[0] + '" aria-pressed="' + (dev("text") === t[0]) + '">' + t[1] + "</button>").join("") + "</div>") +
    set("units", "Metres or feet", "For the sizes of beds and the plot", inFeet() ? "Feet" : "Metres", unitSeg() + '<p class="small muted" style="margin-top:8px">A foot counts as 30 cm, so a 6 × 4 ft bed is the same as a 1.8 × 1.2 m one. Gaps between plants stay in centimetres, as on seed packets.</p>') +
    set("dates", "How you pick dates", "A month and early, mid or late, or exact dates", P.exactDates ? "Exact" : "Months", "<p class=\"small\" style=\"margin-bottom:8px\">" + (P.exactDates ? "You type exact dates." : "You pick a month and early, mid or late, which is close enough for most sowing and planting.") + "</p>" + dateModeLink()) +
    set("splash", "Opening picture", "The raised bed that grows when you open the planner", dev("splash") === "off" ? "Off" : "On", '<div class="seg" role="group" aria-label="Opening picture">' + [["", "On"], ["off", "Off"]].map(t => '<button data-act="splash-set" data-s="' + t[0] + '" aria-pressed="' + (dev("splash") === t[0]) + '">' + t[1] + "</button>").join("") + "</div>") +
    set("open", "Which page opens first", "When you come back to the planner on this device", openOn()[1], '<div class="chips" role="group" aria-label="Which page opens first">' + OPENS.map(t => '<button class="chip" data-act="open-on" data-v="' + t[0] + '" aria-pressed="' + (openOn()[0] === t[0]) + '">' + t[1] + "</button>").join("") + "</div>") +
    '<h3 class="set-g">How you grow</h3>' +
    set("away", "Weeks you’re away", "So no sowing or planting lands on your holidays", awayLeft().length ? plural(awayLeft().length, "week") : "None", awaySet()) +
    set("more", "Weeks you have more time", "To do a big batch of sowing in one go", freeLeft().length ? plural(freeLeft().length, "week") : "None", moreSet()) +
    set("frost", "Your frost dates", "These set every sowing time", fmt(P.lf) + " · " + fmt(P.ff), '<div class="card"><h3>Frost dates</h3><p class="small muted" style="margin:4px 0 10px">' + (reg ? esc(reg[1]) + ". " : "") + 'Sowing times come from Huw Richards’ and Real Seeds’ calendars (west Wales, last frost about 1 May) and move earlier or later with your frost dates.</p><div class="grid2"><div class="field"><label for="s-lf">Last spring frost (average)</label><input type="date" id="s-lf" value="' + P.lf + '"></div><div class="field"><label for="s-ff">First autumn frost (average)</label><input type="date" id="s-ff" value="' + P.ff + '"></div></div><button class="btn small" data-act="region">Pick my area instead</button></div>' + "") +
    set("indoors", "Greenhouse or windowsill", "Somewhere to start seeds early, under cover", coverWords(), '<p class="small muted" style="margin-bottom:10px">Can you sow in modules somewhere sheltered in late winter? Then lettuce, peas, onions and brassicas can start weeks before the outdoor sowing time.</p>' + indoorsHTML()) +
    set("extra", "Growing a bit extra", "In case of slugs, bad weather or a poor crop", (EXTRAS.find(x => x[0] === extraOf()) || EXTRAS[1])[1], '<div class="seg" role="group" aria-label="How much extra to grow">' + EXTRAS.map(x => '<button data-act="extra" data-n="' + x[0] + '" aria-pressed="' + (x[0] === extraOf()) + '">' + x[1] + "</button>").join("") + '</div><p class="small muted" style="margin-top:8px">“A little” plans a fifth more than you’d eat, and “Plenty” two fifths more. Every crop’s amount changes to match. Sowings you’ve moved or started stay as they are.</p>') +
    '<h3 class="set-g">Reminders</h3>' +
    set("routine", "Regular reminders", "Watering, weeding, turning the compost…", allRoutine().filter(isOn).length ? allRoutine().filter(isOn).length + " on" : "None yet", '<p class="small" style="margin-bottom:10px">Jobs you do every week or month, like watering, weeding and turning the compost. Switch on the ones you want, and they appear on This week when they’re due.</p><button class="btn small" data-act="routine-edit">Choose reminders</button>') +
    set("ics", "Put every job in your phone’s calendar", "One calendar event for each sowing, planting and harvest", "", '<p class="small" style="margin-bottom:10px">Add every sowing, planting and picking job to your phone’s calendar as separate events.</p><button class="btn small" data-act="ics">Add jobs to my calendar</button>') +
    '<h3 class="set-g">Your plan</h3>' +
    set("name", "Plan name and growing year", "", esc(P.name || "My plot") + ", " + P.year, '<div class="card"><h3>Plan</h3><div class="grid2" style="margin-top:10px"><div class="field"><label for="s-name">Name</label><input type="text" id="s-name" value="' + esc(P.name) + '"></div><div class="field"><label for="s-year">Growing year</label><input type="number" id="s-year" value="' + P.year + '"></div></div></div>' + "") +
    set("sync", "Use it on your phone and computer", "Keep the same plan on all your devices", syncOn() ? "On" : "Off", syncCard()) +
    set("files", "Back up your plan", "Save a copy as a file, or open one", "", '<div class="card"><h3>Keep your plan safe</h3><p class="small" style="margin:6px 0 12px">Your plan saves itself in this browser. To use it on another device, or to keep a copy, save a plan file and open it there.' + (window.showSaveFilePicker ? " On this computer you can also link a file so every change is saved into it." : "") + '</p><div class="row"><button class="btn" data-act="file-save">Save plan file</button><button class="btn" data-act="file-open">Open plan file</button>' + (window.showSaveFilePicker ? '<button class="btn" data-act="file-link">' + (LINK.handle ? "Linked: " + esc(LINK.name) : "Link a plan file") + "</button>" : "") + '</div></div>' + "") +
    set("again", "Start again, or see the example", "", "", '<div class="row"><button class="btn" data-act="example">Load Huw’s one-bed example</button><button class="btn danger" data-act="reset">Clear everything</button></div>') +
    '<h3 class="set-g">About the planner</h3>' +
    (FB_URL && !ownerKey && WD("privacy") ? set("count", "Counting visits", "A simple daily tally, with nothing about you", getSeen() === "off" || noTrack() ? "Off" : "On", '<p class="small" style="margin-bottom:10px">Once a day, this device adds one to the number of visits. Nothing about you or your plan is sent. <button class="linkish" data-act="privacy">Read more</button></p>' + countCtl()) : "") +
    (FB_URL ? set("fb", "Send feedback or an idea", "To the person who runs this planner", "", '<p class="small" style="margin-bottom:10px">Found a problem, or wish the planner did something? Send a message to the person who runs it.</p><div class="row"><button class="btn small" data-act="feedback" data-k="bug">Report a problem</button><button class="btn small" data-act="feedback" data-k="idea">Suggest a feature</button></div>') : "") +
    (KOFI ? set("kofi", "Help keep it free", "Chip in towards the hosting on Ko-fi", "", '<p class="small" style="margin-bottom:10px">The planner is free, with no adverts and nothing to sign up to. If it’s useful to you, a small donation helps pay for the web address and hosting. Ko-fi opens in a new tab.</p>' + kofiA("btn small", "Open Ko-fi")) : "") +
    set("sources", "Where the advice comes from", "", "", '<div class="card"><h3>Where the advice comes from</h3><p class="small" style="margin-top:6px">Sowing and harvest months: Huw Richards’ <i>Master Vegetable Sowing List</i> and the one-bed example from <i>Productive Planting Plan 2.0</i>, and the <a href="https://realseeds.co.uk/Printablesowing.html" target="_blank" rel="noopener">Real Seeds sowing calendar</a>. Succession sowing: <a href="https://www.charlesdowding.co.uk/lessons/succession-and-rotation" target="_blank" rel="noopener">Charles Dowding</a> and the <a href="https://www.rhs.org.uk/advice/profile?PID=730" target="_blank" rel="noopener">RHS</a>. Easy crops: <a href="https://www.which.co.uk/reviews/grow-your-own/article/growing-vegetables/the-five-easiest-vegetables-to-grow" target="_blank" rel="noopener">Which? Gardening</a>. Varieties: the <a href="https://realseeds.co.uk/" target="_blank" rel="noopener">Real Seeds catalogue</a>' + (window.REALSEEDS ? ", last checked " + esc(fmtLong(window.REALSEEDS.updated)) : "") + '. Amounts follow a “how much food do we eat” sheet: portion × meals a week × weeks, plus a little extra (20% unless you change it), divided by a typical yield.</p><p class="small" style="margin-top:8px">Want more (nursery trays, versions)? Try the <a href="full/">advanced planner</a>. It keeps its own, separate plan.</p></div>');
}
/* fold-out sections (details) remember being open across redraws */
const KEEP = new Set();
const keep = k => ' data-keep="' + k + '"' + (KEEP.has(k) ? " open" : "");
document.addEventListener("toggle", e => { const d = e.target; if(d && d.dataset && d.dataset.keep){ if(d.open) KEEP.add(d.dataset.keep); else KEEP.delete(d.dataset.keep); } }, true);
/* ---------- back: tabs, pop-ups and set-up steps are steps in the browser's history,
   so the phone's back gesture closes a pop-up or goes to the previous page instead of leaving ---------- */
let NAVN = 0;
const navState = extra => Object.assign({v:view, ob:view === "start" && W && W.ob ? W.ob.step : null, n:NAVN}, extra || {});
function pushNav(extra){ NAVN++; try{ history.pushState(navState(extra), ""); }catch(e){} }
function go(v){ if(v === "more") v = "plan"; if(v === view && !$("#sheet")){ scrollTo(0, 0); return; } const order = ["start", "todo", "garden", "scale", "walk", "bed", "crops", "plan", "cal", "trays", "print", "help"]; document.documentElement.dataset.dir = order.indexOf(v) < order.indexOf(view) ? "back" : "fwd"; closeSheet(); view = v; pushNav(); if(TOUR == null) turnPage(() => { render(); scrollTo(0, 0); }); else render(); }
/* the visible "← Back" on sub-pages: through history if we came from inside the app, otherwise to a sensible parent */
function goBack(parent){ if(history.state && history.state.n > 0) history.back(); else if(parent === "start" || !P.setupDone) startOnboarding(); else go(parent || "todo"); }
window.addEventListener("popstate", e => {
  const st = e.state || {v:"todo", n:0}; let changed = false;
  if(TOUR != null){ TOUR = null; changed = true; }
  if($("#sheet")){ closeSheet(true); changed = true; }
  let v = st.v === "more" ? "plan" : st.v || "todo";
  if(v === "start" && P.setupDone) v = "todo";
  if(v === "start" && W && W.ob){ if(view !== "start" || W.ob.step !== st.ob){ view = "start"; W.ob.step = st.ob || "hello"; W.ob.dir = "back"; changed = true; } }
  else if(v !== view){ document.documentElement.dataset.dir = "back"; view = v; changed = true; }
  if(changed){ render(); scrollTo(0, 0); if(view === "start" && W && W.ob && W.ob.step !== "hello") obFocus(); } else history.back();
});

/* ---------- sheets ---------- */
function sheet(title, body, foot, wide){ const old = $("#sheet");
  /* already open (a stage picked, a box ticked, the next step): change what's in it, so it doesn't slide up again */
  if(old && !old.classList.contains("closing")){ const sh = old.querySelector(".sheet"); sh.classList.toggle("wide", !!wide); if($("#sheet-t").textContent !== title) sh.scrollTop = 0; $("#sheet-t").textContent = title; $("#sheet-body").innerHTML = body; let f = sh.querySelector(":scope > .foot"); if(foot){ if(!f){ f = document.createElement("div"); f.className = "foot"; sh.appendChild(f); } f.innerHTML = foot; } else if(f) f.remove(); return; }
  if(old) old.remove(); else pushNav({sheet:1}); const w = document.createElement("div"); w.className = "sheet-wrap"; w.id = "sheet"; w.innerHTML = '<div class="scrim" data-act="close"></div><div class="sheet' + (wide ? " wide" : "") + '" role="dialog" aria-modal="true" aria-labelledby="sheet-t"><div class="sheet-h"><h2 id="sheet-t">' + esc(title) + '</h2><button class="btn small ghost" data-act="close">Close</button></div><div id="sheet-body">' + body + "</div>" + (foot ? '<div class="foot">' + foot + "</div>" : "") + "</div>"; document.body.appendChild(w); document.body.style.overflow = "hidden"; const h = $("#sheet-t"); h.tabIndex = -1; h.focus(); }
function closeSheet(fromBack){ const s = $("#sheet"); if(s && !fromBack && history.state && history.state.sheet){ try{ history.replaceState(Object.assign({}, history.state, {sheet:0}), ""); }catch(e){} } if(s){ if(calm()) s.remove(); else { s.id = ""; s.classList.add("closing"); setTimeout(() => s.remove(), 180); } } document.body.style.overflow = ""; ED = null; }
/* motion: tabs slide in the direction you move; off when the device asks for less motion */
const calm = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
function turnPage(fn){
  if(calm()) return fn();
  if(document.startViewTransition) return document.startViewTransition(fn);
  fn(); const m = $("#main"); m.classList.remove("enter"); void m.offsetWidth; m.classList.add("enter");
}
/* look: three styles to choose from in Settings, kept on this device only */
const LOOKS = [["bench", "Potting bench", "Calm green-grey with white cards"], ["seed", "Seed packet", "Bold print colours and strong outlines"], ["soil", "Soil and chalk", "Dark and earthy, with hand-written headings"]];
/* settings kept on this device rather than in the plan: text size and the opening picture */
const dev = k => { try{ return localStorage.getItem("allotment-simple:" + k) || ""; }catch(e){ return ""; } }, setDev = (k, v) => { try{ if(v) localStorage.setItem("allotment-simple:" + k, v); else localStorage.removeItem("allotment-simple:" + k); }catch(e){} };
/* the page the planner opens on, for this device */
const OPENS = [["", "This week"], ["garden", "My plot"], ["crops", "Crops"], ["plan", "My plan"]], openOn = () => OPENS.find(t => t[0] === dev("open")) || OPENS[0];
const TEXTS = [["", "Normal"], ["large", "Larger"], ["largest", "Largest"]];
function setText(t){ if(t) document.documentElement.dataset.text = t; else delete document.documentElement.dataset.text; setDev("text", t); }
const getLook = () => document.documentElement.dataset.look || "bench";
function setLook(l){ if(l === "bench") delete document.documentElement.dataset.look; else document.documentElement.dataset.look = l; try{ localStorage.setItem("allotment-simple:look", l); }catch(e){} const m = $('meta[name="theme-color"]'); if(m) m.content = getComputedStyle(document.documentElement).getPropertyValue("--head").trim() || "#2B6643"; }
let ED = null;
const varietiesOf = id => RS.filter(v => v.crop === id);
function varietySelect(id, cropId, value){
  const vs = varietiesOf(cropId); const known = vs.some(v => v.name === value);
  return '<select id="' + id + '" data-variety="' + cropId + '"><option value="">Not sure yet</option>' + (vs.length ? '<optgroup label="From Real Seeds">' + vs.map(v => '<option value="' + esc(v.name) + '"' + (v.name === value ? " selected" : "") + ">" + esc(v.name + (v.tag ? " · " + v.tag.toLowerCase() : "") + (v.organic ? " · organic" : "")) + "</option>").join("") + "</optgroup>" : "") + (value && !known ? '<option value="' + esc(value) + '" selected>' + esc(value) + "</option>" : "") + '<option value="__other">Another variety…</option></select>';
}
function levelTiles(act, selected){
  return GROUPS().map(L => { const cs = CROPS.filter(c => c.level === L[0]).sort((a, b) => a.name.localeCompare(b.name)); return '<div class="level"><h3>' + esc(L[1]) + '</h3><p class="small muted" style="margin:2px 0 8px">' + esc(L[2]) + '</p><div class="tiles">' + cs.map(c => '<button class="tile" data-act="' + act + '" data-crop="' + c.id + '" data-q="' + esc((c.name + " " + FAMILIES[c.fam]).toLowerCase()) + '" aria-pressed="' + !!(selected && selected[c.id]) + '"><span class="dot fam-' + c.fam + '"></span>' + esc(c.name) + "</button>").join("") + "</div></div>"; }).join("");
}

/* pick a crop (from the + button or a free space) */
function pickCrop(opts){
  opts = opts || {};
  ED = {type:"pick", opts};
  const fit = opts.gap ? gapIdeas(opts.gap, 8).map(x => ({c:x.c, month:x.t.month || monthOf(x.d.sow), yr:x.t.yr != null ? x.t.yr : parse(x.d.sow).getFullYear() - P.year, clear:x.d.clear, follows:x.before && CROP[x.before.crop].follows.includes(x.c.id), plant:x.t.dates.plant || "", sow:x.d.sow})) : null;
  if(fit && !fit.length) fillers(opts.gap).forEach(f => fit.push(f));
  sheet(opts.gap ? "What could go here?" : "Add a crop",
    (opts.gap ? '<p class="note" style="margin-bottom:14px">' + esc(opts.gapText) + "</p>" + (fit.length ? '<p class="label" style="margin-bottom:8px">These fit the gap</p><div class="tiles" style="margin-bottom:18px">' + fit.map(f => '<button class="tile" data-act="pick" data-crop="' + f.c.id + '" data-month="' + f.month + '" data-yr="' + f.yr + '"' + (f.plant ? ' data-plant="' + f.plant + '"' : "") + '><span class="dot fam-' + f.c.fam + '"></span><span>' + esc(f.c.name) + '<small class="muted" style="display:block;font-weight:400">' + (f.follows ? "follows well · " : "") + (f.plant ? "modules " + fmt(f.sow) + ", plant " + fmt(f.plant) : "sow " + (f.sow ? fmt(f.sow) : MON[f.month - 1])) + ", clear " + fmt(f.clear) + "</small></span></button>").join("") + "</div>" : '<p class="muted" style="margin-bottom:14px">Nothing in the guide fits this gap neatly. A green manure or a mulch keeps the soil covered.</p>') + (() => { const g = opts.gap, list = CROPS.filter(c => c.gm).map(c => { const t = Object.assign({}, g, {}); const one = gmIdeaFor(g, c); return one; }).filter(Boolean); return list.length ? '<p class="label" style="margin-bottom:8px">Or cover the soil with a green manure</p><div class="tiles" style="margin-bottom:18px">' + list.map(x => '<button class="tile" data-act="pick" data-crop="' + x.c.id + '" data-month="' + x.t.month + '" data-yr="' + x.t.yr + '"' + (x.t.dates.harvest ? ' data-sow="' + x.t.dates.sow + '" data-cut="' + x.t.dates.harvest + '"' : "") + '><span class="dot fam-' + x.c.fam + '"></span><span>' + esc(x.c.name.replace(/ \(green manure\)/, "")) + '<small class="muted" style="display:block;font-weight:400">sow ' + fmt(x.d.sow) + ", cut " + fmt(x.d.harvest) + (x.c.fam === "legumes" ? " · adds nitrogen" : "") + "</small></span></button>").join("") + "</div>" : ""; })() + '<p class="label" style="margin-bottom:8px">Or choose any crop</p>' : "") +
    '<div class="field"><label for="q">Search</label><input type="search" id="q" placeholder="e.g. beans, kale, squash" autocomplete="off"></div>' + levelTiles("pick"), null, true);
}
function fillers(g){
  const before = P.plants.filter(p => p.bed === g.bed && parts(p).includes(g.part) && span(p)[1] <= g.from).sort((a, b) => span(b)[1] < span(a)[1] ? -1 : 1)[0];
  const likes = before ? CROP[before.crop].follows : [];
  const out = [];
  for(const c of CROPS.filter(x => !x.gm)) for(const yr of [-1, 0, 1]) for(const m of c.huw.sow){ if(yr === -1 && m < 9) continue; const t = {crop:c.id, month:m, yr, half:"a", bed:g.bed, part:g.part, span:1}; const d = datesOf(t); if(d.in >= g.from && d.clear <= g.to && daysBetween(g.from, d.in) <= 42){ const f = likes.includes(c.id); out.push({c, month:m, yr, clear:d.clear, follows:f, idle:daysBetween(g.from, d.in) + daysBetween(d.clear, g.to) / 20 - (f ? 30 : 0) - (c.level === "easy" ? 5 : 0)}); break; } }
  const seen = new Set(); return out.sort((a, b) => a.idle - b.idle).filter(f => !seen.has(f.c.id) && seen.add(f.c.id)).slice(0, 8);
}
/* the crop page: guide, variety, how much, when, where */
function cropSheet(p, isNew){
  const c = CROP[p.crop]; ED = {type:"crop", p:JSON.parse(JSON.stringify(p)), isNew};
  const vs = varietiesOf(c.id);
  const months = c.huw.sow.slice().sort((a, b) => ((a - 9 + 12) % 12) - ((b - 9 + 12) % 12));
  sheet(c.name,
    calHTML(c) + '<p class="small" style="margin:12px 0 4px">' + esc(c.tip) + "</p>" + (c.timing ? '<p class="small muted" style="margin-bottom:12px">' + esc(c.timing) + "</p>" : '<div style="height:10px"></div>') +
    '<div class="field"><label for="c-var">Variety</label>' + varietySelect("c-var", c.id, p.variety || "") + '<input type="text" id="c-var-other" placeholder="Type the variety" hidden>' + (vs.length ? '<span class="small muted">' + vs.length + ' from <a href="' + esc(RSBASE + vs[0].page) + '" target="_blank" rel="noopener">Real Seeds</a></span>' : "") + "</div>" +
    '<p class="small muted" style="margin-bottom:12px">One portion: ' + esc(c.portion || "") + " · " + esc(STYLE_TEXT[c.style]) + (c.sun === "full" ? " · needs full sun" : "") + '. How much to grow is set on the Crops tab.</p>' +
    '<p class="label">When will you sow' + (isNew && c.succ ? " the first batch" : "") + '?</p><div class="chips" style="margin:8px 0 6px" id="mchips">' + months.map(m => '<button class="chip" data-act="m" data-m="' + m + '" aria-pressed="' + (p.month === m) + '">' + MON[m - 1] + (c.huw.cov.includes(m) ? " <small>under cover</small>" : "") + "</button>").join("") + "</div>" +
    '<div class="chips" style="margin-bottom:14px"><button class="chip" data-act="half" data-h="a" aria-pressed="' + (p.half !== "b") + '">Early in the month</button><button class="chip" data-act="half" data-h="b" aria-pressed="' + (p.half === "b") + '">Later in the month</button></div>' +
    (isTransplanted(c) ? '<div class="field"><label for="c-tray">Started in</label><div class="row" style="gap:8px;flex-wrap:nowrap"><select id="c-tray" style="flex:1">' + TRAY_KEYS.map(t => '<option value="' + t + '"' + ((startOf(p) || {}).type === t ? " selected" : "") + ">" + esc(TRAYS[t].name.replace(" trays", "")) + "</option>").join("") + '</select><input type="number" id="c-cells" min="1" style="max-width:90px" aria-label="How many cells or pots" value="' + ((p.start && p.start.cells) || "") + '" placeholder="' + (startOf(p) || {}).cells + '"></div><span class="small muted" id="c-tray-note"></span></div>' : "") +
    '<div id="preview"></div>' +
    '<div class="grid2"><div class="field"><label for="c-where">Which bed</label><select id="c-where">' + whereOptions(p) + '</select></div><div class="field"><label for="c-rows">Rows <span class="muted small">' + rowCm(c) + ' cm apart</span></label><input type="number" id="c-rows" min="1" max="40" value="' + rowsWanted(p) + '"><span class="chips frac-chips">' + [[1, "Whole bed"], [0.5, "½"], [0.25, "¼"]].map(x => '<button type="button" class="chip" data-act="rows-frac" data-f="' + x[0] + '">' + x[1] + "</button>").join("") + '</span><span class="small muted" id="c-rows-note"></span></div></div>' +
    (isNew ? "" : '<details style="margin:10px 0"><summary class="label" style="cursor:pointer">Change a date or mark progress</summary><div class="grid2" style="margin-top:10px">' + stagesOf(c).map(k => '<div class="field"><label for="' + dLabel("d-" + k) + '">' + {sow:"Sow", plant:"Plant out", harvest:"Start picking", clear:"Clear"}[k] + (p.done && p.done[k] ? " (done)" : "") + "</label>" + dateField("d-" + k, (p.done || {})[k] || (p.dates || {})[k] || "", ' data-date="' + k + '"') + "</div>").join("") + '</div><p class="small muted">Leave a date blank to let the planner work it out. A date you set here stays put, and the later ones follow from it. ' + dateModeLink() + "</p></details>"),
    (isNew ? "" : '<button class="btn danger" data-act="del">Remove</button>' + (c.succ ? '<button class="btn" data-act="again" data-id="' + p.id + '">Sow again</button>' : "")) + '<span style="flex:1"></span><button class="btn primary" data-act="save-crop">' + (isNew ? "Add to my plan" : "Save") + "</button>", true);
  preview();
}
function whereNote(p, b, rows){ const c = CROP[p.crop], out = [], sp = findSpace(p, 0, rows, b); if(!sp.bed) out.push("full then"); else if(sp.span < Math.min(b.parts, slicesForRows(c, rows))) out.push("room for " + rowWord(rowsIn(c, sp.span))); const sn = b.sun || "full"; if(c.sun === "full" && sn !== "full") out.push("too shady"); else if(sn === "shade" && c.sun !== "shade") out.push("shady"); if(prepOf(b) < 5) out.push("not ready yet"); return out.length ? " · " + out.join(", ") : " · fits"; }
function rowsWanted(p){ if(p.bed && bedById(p.bed)) return rowsOf(p); if(p.rows) return p.rows; const c = CROP[p.crop], w = wantOf(p.crop); return w && w.amt.pw ? rowsFor(c, {wid:1.2}, amountPlan(c, w.amt).each) : 1; }
function whereOptions(p){ const rows = rowsWanted(p); let h = '<option value="auto"' + (!p.bed ? " selected" : "") + ">Find a space for me</option>"; P.sections.forEach(sec => { h += '<optgroup label="' + esc(sec.name) + '">'; bedsIn(sec).forEach(b => { h += '<option value="' + b.id + '"' + (p.bed === b.id ? " selected" : "") + ">" + esc(b.name) + whereNote(p, b, rows) + "</option>"; }); h += "</optgroup>"; }); return h; }
function readCropForm(){
  const p = ED.p; const w = $("#c-where").value;
  const c0 = CROP[p.crop], rows = Math.max(1, Math.round(+(($("#c-rows") || {}).value) || rowsWanted(p)));
  if(w === "auto"){ p.bed = ""; p.part = 0; p.span = 1; p.auto = true; p.rows = rows; }
  else { const b = bedById(w), n = Math.min(b.parts, slicesForRows(c0, rows)), t = Object.assign({}, p, {bed:b.id, span:n}); if(p.bed !== b.id || (p.part || 0) + n > b.parts || clashes(t).length){ const sp = findSpace(p, 0, rows, b); p.part = sp.bed ? sp.part : 0; } p.bed = b.id; p.span = Math.min(n, b.parts - (p.part || 0)); p.auto = false; p.rows = rows; p.area = r1(rows * rowCm(c0) / 100 * b.wid); }
  if($("#c-tray")){ const t = $("#c-tray").value, n = +$("#c-cells").value; if(n > 0 || t !== defaultTray(CROP[p.crop])) p.start = {type:t, cells:n > 0 ? n : Math.max(1, Math.ceil(plantsOf(p) * SPARE / (t === "pot7" ? 1 : multiOf(p.crop) || 1)))}; else delete p.start; }
  const sv = $("#c-var").value; p.variety = sv === "__other" ? $("#c-var-other").value.trim() : sv;
  $$("[data-date]").forEach(el => { const k = el.dataset.date; if((p.done || {})[k]){ if(el.value) p.done[k] = el.value; else delete p.done[k]; } else { p.dates = p.dates || {}; if(el.value) p.dates[k] = el.value; else delete p.dates[k]; } });
  return p;
}
function preview(){
  const p = readCropForm(); const c = CROP[p.crop]; const t = Object.assign({}, p);
  if(p.auto) Object.assign(t, findSpace(t, 0, p.rows || 1));
  const rb = bedById(t.bed) || {wid:1.2}, rn = $("#c-rows-note"); if(rn) rn.textContent = "about " + plantsInRows(c, rb, p.rows || 1) + " plants, " + cmTxt((p.rows || 1) * rowCm(c) / 100) + " of bed";
  const d = datesOf(t), ch = checks(t);
  const st = startOf(t), tw = trayWindow(t); if(st && tw && $("#c-tray-note")){ const free = freeCells(st.type, tw[0], tw[1], t); $("#c-tray-note").textContent = st.cells + " " + (st.type === "pot7" ? "pots" : "cells") + (multiOf(t.crop) && st.type !== "pot7" ? " (" + multiOf(t.crop) + " seeds a cell)" : "") + ", " + fmt(tw[0]) + " to " + fmt(tw[1]) + ". " + (capOf(st.type) ? (free >= st.cells ? free + " free then." : "Only " + Math.max(0, free) + " free then: try the other tray or a later sowing.") : "Add your trays in the Trays tab to check space."); $("#c-cells").placeholder = st.cells; }
  $("#preview").innerHTML = '<div class="dates"><div><small>Sow</small><b>' + fmtY(d.sow) + "</b></div>" + (d.plant ? "<div><small>Plant out</small><b>" + fmtY(d.plant) + "</b></div>" : "<div><small>Plant out</small><b>sown in place</b></div>") + "<div><small>Start picking</small><b>" + fmtY(d.harvest) + "</b></div><div><small>Space free</small><b>" + fmtY(d.clear) + "</b></div></div>" +
    (p.auto ? '<p class="small muted" style="margin-bottom:10px">' + (t.bed ? "Space found: " + esc(whereText(t)) : "No free space at that time: it will wait in your list until you make room.") + "</p>" : "") +
    (d.waited ? '<p class="note frost small" style="margin-bottom:10px">' + esc(c.name) + " is tender, so planting waits until after your last frost (" + fmt(P.lf) + ").</p>" : "") +
    ch.map(x => '<p class="note ' + (x[0] === "bad" ? "warn" : "") + ' small" style="margin-bottom:8px">' + esc(x[1]) + "</p>").join("") +
    (() => { if(ED.isNew || !t.bed) return ""; const pl = plannedOf(t), late = daysBetween(pl.clear, d.clear); if(late < 7) return ""; const nx = P.plants.filter(q => q.id !== t.id && q.bed === t.bed && parts(q).some(x => parts(t).includes(x)) && !started(q) && span(q)[0] >= pl.in && span(q)[0] < d.clear)[0]; return nx ? '<p class="note warn small" style="margin-bottom:8px">This finishes about ' + plural(Math.round(late / 7), "week") + " later than planned and runs into the " + esc(lname(CROP[nx.crop])) + " (due " + fmt(span(nx)[0]) + "). Save, and the To do page offers ways to fix it.</p>" : ""; })();
}
function calHTML(c){
  const row = (label, cells) => '<span class="src">' + label + "</span>" + cells.join("");
  const huwSow = m => c.huw.sow.includes(m) ? (c.huw.cov.includes(m) ? "sc" : "s") : "", huwHar = m => c.huw.har.includes(m) ? "h" : "";
  const cellH = (a, b) => '<span class="c"><i class="' + a + '"></i><i class="' + b + '"></i></span>';
  const huw = [], huwH = [], rs = [], rsH = [];
  for(let m = 1; m <= 12; m++){ huw.push(cellH(huwSow(m), huwSow(m))); huwH.push(cellH(huwHar(m), huwHar(m))); }
  if(c.rs){ const s = halves(c.rs.sow), sm = halves(c.rs.maybe), h = halves(c.rs.har), hs = halves(c.rs.store); for(let m = 0; m < 12; m++){ const k = i => s.has(i) ? "s" : sm.has(i) ? "sm" : ""; const kh = i => h.has(i) ? "h" : hs.has(i) ? "hm" : ""; rs.push(cellH(k(m * 2), k(m * 2 + 1))); rsH.push(cellH(kh(m * 2), kh(m * 2 + 1))); } }
  return '<div class="cal" aria-label="Sowing and harvesting months"><span></span>' + MON.map(m => '<span class="m">' + m[0] + "</span>").join("") + row(c.own ? "Packet: sow" : c.gm || c.flower ? "Sow" : "Huw: sow", huw) + row(c.own ? (c.flower ? "Packet: flowers" : "Packet: pick") : c.gm ? "Cut" : c.flower ? "Flowers" : "Huw: pick", huwH) + (c.rs ? row("Real Seeds: sow", rs) + row("Real Seeds: pick", rsH) : "") + '</div><div class="legend"><span><i style="background:#2B6643"></i>sow under cover</span><span><i style="background:#4FBF6A"></i>sow</span><span><i style="background:#BCE6C6"></i>also possible</span><span><i style="background:#4FA8D8"></i>pick</span>' + (c.rs && c.rs.store ? '<span><i style="background:#BEDDF0"></i>from store</span>' : "") + "</div>";
}
/* the first sowing plus its follow-on sowings, all as suggested (not fixed) dates */
function sowingsFor(p, n){
  const c = CROP[p.crop], list = [p]; const first = datesOf(p).sow;
  let from = first, k = 0;
  for(let i = 1; i < n; i++){ let s = addWeeks(from, c.succ * ++k), m = monthOf(s); const ok = () => c.huw.sow.includes(m) || (c.rs && halfIn(c.rs.sow + "," + c.rs.maybe, m));
    /* started in the autumn before the season: the rest carry on from the spring */
    if(!ok() && from < P.year + "-01-01"){ m = nextSowMonth(c, 1); from = s = datesOf(Object.assign({}, p, {month:m, half:"a", yr:0, dates:{}, done:{}})).sow; k = 0; }
    if(!ok()) break; const q = JSON.parse(JSON.stringify(p)); q.id = uid("p"); q.month = m; q.half = parse(s).getDate() > 15 ? "b" : "a"; q.yr = parse(s).getFullYear() - P.year; q.dates = {}; q.done = {};
    /* moving the dates for your frosts can land two sowings together: put the second a fortnight on */
    if(daysBetween(datesOf(list[list.length - 1]).sow, datesOf(q).sow) < c.succ * 4){ if(q.half === "a") q.half = "b"; else { m = q.month + 1; if(m > 12 || !ok()) break; q.month = m; q.half = "a"; } }
    list.push(q); }
  return list;
}
function saveCrop(){
  const p = readCropForm(); const isNew = ED.isNew; const c = CROP[p.crop];
  change(() => {
    if(!isNew){ delete p.auto; p.pin = true; const i = P.plants.findIndex(x => x.id === p.id); P.plants[i] = p; return; }
    P.plants.push(p); if(p.auto){ const sp = findSpace(p, 0, p.rows || 1); Object.assign(p, {bed:sp.bed, part:sp.part, span:sp.span}); delete p.auto; if(sp.bed) p.area = r1(partArea(bedById(sp.bed)) * sp.span); } else { delete p.auto; p.pin = true; const b = bedById(p.bed); if(b) p.area = r1(partArea(b) * (p.span || 1)); }
    if(!wantOf(p.crop) && !c.gm){ const w = ensureWant(p.crop, p.variety); w.amt.pw = 0; }
  }, isNew ? c.name + " added" : "Saved");
  closeSheet();
}

/* ---------- beds editor (setup step and Edit beds) ---------- */
function bedsEditorHTML(){
  return '<p class="small muted unit-row">Sizes are in ' + unitWord() + ". You can change that in My plan, under Settings.</p>" + P.sections.map((sec, si) => { const bs = bedsIn(sec);
    return '<div class="card section-card" data-sec="' + sec.id + '"><div class="sec-top"><div class="field" style="margin:0;flex:1"><label for="sec-' + sec.id + '">Section name</label><input type="text" id="sec-' + sec.id + '" data-secname="' + sec.id + '" value="' + esc(sec.name) + '"></div>' + (P.sections.length > 1 ? '<button class="btn small ghost danger" data-act="sec-del" data-sec="' + sec.id + '">Remove section</button>' : "") + "</div>" +
      '<p class="label" style="margin:12px 0 6px">Make every bed in this section</p><div class="chips">' + SIZES.map(s => '<button class="chip" data-act="sec-size" data-sec="' + sec.id + '" data-l="' + s[1] + '" data-w="' + s[2] + '" aria-pressed="' + (bs.length > 0 && bs.every(b => b.len === s[1] && b.wid === s[2])) + '">' + s[0] + " <small>" + s[1] + " × " + s[2] + " m</small></button>").join("") + "</div>" +
      '<div class="chips" style="margin-top:8px"><span class="small muted" style="align-self:center">How ready are they?</span>' + READY.map(x => '<button class="chip prep-opt" style="--c:' + PREP[x[0]].col + '" data-act="sec-prep" data-sec="' + sec.id + '" data-i="' + x[0] + '" aria-pressed="' + (bs.length > 0 && bs.every(b => stageI(prepOf(b)) === x[0])) + '"><i></i>' + esc(x[1]) + "</button>").join("") + "</div>" +
      '<div class="bed-list">' + bs.map(b => '<div class="bed-row" data-bed="' + b.id + '"><input type="text" aria-label="Bed name" data-bf="name" value="' + esc(b.name) + '" class="bn"><label class="dim"><input type="number" step="0.1" min="0.2" data-bf="len" value="' + shown(b.len) + '" aria-label="' + esc(b.name) + ' length in ' + unitWord() + '"> × <input type="number" step="0.1" min="0.2" data-bf="wid" value="' + shown(b.wid) + '" aria-label="' + esc(b.name) + ' width in ' + unitWord() + '"> ' + unit() + '</label><select data-bf="cover" aria-label="' + esc(b.name) + ' type"><option value="0">outdoors</option><option value="1"' + (b.cover ? " selected" : "") + '>under glass</option></select><select data-bf="sun" aria-label="' + esc(b.name) + ' sun">' + SUNS.map(x => '<option value="' + x[0] + '"' + ((b.sun || "full") === x[0] ? " selected" : "") + ">" + x[1] + "</option>").join("") + '</select><select data-bf="prep" class="prep-sel" style="--c:' + PREP[prepOf(b)].col + '" aria-label="' + esc(b.name) + ' readiness">' + READY.map(x => '<option value="' + x[0] + '"' + (stageI(prepOf(b)) === x[0] ? " selected" : "") + ">" + esc(x[1]) + "</option>").join("") + '</select><button class="btn small ghost" data-act="bed-copy" data-bed="' + b.id + '" title="Give every bed in this section this size">Copy to all</button><button class="btn small ghost danger" data-act="bed-del" data-bed="' + b.id + '" aria-label="Remove ' + esc(b.name) + '">×</button></div>').join("") + "</div>" +
      '<button class="btn small" data-act="bed-add" data-sec="' + sec.id + '">+ Add a bed (' + esc(nextBedName(sec)) + ")</button></div>"; }).join("") +
    '<button class="btn" data-act="sec-add">+ Add a section</button><p class="small muted" style="margin-top:10px">' + plural(P.beds.length, "bed") + ", " + areaTxt(totalArea()) + ' in all. 6 × 4 ft (1.8 × 1.2 m) is the usual raised bed. Crops go in rows across each bed, and the planner works out how many rows each one needs.</p>';
}
function refreshBedsEditor(){ const el = $("#beds-editor"); if(el){ const y = $("#sheet .sheet").scrollTop; el.innerHTML = bedsEditorHTML(); $("#sheet .sheet").scrollTop = y; } }
function openBedsEditor(){ ED = {type:"beds"}; if(!P.sections.length) addSection(); sheet("Sections & beds", '<div id="beds-editor">' + bedsEditorHTML() + "</div>", '<button class="btn primary" data-act="beds-done">Done</button>', true); }

/* ---------- setup ---------- */
const STEPS_N = 5;
/* ---------- the opening questions: what you want from your plot, and a bit about you ---------- */
const EXP = [["new", "New to it", "this is my first go"], ["some", "A few seasons", "I know the basics"], ["lots", "Lots", "I’ve grown veg for years"]];
const TIME = [["little", "An hour or two a week"], ["some", "Half a day a week"], ["lots", "Most weekends and evenings"]];
const aims = () => (P.goals && P.goals.aims) || [];
const hasAim = a => aims().includes(a);
function goalsSheet(step, edit){
  const g = W.g = W.g || JSON.parse(JSON.stringify(P.goals || {aims:[], exp:"", time:"", people:P.people || 2}));
  W.editGoals = !!edit;
  if(step === 1) return sheet(edit ? "What you want from your plot" : "Welcome", (edit ? "" : '<p style="margin-bottom:6px">Plan your allotment or veg beds: what to grow, how much, where it goes, and when to sow, plant and pick.</p>') +
    '<p class="label" style="margin:10px 0 4px">What do you most want from your plot?</p><p class="small muted" style="margin-bottom:10px">Pick as many as you like. The planner suggests crops to suit, and you can change this later.</p>' +
    '<div class="aim-grid">' + AIMS.map(a => '<button class="aim" data-act="g-aim" data-a="' + a[0] + '" aria-pressed="' + g.aims.includes(a[0]) + '"><b>' + esc(a[1]) + "</b><span>" + esc(a[2]) + "</span></button>").join("") + "</div>" +
    (edit ? "" : '<p class="small" style="margin-top:14px">Just looking? <button class="linkish" data-act="example">See an example plan</button> or <button class="linkish" data-act="start-guide">read the guide</button>.</p>'),
    (edit ? '<button class="btn" data-act="close">Cancel</button>' : '<button class="btn ghost" data-act="g-skip">Skip these questions</button>') + '<span style="flex:1"></span><button class="btn primary" data-act="g-step" data-s="2">Next</button>');
  return sheet("A bit about you",
    '<p class="label" style="margin-bottom:8px">Have you grown veg before?</p><div class="chips" style="margin-bottom:16px">' + EXP.map(x => '<button class="chip stage-chip" data-act="g-exp" data-v="' + x[0] + '" aria-pressed="' + (g.exp === x[0]) + '"><span><b>' + x[1] + '</b><small style="display:block;font-weight:400">' + x[2] + "</small></span></button>").join("") + "</div>" +
    '<p class="label" style="margin-bottom:8px">How much time can you give it, in the growing season?</p><div class="chips" style="margin-bottom:16px">' + TIME.map(x => '<button class="chip" data-act="g-time" data-v="' + x[0] + '" aria-pressed="' + (g.time === x[0]) + '">' + x[1] + "</button>").join("") + "</div>" +
    '<p class="label" style="margin-bottom:8px">How many people are you growing for?</p><div class="chips">' + [1, 2, 3, 4, 5, 6].map(n => '<button class="chip" data-act="g-people" data-n="' + n + '" aria-pressed="' + (g.people === n) + '">' + n + (n === 6 ? "+" : "") + "</button>").join("") + "</div>",
    '<button class="btn" data-act="g-step" data-s="1">Back</button><span style="flex:1"></span><button class="btn primary" data-act="g-done">' + (edit ? "Save" : "Next") + "</button>");
}
function goalsDone(){
  const g = W.g, edit = W.editGoals; P.goals = {aims:g.aims, exp:g.exp, time:g.time, people:g.people || 2};
  if(!P.wants.length || !edit) P.people = P.goals.people;
  if(edit) tick("goals");
  save(); W.g = null;
  if(edit){ W = null; closeSheet(); render(); toast("Saved. Tap + Choose crops to see suggestions for these goals."); return; }
  setup(0);
}
const AIM_SHORT = {most:"most food", balance:"balanced supply", store:"storing", save:"saving money", easy:"keeping it easy", flowers:"cut flowers", kids:"children", wildlife:"wildlife"};
/* one specific reason a crop suits these goals, most telling first */
function reasonFor(c, A){
  const har = c.huw.har, winter = [11, 12, 1, 2].filter(m => har.includes(m)).length >= 3, gap = har.includes(4) || har.includes(5);
  const r = [];
  if(A.includes("flowers") && c.flower) r.push("for cutting");
  if(A.includes("kids") && KIDS.includes(c.id)) r.push("fun to grow");
  if(A.includes("wildlife") && WILDLIFE.includes(c.id)) r.push("good for bees");
  if(A.includes("store") && c.keep > 0) r.push("stores " + (c.keep >= 6 ? "for months" : "well"));
  if((A.includes("balance") || A.includes("most")) && gap && !c.flower) r.push("picks in the hungry gap");
  if((A.includes("balance") || A.includes("most")) && winter && !c.flower) r.push("picks through winter");
  if(A.includes("most") && c.id in CUT_LEAF) r.push("cut again and again");
  if(A.includes("save") && VALUE.includes(c.id)) r.push("dear to buy");
  if(A.includes("most") && (c.eat[3] || 0) >= 8) r.push("big harvests for the space");
  if(A.includes("most") && c.hw >= 10 && !c.flower) r.push("crops for " + Math.round(c.hw / 4.3) + " months");
  if((A.includes("easy") || (P.goals || {}).exp === "new") && c.level === "easy") r.push("easy to grow");
  if(A.includes("balance") && !c.flower) r.push("picks " + monthSpan(har));
  return r[0] || "a good all-rounder";
}
const goalsText = () => { const a = aims().map(x => (AIMS.find(y => y[0] === x) || [])[1]).filter(Boolean); return a.length ? a.join(", ") : "Not set"; };

/* a starter set of crops to suit the goals, time and experience: each with the reason it's there */
const REASON = {most:"big harvests for the space", balance:"", store:"stores well", save:"dear to buy", easy:"easy to grow", flowers:"for cutting", kids:"fun to grow", wildlife:"good for bees"};
const ONE_OF = [["potato-early", "potato-second", "potato-main"], ["onions-sets", "onions-seed"], ["courgettes", "squash-summer"], ["bean-bush", "bean-climbing"], ["cabbage-spring", "cabbage-summer", "cabbage-winter"], ["psb-early", "psb-summer"], ["cauliflower", "cauliflower-winter"]];
function cropScore(c){
  const g = P.goals || {}, A = g.aims || [], why = []; let sc = POPULAR.includes(c.id) ? 1.5 : 0;
  const stores = c.keep > 0, freezes = (c.uses || []).some(u => u[1] >= 6), herb = c.fam === "herbs";
  /* herbs and other small-quantity crops are welcome, but they don't feed you */
  if((A.includes("most") || A.includes("balance") || A.includes("store")) && herb && !A.includes("save")) sc -= 3;
  if(A.includes("most")){ sc += Math.min(c.eat[3] || 2, 10) / 3 + (c.hw >= 8 ? 1 : 0) + (c.id in CUT_LEAF ? 2 : 0) + (c.eat[2] >= 20 ? 1 : 0); if((c.eat[3] || 0) >= 6 || c.id in CUT_LEAF) why.push(REASON.most); }
  if(A.includes("balance")) sc += (c.eat[2] >= 20 ? 1.5 : 0) + (c.huw.har.length >= 6 ? 1 : 0);
  if(A.includes("store")){ if(stores){ sc += 8; why.unshift(REASON.store); } else if(freezes) sc += 1; else sc -= 2; }
  if(A.includes("save") && VALUE.includes(c.id)){ sc += 4; why.push(REASON.save); }
  if(A.includes("kids") && KIDS.includes(c.id)){ sc += 4; why.unshift(REASON.kids); }
  if(A.includes("wildlife") && WILDLIFE.includes(c.id)){ sc += 4; why.push(REASON.wildlife); }
  if(A.includes("flowers") && c.flower){ sc += 5; why.unshift(REASON.flowers); }
  if(A.includes("easy") || g.time === "little"){ sc += c.level === "easy" ? 3 : c.level === "skill" ? -6 : -1; if(c.level === "easy") why.push(REASON.easy); }
  if(g.exp === "new"){ sc += c.level === "easy" ? 2 : c.level === "skill" ? -8 : -3; } else if(g.exp === "some" && c.level === "skill") sc -= 3;
  if(c.flower && !A.some(a => ["flowers", "wildlife", "kids"].includes(a))) sc -= 20;
  return {sc, why};
}
function suggestions(){
  const g = P.goals || {}, A = g.aims || [];
  const n = (g.time === "little" || A.includes("easy") ? 7 : g.time === "lots" ? 14 : 10) + (A.includes("flowers") ? 3 : 0);
  const pool = CROPS.filter(c => !c.gm && !c.perennial && c.level !== "own").map(c => Object.assign({c}, cropScore(c))), out = [], months = new Set(), fams = {};
  while(out.length < n){
    let best = null;
    pool.forEach(x => { if(out.includes(x) || ONE_OF.some(set => set.includes(x.c.id) && out.some(o => set.includes(o.c.id)))) return;
      const newM = x.c.huw.har.filter(m => !months.has(m)).length;
      const v = x.sc - (fams[x.c.fam] || 0) * (A.includes("balance") ? 3 : 1.5) + (A.includes("balance") || A.includes("most") ? newM * 0.6 : 0) + (x.c.huw.har.some(m => [4, 5].includes(m)) && !months.has(4) && (A.includes("balance") || A.includes("most")) ? 2 : 0);
      if(!best || v > best.v) best = {x, v, newM}; });
    if(!best || best.v < -5) break;
    const x = best.x; out.push(x); x.c.huw.har.forEach(m => months.add(m)); fams[x.c.fam] = (fams[x.c.fam] || 0) + 1;
    if(A.includes("balance") && x.c.huw.har.some(m => [4, 5].includes(m)) && !x.why.length) x.why.push("picks in the hungry gap");
  }
  if(view === "start" && W && W.ob && W.ob.step !== "own"){ const have = obBedArea() * 0.95; while(out.length > 4 && obStats(out.map(x => x.c.id)).peak > have) out.pop(); }
  return out.map(x => ({c:x.c, why:reasonFor(x.c, A)}));
}

function setup(step){
  W = W || {};
  if(step === 0 && !P.goals && !W.skipGoals && !W.g) return goalsSheet(1);
  const bar = '<div class="steps">' + Array.from({length:STEPS_N}, (_, i) => '<i class="' + (i <= step ? "on" : "") + '"></i>').join("") + "</div>";
  if(step === 0) return sheet(P.goals ? "How would you like to start?" : "Welcome", '<p style="margin-bottom:16px">' + (P.goals ? (P.goals.exp === "lots" ? "You know your plot, so the full set-up may suit you, but you can always start quick." : "Start quick: you can plan before you’ve dug a thing, and add the details once the seeds arrive.") : "Plan your allotment or veg beds: what to grow, how much, where it goes, and when to sow, plant and pick. Use it before you’ve dug a thing, and keep using it once the seeds arrive.") + '</p><div class="start-opts"><button class="start-opt primary" data-act="quick"><b>Quick start</b><span>Where you are and roughly how many beds. About a minute. Add the details later.</span></button><button class="start-opt" data-act="setup" data-step="1"><b>Full set-up</b><span>Bed by bed: sizes, how ready they are, what’s growing now, your seed trays. About five minutes.</span></button></div><div class="row" style="margin-top:14px"><button class="btn" data-act="example">See an example plan</button><button class="btn" data-act="start-guide">Read the guide first</button><button class="btn ghost" data-act="file-open">Open a plan file</button></div><p class="small muted" style="margin-top:12px">The example is Huw Richards’ one-bed plan: one bed, two halves, six crops in a year.</p>');
  if(step === 1) return sheet("Where do you grow?", bar + '<p style="margin-bottom:12px">This sets your frost dates, which move every sowing date earlier or later.</p><div class="region-list">' + REGIONS.map(r => '<button class="chip" data-act="region-pick" data-r="' + r[0] + '" aria-pressed="' + (P.region === r[0]) + '"><span>' + esc(r[1]) + "</span>" + (r[0] !== "custom" ? "<small>last frost ~" + fmt(P.year + "-" + r[2]) + "</small>" : "") + "</button>").join("") + '</div><p class="label" style="margin:16px 0 8px">Outside the UK? Pick your growing zone</p><div class="chips">' + ZONES.map(z => '<button class="chip" data-act="zone-pick" data-v="' + z[0] + '" aria-pressed="' + (P.region === "intl" && P.zone === z[0]) + '">Zone ' + z[0] + "</button>").join("") + "</div>", '<button class="btn" data-act="setup" data-step="0">Back</button>');
  if(step === 2) return sheet("How long have you had your plot?", bar + '<p style="margin-bottom:12px">Most people don’t get a whole plot growing in the first year, and that’s fine. This decides which crops the planner suggests first.</p>' + stageHTML(), '<button class="btn" data-act="setup" data-step="1">Back</button>');
  if(step === 3){ if(!P.sections.length) addSection(); save(); ED = {type:"beds"}; return sheet("Your beds", bar + '<p style="margin-bottom:12px">Group your beds into sections, the way they’re laid out on the plot: Section 1 has beds 1A, 1B, 1C…, Section 2 has 2A, 2B… Pick a size for a whole section at once, then change any bed that’s different.</p>' + ((P.stage || 3) === 1 ? '<p class="note small" style="margin-bottom:12px">Include the beds you’ll make later and mark them “Needs clearing”. The planner fills ready beds first, and the To do list shows what to clear and when.</p>' : "") + '<div id="beds-editor">' + bedsEditorHTML() + "</div>", '<button class="btn" data-act="setup" data-step="2">Back</button><span style="flex:1"></span><button class="btn primary" data-act="setup" data-step="4">Next</button>', true); }
  if(step === 4){ ED = {type:"stock"}; return sheet("Seed trays & pots", bar + '<p style="margin-bottom:12px">Most crops start in module trays before they go in the beds. Tell the planner what you have and it will warn you before you sow more than fits, and show when cells free up for the next sowing.</p>' + stockHTML() + '<p class="small muted" style="margin-top:10px">Not sure yet? Leave the starting numbers: the Trays tab will show how many you’d need.</p><p class="label" style="margin:16px 0 8px">Somewhere to start seeds early?</p><div id="indoors-q">' + indoorsHTML() + "</div>", '<button class="btn" data-act="setup" data-step="3">Back</button><span style="flex:1"></span><button class="btn primary" data-act="finish">Next: choose crops</button>', true); }
}
/* the opening picture: a raised bed growing through a season (animated in style.css, v19), signed with a plant label */
const PLOT_ART = '<svg class="hero-art" viewBox="0 0 360 216" role="img" aria-label="A raised bed growing through the season: kale, runner beans, carrots and potatoes, with a plant label that says Allotment Plan"><rect class="ha-earth" x="0" y="199" width="360" height="15" rx="7.5"/><g class="an up" style="--d:.9s"><path class="ha-cane" d="M124 150L151 32"/><path class="ha-cane" d="M180 176L151 32"/><path class="ha-tie" d="M146 44l10 2"/></g><path class="an up ha-soil" style="--d:.05s" d="M22 151Q149 140 276 151V196H22Z"/><rect class="an up ha-card" style="--d:0s" x="22" y="196" width="254" height="4"/><g class="ha-crumb an pop" style="--d:.5s"><circle cx="162" cy="186" r="1.6"/><circle cx="214" cy="190" r="1.3"/><circle cx="250" cy="168" r="1.5"/><circle cx="190" cy="162" r="1.2"/><circle cx="268" cy="190" r="1.2"/><circle cx="232" cy="181" r="1"/></g><path class="an rt ha-carrot" style="--d:1.5s" d="M192 148Q198 145 204 148Q202 167 198 182Q194 167 192 148Z"/><path class="an rt ha-ring" style="--d:1.6s" d="M194 158h6M195 166h5M196 174h4"/><path class="an rt ha-carrot" style="--d:1.65s" d="M212 148Q218 145 224 148Q222 170 218 188Q214 170 212 148Z"/><path class="an rt ha-ring" style="--d:1.75s" d="M214 158h6M215 166h5M216 174h4"/><path class="an rt ha-carrot" style="--d:1.8s" d="M232 148Q238 145 244 148Q242 164 238 178Q234 164 232 148Z"/><path class="an rt ha-ring" style="--d:1.9000000000000001s" d="M234 158h6M235 166h5M236 174h4"/><ellipse class="an pop ha-spud" style="--d:2.2s" cx="254" cy="171" rx="9" ry="6.5"/><ellipse class="an pop ha-spud" style="--d:2.35s" cx="268" cy="184" rx="9.5" ry="6.5"/><ellipse class="an pop ha-spud" style="--d:2.5s" cx="249" cy="188" rx="7" ry="5"/><g class="an rt ha-stolon" style="--d:1.3s"><path d="M262 150c-1 8-3 12-6 16M262 150c3 10 5 18 6 27M261 152c-3 12-7 22-10 30"/></g><path class="ha-timber" d="M22 134H146l4 8-5 9 6 10-4 11 5 9-6 10 3 9H22Z"/><path class="ha-grain" d="M22 167H149M40 150c14-2 30-2 44 0M66 184c12-2 26-2 38 0"/><rect class="ha-post" x="12" y="130" width="11" height="74" rx="2"/><rect class="ha-post" x="275" y="130" width="11" height="74" rx="2"/><rect class="an up ha-stem" style="--d:1.0s" x="48" y="116" width="4" height="34" rx="2"/><g transform="translate(50 136) rotate(-58) scale(1.15)"><path class="an lf ha-kale" style="--d:1.35s" d="M0 0C-9-3-14-13-12-22C-10-21-10-26-7-28C-5-25-4-31-1-31C0-27 3-30 5-28C5-24 9-25 9-21C7-19 11-17 10-14C8-6 5-2 0 0Z"/></g><g transform="translate(50 136) rotate(58) scale(1.15)"><path class="an lf ha-kale" style="--d:1.45s" d="M0 0C-9-3-14-13-12-22C-10-21-10-26-7-28C-5-25-4-31-1-31C0-27 3-30 5-28C5-24 9-25 9-21C7-19 11-17 10-14C8-6 5-2 0 0Z"/></g><g transform="translate(50 126) rotate(-28) scale(1.09)"><path class="an lf ha-kale" style="--d:1.6s" d="M0 0C-9-3-14-13-12-22C-10-21-10-26-7-28C-5-25-4-31-1-31C0-27 3-30 5-28C5-24 9-25 9-21C7-19 11-17 10-14C8-6 5-2 0 0Z"/></g><g transform="translate(50 126) rotate(30) scale(1.09)"><path class="an lf ha-kale" style="--d:1.7s" d="M0 0C-9-3-14-13-12-22C-10-21-10-26-7-28C-5-25-4-31-1-31C0-27 3-30 5-28C5-24 9-25 9-21C7-19 11-17 10-14C8-6 5-2 0 0Z"/></g><g transform="translate(50 118) rotate(0) scale(1.03)"><path class="an lf ha-kale" style="--d:1.85s" d="M0 0C-9-3-14-13-12-22C-10-21-10-26-7-28C-5-25-4-31-1-31C0-27 3-30 5-28C5-24 9-25 9-21C7-19 11-17 10-14C8-6 5-2 0 0Z"/></g><rect class="an up ha-stem" style="--d:1.15s" x="94" y="120.76" width="4" height="29.24" rx="2"/><g transform="translate(96.0 137.96) rotate(-58) scale(0.99)"><path class="an lf ha-kale" style="--d:1.5s" d="M0 0C-9-3-14-13-12-22C-10-21-10-26-7-28C-5-25-4-31-1-31C0-27 3-30 5-28C5-24 9-25 9-21C7-19 11-17 10-14C8-6 5-2 0 0Z"/></g><g transform="translate(96.0 137.96) rotate(58) scale(0.99)"><path class="an lf ha-kale" style="--d:1.6s" d="M0 0C-9-3-14-13-12-22C-10-21-10-26-7-28C-5-25-4-31-1-31C0-27 3-30 5-28C5-24 9-25 9-21C7-19 11-17 10-14C8-6 5-2 0 0Z"/></g><g transform="translate(96.0 129.36) rotate(-28) scale(0.94)"><path class="an lf ha-kale" style="--d:1.75s" d="M0 0C-9-3-14-13-12-22C-10-21-10-26-7-28C-5-25-4-31-1-31C0-27 3-30 5-28C5-24 9-25 9-21C7-19 11-17 10-14C8-6 5-2 0 0Z"/></g><g transform="translate(96.0 129.36) rotate(30) scale(0.94)"><path class="an lf ha-kale" style="--d:1.85s" d="M0 0C-9-3-14-13-12-22C-10-21-10-26-7-28C-5-25-4-31-1-31C0-27 3-30 5-28C5-24 9-25 9-21C7-19 11-17 10-14C8-6 5-2 0 0Z"/></g><g transform="translate(96.0 122.48) rotate(0) scale(0.89)"><path class="an lf ha-kale" style="--d:2.0s" d="M0 0C-9-3-14-13-12-22C-10-21-10-26-7-28C-5-25-4-31-1-31C0-27 3-30 5-28C5-24 9-25 9-21C7-19 11-17 10-14C8-6 5-2 0 0Z"/></g><path class="vine" pathLength="1" style="--d:1.35s" d="M126.0 140.0 L127.7 137.5 L129.3 135.0 L130.6 132.5 L131.5 130.0 L131.9 127.5 L131.9 125.0 L131.6 122.5 L131.1 120.0 L130.4 117.5 L129.9 115.0 L129.7 112.5 L129.8 110.0 L130.3 107.5 L131.3 105.0 L132.7 102.5 L134.3 100.0 L136.1 97.5 L137.8 95.0 L139.3 92.5 L140.5 90.0 L141.3 87.5 L141.6 85.0 L141.5 82.5 L141.1 80.0 L140.5 77.5 L139.9 75.0 L139.5 72.5 L139.3 70.0 L139.5 67.5 L140.2 65.0 L141.2 62.5 L142.7 60.0 L144.4 57.5 L146.1 55.0 L147.8 52.5 L149.3 50.0 L150.4 47.5 L151.0 45.0 L151.3 42.5 L151.1 40.0"/><path class="vine" pathLength="1" style="--d:1.45s" d="M179.2 150.0 L178.4 147.3 L177.1 144.6 L175.6 141.9 L173.8 139.2 L172.1 136.5 L170.5 133.8 L169.1 131.1 L168.2 128.4 L167.7 125.7 L167.7 123.0 L168.0 120.3 L168.5 117.6 L169.1 114.9 L169.7 112.2 L170.0 109.5 L169.9 106.8 L169.4 104.1 L168.5 101.4 L167.1 98.7 L165.5 96.0 L163.8 93.3 L162.0 90.6 L160.5 87.9 L159.2 85.2 L158.4 82.5 L158.0 79.8 L158.1 77.1 L158.5 74.4 L159.0 71.7 L159.6 69.0 L160.1 66.3 L160.3 63.6 L160.2 60.9 L159.6 58.2 L158.5 55.5 L157.1 52.8 L155.5 50.1 L153.7 47.4 L152.0 44.7 L150.5 42.0"/><g transform="translate(128 128) rotate(-40) scale(1.25)"><path class="an lf ha-bean" style="--d:1.5s" d="M0 0C-6-2-9-8-7-13C-5-17-1-16 0-13C1-16 5-17 7-13C9-8 6-2 0 0Z"/></g><g transform="translate(134 104) rotate(40) scale(1.25)"><path class="an lf ha-bean" style="--d:1.7s" d="M0 0C-6-2-9-8-7-13C-5-17-1-16 0-13C1-16 5-17 7-13C9-8 6-2 0 0Z"/></g><g transform="translate(139 82) rotate(-35) scale(1.25)"><path class="an lf ha-bean" style="--d:1.9s" d="M0 0C-6-2-9-8-7-13C-5-17-1-16 0-13C1-16 5-17 7-13C9-8 6-2 0 0Z"/></g><g transform="translate(144 60) rotate(35) scale(1.25)"><path class="an lf ha-bean" style="--d:2.1s" d="M0 0C-6-2-9-8-7-13C-5-17-1-16 0-13C1-16 5-17 7-13C9-8 6-2 0 0Z"/></g><g transform="translate(176 132) rotate(40) scale(1.25)"><path class="an lf ha-bean" style="--d:1.6s" d="M0 0C-6-2-9-8-7-13C-5-17-1-16 0-13C1-16 5-17 7-13C9-8 6-2 0 0Z"/></g><g transform="translate(170 108) rotate(-40) scale(1.25)"><path class="an lf ha-bean" style="--d:1.8s" d="M0 0C-6-2-9-8-7-13C-5-17-1-16 0-13C1-16 5-17 7-13C9-8 6-2 0 0Z"/></g><g transform="translate(165 86) rotate(35) scale(1.25)"><path class="an lf ha-bean" style="--d:2.0s" d="M0 0C-6-2-9-8-7-13C-5-17-1-16 0-13C1-16 5-17 7-13C9-8 6-2 0 0Z"/></g><g transform="translate(159 62) rotate(-35) scale(1.25)"><path class="an lf ha-bean" style="--d:2.2s" d="M0 0C-6-2-9-8-7-13C-5-17-1-16 0-13C1-16 5-17 7-13C9-8 6-2 0 0Z"/></g><g class="an pop ha-flower" style="--d:2.6s"><circle cx="131" cy="116" r="2.4"/><circle cx="134" cy="119" r="2.1"/><circle cx="129" cy="120" r="1.8"/></g><g class="an pop ha-flower" style="--d:2.75s"><circle cx="147" cy="70" r="2.4"/><circle cx="150" cy="73" r="2.1"/><circle cx="145" cy="74" r="1.8"/></g><g class="an pop ha-flower" style="--d:2.9s"><circle cx="168" cy="96" r="2.4"/><circle cx="171" cy="99" r="2.1"/><circle cx="166" cy="100" r="1.8"/></g><g class="an pop ha-flower" style="--d:3.0s"><circle cx="141" cy="92" r="2.4"/><circle cx="144" cy="95" r="2.1"/><circle cx="139" cy="96" r="1.8"/></g><g class="an pop ha-flower" style="--d:2.8s"><circle cx="162" cy="74" r="2.4"/><circle cx="165" cy="77" r="2.1"/><circle cx="160" cy="78" r="1.8"/></g><path class="an up ha-pod" style="--d:3.05s" d="M136 98q2 12-1 22"/><path class="an up ha-pod" style="--d:3.15s" d="M172 116q2 12-1 22"/><g class="an up ha-frond" style="--d:1.4s"><path d="M198 149c-1-8-6-14-11-19M198 149c0-9-1-17 0-25M198 149c1-8 6-14 11-19M198 149c-3-6-9-9-14-10M198 149c3-6 9-9 14-10"/></g><g class="an up ha-frond" style="--d:1.55s"><path d="M218 149c-1-8-6-14-11-19M218 149c0-9-1-17 0-25M218 149c1-8 6-14 11-19M218 149c-3-6-9-9-14-10M218 149c3-6 9-9 14-10"/></g><g class="an up ha-frond" style="--d:1.7s"><path d="M238 149c-1-8-6-14-11-19M238 149c0-9-1-17 0-25M238 149c1-8 6-14 11-19M238 149c-3-6-9-9-14-10M238 149c3-6 9-9 14-10"/></g><rect class="an up ha-stem" style="--d:1.2s" x="260" y="126" width="4" height="24" rx="2"/><g transform="translate(262 140) rotate(-70) scale(0.8)"><path class="an lf ha-spudleaf" style="--d:1.45s" d="M0 0C-7-5-9-15-5-24C-2-29 2-29 5-24C9-15 7-5 0 0Z"/></g><g transform="translate(262 140) rotate(70) scale(0.8)"><path class="an lf ha-spudleaf" style="--d:1.55s" d="M0 0C-7-5-9-15-5-24C-2-29 2-29 5-24C9-15 7-5 0 0Z"/></g><g transform="translate(262 132) rotate(-40) scale(0.9)"><path class="an lf ha-spudleaf" style="--d:1.7s" d="M0 0C-7-5-9-15-5-24C-2-29 2-29 5-24C9-15 7-5 0 0Z"/></g><g transform="translate(262 132) rotate(40) scale(0.9)"><path class="an lf ha-spudleaf" style="--d:1.8s" d="M0 0C-7-5-9-15-5-24C-2-29 2-29 5-24C9-15 7-5 0 0Z"/></g><g transform="translate(262 132) rotate(-12) scale(0.85)"><path class="an lf ha-spudleaf" style="--d:1.95s" d="M0 0C-7-5-9-15-5-24C-2-29 2-29 5-24C9-15 7-5 0 0Z"/></g><g transform="translate(262 132) rotate(14) scale(0.85)"><path class="an lf ha-spudleaf" style="--d:2.05s" d="M0 0C-7-5-9-15-5-24C-2-29 2-29 5-24C9-15 7-5 0 0Z"/></g><g class="an pop ha-pflower" style="--d:2.9s"><circle cx="256" cy="108" r="2.3"/><circle cx="268" cy="106" r="2.1"/></g><g transform="rotate(6 318 200)"><g class="an lab" style="--d:3.3s"><path class="ha-label" d="M304 54h28v136l-14 18-14-18Z"/><text class="ha-pencil" x="0" y="0" transform="translate(324 126) rotate(-90)" text-anchor="middle" textLength="112" lengthAdjust="spacingAndGlyphs">Allotment Plan</text></g></g><ellipse class="ha-earth ha-mound" cx="318" cy="203" rx="18" ry="5"/></svg>';
/* ---------- the first visit: swipe some crops and answer a few questions, in either order, or set it all up on one page.
   Steps are named, and worked out from the answers (obFlow), so follow-up questions come and go ---------- */
const DECK = window.DECK || {};
function startOnboarding(){ W = {ob:{step:"hello", order:"questions", a:{}, picks:[], seen:[]}}; view = "start"; render(); say(""); scrollTo(0, 0); try{ history.replaceState(navState(), ""); }catch(e){} }
function obFlow(){
  const o = W.ob, a = o.a, q = ["where"];
  if(a.where === "intl") q.push("zone");
  q.push("space"); if(a.space === "half" || a.space === "full") q.push("usable");
  q.push("cover"); if(a.cover === "gh") q.push("ghsize"); if(a.cover === "sill") q.push("sill");
  q.push("people");
  return ["hello"].concat(o.order === "crops" ? ["deck"].concat(q) : q.concat("deck"), "done");
}
function obGo(step){ W.ob.step = step; W.ob.dir = "fwd"; render(); scrollTo(0, 0); obFocus(); pushNav(); }
/* for keyboards and screen readers: a new question, or the end page, takes the focus so it's read out and Tab carries on from there */
function obFocus(){ const h = $("#main h1"); if(!h) return; h.tabIndex = -1; if($("#ob-why")) h.setAttribute("aria-describedby", "ob-why"); h.focus({preventScroll:true}); }
/* something to read out without moving the focus */
function say(t){ let el = $("#say"); if(!el){ el = document.createElement("div"); el.id = "say"; el.className = "sr-only"; el.setAttribute("aria-live", "polite"); document.body.appendChild(el); } el.textContent = t; }
/* after a card: stay on the button that was pressed and read the next card out; with the arrow keys, the card itself takes the focus */
function obCardNext(act){
  const c = $("#dk-card"); if(!c) return obFocus();
  const b = act && $('.dk-acts [data-act="' + act + '"]'); if(!b){ c.focus({preventScroll:true}); return; }
  (b.disabled ? $('.dk-acts [data-act="ob-yes"]') : b).focus({preventScroll:true}); say(c.getAttribute("aria-label") + ". " + Array.from($$("p", c), x => x.textContent).join(" "));
}
const obOn = () => { const e = document.activeElement; return e && e.closest && e.closest(".dk-acts") ? e.dataset.act : ""; };
const OB_BASE = {zone:"where", usable:"space", sill:"cover", ghsize:"cover"};   /* follow-ups, and the question each belongs to */
function obNext(){ const l = obFlow(), i = l.indexOf(W.ob.step), k = l[(i < 0 ? l.indexOf(OB_BASE[W.ob.step]) : i) + 1]; if(k === "done") obMake(); else if(k) obGo(k); }
const setGoal = o => { P.goals = Object.assign({aims:[], exp:"", time:"", people:2}, P.goals || {}, o); save(); };
/* little drawings beside some answers: how much room, and how many people fit in the greenhouse */
const obRoom = (w, h) => '<svg viewBox="0 0 66 46" aria-hidden="true"><rect x="1" y="1" width="64" height="44" rx="4" fill="#DCE6D6"/><rect x="' + (33 - w / 2) + '" y="' + (23 - h / 2) + '" width="' + w + '" height="' + h + '" rx="2" fill="#8A6A4F"/><path d="M' + (36 - w / 2) + " 23h" + (w - 6) + '" stroke="#8DC28B" stroke-width="4" stroke-dasharray="3 3"/></svg>';
const obPots = '<svg viewBox="0 0 66 46" aria-hidden="true"><rect x="1" y="1" width="64" height="44" rx="4" fill="#DCE6D6"/><path d="M12 24h18l-3 15H15zM36 24h18l-3 15H39z" fill="#C4714A"/><path d="M21 24c-8-2-9-8-8-12 6 0 8 5 8 12 0-7 2-12 8-12 1 4 0 10-8 12M45 24c-8-2-9-8-8-12 6 0 8 5 8 12 0-7 2-12 8-12 1 4 0 10-8 12" fill="#3E8B55"/></svg>';
const obGh = (w, n) => '<svg viewBox="0 0 66 46" aria-hidden="true"><path d="M' + (33 - w / 2) + " 43V17L33 3l" + w / 2 + ' 14v26z" fill="#CFE6EA" stroke="#5A8790" stroke-width="2"/>' + Array.from({length:n}, (_, i) => { const x = 33 + (i - (n - 1) / 2) * 9; return '<circle cx="' + x + '" cy="20" r="4" fill="#1F3B2B"/><rect x="' + (x - 4) + '" y="25" width="8" height="17" rx="4" fill="#1F3B2B"/>'; }).join("") + "</svg>";
/* the questions: [answer, title, small print, picture]; `said` is the answer that led to a follow-up */
const OBQ = {
  where:{q:"Roughly where do you grow?", why:"It sets your frost dates.", cols:2, o:() => REGIONS.filter(r => r[0] !== "custom").map(r => [r[0], r[1]]).concat([["intl", "Outside the UK"]]), tip:"On a hill, or in a dip where cold air sits? Pick the next colder area."},
  zone:{said:() => "outside the UK", q:"What’s your growing zone?", why:"It’s on most seed packets and gardening websites. The planner follows northern-hemisphere seasons for now.", cols:2, o:() => ZONES.map(z => [String(z[0]), "Zone " + z[0], z[3]]), tip:"Not sure? Pick by how cold your winters get. You can type your own frost dates later, in My plan."},
  space:{q:"How much room have you got?", why:"A guess is fine.", o:() => [["pots", "A couple of large pots", "or growbags", obPots], ["bed", "One or two raised beds", "about the size of two doors", obRoom(16, 18)], ["car", "A parking space", "room for about four beds", obRoom(26, 24)], ["half", "A half plot", "about half a tennis court", obRoom(42, 30)], ["full", "A full plot", "about a whole tennis court", obRoom(58, 38)]], tip:"Nothing built yet? Say how much room you’d like to use."},
  usable:{said:() => W.ob.a.space === "half" ? "a half plot" : "a full plot", q:"How much of it will you use this year?", why:"The rest can wait.", o:() => [["corner", "Just a corner", "a good start on a weedy plot"], ["some", "About half of it"], ["most", "Nearly all of it"]], tip:"Cover what you’re not using with cardboard or a dark sheet. It weakens the weeds while you get going."},
  cover:{q:"Besides a windowsill, anywhere else to start seeds?", why:"We’ve assumed you have a sunny windowsill. It’s all you need to get going.", o:() => [["sill", "Only a windowsill"], ["frame", "A cold frame too"], ["gh", "A greenhouse or polytunnel too"]], tip:"Tomatoes and chillies start happily on a windowsill, and lots of crops are sown straight outside."},
  sill:{said:() => "only a windowsill", q:"How much windowsill could you use?", why:"So we don’t suggest more seed trays than fit.", o:() => [["1", "One windowsill", "a couple of seed trays"], ["2", "Two or three", "enough for most people"], ["4", "Every one in the house", "seedlings everywhere until May"]], tip:"South or west facing is best. Turn the trays every day or two so the seedlings don’t lean."},
  ghsize:{said:() => "a greenhouse or polytunnel", q:"How many people could stand inside?", why:"So we know how many seed trays fit.", o:() => [["1", "Just me", "a tight squeeze", obGh(22, 1)], ["3", "Two or three", "the usual garden size", obGh(36, 3)], ["6", "Four to six", "room to walk about", obGh(50, 5)], ["9", "A whole party", "a big polytunnel", obGh(63, 6)]], tip:"Once the seedlings move out in May, tomatoes and cucumbers can have the space all summer."},
  people:{q:"How many people are you growing for?", why:"It sets how much of each crop to grow.", cols:3, o:() => [1, 2, 3, 4, 5, 6].map(n => [String(n), n === 6 ? "6+" : String(n)]), tip:"Count the people who’ll really eat it. It’s easy to grow too many courgettes."}
};
/* what the answers come to: beds (a couple of growbags count as two small ones), and the seed trays there's room for */
function obBedRows(a){
  const z = (i, n) => [{n, len:SIZES[i][1], wid:SIZES[i][2], prep:5}];
  if(a.space === "pots") return [{n:2, len:1, wid:0.4, prep:5, pot:true}];
  if(a.space === "bed") return z(0, 2);
  if(a.space === "car") return z(0, 4);
  if(a.space === "half") return z(2, {corner:5, some:10, most:21}[a.usable] || 10);
  if(a.space === "full") return z(3, {corner:9, some:17, most:35}[a.usable] || 17);
  return z(0, 6);
}
const obTrays = a => a.cover === "gh" ? {1:8, 3:16, 6:24, 9:40}[a.ghsize] || 16 : a.cover === "frame" ? 6 : {1:2, 2:4, 4:8}[a.sill] || 4;
const trayStock = n => ({cd60:Math.ceil(n / 2), hr20:Math.floor(n / 2), pot7:Math.max(12, n * 3)});
const coverWords = () => P.cover === "gh" ? "Greenhouse or polytunnel" : P.cover === "frame" ? "Cold frame" : P.cover === "sill" ? "Windowsill" : P.indoors ? "Yes" : "No";
const obBedArea = () => obBedRows(W.ob.a).reduce((t, r) => t + r.n * r.len * r.wid, 0);
function makeBeds(rows){
  P.sections = []; P.beds = []; P.plants = P.plants.filter(p => !p.bed);
  rows.forEach(r => { let sec = null; for(let i = 0; i < r.n; i++){
    if(i % 6 === 0){ sec = {id:uid("s"), name:r.pot ? "Pots and growbags" : "Section " + (P.sections.length + 1)}; P.sections.push(sec); }
    const b = {id:uid("b"), section:sec.id, name:r.pot ? "Pot " + (i + 1) : nextBedName(sec), len:r.len, wid:r.wid, parts:Math.max(1, Math.round(r.len / SLICE)), cover:false, sun:"full"};
    if(r.pot) b.pot = true; if(r.prep !== 5) b.prep = r.prep; P.beds.push(b); } });
  P.stage = rows.length && rows.every(r => r.prep === 0) ? 1 : 3; P.quick = true;
}
/* the crop cards. Questions first: only crops that suit the answers, and why */
const MIX = ["potato-early", "tomatoes", "lettuce", "courgettes", "carrots", "bean-runner", "strawberries", "beetroot", "onions-sets", "peas", "kale", "garlic"];
const POTMIX = ["lettuce", "tomatoes", "strawberries", "radish", "basil", "peppers", "spring-onion", "bean-bush", "potato-early", "beetroot"];
const POT_OK = POTMIX.concat(["rocket", "mustards", "spinach", "chard", "coriander", "parsley", "dill", "pak-choi", "kohlrabi", "aubergine", "cucumbers", "blueberries"]);
function obDeck(){
  const o = W.ob, a = o.a; let l = MIX.slice();
  if(o.order === "questions"){
    if(a.space === "pots") l = POTMIX.slice();
    if(a.space === "bed") l = l.filter(x => !["onions-sets", "potato-early"].includes(x)).concat("radish", "bean-bush");
    if(a.cover === "gh") l.splice(2, 0, "cucumbers", ...(l.includes("peppers") ? [] : ["peppers"]));
  }
  l = l.filter(id => CROP[id] && DECK[id]); const rank = {}; l.forEach(id => { rank[id] = obWhen(id)[0]; });
  /* the ones to sow about now come first, and the ones that have missed this year last; cards already seen stay where they were */
  return o.seen.concat(l.filter(id => !o.seen.includes(id)).sort((x, y) => rank[x] - rank[y]));
}
/* when a card's crop could next go in: [0 now or within four weeks, 1 later this year, 2 not until next year], and how to say it */
function obWhen(id){
  const c = CROP[id], s = datesOf(newPlant(id)).sow, verb = c.how === "sets" && !isTransplanted(c) ? "Plant" : "Sow";
  if(s <= addWeeks(thisWeek, 1)) return [0, verb + " it now"];
  if(s <= addWeeks(thisWeek, 4)) return [0, verb + " it in the next few weeks"];
  return s > P.year + "-12-31" && P.year === parse(today).getFullYear() ? [2, "Too late for this year: next chance in " + MONTH[monthOf(s) - 1]] : [1, ""];
}
function obFit(id){
  const o = W.ob, a = o.a, n = +a.people || 0; if(o.order !== "questions") return "";
  if(a.cover === "gh" && ["tomatoes", "cucumbers", "peppers"].includes(id)) return "Made for your greenhouse";
  if(a.space === "pots") return "Happy in a pot";
  if(["tomatoes", "peppers"].includes(id)) return "Start it on your windowsill";
  if(a.space === "bed" && ["lettuce", "beetroot", "garlic", "carrots", "radish", "bean-bush"].includes(id)) return "Lots from a small space";
  if(n > 3 && ["potato-early", "courgettes", "bean-runner"].includes(id)) return "Plenty for " + (n > 5 ? "six or more" : n);
  return "";
}
function obCard(id, under){
  const c = DECK[id], w = obWhen(id), f = [obFit(id), w[1]].filter(Boolean).join(" · "), all = obDeck();
  return '<div class="dk-card' + (under ? ' under" aria-hidden="true"' : '" id="dk-card" data-crop="' + id + '" tabindex="-1" role="group" aria-label="' + esc(c[0]) + ", card " + (all.indexOf(id) + 1) + " of " + all.length + '" aria-describedby="dk-txt"') + '><div class="dk-art" style="background:' + c[1] + '"><svg viewBox="0 0 200 142" aria-hidden="true">' + c[4] + '</svg></div><div class="dk-txt"' + (under ? "" : ' id="dk-txt"') + "><h2>" + esc(c[0]) + "</h2><p>" + esc(c[2]) + '</p><p class="muted">' + esc(c[3]) + "</p>" + (f ? '<p class="dk-fit' + (w[0] === 2 ? " late" : "") + '">' + esc(f) + "</p>" : "") + "</div>" + (under ? "" : '<span class="dk-stamp yes" aria-hidden="true">Grow it</span><span class="dk-stamp no" aria-hidden="true">Not for me</span>') + "</div>";
}
/* how far through: follow-ups don't move the bar, so it never goes backwards */
function obProgress(){
  const o = W.ob, main = ["where", "space", "cover", "people"], base = OB_BASE[o.step] || o.step, i = main.indexOf(base), d = o.seen.length / Math.max(1, obDeck().length);
  return Math.round(o.order === "crops" ? (o.step === "deck" ? 4 + 36 * Math.min(1, d) : 44 + i * 14) : (o.step === "deck" ? 62 + 34 * Math.min(1, d) : 5 + i * 14));
}
function viewStart(){
  const o = W.ob, st = o.step, mv = o.dir ? " mv-" + o.dir : ""; o.dir = "";
  const top = '<div class="ob-top"><button class="back-link" data-act="ob-back">← Back</button>' + (st === "own" ? "" : '<div class="ob-bar" role="progressbar" aria-label="How far through" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + obProgress() + '"><i style="width:' + obProgress() + '%"></i></div>') + "</div>";
  if(st === "own") return ownPage(top, mv);
  if(st === "done") return obDone();
  if(st === "deck") return obDeckPage(top, mv);
  if(OBQ[st]){
    const q = OBQ[st], on = o.a[st];
    return '<section class="ob ob-q' + mv + '">' + top + (q.said ? '<p class="ob-said">You said: ' + esc(q.said()) + "</p>" : "") + "<h1>" + q.q + '</h1><p class="ob-why" id="ob-why">' + q.why + '</p><div class="ob-opts' + (q.cols ? " c" + q.cols : "") + '">' +
      q.o().map(x => '<button class="ob-choice" data-act="ob-ans" data-q="' + st + '" data-v="' + x[0] + '" aria-pressed="' + (on === x[0]) + '">' + (x[3] || "") + "<span><b>" + esc(x[1]) + "</b>" + (x[2] ? "<small>" + esc(x[2]) + "</small>" : "") + "</span></button>").join("") +
      '</div><p class="ob-tip"><b>Tip:</b> ' + q.tip + '</p><div class="ob-foot"><button class="btn ghost ob-skip" data-act="ob-skip">' + (on ? "Next" : "Skip") + "</button></div></section>";
  }
  return '<section class="ob ob-hello' + mv + '">' + PLOT_ART + '<h1>What shall we grow?</h1><p class="ob-lead">Get a plan for your plot in about two minutes: what to grow, and when to sow, plant and pick. You can change it all later.</p>' +
    '<div class="ob-ways"><button class="ob-way" data-act="ob-start" data-v="crops"><b>Swipe through some crops</b><span>Pick what you like to eat first</span></button><button class="ob-way alt" data-act="ob-start" data-v="questions"><b>Answer a few questions</b><span>Then see only the crops that suit you</span></button></div>' +
    '<button class="linkish ob-ownlink" data-act="ob-own">Grown for years? Set it up your way</button>' +
    '<p class="small muted ob-more"><button class="linkish" data-act="example">See an example plan</button> · <button class="linkish" data-act="start-guide">How it works</button> · <button class="linkish" data-act="file-open">Open a plan file</button>' + (SYNC.url ? ' · <button class="linkish" data-act="join-open">Use a plan from my other device</button>' : "") + "</p></section>";
}
function obDeckPage(top, mv){
  const o = W.ob, d = obDeck(), i = o.seen.length, go = o.order === "crops" ? "Next: four quick questions" : "Make my plan";
  if(i >= d.length) return '<section class="ob ob-q' + mv + '">' + top + "<h1>" + (o.picks.length ? "Good choices" : "Nothing took your fancy?") + '</h1><p class="ob-why">' + (o.picks.length ? "You’ve picked " + plural(o.picks.length, "crop") + ". Add more now, or any time later." : "No problem. Have a look through the full list, or carry on and choose later.") + "</p>" +
    '<div class="ob-picks">' + o.picks.map(id => '<span><i class="dot fam-' + CROP[id].fam + '"></i>' + esc(CROP[id].name) + "</span>").join("") + "</div>" +
    '<button class="btn" data-act="ob-allcrops">See all the crops</button><details class="ob-pairs"' + keep("ob-pairs") + "><summary>Good pairs to grow together</summary>" + obCombos() + "</details>" +
    '<div class="ob-foot">' + (i ? '<button class="btn ghost" data-act="ob-undo">Undo the last card</button>' : "") + '<button class="btn primary big" data-act="ob-next">' + go + "</button></div></section>";
  return '<section class="ob ob-q ob-deck' + mv + '">' + top + "<h1>" + (o.order === "crops" ? "What do you like to eat?" : "These suit your plot") + '</h1><p class="ob-why" id="ob-why">Swipe right to grow it, left if it’s not for you.</p><div class="deck">' + (d[i + 1] ? obCard(d[i + 1], true) : "") + obCard(d[i]) + "</div>" +
    '<div class="dk-acts"><button class="btn big" data-act="ob-no">Not for me</button><button class="btn" data-act="ob-undo"' + (i ? "" : " disabled") + '>Undo</button><button class="btn primary big" data-act="ob-yes">Grow it</button></div>' +
    '<div class="ob-foot"><span class="small muted">' + o.picks.length + " picked, " + (d.length - i) + ' to go</span><button class="btn ghost" data-act="ob-next">' + (o.picks.length ? "That’s enough" : "Skip") + "</button></div></section>";
}
/* one card: right = grow it. `obBusy` stops a double tap or a quick second swipe taking the next card too */
let obBusy = false;
function obPick(yes){
  const o = W && W.ob, c = $("#dk-card"); if(obBusy || !o || !c) return; obBusy = true; const id = c.dataset.crop, on = obOn();
  const done = () => { obBusy = false; if(W && W.ob === o && o.step === "deck" && view === "start"){ o.seen.push(id); o.picks = o.picks.filter(x => x !== id); if(yes) o.picks.push(id); render(); obCardNext(on); } };
  if(calm()) return done();
  c.style.transition = "transform .2s ease-in"; c.querySelector(yes ? ".yes" : ".no").style.opacity = 1; c.style.transform = "translateX(" + (yes ? 130 : -130) + "%) rotate(" + (yes ? 14 : -14) + "deg)"; setTimeout(done, 190);
}
function obUndo(){ const o = W.ob, id = o.seen.pop(), on = obOn(); if(id) o.picks = o.picks.filter(x => x !== id); render(); obCardNext(on); }
function obAnswer(q, v, el){
  const o = W.ob, a = o.a; if(obBusy) return;
  if(a[q] !== v && o.order === "questions"){ o.seen = []; o.picks = []; }
  a[q] = v;
  if(q === "where" && v !== "intl"){ const r = REGIONS.find(x => x[0] === v); P.region = r[0]; delete P.zone; P.lf = P.year + "-" + r[2]; P.ff = P.year + "-" + r[3]; save(); }
  if(q === "zone"){ const z = ZONES.find(x => x[0] === +v); P.region = "intl"; P.zone = z[0]; P.lf = P.year + "-" + z[1]; P.ff = P.year + "-" + z[2]; save(); }
  $$(".ob-choice").forEach(b => b.setAttribute("aria-pressed", b === el));
  obBusy = true; setTimeout(() => { obBusy = false; if(W && W.ob === o && o.step === q && view === "start") obNext(); }, 140);
}
/* swiping: a crop card follows the finger; on a question, right goes back and left goes on once it's answered.
   Touches that start at the edge of the screen are left to the phone's own back gesture */
let SW = null, swMoved = false;
document.addEventListener("pointerdown", e => {
  swMoved = false; if(view !== "start" || !W || !W.ob || obBusy || e.button || $("#sheet")) return;
  if(!e.target.closest(".ob-q")) return;
  if(e.pointerType !== "mouse" && (e.clientX < 22 || e.clientX > innerWidth - 22)) return;
  const c = e.target.closest("#dk-card"); if(!c && (W.ob.step === "deck" || e.pointerType === "mouse")) return;
  SW = {id:e.pointerId, x:e.clientX, y:e.clientY, t:e.timeStamp, dx:0, c};
});
document.addEventListener("pointermove", e => {
  if(!SW || e.pointerId !== SW.id) return; SW.dx = e.clientX - SW.x; if(Math.abs(SW.dx) > 8) swMoved = true;
  if(SW.c){ SW.c.style.transition = "none"; SW.c.style.transform = "translateX(" + SW.dx + "px) rotate(" + SW.dx / 20 + "deg)"; SW.c.querySelector(".yes").style.opacity = clamp(SW.dx / 80, 0, 1); SW.c.querySelector(".no").style.opacity = clamp(-SW.dx / 80, 0, 1); }
});
function swEnd(e){
  if(!SW || e.pointerId !== SW.id) return; const s = SW; SW = null; const dx = e.type === "pointercancel" ? 0 : s.dx, fast = Math.abs(dx) > 35 && e.timeStamp - s.t < 220;
  if(s.c){ if(!s.c.isConnected) return; if(Math.abs(dx) > 85 || fast) obPick(dx > 0); else { s.c.style.transition = calm() ? "none" : "transform .2s"; s.c.style.transform = ""; $$(".dk-stamp", s.c).forEach(x => { x.style.opacity = 0; }); } return; }
  if(Math.abs(dx) < 70 || Math.abs(e.clientY - s.y) > 60 || view !== "start" || !W || !W.ob) return;
  if(dx > 0) history.back(); else if(W.ob.a[W.ob.step]) obNext();
}
document.addEventListener("pointerup", swEnd); document.addEventListener("pointercancel", swEnd);
document.addEventListener("click", e => { if(swMoved && view === "start"){ swMoved = false; e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener("keydown", e => { if(view !== "start" || $("#sheet") || !$("#dk-card") || e.altKey || e.metaKey || e.ctrlKey) return; if(e.key === "ArrowRight") obPick(true); else if(e.key === "ArrowLeft") obPick(false); });
/* what a set of crops comes to: kilos, and the space at the busiest month (crops overlap through the year) */
function obStats(ids){
  const mids = MON.map((_, i) => midsOf(i)), need = mids.map(l => l.map(() => 0)); let kg = 0;
  ids.forEach(id => { const c = CROP[id]; if(!c || c.gm) return; const a = defaultAmount(c), r = amountPlan(c, a); kg += r.kg || 0;
    sowingsFor(newPlant(id), r.sowings || 1).forEach(q => { const d = datesOf(q); mids.forEach((l, m) => l.forEach((mid, j) => { if(d.in <= mid && mid < d.clear) need[m][j] += r.each; })); }); });
  return {kg, peak:Math.max(...need.flat())};
}
/* pairs that grow well together or one after the other */
function obCombos(){
  const o = W.ob, has = id => o.picks.includes(id);
  return '<p class="small muted" style="margin:6px 0 10px">Crops that grow well together, or one straight after the other in the same space. Tap to add or remove the pair.</p><div class="combo-list">' +
    COMBOS.filter(x => x[3].every(id => CROP[id])).map(x => { const on = x[3].every(has); return '<button class="combo" data-act="ob-combo" data-c="' + x[0] + '" aria-pressed="' + on + '"><span class="combo-h"><b>' + esc(x[1]) + '</b><small>' + (x[2] === "after" ? "one after the other" : "together") + "</small></span><span class=\"combo-dots\">" + x[3].map(id => '<i class="dot fam-' + CROP[id].fam + '"></i>').join("") + '</span><span class="small">' + esc(x[4]) + "</span></button>"; }).join("") + "</div>";
}
function obMake(){
  const o = W.ob, a = o.a; P.people = +a.people || 2; setGoal({people:P.people});
  P.indoors = true; P.cover = a.cover || "sill"; if(a.cover === "gh") P.coverSize = +a.ghsize || 3; else delete P.coverSize;
  P.stock = trayStock(obTrays(a)); makeBeds(obBedRows(a));
  P.wants = []; P.plants = []; o.picks.forEach(id => ensureWant(id));
  /* a couple of pots can't feed a family: cut the portions to what fits */
  if(a.space === "pots" && o.picks.length){ const f = obBedArea() * 0.95 / obStats(o.picks).peak; if(f < 1) P.wants.forEach(w => { w.amt.por = Math.max(1, Math.floor(w.amt.por * f)); }); }
  fillAll(); P.setupDone = true; save(); obGo("done");
}
const listWords = l => l.length > 1 ? l.slice(0, -1).join(", ") + " and " + l[l.length - 1] : l[0] || "";
/* something useful to do this week, whatever the month: real sowings first, then getting ready */
function weekIdeas(){
  const m = parse(today).getMonth(), winter = [10, 11, 0, 1].includes(m), pots = P.beds.length && P.beds.every(b => b.pot), out = [];
  allJobs().filter(j => !j.done && j.week === thisWeek && (j.kind === "sow" || j.kind === "plant")).slice(0, 2).forEach(j => out.push(j.text));
  if(m < 3 && P.plants.some(p => /^potato/.test(p.crop) && !started(p) && datesOf(p).sow > today)) out.push("Buy seed potatoes and stand them in an egg box somewhere light and cool, so they sprout");
  out.push(pots ? "Put your pots where they’ll get the most sun, and get some peat-free compost" : winter ? "Cover one bed with cardboard and compost, ready for spring" : "Clear one bed and cover it with compost, ready to plant");
  out.push(winter ? "Look through your seeds and order what you’re missing" : "Check you have the seeds for your next sowing");
  return out.slice(0, 3);
}
function obNotes(){
  const a = W.ob.a, ids = P.wants.map(w => w.crop), names = l => listWords(l.map(id => lname(CROP[id]).replace(/^(potatoes), (.*)$/, "$2 $1"))), n = [];
  if(a.space === "pots"){
    const big = ids.filter(id => !POT_OK.includes(id)); if(big.length) n.push("<b>Better in the ground:</b> " + esc(names(big)) + ". They’re in your plan, but they’ll struggle in a pot.");
    if(ids.length > 4) n.push("<b>Two pots hold about three or four crops at a time.</b> Start with your favourites. We’ve kept the amounts small to suit.");
  } else {
    const need = Math.max.apply(null, spaceByMonth()), have = totalArea(); if(need > have * 1.05) n.push("<b>That’s a lot for your space.</b> At the busiest time it needs " + areaTxt(need) + " and you have " + areaTxt(have) + ". The Crops tab helps you trim it.");
  }
  const late = ids.filter(id => { const ps = P.plants.filter(p => p.crop === id); return ps.length && ps.every(nextYear); });
  if(late.length) n.push("<b>Too late to start in " + P.year + ":</b> " + esc(names(late)) + ". " + (late.length === 1 ? "It’s" : "They’re") + " planned for next year. If you’ve already got some growing, open the crop on Crops and tell the planner.");
  P.plants.filter(p => CROP[p.crop].perennial).forEach(p => n.push("<b>" + esc(CROP[p.crop].name) + "</b> " + (p.crop === "rhubarb" ? "stays" : "stay") + " put for years, so give " + (p.crop === "rhubarb" ? "it" : "them") + " a corner of " + (p.crop === "rhubarb" ? "its" : "their") + " own. " + firstPick(p)));
  if(a.cover === "gh" && !ids.includes("cucumbers")) n.push('<b>Your greenhouse</b> could grow cucumbers in summer. <button class="btn small" data-act="ob-add" data-crop="cucumbers">Add cucumbers</button>');
  return n;
}
function obDone(){
  const ws = P.wants || [], n = P.beds.length, pots = P.beds.some(b => b.pot), next = allJobs().filter(j => !j.done && j.week > thisWeek).sort(byDate).slice(0, 2), notes = obNotes();
  return '<section class="ob ob-done"><h1>Your plan’s started</h1><div class="ob-nums"><span><b>' + ws.length + "</b>" + (ws.length === 1 ? "crop" : "crops") + "</span><span><b>" + n + "</b>" + (pots ? "pots or growbags" : (n === 1 ? "bed" : "beds") + ", " + (inFeet() ? areaTxt(totalArea()) : Math.round(totalArea()) + " m²")) + "</span><span><b>" + obTrays(W.ob.a) + "</b>seed trays fit</span></div>" +
    '<div class="card ob-first"><h3>To do this week</h3><ul class="plain">' + weekIdeas().map(x => "<li>" + esc(x) + "</li>").join("") + "</ul>" + (next.length ? '<p class="small muted" style="margin-top:8px">Coming up: ' + next.map(j => fmtY(j.week) + ", " + esc(j.text.charAt(0).toLowerCase() + j.text.slice(1))).join("; ") + ".</p>" : "") + "</div>" +
    (ws.length ? '<div class="ob-picks">' + ws.map(w => '<span><i class="dot fam-' + CROP[w.crop].fam + '"></i>' + esc(CROP[w.crop].name) + "</span>").join("") + "</div>" : '<p class="ob-why">No crops yet. Choose some whenever you’re ready.</p>') +
    (notes.length ? '<div class="card ob-notes"><h3>Worth knowing</h3><ul class="plain">' + notes.map(x => "<li>" + x + "</li>").join("") + "</ul></div>" : "") +
    '<p class="small muted">The rest can wait. <b>Getting started</b>, on This week, has it as a short list for whenever suits.</p>' +
    '<div class="ob-foot"><button class="btn big" data-act="tour">Show me around</button><button class="btn primary big" data-act="ob-finish">' + (ws.length ? "Take me to my plan" : "Choose some crops") + "</button></div></section>";
}
/* ---------- set it up your way: everything on one page, for people who know their plot ---------- */
const OWN_COVER = [["sill", "Only a windowsill"], ["frame", "A cold frame"], ["gh1", "A small greenhouse, room for one"], ["gh3", "A greenhouse, room for two or three"], ["gh6", "A big greenhouse, room for four to six"], ["gh9", "A polytunnel"]];
const OWN_STATE = [[5, "Ready to plant"], [0, "Needs clearing"], [6, "Crops in it now"]];
const ownState = () => W.ob.own = W.ob.own || {reg:P.region === "intl" && P.zone ? "z" + P.zone : P.region || "", lf:P.lf, ff:P.ff, people:P.people || 2, beds:[{n:6, len:1.8, wid:1.2, prep:5}], cover:"sill", stock:{cd60:2, hr20:2, pot7:12}, crops:"", fix:{}};
/* the pasted list, with any answers to "which crop is this?" */
function ownRows(){
  const w = ownState(), out = readList(w.crops);
  out.forEach(r => { if(!r.crop && w.fix[r.line]) r.crop = w.fix[r.line]; });
  return out;
}
function ownFound(){
  const rows = ownRows(), ok = Array.from(new Set(rows.filter(r => r.crop).map(r => r.crop).concat(W.ob.picks))), no = rows.filter(r => !r.crop);
  return '<div id="own-found">' + (ok.length ? '<p class="small muted" style="margin:10px 0 6px">' + plural(ok.length, "crop") + ':</p><div class="ob-picks">' + ok.map(id => { const vs = []; rows.forEach(r => { if(r.crop === id && r.variety && !vs.some(v => sameName(v, r.variety))) vs.push(r.variety); }); return '<span><i class="dot fam-' + CROP[id].fam + '"></i><span>' + esc(CROP[id].name) + (vs.length ? " <small>" + esc(vs.join(", ")) + "</small>" : "") + "</span></span>"; }).join("") + "</div>" : "") +
    (no.length ? '<p class="small muted" style="margin:10px 0 0">If it isn’t in the list, leave it out: you can add it from its seed packet afterwards.</p>' : "") +
    no.map(r => '<label class="own-fix"><span>' + (r.known ? "“" + esc(r.line) + "” isn’t in our guide yet. Is it close to one of these?" : "Which crop is “" + esc(r.line) + "”?") + '</span><select data-ownfix="' + esc(r.line) + '"><option value="">Leave it out</option>' + CROPS.filter(c => !c.gm).sort((x, y) => x.name.localeCompare(y.name)).map(c => '<option value="' + c.id + '">' + esc(c.name) + "</option>").join("") + "</select></label>").join("") + "</div>";
}
const ownArea = () => areaTxt(ownState().beds.reduce((t, b) => t + b.n * b.len * b.wid, 0)) + " in all";
function ownPage(top, mv){
  const w = ownState(), opt = (l, v) => l.map(x => '<option value="' + x[0] + '"' + (String(x[0]) === String(v) ? " selected" : "") + ">" + esc(x[1]) + "</option>").join("");
  const num = (k, label, v, extra) => '<label>' + label + '<input type="number" inputmode="decimal" data-own="' + k + '" value="' + v + '"' + (extra || ' min="0"') + "></label>";
  return '<section class="ob ob-own' + mv + '">' + top + '<h1>Set it up your way</h1><p class="ob-why">All on one page. Leave anything as it is and change it later.</p>' +
    '<div class="card"><h3>Frost dates</h3><label>Start from an area<select data-own="reg"><option value="">Choose an area or zone</option><optgroup label="UK">' + opt(REGIONS.filter(r => r[0] !== "custom"), w.reg) + '</optgroup><optgroup label="Outside the UK">' + opt(ZONES.map(z => ["z" + z[0], "Zone " + z[0] + ": " + z[3]]), w.reg) + '</optgroup></select></label><div class="grid2"><div class="field"><label for="' + dLabel("own-lf") + '">Last frost in spring</label>' + dateField("own-lf", w.lf) + '</div><div class="field"><label for="' + dLabel("own-ff") + '">First frost in autumn</label>' + dateField("own-ff", w.ff) + "</div></div></div>" +
    '<div class="card"><div class="own-h"><h3>Beds</h3>' + unitSeg() + "</div>" + w.beds.map((b, i) => '<div class="own-bed">' + num("n|" + i, "How many", b.n, ' min="0" max="60" step="1"') + num("len|" + i, "Long (" + unit() + ")", shown(b.len), ' min="0.3" max="100" step="0.1"') + num("wid|" + i, "Wide (" + unit() + ")", shown(b.wid), ' min="0.3" max="33" step="0.1"') + '<label class="own-prep">How are they?<select data-own="prep|' + i + '">' + opt(OWN_STATE, b.prep) + '</select></label><button class="btn ghost" data-act="own-bed-del" data-i="' + i + '" aria-label="Remove these beds">Remove</button></div>').join("") + '<div class="own-beds-foot"><span id="own-area">' + ownArea() + '</span><button class="btn" data-act="own-bed-add">+ Beds of another size</button></div></div>' +
    '<div class="card"><h3>Starting seeds</h3><label>Somewhere under cover<select data-own="cover">' + opt(OWN_COVER, w.cover) + '</select></label><div class="own-three">' + num("cd60", "60-cell trays", w.stock.cd60) + num("hr20", "20-cell trays", w.stock.hr20) + num("pot7", "7 cm pots", w.stock.pot7) + "</div></div>" +
    '<div class="card"><h3>Crops</h3><label>Type or paste a list, or your seed order<textarea data-own="crops" rows="5" placeholder="Leeks&#10;Charlotte potatoes&#10;Little Gem lettuce, 500 seeds">' + esc(w.crops) + "</textarea></label>" + ownFound() + '<button class="btn" data-act="ob-allcrops" style="margin-top:10px">Pick from the full list</button><div class="own-three" style="margin-top:12px">' + num("people", "People to feed", w.people, ' min="1" max="20" step="1"') + "</div></div>" +
    '<div class="ob-foot"><button class="btn big" data-act="own-empty">Start with an empty plan</button><button class="btn primary big" data-act="own-make">Make my plan</button></div></section>';
}
function ownInput(t, done){
  const w = ownState(); if(t.dataset.ownfix != null){ w.fix[t.dataset.ownfix] = t.value; $("#own-found").outerHTML = ownFound(); return; }
  const [k, i] = t.dataset.own.split("|");
  if(k === "crops"){ w.crops = t.value; $("#own-found").outerHTML = ownFound(); }
  else if(i != null){ const v = +t.value || 0; w.beds[i][k] = k === "n" ? clamp(Math.round(v), 0, 60) : k === "len" ? clamp(typed(v), 0, 30) : k === "wid" ? clamp(typed(v), 0, 10) : v; $("#own-area").textContent = ownArea(); }
  else if(k === "cover") w.cover = t.value;
  else if(k === "people") w.people = clamp(Math.round(+t.value || 1), 1, 20);
  else if(k === "reg"){ if(!done) return; w.reg = t.value; const z = /^z/.test(t.value) && ZONES.find(x => x[0] === +t.value.slice(1)), r = z || REGIONS.find(x => x[0] === t.value); if(r){ w.lf = P.year + "-" + (z ? r[1] : r[2]); w.ff = P.year + "-" + (z ? r[2] : r[3]); render(); } }
  else w.stock[k] = Math.max(0, Math.round(+t.value || 0));
}
/* keep the dates on the page before it's redrawn */
const ownKeep = () => { const w = ownState(), l = $("#own-lf"), f = $("#own-ff"); if(l) w.lf = l.value; if(f) w.ff = f.value; return w; };
function ownMake(empty){
  const w = ownKeep(); if(!w.lf || !w.ff || w.lf >= w.ff){ toast("Check your frost dates: the spring one comes first"); return; }
  const beds = w.beds.filter(b => b.n > 0); if(!empty && beds.some(b => b.len < 0.3 || b.wid < 0.3)){ toast("Give each bed a length and width, in " + unitWord()); return; }
  const z = /^z/.test(w.reg), r = REGIONS.find(x => x[0] === w.reg), rows = empty ? [] : ownRows(), missed = Array.from(new Set(rows.filter(x => !x.crop).map(x => x.line))), picks = empty ? [] : W.ob.picks.slice();
  const same = r && w.lf === P.year + "-" + r[2] && w.ff === P.year + "-" + r[3];
  if(z){ P.region = "intl"; P.zone = +w.reg.slice(1); } else { P.region = same ? w.reg : "custom"; delete P.zone; }
  P.lf = w.lf; P.ff = w.ff; P.people = w.people; setGoal({people:w.people, exp:(P.goals || {}).exp || "lots"});
  P.indoors = true; P.cover = w.cover.slice(0, 2) === "gh" ? "gh" : w.cover; if(P.cover === "gh") P.coverSize = +w.cover.slice(2); else delete P.coverSize;
  P.stock = Object.assign({}, w.stock); makeBeds(empty ? [] : beds); P.wants = []; P.plants = [];
  addRows(rows.filter(x => x.crop)); if(missed.length) P.leftOut = missed; else delete P.leftOut;
  picks.forEach(id => ensureWant(id));
  P.tick = Object.assign(P.tick || {}, {trays:true}, empty ? {} : {beds:true}); if(empty) P.hideSteps = true;
  if(P.beds.length) fillAll(); else P.wants.forEach(x => replanCrop(x.crop));
  P.setupDone = true; save(); W = null; go(empty ? "garden" : beds.some(b => b.prep === 6) ? "todo" : "crops");
  toast(empty ? "An empty plan. Add beds and crops in any order." : "Your plan’s ready" + (missed.length ? ". Left out: " + missed.slice(0, 3).join(", ") + (missed.length > 3 ? " and " + (missed.length - 3) + " more" : "") : ""));
}

/* ---------- a short tour of the tabs, after the first visit ---------- */
let TOUR = null;
const TOURS = [["todo", "This week", "Your jobs each week: what to sow, plant out, pick and clear. Tick them off as you go. First up is Getting started: the few things that finish setting up your plan."],
  ["garden", "My plot", "What’s in each bed, month by month. On a phone, tap a bed and swipe to walk round the plot. On a computer, draw your plot to scale."],
  ["crops", "Crops", "What you’re growing and how much. Tap Change amounts on any crop, or add more."],
  ["plan", "My plan", "Your goals, beds, seed trays, seed order and reminders in one place, with the settings underneath."],
  ["plan", "When you’re ready, there’s more", "Regular reminders for jobs like watering and turning the compost, using the planner on your phone and computer, backing up your plan, and changing its colours: all in My plan, under Settings. On Crops you can add your seed order and log harvests, and My plot shows gaps to fill."]];
function tourCard(){ if(TOUR == null) return ""; const t = TOURS[TOUR]; return '<div class="tour" role="dialog" aria-label="Tour"><p class="small muted">' + (TOUR + 1) + " of " + TOURS.length + "</p><h3>" + t[1] + "</h3><p>" + t[2] + '</p><div class="row"><button class="btn small ghost" data-act="tour-end">' + (TOUR === TOURS.length - 1 ? "Close" : "Skip") + '</button><span style="flex:1"></span>' + (TOUR > 0 ? '<button class="btn small" data-act="tour-go" data-i="' + (TOUR - 1) + '">Back</button>' : "") + (TOUR < TOURS.length - 1 ? '<button class="btn small primary" data-act="tour-go" data-i="' + (TOUR + 1) + '">Next</button>' : '<button class="btn small primary" data-act="tour-end">Got it</button>') + "</div></div>"; }
function tourGo(i){ TOUR = i; view = TOURS[i][0]; render(); scrollTo(0, 0); if(i === TOURS.length - 1){ const h = $(".set-h"); if(h) h.scrollIntoView({block:"start", behavior:calm() ? "auto" : "smooth"}); } try{ history.replaceState(navState(), ""); }catch(e){} }

function finishSetup(){ if(!(W && W.quick)){ P.tick = Object.assign(P.tick || {}, {beds:true, prep:true, trays:true}); } P.setupDone = true; save(); W = null; closeSheet(); view = "crops"; render(); wantsSheet(); }
/* quick start: where you are, and roughly how many beds; everything else waits for "Next steps" */
function quickSpace(){
  W = Object.assign(W || {}, {quick:true}); const q = W.q = W.q || {n:6, size:0, prep:5};
  sheet("Roughly how much space?", '<div class="steps"><i class="on"></i><i class="on"></i></div><p style="margin-bottom:14px">A guess is fine: you can measure and change everything later.</p>' +
    '<p class="label" style="margin-bottom:8px">How many beds?</p><div class="stepper qs-n"><button class="btn" data-act="qs-n" data-d="-1" aria-label="One fewer">−</button><b id="qs-n">' + q.n + '</b><button class="btn" data-act="qs-n" data-d="1" aria-label="One more">+</button></div>' +
    '<p class="label" style="margin:16px 0 8px">About how big?</p><div class="chips">' + SIZES.map((z, i) => '<button class="chip" data-act="qs-size" data-i="' + i + '" aria-pressed="' + (q.size === i) + '">' + z[0] + " <small>" + z[1] + " × " + z[2] + " m</small></button>").join("") + "</div>" +
    '<p class="label" style="margin:16px 0 8px">Are they ready to plant?</p><div class="chips">' + [[5, "Yes, mostly"], [0, "Not yet: they need clearing"]].map(x => '<button class="chip" data-act="qs-prep" data-v="' + x[0] + '" aria-pressed="' + (q.prep === x[0]) + '">' + x[1] + "</button>").join("") + "</div>" +
    '<p class="small muted" style="margin-top:14px">No beds yet, just an open plot? Pick how many 6 × 4 ft beds you’d like to make: it’s a good way to plan the layout.</p>',
    '<button class="btn" data-act="quick">Back</button><span style="flex:1"></span><button class="btn primary" data-act="qs-done">Next: choose crops</button>');
}
function quickBeds(){
  const q = W.q, z = SIZES[q.size]; P.sections = []; P.beds = []; P.plants = P.plants.filter(p => !p.bed);
  for(let i = 0; i < q.n; i++){ if(i % 6 === 0) P.sections.push({id:uid("s"), name:"Section " + (P.sections.length + 1)}); const sec = P.sections[P.sections.length - 1]; const b = {id:uid("b"), section:sec.id, name:nextBedName(sec), len:z[1], wid:z[2], parts:Math.max(1, Math.round(z[1] / SLICE)), cover:false, sun:"full"}; if(q.prep !== 5) b.prep = q.prep; P.beds.push(b); }
  P.stage = q.prep === 5 ? 3 : 1; P.quick = true;
}
/* after a quick start: the rest of the set-up, one step at a time, whenever suits */
function nextSteps(){
  const t = P.tick || {}, ws = P.wants || [], pots = P.beds.length && P.beds.every(b => b.pot), them = pots ? "pots" : "beds";
  /* what the first visit has already asked (trays, people) isn't asked again. Pots need no map or sizes, and the map is a job for a computer */
  return [
    ["wants", "Choose what to grow", "done when you’ve picked some crops", ws.length > 0, "wants"],
    ["goals", "Say what you want from your plot", "the most food, saving money, keeping it easy…", !!t.goals || aims().length > 0, "goals-edit"],
    ["place", "Put your crops in " + them, "when the amounts look right", placing() || !!t.place, "fill"],
    !pots && ["beds", "Check your beds", "their size, how ready they are and what’s growing now", !!(t.beds || t.prep) || P.plants.some(p => p.existing), "beds-edit"],
    !pots && !phone() && ["map", "Draw your plot on the map", "move the beds to where they really are", !!t.map, "nav-map"],
    ["seeds", "Add your seed order", "once you’ve bought seeds", !!t.seeds || ws.some(w => w.seeds || (w.packets || []).length), "seed-order"],
    ["remind", "Get a weekly reminder on your phone", "a calendar alert with each week’s jobs", !!t.remind, "remind"]
  ].filter(x => x && !(x[0] === "wants" && x[3]));
}
const tick = k => { P.tick = Object.assign(P.tick || {}, {[k]:true}); };
function stepsCard(){
  if(P.hideSteps) return ""; const st = nextSteps(), done = st.filter(x => x[3]).length; if(done === st.length) return "";
  return '<div class="card steps-card"><div class="card-h"><h3>Getting started</h3><span class="small muted">' + done + " of " + st.length + ' done</span></div><p class="small muted" style="margin-bottom:6px">Your first to-do list: setting up your plan. Each one ticks itself off when you do it.</p><ul class="jobs gs-list">' +
    st.map(x => '<li class="job' + (x[3] ? " done" : "") + '"><input type="checkbox" id="gs-' + x[0] + '" data-gs="' + x[0] + '"' + (x[3] ? " checked" : "") + (x[0] === "wants" && x[3] ? " disabled" : "") + ' aria-label="' + esc(x[1]) + ' done"><span class="lbl"><button class="linkish gs-go" data-act="' + x[4] + '">' + esc(x[1]) + '</button><span class="meta">' + esc(x[2]) + "</span></span></li>").join("") +
    '</ul><button class="btn small ghost" data-act="steps-hide" style="margin-top:6px">Hide this list</button></div>';
}
/* the guide: a quick start and a longer walk-through (data/guide.js) */
let helpTab = "quick";
function viewHelp(){
  const G = window.GUIDE || {quick:[], full:[]};
  return '<button class="back-link" data-act="back" data-parent="' + (P.setupDone ? "todo" : "start") + '">← Back</button><div class="hero"><div><p class="eyebrow">Guide</p><h1>How to use the planner</h1></div></div>' +
    '<div class="seg" style="margin-bottom:14px"><button data-act="help-tab" data-t="quick" aria-pressed="' + (helpTab === "quick") + '">Quick start</button><button data-act="help-tab" data-t="full" aria-pressed="' + (helpTab === "full") + '">Full guide</button></div>' +
    (helpTab === "quick" ? '<div class="card"><ol class="guide-steps">' + G.quick.map(x => "<li><b>" + x[0] + "</b><p>" + x[1] + "</p></li>").join("") + "</ol></div>"
      : '<div class="guide-full">' + G.full.map((x, i) => '<details class="card guide-sec"' + (i === 0 ? " open" : "") + "><summary><h3>" + x[0] + "</h3></summary>" + x[1] + "</details>").join("") + "</div>") +
    (P.setupDone ? '<div class="card"><p style="margin-bottom:10px">Want a quick look round? The tour shows what each tab is for, then the extras in My plan.</p><button class="btn primary" data-act="tour">Take the tour</button></div>' : '<div class="card"><p style="margin-bottom:10px">Ready to try it?</p><button class="btn primary" data-act="start">Start planning</button></div>') +
    (WD("about") ? '<div class="card about-card" id="about"><h3>' + esc(WD("aboutTitle") || "About") + "</h3>" + WD("about") + "</div>" : "") + privacyCard() +
    (FB_URL ? '<div class="card"><h3>Tell us what you think</h3><p class="small" style="margin:4px 0 10px">Something not working, or an idea for the planner? Every message is read.</p><div class="row"><button class="btn" data-act="feedback" data-k="bug">Report a problem</button><button class="btn" data-act="feedback" data-k="idea">Suggest a feature</button></div>' + kofiLine() + "</div>" : KOFI ? '<div class="card">' + kofiLine() + "</div>" : "");
}
function example(){
  const y = P.year; if(!P.sections.length) P.sections.push({id:uid("s"), name:"Section 1"});
  const b = {id:uid("b"), section:P.sections[0].id, name:"Huw’s one-bed plan", len:2.4, wid:1.2, parts:2, cover:false};
  const mk = (crop, part, dates) => ({id:uid("p"), crop, part, span:1, bed:b.id, month:monthOf(dates.sow || dates.plant), half:"a", yr:0, variety:"", dates, done:{}});
  change(() => {
    P.beds.push(b);
    P.plants.push(mk("radish", 0, {sow:y + "-03-08", clear:y + "-05-24"}), mk("bean-bush", 0, {sow:y + "-04-26", plant:y + "-06-01", clear:y + "-08-30"}), mk("spinach", 0, {sow:y + "-08-02", plant:y + "-09-06", clear:y + "-12-20"}), mk("lettuce", 1, {sow:y + "-03-01", plant:y + "-04-05", clear:y + "-06-14"}), mk("beetroot", 1, {sow:y + "-06-21", clear:y + "-10-25"}), Object.assign(mk("garlic", 1, {sow:y + "-11-08", clear:(y + 1) + "-07-04"}), {month:11}));
    P.setupDone = true; if(!P.region) P.region = "wales"; upgrade(P);
  }, null);
  W = null; closeSheet(); view = "garden"; gardenMonth = y + "-04-15"; render(); pushNav();
  toast("Huw’s one-bed plan added. Tap a crop to see why it goes there.");
}

/* ---------- files ---------- */
const LINK = {handle:null, name:"", ok:false};
function planFile(){ return new Blob([JSON.stringify(P, null, 1)], {type:"application/json"}); }
async function deliver(blob, name){
  /* calendar files: open them, so a phone offers to add the events (sharing the file doesn't on an iPhone) */
  if(blob.type === "text/calendar" && matchMedia("(pointer:coarse)").matches){ const u = URL.createObjectURL(blob); location.href = u; setTimeout(() => URL.revokeObjectURL(u), 60000); return; }
  const f = new File([blob], name, {type:blob.type});
  if(matchMedia("(pointer:coarse)").matches && navigator.canShare && navigator.canShare({files:[f]})){ try{ await navigator.share({files:[f]}); return; }catch(e){ if(e.name === "AbortError") return; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function openFile(){ const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json"; inp.onchange = async () => { const f = inp.files[0]; if(!f) return; let d; try{ d = JSON.parse(await f.text()); }catch(e){ d = null; } let msg = "Opened " + f.name;
  if(d && d.app === "allotment-planner"){ const r = fromAdvanced(d); d = r.plan; msg = "Brought in " + r.n + " crops from the advanced planner" + (r.skipped.length ? " (left out: " + r.skipped.join(", ") + ")" : ""); }
  if(!d || d.app !== APP){ toast("That file isn’t a plan from this planner"); return; }
  UNDO.push(JSON.stringify(P)); P = upgrade(d); P.setupDone = true; W = null; save(); closeSheet(); view = "todo"; render(); toast(msg, true); }; inp.click(); }
const FROM_LIB = {"broad-beans":"bean-broad","peas":"peas","french-beans":"bean-bush","runner-beans":"bean-runner","lettuce":"lettuce","lambs-lettuce":"lettuce","spinach":"spinach","chard":"chard","rocket":"rocket","oriental-leaves":"mustards","pak-choi":"pak-choi","chicory":"chicory","onions":"onions-seed","onions-ow":"onions-seed","onion-sets":"onions-sets","onion-sets-autumn":"onions-sets","shallots":"shallots","spring-onions":"spring-onion","leeks":"leeks","garlic":"garlic","cabbage":"cabbage-summer","cauliflower":"cauliflower","calabrese":"calabrese","psb":"psb-early","sprouts":"sprouts","flower-sprouts":"sprouts","kale":"kale","cavolo-nero":"kale","kohlrabi":"kohlrabi","turnip":"turnips","swede":"swede","radish":"radish","beetroot":"beetroot","carrots":"carrots","parsnips":"parsnips","salsify":"salsify","scorzonera":"salsify","celeriac":"celeriac","celery":"celery","fennel":"fennel","potato-first":"potato-early","potato-second":"potato-second","potato-main":"potato-main","tomatoes":"tomatoes","peppers":"peppers","chillies":"peppers","aubergine":"aubergine","courgette":"courgettes","cucumber":"cucumbers","melon":"cucumbers","squash":"squash-winter","pumpkin":"squash-winter","sweetcorn":"sweetcorn","oca":"oca","basil":"basil","parsley":"parsley","coriander":"coriander","dill":"dill"};
function fromAdvanced(d){
  const s = d.settings || {}, y = +(s.lastFrost || "").slice(0, 4) || planYear();
  const plan = {app:APP, v:2, name:(d.meta && d.meta.name) || "My plot", region:"custom", lf:s.lastFrost || y + "-" + REF_LF, ff:s.firstFrost || y + "-" + REF_FF, year:y, people:2, sections:[], beds:[], plants:[], setupDone:true};
  const beds = Object.values(d.beds || {}).sort((a, b) => (a.order || 0) - (b.order || 0));
  beds.forEach(b => { const g = b.group || "Section 1"; let sec = plan.sections.find(x => x.name === g); if(!sec){ sec = {id:"s" + (plan.sections.length + 1), name:g}; plan.sections.push(sec); } plan.beds.push({id:b.id, section:sec.id, name:b.name, len:+b.length || 1, wid:+b.width || 1, parts:Math.max(1, Math.min(8, +b.strips || 1)), cover:b.type === "cover"}); });
  const skipped = new Set(); let n = 0;
  Object.values(d.plantings || {}).forEach(p => {
    const c = (d.crops || {})[p.crop] || {}; const id = FROM_LIB[c.lib || p.crop]; if(!id){ skipped.add(c.name || p.label || p.crop); return; }
    const b = (d.beds || {})[p.bed], parts = b ? Math.max(1, Math.min(8, +b.strips || 1)) : 1, strips = b ? Math.max(1, +b.strips || 1) : 1;
    const a = b ? Math.min(parts - 1, Math.floor((+p.s1 - 1) * parts / strips)) : 0, z = b ? Math.min(parts - 1, Math.floor((+p.s2 - 1) * parts / strips)) : 0;
    const dates = {}, done = {}; const map = {sow:"sow", plant:"plantOut", harvest:"harvestFrom", clear:"clearBy"};
    Object.entries(map).forEach(([k, v]) => { if(p[v]){ if((p.done || {})[k === "plant" ? "plantOut" : k]) done[k] = p[v]; else dates[k] = p[v]; } });
    if(!CROP[id].huw.tp || CROP[id].how === "direct"){ delete dates.plant; delete done.plant; }
    const variety = (/\(([^)]+)\)/.exec(c.name || "") || [])[1] || "";
    const first = p.sow || p.plantOut || p.clearBy;
    plan.plants.push({id:p.id, crop:id, month:first ? monthOf(first) : 3, half:"a", yr:first ? +first.slice(0, 4) - y : 0, bed:b ? b.id : "", part:a, span:z - a + 1, variety, dates, done, note:p.notes || ""}); n++;
  });
  return {plan, n, skipped:Array.from(skipped)};
}
function idb(){ return new Promise((res, rej) => { const r = indexedDB.open(APP, 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function kv(k, v){ try{ const db = await idb(); return await new Promise(res => { const tx = db.transaction("kv", v === undefined ? "readonly" : "readwrite"); const st = tx.objectStore("kv"); const q = v === undefined ? st.get(k) : v === null ? st.delete(k) : st.put(v, k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); }); }catch(e){ return undefined; } }
async function linkFile(){ try{ const h = await window.showSaveFilePicker({suggestedName:"allotment-plan.json", types:[{description:"Plan file", accept:{"application/json":[".json"]}}]}); LINK.handle = h; LINK.name = h.name; LINK.ok = true; await kv("link", h); await writeLinked(); render(); toast("Every change now saves into " + h.name); }catch(e){ if(e.name !== "AbortError") toast("Couldn’t link that file"); } }
let lT = 0; function saveLinkedSoon(){ if(LINK.handle && LINK.ok){ clearTimeout(lT); lT = setTimeout(writeLinked, 500); } }
async function writeLinked(){ try{ const w = await LINK.handle.createWritable(); await w.write(JSON.stringify(P, null, 1)); await w.close(); }catch(e){ LINK.ok = false; linkBanner(); } }
async function restoreLink(){ if(!window.showSaveFilePicker) return; const h = await kv("link"); if(!h || !h.queryPermission) return; LINK.handle = h; LINK.name = h.name; LINK.ok = (await h.queryPermission({mode:"readwrite"})) === "granted"; if(LINK.ok){ try{ const d = JSON.parse(await (await h.getFile()).text()); if(d.app === APP && (d.updated || "") > (P.updated || "")){ P = upgrade(d); try{ localStorage.setItem(KEY, JSON.stringify(P)); }catch(e){} } }catch(e){} } }
function linkBanner(){ const el = $("#link-banner"); if(!el) return; el.hidden = !(LINK.handle && !LINK.ok); }
async function reconnect(){ try{ LINK.ok = (await LINK.handle.requestPermission({mode:"readwrite"})) === "granted"; }catch(e){} if(LINK.ok){ await writeLinked(); toast("Saving to " + LINK.name + " again"); } render(); }
/* ---------- weekly reminder: one calendar event a week, with an alert, listing that week's jobs ---------- */
const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const remind = () => Object.assign({day:5, hour:9}, P.remind || {});
function weekList(w, first){
  const jobs = allJobs().filter(j => !j.done && j.week === w).sort(byDate).map(j => j.text);
  const pick = harvestDue(w).map(r => r.text), reg = routineDue(w).filter(r => !r.harvest).map(r => r.text);
  const prep = prepJobs().filter(j => first || (j.need && j.need >= w && j.need < addWeeks(w, 3))).map(j => j.text);
  if(isAway(w)){ const all = jobs.concat(pick); return all.length ? ["You’re away this week"].concat(all) : []; }
  const trip = awayRuns().find(r => r.from === addWeeks(w, 1)), tips = trip ? awayTips(trip) : [];
  return (tips.length ? ["You’re away next week (" + runTxt(trip) + ")"].concat(tips) : []).concat(jobs, prep, pick, reg);
}
function remindHTML(){
  const r = remind();
  return '<p class="small" style="margin-bottom:10px">Get an alert on your phone once a week listing that week’s jobs: what to sow, plant out, pick and clear. It’s added to your phone’s own calendar, so it works without this page open.</p>' +
    '<p class="label" style="margin-bottom:6px">Which day?</p><div class="chips" style="margin-bottom:10px">' + DAYS.map((d, i) => '<button class="chip" data-act="rm-day" data-d="' + i + '" aria-pressed="' + (r.day === i) + '">' + d.slice(0, 3) + "</button>").join("") + "</div>" +
    '<div class="field" style="max-width:220px"><label for="rm-hour">What time?</label><select id="rm-hour">' + [7, 8, 9, 10, 12, 17, 18, 19, 20].map(h => '<option value="' + h + '"' + (r.hour === h ? " selected" : "") + ">" + (h < 12 ? h + " am" : h === 12 ? "12 noon" : (h - 12) + " pm") + "</option>").join("") + "</select></div>" +
    '<button class="btn primary" data-act="rm-ics">Add weekly reminders to my calendar</button>' +
    '<p class="small muted" style="margin-top:10px">On an iPhone, open the file and tap <b>Add All</b>. On Android, open it with Google Calendar or your calendar app. It covers the next 12 months. If your plan changes a lot, delete the old “Allotment” events and add it again.</p>';
}
function remindSheet(){ ED = {type:"remind"}; sheet("Weekly reminder", remindHTML(), '<span style="flex:1"></span><button class="btn" data-act="close">Done</button>'); }
function icsText(x){ return String(x).replace(/[\\;,]/g, m => "\\" + m).replace(/\n/g, "\\n"); }
function remindICS(){
  const r = remind(), st = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const L = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Allotment planner//EN","CALSCALE:GREGORIAN","X-WR-CALNAME:" + icsText(P.name + " weekly jobs")]; let n = 0;
  for(let i = 0; i < 52; i++){
    const w = addWeeks(thisWeek, i), day = addDays(w, r.day); if(i === 0 && day < today) continue;
    const list = weekList(w, n === 0); if(!list.length) continue; n++;
    const head = list.slice(0, 2).map(t => t.charAt(0).toLowerCase() + t.slice(1)).join(", ") + (list.length > 2 ? " and " + (list.length - 2) + " more" : "");
    const start = day.replace(/-/g, "") + "T" + pad(r.hour) + "0000";
    L.push("BEGIN:VEVENT","UID:week-" + w + "@allotment-planner","DTSTAMP:" + st,"DTSTART:" + start,"DURATION:PT30M","SUMMARY:" + icsText("Allotment: " + head),"DESCRIPTION:" + icsText(list.map(t => "• " + t).join("\n")),"TRANSP:TRANSPARENT","BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:" + icsText("Allotment jobs this week"),"TRIGGER:PT0M","END:VALARM","END:VEVENT");
  }
  L.push("END:VCALENDAR");
  if(!n){ toast("Nothing planned in the next year yet: choose some crops first"); return; }
  deliver(new Blob([L.join("\r\n")], {type:"text/calendar"}), "allotment weekly reminders.ics");
  toast(plural(n, "weekly reminder") + " ready to add to your calendar");
}
function ics(){
  const st = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z"), e = s => String(s).replace(/[\\;,]/g, m => "\\" + m);
  const L = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Allotment planner//EN","X-WR-CALNAME:" + e(P.name + " jobs")];
  allJobs().filter(j => !j.done && j.date >= addWeeks(thisWeek, -1)).forEach(j => { const d = j.week.replace(/-/g, ""); L.push("BEGIN:VEVENT","UID:" + j.p.id + "-" + j.key + "@allotment-planner","DTSTAMP:" + st,"DTSTART;VALUE=DATE:" + d,"DTEND;VALUE=DATE:" + addDays(j.week, 1).replace(/-/g, ""),"SUMMARY:" + e(j.text + " (this week)"),"DESCRIPTION:" + e(j.meta),"TRANSP:TRANSPARENT","END:VEVENT"); });
  L.push("END:VCALENDAR"); deliver(new Blob([L.join("\r\n")], {type:"text/calendar"}), "allotment jobs.ics");
}

/* ---------- feedback from people trying the planner (sent to the sync service, see sync/worker.js) ---------- */
const FB_URL = String(window.FEEDBACK_URL || window.SYNC_URL || "").replace(/\/+$/, "");
const OKEY = KEY + ":owner";
let ownerKey = (() => { try{ return localStorage.getItem(OKEY) || ""; }catch(e){ return ""; } })();
let INBOX = null;
const FB_KINDS = [["bug", "Something’s not working", "What happened, and what did you expect? Which page were you on?"], ["idea", "An idea or request", "What would you like the planner to do?"], ["comment", "Anything else", "What do you think?"]];
function fbContext(){ return {page:view, look:getLook(), device:matchMedia("(pointer:coarse)").matches ? "phone or tablet" : "computer", width:innerWidth, beds:P.beds.length, crops:(P.wants || []).length, start:P.quick ? "quick start" : P.setupDone ? "full set-up" : "not set up yet", version:VERSION}; }
function feedbackSheet(kind){
  if(!FB_URL){ sheet("Send feedback", '<p>Feedback isn’t switched on for this copy of the planner.</p>', '<span style="flex:1"></span><button class="btn" data-act="close">Close</button>'); return; }
  ED = {type:"feedback", kind:kind || "idea"}; const k = FB_KINDS.find(x => x[0] === ED.kind);
  sheet("Send feedback",
    '<p style="margin-bottom:12px">Tell the person who runs this planner what works, what doesn’t, or what you’d like it to do. Every message is read. Your plan itself isn’t sent.</p>' +
    '<div class="chips" style="margin-bottom:12px">' + FB_KINDS.map(x => '<button class="chip" data-act="fb-kind" data-k="' + x[0] + '" aria-pressed="' + (x[0] === ED.kind) + '">' + x[1] + "</button>").join("") + "</div>" +
    '<div class="field"><label for="fb-text">Your message</label><textarea id="fb-text" rows="6" maxlength="4000" placeholder="' + esc(k[2]) + '"></textarea></div>' +
    '<div class="field"><label for="fb-contact">Your name or email <span class="muted small">(only if you’d like a reply)</span></label><input type="text" id="fb-contact" maxlength="200" autocomplete="email"></div>' +
    '<label class="small" style="display:flex;gap:8px;align-items:flex-start;margin:4px 0 6px"><input type="checkbox" id="fb-ctx" checked style="margin-top:3px"> <span>Include which page I’m on and whether I’m on a phone or computer <span class="muted">(helps track down problems)</span></span></label>' +
    '<div class="hp" aria-hidden="true"><label for="fb-website">Leave this empty</label><input type="text" id="fb-website" tabindex="-1" autocomplete="off"></div>' +
    '<p class="small muted" id="fb-msg" role="status"></p>',
    '<button class="btn" data-act="close">Cancel</button><span style="flex:1"></span><button class="btn primary" data-act="fb-send">Send</button>');
  $("#fb-text").focus();
}
async function sendFeedback(btn){
  const text = $("#fb-text").value.trim(), msg = $("#fb-msg");
  if(text.length < 2){ msg.textContent = "Write a few words first."; $("#fb-text").focus(); return; }
  btn.disabled = true; btn.textContent = "Sending…"; msg.textContent = "";
  try{
    const r = await fetch(FB_URL + "/feedback", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({kind:ED.kind, text, contact:$("#fb-contact").value.trim(), context:$("#fb-ctx").checked ? fbContext() : {}, website:$("#fb-website").value})});
    if(r.status === 429) throw new Error("slow");
    if(!r.ok) throw new Error("bad");
    sheet("Thank you", '<p style="margin-bottom:8px">Your ' + (ED.kind === "bug" ? "report" : ED.kind === "idea" ? "idea" : "message") + " has been sent.</p><p class=\"small muted\">If you left your name or email, you may get a reply.</p>" + (ED.kind === "bug" ? "" : kofiLine()), '<button class="btn" data-act="feedback">Send another</button><span style="flex:1"></span><button class="btn primary" data-act="close">Done</button>');
  }catch(e){
    btn.disabled = false; btn.textContent = "Send";
    msg.textContent = e.message === "slow" ? "That’s a lot of messages in an hour. Please try again a little later." : "It couldn’t be sent just now. Check you’re online and try again: your message is still here.";
  }
}
/* Ko-fi: a plain link (no Ko-fi scripts or pictures), only for a ko-fi.com address */
const KOFI = (u => /^https:\/\/(www\.)?ko-fi\.com\/[A-Za-z0-9_\-\/]+$/.test(u) ? u : "")(String(window.KOFI_URL || "").trim());
const CUP = '<svg class="kofi-cup" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h12v4.5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 4.5v1.5M12 4.5v1.5"/><path d="M10 15.5l-1.9-1.8a1.2 1.2 0 0 1 1.9-1.5 1.2 1.2 0 0 1 1.9 1.5z" fill="currentColor" stroke="none"/></svg>';
const kofiA = (cls, text) => KOFI ? '<a class="' + cls + ' kofi-a" href="' + esc(KOFI) + '" target="_blank" rel="noopener">' + CUP + '<span>' + text + "</span></a>" : "";
const kofiLine = () => KOFI ? '<p class="small muted kofi-line">The planner is free, with no adverts. If it helps you, you can ' + kofiA("", "chip in towards the hosting on Ko-fi") + ".</p>" : "";
const fbFoot = () => FB_URL || KOFI ? '<div class="fb-foot no-print">' + (FB_URL ? '<span>Trying out the planner?</span><button class="linkish" data-act="feedback">Send feedback or an idea</button>' : "") + (KOFI ? '<span class="kofi-foot">Free, with no adverts. ' + kofiA("", "Chip in towards the hosting") + "</span>" : "") + madeLine() + "</div>" : "";
const WD = k => (window.WORDS || {})[k] || "";
const madeLine = () => WD("made") ? '<span class="made-foot">' + esc(WD("made")) + ' <button class="linkish" data-act="about">About</button> <button class="linkish" data-act="privacy">Privacy</button></span>' : "";
/* the owner's inbox: only on devices opened once with the private owner link (address#owner=KEY) */
async function ownerFetch(path, opts, base){ const r = await fetch(FB_URL + (base || "/feedback") + (path || ""), Object.assign({}, opts || {}, {headers:Object.assign({"X-Owner-Key":ownerKey, "Content-Type":"application/json"}, (opts || {}).headers || {})})); if(r.status === 403) throw new Error("key"); if(!r.ok) throw new Error("net"); return r.json(); }
async function loadInbox(){ if(!ownerKey || !FB_URL) return; try{ const j = await ownerFetch(""); INBOX = {items:j.items, at:Date.now()}; }catch(e){ INBOX = {items:(INBOX && INBOX.items) || [], err:e.message}; }
  try{ VISITS = await ownerFetch("", {}, "/visits"); }catch(e){ if(!VISITS) VISITS = {err:e.message}; } }
const newCount = () => INBOX ? INBOX.items.filter(x => !x.done && x.kind !== "print").length : 0;
/* ---------- "Get it printed and posted": gauging interest in print on demand ----------
   Opening it records a press (kind "print", text POD_PRESS) so the owner can see how many want it; people can
   also say which kind and what they'd pay, and leave an email to be told once, when printing starts.
   They're kept with the feedback (sync/worker.js) and listed in the owner's inbox under "Printed plans". */
const POD_PRESS = "Pressed Get it printed and posted";
const POD_KINDS = [["book", "A spiral-bound planner"], ["wall", "A wall planner"], ["both", "Both"]];
const POD_PRICE = ["Under £10", "£10 to £15", "£15 to £20", "More than £20"];
const PODKEY = KEY + ":pod";
const podPost = (text, contact, extra) => fetch(FB_URL + "/feedback", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({kind:"print", text, contact:contact || "", context:Object.assign(fbContext(), extra || {})})});
function podSheet(){
  const on = (() => { try{ return localStorage.getItem(PODKEY); }catch(e){ return null; } })();
  if(FB_URL && !on) podPost(POD_PRESS).catch(() => {});
  ED = {type:"pod", what:"", price:""};
  const chips = (act, list) => '<div class="chips" style="margin-bottom:12px">' + list.map(x => '<button class="chip" data-act="' + act + '" data-v="' + esc(Array.isArray(x) ? x[0] : x) + '" aria-pressed="false">' + esc(Array.isArray(x) ? x[1] : x) + "</button>").join("") + "</div>";
  sheet("Thanks for your interest", '<p style="margin-bottom:10px">We don’t print plans yet, but we’d like to: <b>your own plan printed on good paper and posted to you</b>, as a spiral-bound planner for the shed or a wall planner for the kitchen.</p>' +
    '<p class="small muted" style="margin-bottom:14px">Pressing the button has told us you’d like it. Every press helps us decide whether to go ahead.</p>' +
    (on ? '<p class="note" style="margin-bottom:14px">You’re already on the list to hear when it’s ready. Thank you!</p>' : "") +
    '<p class="label" style="margin-bottom:6px">Which would you like? <span class="muted small">(optional)</span></p>' + chips("pod-what", POD_KINDS) +
    '<p class="label" style="margin-bottom:6px">What would you pay, with postage? <span class="muted small">(optional)</span></p>' + chips("pod-price", POD_PRICE) +
    '<div class="field"><label for="pod-email">Your email, to hear when it’s ready <span class="muted small">(optional)</span></label><input type="email" id="pod-email" maxlength="200" autocomplete="email" placeholder="you@example.com"></div>' +
    '<label class="small" style="display:flex;gap:8px;align-items:flex-start;margin:0 0 6px"><input type="checkbox" id="pod-ok" style="margin-top:3px"> <span>Email me once, when printed plans are ready. My email won’t be used for anything else or passed on, and I can ask to be taken off the list at any time.</span></label>' +
    '<p class="small muted" id="pod-msg" role="status"></p>',
    '<button class="btn" data-act="close">No thanks</button><span style="flex:1"></span><button class="btn primary" data-act="pod-send">Send</button>');
}
async function podSend(btn){
  const email = $("#pod-email").value.trim(), ok = $("#pod-ok").checked, msg = $("#pod-msg");
  if(email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ msg.textContent = "That email doesn’t look quite right."; $("#pod-email").focus(); return; }
  if(email && !ok){ msg.textContent = "Tick the box so we can email you when it’s ready."; return; }
  if(!email && !ED.what && !ED.price){ closeSheet(); toast("Thanks: we’ve counted your interest"); return; }
  if(!FB_URL){ closeSheet(); return; }
  btn.disabled = true; btn.textContent = "Sending…";
  const what = (POD_KINDS.find(x => x[0] === ED.what) || [0, ""])[1];
  const text = [what && "Wants: " + what, ED.price && "Would pay: " + ED.price, email ? "Tell me when it’s ready" : ""].filter(Boolean).join(" · ");
  try{
    const r = await podPost(text || "Interested", email, {what:ED.what, price:ED.price, notify:!!email});
    if(!r.ok) throw new Error(r.status === 429 ? "slow" : "bad");
    if(email) try{ localStorage.setItem(PODKEY, today); }catch(x){}
    sheet("Thank you", '<p style="margin-bottom:8px">' + (email ? "You’re on the list. We’ll email you once, when printed plans are ready." : "Thanks: that helps us work out what to make.") + "</p>" + kofiLine(), '<span style="flex:1"></span><button class="btn primary" data-act="close">Done</button>');
  }catch(e){ btn.disabled = false; btn.textContent = "Send"; msg.textContent = e.message === "slow" ? "Lots of messages from here in the last hour. Please try again later." : "It couldn’t be sent just now. Check you’re online and try again."; }
}
const podCard = () => '<div class="card pod-card"><h3>Rather have it printed for you?</h3><p class="small" style="margin:4px 0 12px">Your plan, printed on good paper and posted to your door. We’re seeing whether people would like this.</p><button class="btn" data-act="pod">Get it printed and posted</button></div>';
/* the owner's view of who wants it */
const isPress = x => x.kind === "print" && x.text === POD_PRESS;
function podSummary(items){
  const all = items.filter(x => x.kind === "print"), presses = all.filter(isPress).length, asks = all.filter(x => !isPress(x)), emails = Array.from(new Set(asks.map(x => x.contact).filter(Boolean)));
  const tally = (key, list) => list.map(o => { const k = Array.isArray(o) ? o[0] : o, n = asks.filter(x => (x.context || {})[key] === k).length; return n ? esc(Array.isArray(o) ? o[1] : o) + ": " + n : ""; }).filter(Boolean).join(" · ");
  return {presses, asks, emails, html:'<div class="card pod-sum"><h3>Printed plans</h3><p class="small" style="margin:4px 0 8px"><b>' + plural(presses, "press", "presses") + "</b> of “Get it printed and posted”, <b>" + plural(emails.length, "person", "people") + "</b> waiting for an email.</p>" +
    (tally("what", POD_KINDS) ? '<p class="small muted">' + tally("what", POD_KINDS) + "</p>" : "") + (tally("price", POD_PRICE) ? '<p class="small muted">' + tally("price", POD_PRICE) + "</p>" : "") +
    (emails.length ? '<p class="small" style="margin:10px 0 6px">When printing starts, copy the addresses into the <b>Bcc</b> box of one email (so nobody sees anyone else’s), then delete them here.</p><div class="row"><button class="btn small primary" data-act="pod-copy">' + (emails.length === 1 ? "Copy the email" : "Copy all " + emails.length + " emails") + "</button></div>" : "") +
    (asks.length ? '<ul class="inbox pod-list" style="margin-top:10px">' + asks.map(x => '<li><div class="ib-h"><span class="small muted">' + fmtLong(x.created.slice(0, 10)) + '</span></div><p class="ib-text">' + esc(x.text) + "</p>" + (x.contact ? '<p class="small"><b>' + esc(x.contact) + "</b></p>" : "") + '<div class="row" style="margin-top:6px"><button class="btn small ghost danger" data-act="ib-del" data-id="' + x.id + '">Delete</button></div></li>').join("") + "</ul>" : "") + "</div>"};
}
function inboxCard(){
  if(!ownerKey || !FB_URL) return "";
  const n = newCount();
  return '<div class="card inbox-card"><div class="card-h"><h3>Feedback inbox</h3>' + (n ? '<span class="flag">' + n + " new</span>" : "") + '</div><p class="small muted" style="margin:4px 0 10px">' + (INBOX ? INBOX.err === "key" ? "This device’s owner link has stopped working." : plural(INBOX.items.filter(x => x.kind !== "print").length, "message") + " from people trying the planner" + (INBOX.items.some(x => x.kind === "print") ? ", and " + plural(podSummary(INBOX.items).emails.length, "person", "people") + " waiting to hear about printed plans" : "") + ". Only you can see these, on devices you’ve opened with your owner link." : "Loading…") + '</p><div class="row"><button class="btn small primary" data-act="inbox">Open the inbox</button><button class="btn small ghost" data-act="owner-forget">Stop showing it on this device</button></div></div>';
}
function inboxSheet(){
  ED = {type:"inbox"}; const all = (INBOX && INBOX.items) || [], pod = podSummary(all), items = all.filter(x => x.kind !== "print"), label = k => (FB_KINDS.find(x => x[0] === k) || FB_KINDS[2])[1];
  const ctx = c => { const bits = [c.page && "page: " + c.page, c.device, c.start, c.beds != null && plural(c.beds, "bed"), c.crops != null && plural(c.crops, "crop"), c.look && "look: " + c.look].filter(Boolean); return bits.length ? '<span class="small muted">' + esc(bits.join(" · ")) + "</span>" : ""; };
  sheet("Feedback inbox", (INBOX && INBOX.err === "net" ? '<p class="note warn small" style="margin-bottom:10px">Couldn’t load new messages just now. Showing what was here last time.</p>' : "") +
    (pod.presses || pod.asks.length ? pod.html + '<h3 style="margin:14px 0 8px">Feedback</h3>' : "") + (items.length ? '<ul class="inbox">' + items.map(x => '<li class="' + (x.done ? "done" : "") + '"><div class="ib-h"><span class="kind ' + (x.kind === "bug" ? "harvest" : x.kind === "idea" ? "sow" : "routine") + '">' + esc(label(x.kind)) + '</span><span class="small muted">' + fmtLong(x.created.slice(0, 10)) + "</span></div><p class=\"ib-text\">" + esc(x.text) + "</p>" + (x.contact ? '<p class="small"><b>From:</b> ' + esc(x.contact) + "</p>" : "") + ctx(x.context || {}) +
      '<div class="row" style="margin-top:8px"><button class="btn small" data-act="ib-done" data-id="' + x.id + '" data-v="' + (x.done ? 0 : 1) + '">' + (x.done ? "Mark as new" : "Mark as dealt with") + '</button><button class="btn small ghost danger" data-act="ib-del" data-id="' + x.id + '">Delete</button></div></li>').join("") + "</ul>" : '<p class="muted">No feedback yet. Share the planner’s link and messages will appear here.</p>'),
    '<button class="btn" data-act="inbox-refresh">Check for new</button><span style="flex:1"></span><button class="btn primary" data-act="close">Done</button>', true);
}
/* ---------- visits: a daily tally, seen only by the owner ----------
   Each device adds one to the day's total, once a day. It keeps the date it was last counted (SEEN), works
   out for itself whether that makes this its first visit ever, this week or this month, and sends only that.
   Not counted: the owner's devices, robots, test browsers, and anyone who has said no ("off", or a
   browser set to ask sites not to track). */
const SEEN = KEY + ":seen", HAD_PLAN = (() => { try{ return !!localStorage.getItem(KEY); }catch(e){ return false; } })();
let VISITS = null, counting = false;
const utcDay = () => new Date().toISOString().slice(0, 10), getSeen = () => { try{ return localStorage.getItem(SEEN) || ""; }catch(e){ return "off"; } }, setSeen = v => { try{ localStorage.setItem(SEEN, v); }catch(e){} };
const noTrack = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";
async function countVisit(){
  const was = getSeen(), d = utcDay();
  if(!FB_URL || ownerKey || was === "off" || was === d || counting || noTrack() || (navigator.webdriver && !window.__count)) return;
  counting = true;
  const fresh = !was && !HAD_PLAN, body = JSON.stringify({fresh, week:!was || monday(was) !== monday(d), month:was.slice(0, 7) !== d.slice(0, 7), phone:phone()});
  try{ const r = await fetch(FB_URL + "/visits", {method:"POST", body, credentials:"omit"}); if(r.ok && getSeen() !== "off") setSeen(d); }catch(e){}   /* offline: tries again next time */
  counting = false;
}
document.addEventListener("visibilitychange", () => { if(!document.hidden && P) countVisit(); });
const toCard = id => { go("help"); setTimeout(() => { const a = $("#" + id); if(a) a.scrollIntoView({behavior:calm() ? "auto" : "smooth", block:"start"}); }, 350); };
function privacyCard(){
  if(!WD("privacy")) return "";
  return '<div class="card about-card" id="privacy"><h3>' + esc(WD("privacyTitle") || "Your privacy") + "</h3>" + WD("privacy") +
    (!FB_URL ? "" : ownerKey ? '<p class="small muted">This device has the owner link, so it isn’t counted.</p>' : countCtl()) + "</div>";
}
/* saying no to being counted: on the Privacy card and in Settings */
function countCtl(){
  const off = getSeen() === "off";
  return noTrack() ? '<p class="small muted">Your browser asks sites not to track you, so this device isn’t counted.</p>'
    : '<div class="row"><button class="btn small" data-act="' + (off ? "count-on" : "count-off") + '">' + (off ? "Count this device again" : "Don’t count this device") + "</button>" + (off ? '<span class="small muted">This device isn’t being counted.</span>' : "") + "</div>";
}
function visitsCard(){
  if(!ownerKey || !FB_URL) return "";
  const days = (VISITS && VISITS.days) || [], now = utcDay(), sum = (k, f) => days.filter(f || (() => true)).reduce((a, x) => a + x[k], 0);
  const top = '<div class="card visits-card"><div class="card-h"><h3>Visitors</h3><span class="small muted">Only you can see this</span></div>';
  if(!VISITS) return top + '<p class="small muted" style="margin-top:6px">Loading…</p></div>';
  if(!days.length) return top + '<p class="small muted" style="margin-top:6px">' + (VISITS.err ? "Couldn’t load the count just now." : "Nobody counted yet. Each phone or computer that opens the planner will show here.") + "</p></div>";
  const mon = monday(now), mo = now.slice(0, 7), month = x => x.day.slice(0, 7) === mo, by = {}; days.forEach(x => { by[x.day] = x; });
  const n30 = Array.from({length:30}, (_, i) => addDays(now, i - 29)), max = Math.max(1, ...n30.map(d => (by[d] || {n:0}).n)), first = days[days.length - 1].day;
  const big = (v, t) => "<div><b>" + v.toLocaleString("en-GB") + "</b><span>" + t + "</span></div>";
  const months = [...new Set(days.map(x => x.day.slice(0, 7)))].slice(0, 24), ph = Math.round(100 * sum("phone", month) / Math.max(1, sum("n", month)));
  return top + '<div class="vs-nums">' + big((by[now] || {n:0}).n, "today") + big(sum("week", x => x.day >= mon), "this week") + big(sum("month", month), "this month") + big(sum("fresh"), "new, in all") + "</div>" +
    '<div class="vs-plot" role="img" aria-label="Visitors a day over the last 30 days. The busiest had ' + max + '.">' + n30.map(d => { const v = (by[d] || {n:0}).n; return '<i data-tip="' + fmt(d) + ": " + v + '"><b style="height:' + (v ? Math.max(4, Math.round(100 * v / max)) : 0) + '%"></b></i>'; }).join("") + "</div>" +
    '<div class="vs-ax small muted"><span>' + fmt(n30[0]) + "</span><span>busiest day: " + max + "</span><span>today</span></div>" +
    '<p class="small" style="margin-top:10px">' + sum("fresh", month) + " of this month’s visitors were new. " + ph + "% of visits were on a phone.</p>" +
    '<details class="vs-all"' + keep("visits") + '><summary>All the numbers</summary><div class="vs-tables"><table><caption>By month</caption><tr><th>Month</th><th>Visitors</th><th>New</th></tr>' + months.map(m => { const f = x => x.day.slice(0, 7) === m; return "<tr><td>" + MON[+m.slice(5) - 1] + " " + m.slice(0, 4) + "</td><td>" + sum("month", f) + "</td><td>" + sum("fresh", f) + "</td></tr>"; }).join("") + "</table>" +
    "<table><caption>By day</caption><tr><th>Day</th><th>Visitors</th><th>New</th></tr>" + days.slice(0, 30).map(x => "<tr><td>" + fmt(x.day) + "</td><td>" + x.n + "</td><td>" + x.fresh + "</td></tr>").join("") + "</table></div></details>" +
    '<p class="small muted" style="margin-top:8px">A phone or computer counts once a day, however often it’s opened, so someone using both counts as two. Devices you’ve opened with your owner link aren’t counted. Counting began on ' + fmtY(first) + ".</p></div>";
}
async function claimOwner(k){
  ownerKey = k; try{ await ownerFetch(""); localStorage.setItem(OKEY, k); await loadInbox(); view = "plan"; render(); toast("This device can now read feedback: see My plan"); }
  catch(e){ ownerKey = ""; toast(e.message === "key" ? "That owner link isn’t right" : "Couldn’t check the owner link: are you online?"); }
}

/* ---------- sync between devices (optional: needs SYNC_URL, see sync/README.md) ---------- */
const SKEY = KEY + ":sync";
const SYNC = {url:String(window.SYNC_URL || "").replace(/\/+$/, ""), st:{}, busy:false, status:"", timer:0};
try{ SYNC.st = JSON.parse(localStorage.getItem(SKEY) || "null") || {}; }catch(e){}
const writeS = () => { try{ localStorage.setItem(SKEY, JSON.stringify(SYNC.st)); }catch(e){} };
const syncOn = () => !!(SYNC.url && SYNC.st.code);
const CODE_CH = "abcdefghijkmnpqrstuvwxyz23456789";
function newCode(){ const a = new Uint8Array(26); crypto.getRandomValues(a); return Array.from(a, b => CODE_CH[b % 32]).join(""); }
const cleanCode = s => { const t = String(s || "").trim(); const m = /[#&?]sync=([a-z0-9-\s]+)/i.exec(t); return (m ? m[1] : t).toLowerCase().replace(/[^a-z0-9]/g, ""); };
const prettyCode = c => c.match(/.{1,4}/g).join("-");
const pairLink = () => location.origin + location.pathname + "#sync=" + SYNC.st.code;
function setSync(t){ SYNC.status = t; showSaved(); }
async function api(method, code, body){
  const s = body ? JSON.stringify(body) : undefined;
  const r = await fetch(SYNC.url + "/plan/" + code, {method, headers:s ? {"Content-Type":"application/json"} : {}, body:s, keepalive:!!s && s.length < 60000, cache:"no-store"});
  return {status:r.status, j:await r.json().catch(() => ({}))};
}
function markDirty(){ if(!syncOn()) return; SYNC.st.dirty = true; writeS(); clearTimeout(SYNC.timer); SYNC.timer = setTimeout(push, 2000); setSync("Saving…"); }
function applyRemote(j){
  P = upgrade(j.plan); try{ localStorage.setItem(KEY, JSON.stringify(P)); }catch(e){}
  SYNC.st.rev = j.rev; SYNC.st.dirty = false; SYNC.st.last = new Date().toISOString(); writeS();
}
/* both devices changed the plan: keep the newer one, offer the other as Undo */
function resolve(j){
  if((j.updated || "") > (P.updated || "")){ UNDO.push(JSON.stringify(P)); applyRemote(j); render(); setSync("Synced"); toast("Your other device had newer changes, so they’ve been loaded", true); }
  else { UNDO.push(JSON.stringify(j.plan)); SYNC.st.rev = j.rev; writeS(); SYNC.busy = false; push(); toast("Saved over older changes from your other device", true); }
}
async function push(){
  if(!syncOn() || SYNC.busy) return; if(!navigator.onLine){ setSync("Offline: will sync"); return; }
  SYNC.busy = true;
  try{
    const {status, j} = await api("PUT", SYNC.st.code, {plan:P, baseRev:SYNC.st.rev || 0});
    if(status === 200){ SYNC.st.rev = j.rev; SYNC.st.dirty = false; SYNC.st.last = new Date().toISOString(); writeS(); setSync("Synced"); }
    else if(status === 409 && j.conflict){ SYNC.busy = false; resolve(j); return; }
    else setSync("Couldn’t sync");
  }catch(e){ setSync("Offline: will sync"); }
  SYNC.busy = false;
}
async function pull(quiet){
  if(!syncOn() || SYNC.busy || $("#sheet")) return;
  if(!navigator.onLine){ setSync(SYNC.st.dirty ? "Offline: will sync" : "Offline"); return; }
  SYNC.busy = true;
  try{
    const {status, j} = await api("GET", SYNC.st.code);
    SYNC.busy = false;
    if(status === 404){ if(!SYNC.st.rev) push(); else setSync("Sync code not found"); return; }
    if(status !== 200){ setSync("Couldn’t sync"); return; }
    if(j.rev === SYNC.st.rev){ if(SYNC.st.dirty) push(); else setSync("Synced"); return; }
    if(SYNC.st.dirty){ resolve(j); return; }
    if($("#sheet")) return;
    applyRemote(j); render(); setSync("Synced"); if(!quiet) toast("Updated from your other device");
  }catch(e){ SYNC.busy = false; setSync(SYNC.st.dirty ? "Offline: will sync" : "Offline"); }
}
function startSync(){ SYNC.st = {code:newCode(), rev:0, dirty:true}; writeS(); push().then(() => pairSheet(true)); render(); }
function stopSync(){ SYNC.st = {}; writeS(); SYNC.status = ""; render(); toast("This device has stopped syncing. Your plan stays here."); }
function qrSVG(text){ try{ const q = qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({cellSize:5, margin:2, scalable:true}); }catch(e){ return ""; } }
function pairSheet(first){
  ED = {type:"pair"};
  sheet(first ? "Syncing is on" : "Add another device", '<p style="margin-bottom:12px">' + (first ? "Your plan is now saved online as well as on this device. " : "") + 'On your phone or other computer, scan this code with the camera, or open the link. That device will then load and save the same plan.</p><div class="qr">' + qrSVG(pairLink()) + '</div><div class="field"><label for="pair-link">Link</label><div class="row" style="flex-wrap:nowrap;gap:6px"><input type="text" id="pair-link" readonly value="' + esc(pairLink()) + '"><button class="btn small" data-act="pair-copy">Copy</button></div></div><p class="small">Or type this sync code on the other device (Settings › Sync between devices): <b class="code">' + esc(prettyCode(SYNC.st.code)) + '</b></p><p class="note small" style="margin-top:12px">Keep the code private: anyone who has it can open and change this plan. Saving a plan file now and then is still a good backup.</p>', '<span style="flex:1"></span><button class="btn primary" data-act="close">Done</button>');
}
async function joinSync(raw){
  const code = cleanCode(raw);
  if(!/^[a-z0-9]{24,64}$/.test(code)){ toast("That doesn’t look like a sync code"); return; }
  if(!SYNC.url){ toast("Syncing isn’t set up on this website"); return; }
  let res; try{ res = await api("GET", code); }catch(e){ toast("Couldn’t reach the sync service. Check you’re online."); return; }
  if(res.status !== 200){ toast("No synced plan with that code"); return; }
  const j = res.j, here = P.plants.length + P.beds.length > 0 && P.setupDone, there = j.plan;
  ED = {type:"join", code, j};
  sheet("Use your synced plan?", '<p style="margin-bottom:10px">Found <b>' + esc(there.name || "a plan") + "</b>: " + plural((there.beds || []).length, "bed") + ", " + plural((there.plants || []).length, "sowing") + ", last changed " + esc(fmtLong((j.updated || "").slice(0, 10))) + ".</p>" + (here ? '<p class="note warn small" style="margin-bottom:10px">This replaces the plan on this device (' + esc(P.name) + ", " + plural(P.plants.length, "sowing") + '). If you might want it, save it as a file first.</p><button class="btn small" data-act="file-save">Save this device’s plan as a file</button>' : ""), '<button class="btn" data-act="close">Cancel</button><span style="flex:1"></span><button class="btn primary" data-act="join-yes">Use the synced plan</button>');
}
function joinYes(){ const {code, j} = ED; SYNC.st = {code}; applyRemote(j); P.setupDone = true; try{ localStorage.setItem(KEY, JSON.stringify(P)); }catch(e){} UNDO = []; W = null; closeSheet(); view = "todo"; render(); setSync("Synced"); toast("This device is now synced"); }
function syncCard(){
  if(!SYNC.url) return '<div class="card"><h3>Sync between devices</h3><p class="small" style="margin-top:6px">Syncing isn’t switched on for this website yet, so use Save plan file and Open plan file to move your plan. (If you run this site: see <code>sync/README.md</code>.)</p></div>';
  if(!syncOn()) return '<div class="card"><h3>Sync between devices</h3><p class="small" style="margin:6px 0 12px">Use the same plan on your phone and computer. No account needed: the planner makes a private sync code that you scan on your other device.</p><div class="row"><button class="btn primary" data-act="sync-start">Start syncing</button></div><p class="label" style="margin-top:14px">Already syncing on another device?</p><div class="row" style="flex-wrap:nowrap;gap:6px"><input type="text" id="join-code" placeholder="Paste the link or type the code" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn" data-act="sync-join">Link</button></div></div>';
  return '<div class="card"><div class="card-h"><h3>Sync between devices</h3><span class="small muted">' + esc(SYNC.status || "On") + '</span></div><p class="small" style="margin:6px 0 12px">On. Changes save online a couple of seconds after you make them' + (SYNC.st.last ? "; last synced " + esc(new Date(SYNC.st.last).toLocaleString("en-GB", {day:"numeric", month:"short", hour:"2-digit", minute:"2-digit"})) : "") + '.</p><div class="row"><button class="btn" data-act="sync-pair">Add another device</button><button class="btn" data-act="sync-now">Sync now</button><button class="btn ghost danger" data-act="sync-stop">Stop syncing here</button></div></div>';
}
document.addEventListener("visibilitychange", () => { if(document.visibilityState === "visible") pull(); else if(SYNC.st.dirty){ clearTimeout(SYNC.timer); push(); } });
addEventListener("online", () => { if(SYNC.st.dirty) push(); else pull(); });
setInterval(() => { if(document.visibilityState === "visible") pull(true); }, 60000);

/* ---------- toast ---------- */
let tT = 0;
function toast(msg, canUndo){ let el = $("#toast"); if(!el){ el = document.createElement("div"); el.id = "toast"; el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); } el.innerHTML = "<span>" + esc(msg) + "</span>" + (canUndo && UNDO.length ? '<button data-act="undo">Undo</button>' : ""); el.hidden = false; clearTimeout(tT); tT = setTimeout(() => el.hidden = true, 5000); }
function confirmTwice(el, text){ if(el.dataset.armed) return true; el.dataset.armed = "1"; const t = el.textContent; el.textContent = text || "Tap again to confirm"; setTimeout(() => { delete el.dataset.armed; el.textContent = t; }, 4000); return false; }

function setVariety(id, v){ change(() => { const w = wantOf(id), old = w.variety; w.variety = v; if(w.vars && w.vars.length > 1){ if(v) w.vars[0].name = v; else w.vars = []; } P.plants.forEach(p => { if(p.crop === id && !started(p) && (!w.vars || w.vars.length < 2 || p.variety === old || !p.variety)) p.variety = v; }); if(w.vars && w.vars.length > 1) replanCrop(id); }, v ? "Variety: " + v : "Variety cleared"); }
/* ---------- events ---------- */
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act],[data-view]"); if(!el) return;
  if(el.tagName === "A") return;
  const a = el.dataset.act || (el.dataset.view ? "nav" : "");
  const inSetup = !!W && !P.setupDone;
  const A = {
    nav: () => go(el.dataset.view),
    back: () => goBack(el.dataset.parent),
    look: () => { setLook(el.dataset.look); render(); },
    "text-size": () => { setText(el.dataset.t); render(); },
    "open-on": () => { setDev("open", el.dataset.v); render(); },
    "splash-set": () => { setDev("splash", el.dataset.s); render(); },
    extra: () => { const n = +el.dataset.n; if(n !== extraOf()) change(() => { if(n === BUFFER) delete P.extra; else P.extra = n; fillAll(); }, "Amounts changed for every crop"); },
    close: () => { const t = ED && ED.type; closeSheet(); render(); if(t === "join" && !P.setupDone) startOnboarding(); },
    undo,
    add: () => wantsSheet(),
    wants: wantsSheet,
    "want-toggle": () => { const id = el.dataset.crop; if(ED.picks[id]) delete ED.picks[id]; else ED.picks[id] = true; el.setAttribute("aria-pressed", !!ED.picks[id]); $("#pick-n").textContent = plural(Object.keys(ED.picks).length, "crop") + " chosen"; },
    "wants-done": wantsDone,
    "want-del": () => { if(!confirmTwice(el, "Remove?")) return; const id = el.dataset.crop; change(() => { P.wants = P.wants.filter(w => w.crop !== id); P.plants = P.plants.filter(p => p.crop !== id || started(p)); }, CROP[id].name + " removed"); },
    fill: () => { tick("place"); change(() => { P.autoPlace = true; fillAll(); }, "Crops put in your beds. Sowings you moved or started stay put."); },
    stage: () => { P.stage = +el.dataset.n; if(P.stage === 1) P.beds.forEach(b => { if(b.prep == null && !P.plants.some(p => p.bed === b.id)) b.prep = 0; }); save(); if(inSetup || (W && W.running)) setup(3); else { closeSheet(); render(); } },
    "stage-edit": stageSheet,
    radd: () => { const t = $("#r-text").value.trim(); if(!t){ $("#r-text").focus(); return; } const R = R0(); R.custom.push({id:uid("r"), text:t, every:+$("#r-every").value, months:(SEASONS.find(x => x[0] === $("#r-when").value) || [])[2] || null}); save(); routineSheet(); render(); },
    rdel: () => { const R = R0(); R.custom = R.custom.filter(c => c.id !== el.dataset.id); save(); routineSheet(); render(); },
    pick: () => { const p = newPlant(el.dataset.crop, el.dataset.month ? +el.dataset.month : null, el.dataset.yr != null ? +el.dataset.yr : null); if(el.dataset.cut) p.dates = {sow:el.dataset.sow, harvest:el.dataset.cut}; if(el.dataset.plant){ p.dates = {plant:el.dataset.plant}; const s = datesOf(p).sow; p.month = monthOf(s); p.half = parse(s).getDate() > 15 ? "b" : "a"; p.yr = parse(s).getFullYear() - P.year; } if(ED && ED.opts && ED.opts.gap){ const g = ED.opts.gap, gc = CROP[p.crop], gs = g.span || 1; p.bed = g.bed; p.part = g.part; p.span = Math.min(gs, slicesForRows(gc, rowsIn(gc, gs))); p.auto = false; } cropSheet(p, true); },
    "bed-open": () => { if(view === "bed"){ bedOpen = el.dataset.bed; render(); scrollTo(0, 0); } else openBed(el.dataset.bed); },
    "bed-map": () => { if(phone()) return go("scale"); gardenView = "map"; mapSel = "b:" + el.dataset.bed; mapMenu = false; go("garden"); },
    gtiles: () => { tileArr = false; go("garden"); },
    gwalk: () => go("walk"),
    "walk-open": () => openWalk(el.dataset.bed),
    "wk-go": () => walkTo(el.dataset.bed),
    "bed-more": () => { bedOpen = el.dataset.bed; go("bed"); },
    scale: () => go("scale"),
    "ps-step": () => { const [sel, ms] = phoneSel(), m = ms[ms.findIndex(x => x.d === sel) + +el.dataset.d]; if(m){ gardenMonth = m.d; render(); } },
    "tile-arr": () => { tileArr = !tileArr; render(); },
    "tile-move": () => { const b = bedById(el.dataset.bed), bs = bedsIn(sectionById(b.section)), o = bs[bs.indexOf(b) + +el.dataset.d]; if(!o) return; change(() => { const i = P.beds.indexOf(b), j = P.beds.indexOf(o); P.beds[i] = o; P.beds[j] = b; }, b.name + " moved"); },
    "tile-bed": () => { const sec = sectionById(el.dataset.sec); let b; const plan = !!el.dataset.plan; change(() => { b = addBed(sec); if(plan){ b.future = true; b.prep = 0; } }); toast(plan ? "Planned bed " + b.name + " added. Open it to choose a build-by month" : "Bed " + b.name + " added. Open it to set its size", true); },
    "tile-area": () => change(() => P.sections.push({id:uid("s"), name:"Area " + (P.sections.length + 1)}), "Area added: give it a name"),
    "tile-area-del": () => { const id = el.dataset.sec; if(P.beds.some(b => b.section === id)) return; change(() => { P.sections = P.sections.filter(s => s.id !== id); }, "Area removed"); },
    "map-made": () => change(plotMade, "Your plot to scale now shows on your phone too, if they share a plan"),
    "phone-update": () => { phoneMark = true; gardenView = "map"; mapSel = null; if(view === "garden") render(); else go("garden"); },
    "phone-clear": () => { phoneMark = false; change(() => { delete P.phonePlot; }); },
    "join-open": () => sheet("Use a plan from your other device", '<p style="margin-bottom:12px">On the device that has your plan, open <b>My plan</b>, then <b>Use it on your phone and computer</b>. Start syncing there and it gives you a private link and code. Paste the link or type the code here.</p><div class="row" style="flex-wrap:nowrap;gap:6px"><input type="text" id="join-code" aria-label="Link or code" placeholder="Link or code" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn primary" data-act="sync-join">Link</button></div>'),
    "bed-sun": () => { const b = bedById(el.dataset.bed); change(() => { b.sun = el.dataset.v; }, b.name + ": " + (SUNS.find(x => x[0] === el.dataset.v) || SUNS[0])[1]); },
    "bed-put": () => { const b = bedById(el.dataset.bed), p = P.plants.find(x => x.id === el.dataset.id); if(!b || !p) return; const c = CROP[p.crop], sp = findSpace(p, 0, rowsFor(c, b, p.area || partArea(b)), b); if(!sp.bed){ toast("No room in " + b.name + " at that time"); return; } change(() => { Object.assign(p, {bed:b.id, part:sp.part, span:sp.span, auto:false, pin:true}); }, c.name + " is in " + b.name + ", " + (fracTxt(sp.span, b.parts) || rowWord(rowsIn(c, sp.span)))); },
    "rows-frac": () => { const sel = $("#c-where"), b = bedById(sel && sel.value) || {parts:18, wid:bedWid()}, c = CROP[ED.p.crop], inp = $("#c-rows"); inp.value = rowsIn(c, Math.max(1, Math.round(b.parts * +el.dataset.f))); inp.dispatchEvent(new Event("change", {bubbles:true})); },
    reload: () => location.reload(),
    edit: () => { const p = P.plants.find(x => x.id === el.dataset.id); if(p) (p.existing && bedById(p.bed) ? existingSheet(bedById(p.bed), p) : cropSheet(p, false)); },
    m: () => { ED.p.month = +el.dataset.m; ED.p.yr = yrFor(CROP[ED.p.crop], ED.p.month); ED.p.dates = {}; $$("#mchips .chip").forEach(b => b.setAttribute("aria-pressed", b === el)); $$("[data-date]").forEach(i => { if(!(ED.p.done || {})[i.dataset.date]){ i.value = ""; setDateUI(i.id); } }); preview(); },
    half: () => { ED.p.half = el.dataset.h; $$('[data-act="half"]').forEach(b => b.setAttribute("aria-pressed", b === el)); preview(); },
    "seed-order": () => orderSheet(),
    "ob-next": () => { if(!obBusy) obNext(); },
    "ob-back": () => history.back(),
    "ob-start": () => { Object.assign(W.ob, {order:el.dataset.v, seen:[], picks:[], a:{}}); obNext(); },
    "ob-own": () => obGo("own"),
    "ob-ans": () => obAnswer(el.dataset.q, el.dataset.v, el),
    "ob-skip": () => { if(!obBusy) obNext(); },
    "ob-yes": () => obPick(true),
    "ob-no": () => obPick(false),
    "ob-undo": () => { if(!obBusy) obUndo(); },
    "ob-add": () => { const id = el.dataset.crop; ensureWant(id); replanCrop(id); save(); render(); toast(CROP[id].name + " added"); },
    "own-bed-add": () => { ownKeep().beds.push({n:1, len:2.4, wid:1.2, prep:5}); render(); $('[data-own="n|' + (W.ob.own.beds.length - 1) + '"]').focus({preventScroll:true}); },
    "own-bed-del": () => { ownKeep().beds.splice(+el.dataset.i, 1); render(); $('[data-act="own-bed-add"]').focus({preventScroll:true}); },
    "own-make": () => ownMake(false),
    "own-empty": () => ownMake(true),
    "ob-combo": () => { const x = COMBOS.find(y => y[0] === el.dataset.c), l = W.ob.picks, all = x[3].every(id => l.includes(id)); x[3].forEach(id => { const i = l.indexOf(id); if(all && i >= 0) l.splice(i, 1); else if(!all && i < 0) l.push(id); }); render(); $('[data-act="ob-combo"][data-c="' + el.dataset.c + '"]').focus({preventScroll:true}); },
    "ob-allcrops": () => { if(W.ob.step === "own") ownKeep(); wantsSheet({picks:W.ob.picks}); },
    "ob-finish": () => { if((P.wants || []).length) return go("todo"); go("crops"); wantsSheet(); },
    tour: () => { view = "todo"; pushNav(); tourGo(0); },
    "tour-go": () => tourGo(+el.dataset.i),
    "tour-end": () => { TOUR = null; render(); },
    "late-fix": () => applyLateFix(el.dataset.k, el.dataset.p, el.dataset.q, el.dataset.v),
    "late-ok": () => { const q = P.plants.find(x => x.id === el.dataset.q); change(() => { q.ack = (q.ack || []).concat([el.dataset.p]); }, "OK. It’s still shown on the crop as an overlap."); },
    "date-mode": () => { const was = ED && ED.type; let keep = null; if(was === "crop") keep = {p:readCropForm(), isNew:ED.isNew}; if(was === "existing") keep = {p:readExisting(), bed:ED.bed, isNew:ED.isNew};
      P.exactDates = !P.exactDates; save();
      if(was === "crop"){ cropSheet(keep.p, keep.isNew); const dt = $("#sheet details"); if(dt) dt.open = true; } else if(was === "existing") existingSheet(bedById(keep.bed), keep.p, keep.isNew); else render(); },
    "g-aim": () => { const a = el.dataset.a, l = W.g.aims, i = l.indexOf(a); if(i >= 0) l.splice(i, 1); else l.push(a); el.setAttribute("aria-pressed", i < 0); },
    "g-exp": () => { W.g.exp = el.dataset.v; $$('[data-act="g-exp"]').forEach(b => b.setAttribute("aria-pressed", b === el)); },
    "g-time": () => { W.g.time = el.dataset.v; $$('[data-act="g-time"]').forEach(b => b.setAttribute("aria-pressed", b === el)); },
    "g-people": () => { W.g.people = +el.dataset.n; $$('[data-act="g-people"]').forEach(b => b.setAttribute("aria-pressed", b === el)); },
    "g-step": () => goalsSheet(+el.dataset.s, W.editGoals),
    "g-done": goalsDone,
    "g-skip": () => { W.skipGoals = true; W.g = null; setup(0); },
    "goals-edit": () => { W = {g:null}; goalsSheet(1, true); },
    "hm-add": () => { const id = el.dataset.crop; change(() => { ensureWant(id); if(P.beds.length) replanCrop(id); }, CROP[id].name + " added"); },
    feedback: () => feedbackSheet(el.dataset.k),
    "fb-kind": () => { ED.kind = el.dataset.k; $$('[data-act="fb-kind"]').forEach(b => b.setAttribute("aria-pressed", b === el)); $("#fb-text").placeholder = FB_KINDS.find(x => x[0] === ED.kind)[2]; },
    "fb-send": () => sendFeedback(el),
    inbox: async () => { inboxSheet(); await loadInbox(); if(ED && ED.type === "inbox") inboxSheet(); },
    "inbox-refresh": async () => { el.disabled = true; el.textContent = "Checking…"; await loadInbox(); inboxSheet(); render(); },
    "ib-done": async () => { const it = INBOX.items.find(x => x.id === el.dataset.id); try{ await ownerFetch("/" + el.dataset.id, {method:"PATCH", body:JSON.stringify({done:el.dataset.v === "1"})}); it.done = el.dataset.v === "1"; }catch(e){ toast("Couldn’t save that just now"); } inboxSheet(); render(); },
    "ib-del": async () => { if(!confirmTwice(el, "Tap again to delete")) return; try{ await ownerFetch("/" + el.dataset.id, {method:"DELETE"}); INBOX.items = INBOX.items.filter(x => x.id !== el.dataset.id); }catch(e){ toast("Couldn’t delete that just now"); } inboxSheet(); render(); },
    "owner-forget": () => { if(!confirmTwice(el, "Tap again: you’ll need the owner link to see it again")) return; ownerKey = ""; INBOX = null; try{ localStorage.removeItem(OKEY); }catch(e){} render(); toast("The inbox is hidden on this device"); },
    quick: () => { W = {quick:true, q:(W && W.q) || null}; setup(1); },
    "qs-n": () => { W.q.n = clamp(W.q.n + +el.dataset.d, 1, 48); $("#qs-n").textContent = W.q.n; },
    "qs-size": () => { W.q.size = +el.dataset.i; $$('[data-act="qs-size"]').forEach(b => b.setAttribute("aria-pressed", b === el)); },
    "qs-prep": () => { W.q.prep = +el.dataset.v; $$('[data-act="qs-prep"]').forEach(b => b.setAttribute("aria-pressed", b === el)); },
    "qs-done": () => { quickBeds(); finishSetup(); },
    "steps-show": () => change(() => { delete P.hideSteps; }),
    "steps-hide": () => change(() => { P.hideSteps = true; }, "Hidden. You’ll find the guide under the ? button."),
    "nav-beds": () => { gardenView = "list"; go("garden"); toast(phone() ? "Tap a bed, then its readiness, to change it or mark it Planted" : "Tap a bed’s readiness to change it, or mark it Planted"); },
    "nav-map": () => { if(phone()) return go("scale"); gardenView = "map"; go("garden"); },
    "help-tab": () => { helpTab = el.dataset.t; render(); },
    "start-guide": () => go("help"),
    start: () => startOnboarding(),
    packet: () => packetSheet(),
    "pk-edit": () => packetSheet({id:el.dataset.crop}),
    "pk-kind": () => { ED.d.kind = el.dataset.k; $$('[data-act="pk-kind"]').forEach(b => b.setAttribute("aria-pressed", b === el)); $("#pk-har-l").textContent = ED.d.kind === "flower" ? "Flowers" : "Harvest"; pkSum(); },
    "pk-m": () => { const f = el.dataset.f, m = +el.dataset.m, a = ED.d[f]; const i = a.indexOf(m); if(i >= 0) a.splice(i, 1); else a.push(m); el.setAttribute("aria-pressed", i < 0); pkSum(); },
    "pk-save": savePacket,
    "pk-cancel": () => { if(ED.back) orderSheet(ED.back.rows); else { closeSheet(); render(); } },
    units: () => { if(view === "start" && W && W.ob && W.ob.step === "own") ownKeep(); P.units = el.dataset.u; if(P.units !== "ft") delete P.units; save(); render(); },
    "grow-now": () => { const id = el.dataset.crop, bs = P.beds.filter(b => !b.future); if(bs.length === 1) return existingSheet(bs[0], null, null, id); sheet("Where are the " + lname(CROP[id]) + " growing?", '<div class="chips">' + bs.map(b => '<button class="chip" data-act="ex-add" data-bed="' + b.id + '" data-crop="' + id + '">' + esc(b.name) + "</button>").join("") + "</div>"); },
    "left-add": () => packetSheet({name:leftLines()[+el.dataset.i]}),
    "left-done": () => change(() => { delete P.leftOut; }, "Left out"),
    "so-packet": () => { const i = +el.closest("[data-row]").dataset.row, r = ED.rows[i]; const name = r.line.replace(/£\s*\d+(\.\d\d)?/g, "").replace(/\b\d+\s*(seeds?|sds)\b/gi, "").replace(/\s+x\s*\d+\b/i, "").trim(); packetSheet({name:name.charAt(0).toUpperCase() + name.slice(1), variety:r.variety, seeds:r.seeds || "", back:{rows:ED.rows, row:i}}); },
    log: () => logSheet(el.dataset.crop, el.dataset.id),
    remind: remindSheet,
    "rm-day": () => { P.remind = Object.assign(remind(), {day:+el.dataset.d}); save(); $$('[data-act="rm-day"]').forEach(b => b.setAttribute("aria-pressed", b.dataset.d === el.dataset.d)); },
    "rm-ics": () => { P.tick = Object.assign(P.tick || {}, {remind:true}); save(); remindICS(); },
    "lg-unit": () => { ED.unit = el.dataset.u; $$("#lg-unit button").forEach(b => b.setAttribute("aria-pressed", b === el)); },
    "lg-save": () => logSave(!!el.dataset.more),
    "lg-del": () => { const id = el.dataset.id; change(() => { P.harvests = P.harvests.filter(h => h.id !== id); }, "Entry deleted"); logPlants(); },
    "yield-mine": () => { const id = el.dataset.crop; change(() => { wantOf(id).amt.yield = +el.dataset.y; replanCrop(id); }, "Planning " + CROP[id].name.toLowerCase() + " with your own yield"); },
    "yield-guide": () => { const id = el.dataset.crop; change(() => { delete wantOf(id).amt.yield; replanCrop(id); }, "Back to the guide’s yield"); },
    "gap-add": () => { const b = bedById(el.dataset.bed), c = CROP[el.dataset.crop]; const p = newPlant(c.id, +el.dataset.month, +el.dataset.yr); const gs = +el.dataset.span || 1, sp = c.gm ? gs : Math.min(gs, slicesForRows(c, rowsIn(c, gs))); Object.assign(p, {bed:b.id, part:+el.dataset.part, span:sp, half:el.dataset.half || "a", pin:true, area:r1(partArea(b) * sp)}); delete p.auto; if(el.dataset.plant) p.dates = {plant:el.dataset.plant}; if(el.dataset.cut) p.dates = {sow:el.dataset.sow, harvest:el.dataset.cut}; const d = datesOf(p); if(d.plant){ p.month = monthOf(d.sow); p.half = parse(d.sow).getDate() > 15 ? "b" : "a"; p.yr = parse(d.sow).getFullYear() - P.year; } change(() => { P.plants.push(p); if(!wantOf(c.id) && !c.gm){ const w = ensureWant(c.id); w.amt.pw = 0; } }, c.name + " added to " + whereText(p) + (d.plant ? ": start it in modules " + fmt(d.sow) : "")); },
    "gap-more": () => { const b = bedById(el.dataset.bed), i = +el.dataset.part, gs = +el.dataset.span || 1, from = el.dataset.from, to = el.dataset.to; pickCrop({gap:{bed:b.id, part:i, span:gs, from, to}, gapText:b.name + (gs >= b.parts ? "" : ", " + cmTxt(gs * SLICE)) + " is free from " + fmtY(from) + " until " + (to >= (P.year + 1) + "-03-01" ? "next spring" : fmtY(to)) + "."}); },
    indoors: () => { const on = el.dataset.v === "1"; if(!!P.indoors === on) return; delete P.cover; delete P.coverSize; if(!P.setupDone || !P.wants.length){ P.indoors = on; save(); $$('[data-act="indoors"]').forEach(b => b.setAttribute("aria-pressed", b.dataset.v === el.dataset.v)); return; } change(() => { P.indoors = on; fillAll(); }, on ? "Early sowings under cover switched on; beds refilled" : "Early sowings under cover switched off; beds refilled"); },
    "so-read": () => { ED.rows = readList($("#so-text").value); orderRows(); },
    "so-add": orderAdd,
    "por-std": () => { const id = el.dataset.crop, w = wantOf(id); change(() => { w.amt.por = stdPortion(CROP[id]); replanCrop(id); }, "Standard portion for " + CROP[id].name.toLowerCase()); },
    "por-std-all": () => change(() => { P.wants.forEach(w => { if(!CROP[w.crop].flower) w.amt.por = stdPortion(CROP[w.crop]); }); fillAll(); }, "Standard portions for every crop; beds refilled"),
    amt: () => { const id = el.dataset.crop, w = wantOf(id); change(() => { w.amt[el.dataset.k] = +el.dataset.v; if(el.dataset.k === "n") w.amt.pw = 1; if(w.amt.weeks != null) delete w.amt.weeks; replanCrop(id); }); },
    "save-crop": saveCrop,
    del: () => { const id = ED.p.id, n = CROP[ED.p.crop].name; closeSheet(); change(() => { P.plants = P.plants.filter(p => p.id !== id); }, n + " removed"); },
    again: () => { const src = P.plants.find(x => x.id === el.dataset.id) || (ED && ED.p); const c = CROP[src.crop]; const s = addWeeks(datesOf(src).sow, c.succ || 4); const q = newPlant(src.crop, monthOf(s), parse(s).getFullYear() - P.year); q.half = parse(s).getDate() > 15 ? "b" : "a"; q.variety = src.variety || ""; q.amount = src.amount; change(() => { P.plants.push(q); placeAll(q, src.area || 0); }, "Next sowing of " + c.name.toLowerCase() + " added for " + fmt(datesOf(q).sow)); closeSheet(); },
    part: () => { const b = bedById(el.dataset.bed), i = +el.dataset.part, gs = +el.dataset.span || 1; const sel = gardenMonth || today.slice(0, 7) + "-15"; const prev = P.plants.filter(p => p.bed === b.id && parts(p).includes(i) && span(p)[1] <= sel).map(span).map(s => s[1]).sort().pop() || monday(addDays(sel, -14)); const nextP = P.plants.filter(p => p.bed === b.id && parts(p).includes(i) && span(p)[0] > sel).map(span).map(s => s[0]).sort()[0] || (P.year + 1) + "-03-01"; const from = maxD(prev, thisWeek); pickCrop({gap:{bed:b.id, part:i, span:gs, from, to:nextP}, gapText:b.name + (gs >= b.parts ? "" : ", " + cmTxt(gs * SLICE)) + " is free from " + fmtY(from) + " until " + fmtY(nextP) + "."}); },
    month: () => { gardenMonth = el.dataset.d; if(gardenView === "map") mapMode = "crops"; render(); },
    "pm-step": () => { const ms = seasonMonths(), cur = planMonth || today.slice(0, 7) + "-15"; let i = ms.findIndex(x => x.d === cur); if(i < 0) i = cur < ms[0].d ? 0 : cur > ms[ms.length - 1].d ? ms.length - 1 : 3; planMonth = ms[clamp(i + +el.dataset.d, 0, ms.length - 1)].d; render(); },
    "pm-open": () => { gardenMonth = el.dataset.d; mapMode = "crops"; go("garden"); },
    print: () => window.print(),
    pod: () => podSheet(),
    "pod-what": () => { ED.what = ED.what === el.dataset.v ? "" : el.dataset.v; $$('[data-act="pod-what"]').forEach(b => b.setAttribute("aria-pressed", b.dataset.v === ED.what)); },
    "pod-price": () => { ED.price = ED.price === el.dataset.v ? "" : el.dataset.v; $$('[data-act="pod-price"]').forEach(b => b.setAttribute("aria-pressed", b.dataset.v === ED.price)); },
    "pod-send": () => podSend(el),
    "pod-copy": async () => { const e = podSummary(INBOX.items).emails; try{ await navigator.clipboard.writeText(e.join(", ")); toast("Copied " + plural(e.length, "email") + ": paste them into Bcc"); }catch(x){ prompt("Copy these addresses:", e.join(", ")); } },
    "pr-start": () => { PR.start = el.dataset.v; render(); },
    "pr-paper": () => { PR.paper = el.dataset.v; render(); },
    "var-add": () => varAddSheet(el.dataset.crop),
    "var-save": () => { const id = ED.crop, w = wantOf(id), sv = $("#va-sel").value, name = (sv && sv !== "__other" ? sv : $("#va-other").value).trim(); if(!name){ toast("Choose or type a variety"); return; } if(varsOf(w).some(v => v.name === name)){ toast(name + " is already on the list"); return; } closeSheet(); change(() => { const vs = varsOf(w).map(v => ({name:v.name, share:+v.share || 1})); vs.push({name, share:vs.length ? vs.reduce((a, v) => a + v.share, 0) / vs.length : 1}); w.vars = vs; w.variety = vs[0].name; replanCrop(id); }, name + " added: the " + lname(CROP[id]) + " is shared between " + plural(varsOf(w).length + 1, "variety", "varieties")); },
    "var-del": () => { const id = el.dataset.crop, w = wantOf(id), i = +el.dataset.i, gone = w.vars[i].name; change(() => { w.vars.splice(i, 1); if(w.vars.length < 2){ w.variety = (w.vars[0] || {}).name || w.variety; w.vars = []; } replanCrop(id); }, gone + " removed"); },
    "job-later": () => { const q = P.plants.find(x => x.id === el.dataset.id), k = el.dataset.key, d = datesOf(q), to = (() => { let w = monday(addWeeks(d[k], 1)), n = 0; while(isAway(w) && n++ < 8) w = addWeeks(w, 1); return w; })(); change(() => { q.dates = Object.assign({}, q.dates || {}); if(k === "sow"){ delete q.dates.plant; delete q.dates.harvest; delete q.dates.clear; } else { delete q.dates.harvest; delete q.dates.clear; } q.dates[k] = to; q.pin = true; if(k === "sow"){ q.month = monthOf(to); q.half = parse(to).getDate() > 15 ? "b" : "a"; q.yr = parse(to).getFullYear() - P.year; } }, CROP[q.crop].name + ": moved to the week of " + fmt(to)); },
    "free-weeks": () => weeksSheet("free"),
    "away-weeks": () => weeksSheet("away"),
    "fw-toggle": () => weekToggle(el),
    "away-plan": () => { const n0 = awayJobs().length, can = new Set(awayJobs().map(j => j.p.id)).size - awayStuck().length; closeSheet(); if(!can){ render(); toast(n0 ? "There’s no other good week nearby for " + (n0 === 1 ? "it" : "them") + ", so nothing’s moved" : "No sowing or planting falls in those weeks"); return; }
      change(() => planRoundAway(), null); const left = awayJobs().length; toast(plural(n0 - left, "job") + " moved to weeks you’re here" + (left ? ". " + left + " had no other good week nearby" : ""), true); },
    "free-plan": () => { const n = planIntoFreeWeeks(true); closeSheet(); if(!n){ render(); toast("Nothing to move: no sowings near those weeks"); return; } change(() => planIntoFreeWeeks(), null); toast(plural(n, "sowing") + " moved to when you have more time", true); },
    about: () => toCard("about"), privacy: () => toCard("privacy"),
    "count-off": () => { setSeen("off"); render(); toast("This device won’t be counted"); },
    "count-on": () => { setSeen(utcDay()); render(); toast("This device will be counted again from tomorrow"); },
    "pr-what": () => { PR.what = el.dataset.v; render(); },
    "print-go": () => { PR.what = el.dataset.what || "plan"; go("print"); },
    region: () => { W = W || {}; setup(1); },
    "zone-pick": () => { const z = ZONES.find(x => x[0] === +el.dataset.v); P.region = "intl"; P.zone = z[0]; P.lf = P.year + "-" + z[1]; P.ff = P.year + "-" + z[2]; save(); closeSheet(); render(); toast("Frost dates set for zone " + z[0]); },
    "region-pick": () => { const r = REGIONS.find(x => x[0] === el.dataset.r); P.region = r[0]; if(r[0] !== "custom"){ P.lf = P.year + "-" + r[2]; P.ff = P.year + "-" + r[3]; } save(); if(W && W.quick) return quickSpace(); if(inSetup || (W && W.running)) setup(2); else { closeSheet(); render(); toast(r[0] === "custom" ? "Type your frost dates below" : "Frost dates set for " + r[1]); } },
    setup: () => { W = W || {}; if(+el.dataset.step === 1 && P.setupDone){ W = {running:true}; } setup(+el.dataset.step); },
    people: () => { const n = +el.dataset.n, f = n / (P.people || 2); change(() => { P.people = n; P.wants.forEach(w => { if(!CROP[w.crop].flower) w.amt.por = Math.max(5, Math.round(w.amt.por * f / 10) * 10); }); fillAll(); }, "Portions changed for " + plural(n, "person", "people") + "; beds refilled"); },
    finish: finishSetup, example,
    "beds-edit": openBedsEditor,
    gview: () => { gardenView = el.dataset.v; try{ localStorage.setItem("allotment-simple:gview", gardenView); }catch(e){} mapSel = null; render(); },
    "map-menu": () => { mapMenu = !mapMenu; render(); },
    "map-mode": () => { mapMode = el.dataset.m; mapMenu = false; render(); },
    "map-move": () => { mapMove = !mapMove; mapMenu = false; render(); },
    "map-zoom": () => { const i = clamp(ZOOMS.indexOf(mapZoom) + +el.dataset.d, 0, ZOOMS.length - 1); mapZoom = ZOOMS[i]; render(); },
    "map-nudge": () => { const o = mapObj(mapSel); if(!o) return; const sz = objSize(mapSel, o), d = el.dataset.d, st = 0.1; change(() => { plotMade(); if(d === "l") o.x -= st; if(d === "r") o.x += st; if(d === "u") o.y -= st; if(d === "d") o.y += st; o.x = r1(clamp(o.x, 0, Math.max(0, P.map.w - sz.w))); o.y = r1(clamp(o.y, 0, Math.max(0, P.map.h - sz.h))); }); },
    "map-layer": () => { mapLayer = el.dataset.l; try{ localStorage.setItem("allotment-simple:mlayer", mapLayer); }catch(e){} if(mapSel && !shownOnMap(mapObj(mapSel))) mapSel = null; render(); },
    "map-newbed": () => { mapMenu = false; if(!P.sections.length) addSection(); const sec = P.sections[P.sections.length - 1]; const b = addBed(sec); P.beds.pop(); const f = fp(b), sp = freeSpot(f.w, f.h); Object.assign(b, {x:sp.x, y:sp.y}); if(mapLayer === "plan"){ b.future = true; b.prep = 0; } change(() => { plotMade(); P.beds.push(b); }, mapLayer === "plan" ? "Planned bed " + b.name + " added: give it a build-by month" : "Bed " + b.name + " added"); mapSel = "b:" + b.id; render(); },
    "map-built": () => { const id = el.dataset.bed || (mapSel || "").split(":")[1], o = bedById(id) || P.map.items.find(x => x.id === id); if(!o) return; change(() => { delete o.future; delete o.buildBy; if(bedById(id)) fillAll(); }, (o.name || o.label || "It") + " is built" + (bedById(id) ? ": tap its readiness to say how ready it is" : "")); },
    "map-add": () => { mapMenu = false; const t = FEATURES[el.dataset.k], sp = freeSpot(t.w, t.h); const f = {id:uid("f"), kind:el.dataset.k, x:sp.x, y:sp.y, w:t.w, h:t.h, label:""}; if(mapLayer === "plan") f.future = true; change(() => { plotMade(); P.map.items.push(f); }); mapSel = "f:" + f.id; render(); },
    "map-rot": () => { const o = mapObj(mapSel); change(() => { plotMade(); if(mapSel[0] === "b") o.rot = !o.rot; else { const w = o.w; o.w = o.h; o.h = w; } const sz = objSize(mapSel, o); o.x = clamp(o.x, 0, Math.max(0, P.map.w - sz.w)); o.y = clamp(o.y, 0, Math.max(0, P.map.h - sz.h)); }); },
    "map-del": () => { const id = mapSel.split(":")[1]; mapSel = null; change(() => { P.map.items = P.map.items.filter(x => x.id !== id); }, "Removed from the map"); },
    "map-unplace": () => { const b = mapObj(mapSel); mapSel = null; change(() => { delete b.x; delete b.y; }, b.name + " taken off the map"); },
    "map-place": () => { const b = bedById(el.dataset.bed), f = fp(b), sp = freeSpot(f.w, f.h); change(() => { plotMade(); b.x = sp.x; b.y = sp.y; }); mapSel = "b:" + b.id; render(); },
    "map-north": () => change(() => { P.map.north = ((P.map.north || 0) + 45) % 360; }),
    "map-auto": () => { if(!confirmTwice(el, "Tap again: this moves every bed")) return; change(() => { const r = autoLayout(P.beds, P.map.w); P.map.h = Math.max(P.map.h, Math.ceil(r.h)); }, "Beds laid out in rows by section"); },
    prep: () => prepSheet(bedById(el.dataset.bed)),
    "bed-flag": () => { const b = bedById(el.dataset.bed), k = el.dataset.k, x = COVERS.find(y => y[0] === k); change(() => { b[k] = !b[k]; }, b.name + (b[k] ? ": no longer " : ": ") + x[1].toLowerCase()); if($("#sheet")) prepSheet(b); },
    "prep-set": () => { tick("prep"); const b = bedById(el.dataset.bed), i = +el.dataset.i; b.prepLog = b.prepLog || {}; for(let k = prepOf(b) + 1; k <= Math.min(i, 5); k++) b.prepLog[k] = today; b.prep = i; save(); render(); if(i === 6 && !P.plants.some(p => p.bed === b.id && p.existing)) existingSheet(b); else prepSheet(b); },
    "ex-add": () => existingSheet(bedById(el.dataset.bed), null, null, el.dataset.crop),
    "ex-edit": () => { const p = P.plants.find(x => x.id === el.dataset.id); if(p) existingSheet(bedById(p.bed), p); },
    "ex-save": () => saveExisting(false),
    "ex-again": () => saveExisting(true),
    "ex-del": () => { const id = ED.p.id; const b = bedById(ED.bed); closeSheet(); change(() => { P.plants = P.plants.filter(p => p.id !== id); }, "Removed"); if(b) prepSheet(b); },
    "prep-next": () => { tick("prep"); const b = bedById(el.dataset.bed); const i = prepOf(b) === 0 ? 3 : 5; change(() => { b.prepLog = b.prepLog || {}; b.prepLog[i] = today; b.prep = i; }, b.name + ": " + PREP[i].name.toLowerCase()); },
    "sec-prep": () => { tick("prep"); bedsIn(sectionById(el.dataset.sec)).forEach(b => { b.prep = +el.dataset.i; }); save(); refreshBedsEditor(); },
    stock: () => { P.tick = Object.assign(P.tick || {}, {trays:true}); P.stock = P.stock || {}; P.stock[el.dataset.t] = Math.max(0, (P.stock[el.dataset.t] || 0) + +el.dataset.d); save(); $$(".stock").forEach(x => x.outerHTML = stockHTML()); if(!$("#sheet")) render(); },
    "stock-edit": stockSheet,
    "routine-edit": routineSheet,
    "beds-done": () => { P.tick = Object.assign(P.tick || {}, {beds:true}); save(); closeSheet(); render(); },
    "sec-add": () => { addSection(); save(); refreshBedsEditor(); },
    "sec-del": () => { if(!confirmTwice(el, "Tap again to remove")) return; const id = el.dataset.sec; const gone = P.beds.filter(b => b.section === id).map(b => b.id); P.sections = P.sections.filter(s => s.id !== id); P.beds = P.beds.filter(b => b.section !== id); P.plants.forEach(p => { if(gone.includes(p.bed)) p.bed = ""; }); save(); refreshBedsEditor(); },
    "sec-size": () => { bedsIn(sectionById(el.dataset.sec)).forEach(b => { b.len = +el.dataset.l; b.wid = +el.dataset.w; reslice(b); }); save(); refreshBedsEditor(); },
    "sec-parts": () => { bedsIn(sectionById(el.dataset.sec)).forEach(b => { b.parts = +el.dataset.n; }); P.plants.forEach(p => { const b = bedById(p.bed); if(b && p.part >= b.parts){ p.part = 0; p.span = 1; } }); save(); refreshBedsEditor(); },
    "bed-add": () => { addBed(sectionById(el.dataset.sec)); save(); refreshBedsEditor(); },
    "bed-copy": () => { const src = bedById(el.dataset.bed); bedsIn(sectionById(src.section)).forEach(b => { b.len = src.len; b.wid = src.wid; reslice(b); }); save(); refreshBedsEditor(); toast("Every bed in " + sectionById(src.section).name + " is now " + dimTxt(src.len, src.wid)); },
    "bed-del": () => { const id = el.dataset.bed; P.beds = P.beds.filter(b => b.id !== id); P.plants.forEach(p => { if(p.bed === id) p.bed = ""; }); save(); refreshBedsEditor(); },
    "file-save": () => deliver(planFile(), "allotment-plan.json"), "file-open": openFile, "file-link": linkFile, reconnect,
    ics,
    "sync-start": startSync,
    "sync-join": () => joinSync(($("#join-code") || {}).value),
    "join-yes": joinYes,
    "sync-pair": () => pairSheet(false),
    "sync-now": async () => { if(SYNC.st.dirty) await push(); await pull(); render(); },
    "sync-stop": () => { if(confirmTwice(el, "Tap again to stop")) stopSync(); },
    "pair-copy": async () => { try{ await navigator.clipboard.writeText(pairLink()); toast("Link copied"); }catch(e){ $("#pair-link").select(); } },
    reset: () => { if(!confirmTwice(el, "Tap again to clear everything")) return; UNDO.push(JSON.stringify(P)); P = blank(); save(); startOnboarding(); }
  };
  if(A[a]){ e.preventDefault(); A[a](); }
});
document.addEventListener("change", e => {
  const t = e.target;
  if(t.dataset.own != null || t.dataset.ownfix != null) return ownInput(t, true);
  if(t.dataset.dfor) syncDate(t.dataset.dfor);
  if(t.dataset.job){ const p = P.plants.find(x => x.id === t.dataset.job), k = t.dataset.key; setTimeout(() => { if(t.checked && lateIssues(p.id).length){ const x = lateIssues(p.id)[0]; toast("That runs into the " + lname(CROP[x.q.crop]) + ". See Running late for ways to fix it."); } }, 50); const d = datesOf(p); change(() => { p.done = p.done || {}; if(t.checked){ const planned = d[k]; p.done[k] = monday(planned) === thisWeek ? planned : today; const ks = stagesOf(CROP[p.crop]); ks.slice(0, ks.indexOf(k)).forEach(x => { if(!p.done[x]) p.done[x] = d[x] < today ? d[x] : today; }); } else delete p.done[k]; }, t.checked ? "Done" : "Unticked"); return; }
  if(t.dataset.bf){ const b = bedById(t.closest("[data-bed]").dataset.bed); const f = t.dataset.bf; if(f === "prep") tick("prep"); b[f] = f === "name" ? t.value.trim() || b.name : f === "note" ? t.value.trim() : f === "cover" ? t.value === "1" : f === "prep" ? +t.value : f === "sun" ? t.value : f === "len" || f === "wid" ? typed(t.value) || b[f] : +t.value || b[f]; if(f === "len") reslice(b); save(); if(f === "parts" || f === "prep") refreshBedsEditor(); if(view === "bed" && f !== "note" && !$("#sheet")) render(); return; }
  if(t.dataset.rjob){ const R = P.routine; change(() => { if(t.checked) R.done[t.dataset.rjob] = thisWeek; else delete R.done[t.dataset.rjob]; }, t.checked ? "Done for this week" : "Unticked"); return; }
  if(t.dataset.routine){ const R = R0(), id = t.dataset.routine, r = allRoutine().find(x => x.id === id); if(r.sug || R.optIn){ if(t.checked) R.on[id] = true; else delete R.on[id]; } else { if(t.checked) delete R.off[id]; else R.off[id] = true; } save(); t.closest("li").classList.toggle("off", !t.checked); render(); return; }
  if(t.dataset.revery){ const R = R0(), id = t.dataset.revery, c = R.custom.find(x => x.id === id); if(c) c.every = +t.value; else R.every[id] = +t.value; save(); render(); return; }
  if(t.dataset.skipcover){ const b = bedById(t.dataset.skipcover); b.skipCover = t.checked; if(t.checked && prepOf(b) === 1) b.prep = 2; save(); prepSheet(b); render(); return; }
  if(t.dataset.stock){ P.tick = Object.assign(P.tick || {}, {trays:true}); P.stock[t.dataset.stock] = Math.max(0, Math.round(+t.value || 0)); save(); $$(".stock").forEach(x => x.outerHTML = stockHTML()); if(!$("#sheet")) render(); return; }
  if(t.dataset.mapsize){ const v = Math.max(2, typed(t.value) || 0); change(() => { P.map[t.dataset.mapsize] = v; }); return; }
  if(t.dataset.mf){ const o = mapObj(mapSel); change(() => { o[t.dataset.mf] = t.dataset.mf === "label" ? t.value.trim() : Math.max(0.2, typed(t.value) || o[t.dataset.mf]); }); return; }
  if(t.dataset.tilesec){ const b = bedById(t.dataset.tilesec), to = t.value; change(() => { b.section = to; P.beds = P.beds.filter(x => x !== b).concat(b); }, b.name + " moved to " + sectionById(to).name); return; }
  if(t.dataset.secname){ const s = sectionById(t.dataset.secname); s.name = t.value.trim() || s.name; save(); return; }
  if(t.dataset.variety){ const id = t.dataset.variety; if(t.id === "c-var"){ $("#c-var-other").hidden = t.value !== "__other"; return; } if(t.value === "__other"){ const o = $("#cv-other-" + id); if(o){ o.hidden = false; o.focus(); } return; } setVariety(id, t.value); return; }
  if(t.dataset.cvother){ setVariety(t.dataset.cvother, t.value.trim()); return; }
  if(t.dataset.vshare){ const [id, i] = t.dataset.vshare.split("|"), w = wantOf(id), v = Math.max(0, Math.min(100, +t.value || 0)); change(() => { const tot = varTotal(w), rest = w.vars.reduce((a, x, k) => a + (k === +i ? 0 : +x.share || 0), 0); /* keep the others' proportions; this one takes v% */ w.vars.forEach((x, k) => { x.share = k === +i ? v : rest ? (+x.share || 0) / rest * (100 - v) : (100 - v) / (w.vars.length - 1); }); replanCrop(id); }, "Shares updated"); return; }
  if(t.dataset.sorow && ED && ED.rows){ const r = ED.rows[+t.closest("[data-row]").dataset.row], k = t.dataset.sorow; if(k === "use") r.use = t.checked; else if(k === "seeds") r.seeds = Math.max(0, Math.round(+t.value || 0)); else r[k] = t.value.trim(); if(k === "crop"){ t.closest(".so-row").classList.toggle("unmatched", !t.value); const u = t.closest(".so-row").querySelector('[data-sorow="use"]'); u.checked = !!t.value; r.use = !!t.value; } const add = $('#sheet [data-act="so-add"]'); if(add) add.disabled = !ED.rows.some(x => x.crop && x.use !== false); return; }
  if(t.dataset.gs){ const k = t.dataset.gs; change(() => { P.tick = Object.assign(P.tick || {}, {[k]:t.checked}); }, t.checked ? "Ticked off" : "Unticked"); return; }
  if(t.dataset.seeds){ const w = wantOf(t.dataset.seeds); change(() => { const v = Math.max(0, Math.round(+t.value || 0)); if(v) w.seeds = v; else delete w.seeds; }); return; }
  if(t.dataset.fn){ const id = t.dataset.fn, w = wantOf(id), v = Math.round(+t.value || 0); if(v > 0) change(() => { w.amt.n = v; w.amt.pw = 1; replanCrop(id); }); return; }
  if(t.dataset.por){ const id = t.dataset.por, w = wantOf(id), v = Math.max(5, +t.value || 0); change(() => { w.amt.por = v; replanCrop(id); }); return; }
  if(t.dataset.buildby){ const b = bedById(t.dataset.buildby); change(() => { if(t.value) b.buildBy = t.value; else delete b.buildBy; fillAll(); }, t.value ? b.name + ": crops planned from " + MONTH[+t.value.slice(5) - 1] : b.name + ": no build date yet"); return; }
  if(t.dataset.bsun){ const b = bedById(t.dataset.bsun); change(() => { b.sun = t.value; }); return; }
  if(t.id === "s-name"){ change(() => P.name = t.value.trim() || "My plot", "Saved"); return; }
  if(t.id === "s-year"){ const y = +t.value; if(y > 2000){ change(() => { const dy = y - P.year; P.year = y; P.lf = (+P.lf.slice(0, 4) + dy) + P.lf.slice(4); P.ff = (+P.ff.slice(0, 4) + dy) + P.ff.slice(4); }, "Plan moved to " + y); } return; }
  if(t.id === "s-lf" || t.id === "s-ff"){ if(t.value) change(() => { P[t.id === "s-lf" ? "lf" : "ff"] = t.value; }, "Frost date saved: sowing dates updated"); return; }
  if(ED && ED.type === "packet" && t.closest("#sheet")){ pkSum(); return; }
  if(t.id === "rm-hour"){ P.remind = Object.assign(remind(), {hour:+t.value}); save(); return; }
  if(t.id === "lg-crop"){ ED.plant = ""; logPlants(); return; }
  if(ED && ED.type === "existing" && t.closest("#sheet")){ if(t.id === "ex-crop"){ const c = CROP[t.value]; $("#ex-vlist").innerHTML = c ? varietiesOf(c.id).map(v => '<option value="' + esc(v.name) + '">').join("") : ""; } exPreview(); return; }
  if(ED && ED.type === "crop" && t.closest("#sheet")) preview();
});
document.addEventListener("input", e => {
  if(e.target.dataset.own != null) return ownInput(e.target);
  if(e.target.id === "q"){ const q = e.target.value.trim().toLowerCase(); $$("#sheet .tile[data-q]").forEach(t => t.hidden = q && !t.dataset.q.includes(q)); $$("#sheet .level, #sheet .sug").forEach(l => l.hidden = !$$(".tile", l).some(t => !t.hidden)); if(q) $$("#sheet details").forEach(d => { if($$(".tile", d).some(t => !t.hidden)) d.open = true; }); }
});
document.addEventListener("keydown", e => { if(e.key === "Escape" && $("#sheet")) closeSheet(); if((e.metaKey || e.ctrlKey) && e.key === "z" && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName)){ e.preventDefault(); undo(); } });

/* ---------- start ---------- */
(async function(){
  P = load() || blank();
  await restoreLink();
  if(P.setupDone && !location.hash) view = openOn()[0] || "todo";
  render();
  const hm = /[#&]sync=([a-z0-9-]+)/i.exec(location.hash);
  if(hm){ history.replaceState(null, "", location.pathname + location.search); await joinSync(hm[1]); }
  else if(/[#&]owner=([A-Za-z0-9_-]{20,})/.test(location.hash)){ const k = /[#&]owner=([A-Za-z0-9_-]{20,})/.exec(location.hash)[1]; history.replaceState(null, "", location.pathname + location.search); await claimOwner(k); if(!P.setupDone) startOnboarding(); }
  else if(/[#&]guide\b/.test(location.hash)){ view = "help"; render(); }
  else if(!P.setupDone) startOnboarding();
  else splash();
  if(view !== "start") try{ history.replaceState(navState(), ""); }catch(e){}
  setLook(getLook());
  if(ownerKey){ loadInbox().then(() => { if(!$("#sheet") && (view === "todo" || view === "plan")) render(); }); }
  else if(!window.__moving) countVisit();
  pull(true);
  try{ if(sessionStorage.getItem("allotment-simple:moved")){ sessionStorage.removeItem("allotment-simple:moved"); setTimeout(() => toast("The planner has a new address, and your plan came with it. Bookmark this page."), 600); } }catch(e){}
  window.__plan = {get P(){ return P; }, readList, suggestions:() => suggestions().map(x => ({id:x.c.id, name:x.c.name, why:x.why})), placeNow:() => { P.autoPlace = true; fillAll(); save(); render(); }, spaceByMonth, lateIssues:() => lateIssues().map(x => ({p:x.p.id, q:x.q.id, late:x.late})), myYield, weekList, seasonGaps, gmIdea, amountPlan2:(id) => amountPlan(CROP[id], wantOf(id).amt), datesOf, checks, fillers, amountPlan, CROP, trayUse, startOf, prepLeft, routineDue, harvestDue, issuesOf};
})();
})();
