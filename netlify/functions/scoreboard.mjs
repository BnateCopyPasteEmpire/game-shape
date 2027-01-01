// Game Shape scoreboard: weekly points and 3-month season standings.
// GET  /.netlify/functions/scoreboard?week=YYYY-MM-DD&season=S1   -> { week, players, season, standings, prize }
// POST /.netlify/functions/scoreboard  {id, name, accent, week, score, stats, season: {id, points, tot, badges, miles, books, shelf}}
// POST /.netlify/functions/scoreboard  {action: "prize", pin, season, text}   (Brett only, ADMIN_PIN)
// POST /.netlify/functions/scoreboard  {action: "reset", pin, id, block}       (Brett only) clear a player; block also keeps a join-link player off
// Storage: Netlify Blobs store "scoreboard": "week-YYYY-MM-DD", "season-S1", "prize-S1".
import { getStore } from "@netlify/blobs";

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const okWeek = w => /^\d{4}-\d{2}-\d{2}$/.test(String(w || ""));
// Season 2 (from Jan 4, 2027) and later: one league, one board. Its week boards get their own key so they never mix with Season 1.
const newRules = s => /^S\d+$/.test(String(s || "")) && +String(s).slice(1) >= 2;
const okSeason = s => /^[SB]\d{1,3}$/.test(String(s || ""));
// Leagues: "S" seasons = the crew (Brett, Mark, Will). "B" seasons = Brett vs Nick. Each league keeps its own week boards too,
// so Mark and Will never see Nick and Nick never sees them.
const weekKey = (week, season) => (/^B/.test(String(season || "")) ? "bweek-" : newRules(season) ? "week-" + season + "-" : "week-") + week;
const num = (v, max) => Math.max(0, Math.min(max, Math.round(+v || 0)));
const clean = (v, max) => String(v == null ? "" : v).replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
// Home snapshot (v3.14.0): each player's day so the crew can see each other's home page, not just a score.
function home(h) {
  if (!h || typeof h !== "object") return null;
  const dec = (v, max) => v == null || v === "" ? null : Math.max(0, Math.min(max, Math.round((+v || 0) * 10) / 10));
  return { date: okWeek(h.date) ? h.date : "", wo: clean(h.wo, 80), woDone: !!h.woDone, quick: !!h.quick, picked: !!h.picked, loc: clean(h.loc, 30), water: num(h.water, 400), protein: num(h.protein, 600), sleep: dec(h.sleep, 16), read: num(h.read, 1440), miles: dec(h.miles, 100), streak: num(h.streak, 5000),
    week: (Array.isArray(h.week) ? h.week : []).slice(0, 7).map(x => ({ d: okWeek(x && x.d) ? x.d : "", f: clean(x && x.f, 40), done: !!(x && x.done) })) };
}
// Book shelf for the Crew Board: what each player is reading and has finished.
function shelf(a) { return (Array.isArray(a) ? a : []).slice(0, 60).map(x => x && typeof x === "object" ? { id: String(x.id || "").replace(/[^a-z0-9-]/gi, "").slice(0, 80), t: clean(x.t, 120), a: clean(x.a, 80), s: x.s === "done" ? "done" : "reading", p: num(x.p, 100), m: num(x.m, 100000), h: x.h === "a" ? "a" : "r", r: num(x.r, 5), d: okWeek(x.d) ? x.d : "" } : null).filter(x => x && x.id && x.t); }
const DEFAULT_PRIZE = "The first-ever Game Shape merch";
const byScore = (a, b) => b.score - a.score;
const CATS = ["workout", "court", "run", "water", "protein", "sleep", "affirm", "read", "bonus"], CHECKS = ["workout", "water", "sleep", "read", "protein", "affirm", "allIn"];
function weeks(w) {
  const out = {}; if (!w || typeof w !== "object") return out;
  Object.keys(w).filter(okWeek).sort().slice(-20).forEach(ws => { const x = w[ws] || {}; out[ws] = { hits: num(x.hits, 35), pts: num(x.pts, 5000), tier: TV[x.tier] != null ? x.tier : null }; });
  return out;
}
function today(t) {
  if (!t || !okWeek(t.date)) return null;
  const cats = {}, checks = {}; CATS.forEach(k => { cats[k] = num((t.cats || {})[k], 500); }); CHECKS.forEach(k => { checks[k] = !!(t.checks || {})[k]; });
  return { date: t.date, pts: num(t.pts, 2000), cats, checks };
}

/* Golden Tropics Badge: for each finished month, the best weekly medal total (Gold 3, Silver 2, Bronze 1, Poop 0) wins +300. Ties share it.
   A week belongs to the month its Thursday falls in. */
const TV = { gold: 3, silver: 2, bronze: 1, poop: 0 }, GOLDEN = 300;
function thursdayMonth(ws) { const d = new Date(ws + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 3); return d.toISOString().slice(0, 7); }
function goldens(recs, season) {
  const bro = /^B/.test(String(season || ""));   // Brett vs Nick: Golden Spartan. Trial weeks (December) count toward January.
  const nowM = new Date().toISOString().slice(0, 7), by = {};
  recs.forEach(r => Object.entries(r.weeks || {}).forEach(([ws, w]) => { if (!w || !w.tier) return; let m = thursdayMonth(ws); if (bro && m < "2027-01") m = "2027-01"; if (m >= nowM) return; by[m] = by[m] || {}; const e = by[m][r.id] = by[m][r.id] || { v: 0, h: 0 }; e.v += TV[w.tier] || 0; e.h += +w.pts || 0; }));
  const out = {};
  for (const m in by) { const es = Object.entries(by[m]); const best = Math.max(...es.map(([, e]) => e.v)); if (best <= 0) continue; const top = es.filter(([, e]) => e.v === best), bh = Math.max(...top.map(([, e]) => e.h)); out[m] = top.filter(([, e]) => e.h === bh).map(([id]) => id); }
  return out;
}
/* Season 2 on: most points in the month takes the Golden Game Shape Badge. Every day counts.
   Worth 0 points. A month is called once it's over in Eastern time and every phone has checked in since, or 2 days later. Ties share it. */
const ymdET = d => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(d);
function spanOf(id) { const n = +id.slice(1); if (n === 2) return ["2027-01-04", ["2027-01", "2027-02", "2027-03"]]; const m0 = 3 + (n - 3) * 3, ms = [0, 1, 2].map(i => { const k = m0 + i; return (2027 + Math.floor(k / 12)) + "-" + String(k % 12 + 1).padStart(2, "0"); }); return [ms[0] + "-01", ms]; }
function monthBest(recs, season, now = new Date()) {
  const today = ymdET(now), out = {}, [start, months] = spanOf(season);
  for (const m of months) {
    const n = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate(), end = m + "-" + n; if (today <= end) continue;
    const late = recs.some(r => !r.updated || ymdET(new Date(r.updated)) <= end), grace = ymdET(new Date(Date.parse(end + "T17:00:00Z") + 3 * 864e5));
    if (late && today < grace) continue;
    const sc = recs.map(r => { let s = 0; for (let i = 1; i <= n; i++) { const d = m + "-" + String(i).padStart(2, "0"); if (d >= start) s += +(r.days || {})[d] || 0; } return { id: r.id, s }; });
    const top = Math.max(0, ...sc.map(x => x.s)); if (top) out[m] = sc.filter(x => x.s === top).map(x => x.id);
  }
  return out;
}
async function read(store, week, season) {
  const out = {};
  if (okWeek(week)) out.players = Object.values((await store.get(weekKey(week, season), { type: "json" })) || {}).sort(byScore);
  if (okSeason(season)) {
    const recs = Object.values((await store.get("season-" + season, { type: "json" })) || {});
    const fresh = newRules(season); out.goldens = fresh ? monthBest(recs, season) : goldens(recs, season);
    recs.forEach(r => { const n = Object.values(out.goldens).filter(ids => ids.includes(r.id)).length; r.goldenCount = n; r.points = (r.points || 0) + (fresh ? 0 : n * GOLDEN); });
    out.standings = recs.sort((a, b) => b.points - a.points);
    out.prize = (await store.get("prize-" + season, { type: "json" })) || DEFAULT_PRIZE;
  }
  return out;
}

// Daily points for the score graphs: { "YYYY-MM-DD": pts }, last 120 days only.
function days(d) { const out = {}; if (!d || typeof d !== "object") return out; Object.keys(d).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort().slice(-120).forEach(k => { const v = num(d[k], 2000); if (v) out[k] = v; }); return out; }

export default async (req) => {
  const store = getStore("scoreboard");
  const url = new URL(req.url);
  if (req.method === "GET") return json({ week: url.searchParams.get("week"), season: url.searchParams.get("season"), ...(await read(store, url.searchParams.get("week"), url.searchParams.get("season"))) });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: "Bad request" }, 400); }

  if (b.action === "reset") {   // Brett only: clear one player's scoreboard records (used if someone else opened their link)
    if (!process.env.ADMIN_PIN || b.pin !== process.env.ADMIN_PIN) return json({ error: "Wrong PIN" }, 401);
    const rid = String(b.id || "").toLowerCase(); if (!/^[a-z0-9-]{2,20}$/.test(rid)) return json({ error: "Bad request" }, 400);
    const { blobs } = await store.list(); let n = 0;
    for (const bl of blobs) { if (!/^(b?week|season)-/.test(bl.key)) continue; const d = (await store.get(bl.key, { type: "json" })) || {}; if (d[rid]) { delete d[rid]; await store.setJSON(bl.key, d); n++; } }
    const block = !!b.block && /^p[a-z0-9]{8}$/.test(rid);   // only people from the join link can be shut out
    if (block) { const out = (await store.get("blocked", { type: "json" })) || []; if (!out.includes(rid)) await store.setJSON("blocked", [...out, rid].slice(-200)); }
    return json({ ok: true, cleared: n, blocked: block });
  }
  if (b.action === "prize") {
    if (!process.env.ADMIN_PIN || b.pin !== process.env.ADMIN_PIN) return json({ error: "Wrong PIN" }, 401);
    if (!okSeason(b.season)) return json({ error: "Bad season" }, 400);
    await store.setJSON("prize-" + b.season, String(b.text || "").replace(/[<>]/g, "").trim().slice(0, 140) || DEFAULT_PRIZE);
    return json({ ok: true, ...(await read(store, null, b.season)) });
  }

  const id = String(b.id || "").toLowerCase();
  if (!/^[a-z0-9-]{2,20}$/.test(id) || !okWeek(b.week)) return json({ error: "Bad request" }, 400);
  if (/^p[a-z0-9]{8}$/.test(id) && ((await store.get("blocked", { type: "json" })) || []).includes(id)) return json({ ok: true, ...(await read(store, b.week, b.season && b.season.id)) });   // removed: nothing is written
  const name = String(b.name || id).replace(/[<>]/g, "").trim().slice(0, 20) || id;
  const accent = /^#[0-9a-f]{6}$/i.test(String(b.accent || "")) ? b.accent : "#ff8200";
  const s = b.stats || {};
  const rec = {
    id, name, accent, score: num(b.score, 3000),
    stats: { workouts: num(s.workouts, 7), quick: num(s.quick, 7), active: num(s.active, 7), water: num(s.water, 7), protein: num(s.protein, 7), readMin: num(s.readMin, 2000), sleep: num(s.sleep, 7), miles: Math.max(0, Math.min(200, Math.round((+s.miles || 0) * 10) / 10)) },
    updated: new Date().toISOString()
  };
  const wk = weekKey(b.week, b.season && b.season.id), wdata = (await store.get(wk, { type: "json" })) || {};
  wdata[id] = rec; await store.setJSON(wk, wdata);

  const se = b.season;
  if (se && okSeason(se.id)) {
    const t = se.tot || {}, cats = ["workout", "court", "run", "water", "protein", "sleep", "affirm", "read", "bonus", "books", "badges"], tot = {};
    cats.forEach(k => { tot[k] = num(t[k], 20000); });
    const sk = "season-" + se.id, sdata = (await store.get(sk, { type: "json" })) || {};
    sdata[id] = { id, name, accent, points: num(se.points, 60000), tot, badges: (Array.isArray(se.badges) ? se.badges : []).slice(0, 40).map(x => String(x).slice(0, 12)),
      miles: Math.max(0, Math.min(3000, Math.round((+se.miles || 0) * 10) / 10)), books: num(se.books, 100), allInDays: num(se.allInDays, 400),
      days: days(se.days), today: today(se.today), weekPts: num(se.weekPts, 5000), weekHits: num(se.weekHits, 35), weeks: weeks(se.weeks), badgesToday: (Array.isArray(se.badgesToday) ? se.badgesToday : []).slice(0, 20).map(x => String(x).slice(0, 12)),
      lifetime: num(se.lifetime, 5000), allInEver: num(se.allInEver, 5000), shelf: Array.isArray(se.shelf) ? shelf(se.shelf) : ((sdata[id] || {}).shelf || []), home: se.home ? home(se.home) : ((sdata[id] || {}).home || null), updated: rec.updated };
    await store.setJSON(sk, sdata);
  }
  return json({ ok: true, ...(await read(store, b.week, se && se.id)) });
};
