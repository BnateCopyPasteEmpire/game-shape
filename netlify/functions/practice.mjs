// Game Shape team practice moves (crew only). Anyone on the crew can move one week's practice.
// GET  /.netlify/functions/practice            -> { moves: { "<regular date>": { to: "<date>" | "", by, at } } }
// POST /.netlify/functions/practice  {from, to, by}   to "" = no practice that week, to === from = back to normal
// Storage: Netlify Blobs store "crew", key "practiceMoves".
import { getStore } from "@netlify/blobs";

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const isDate = d => /^20\d\d-\d\d-\d\d$/.test(String(d || ""));
const DAY = 864e5;

export default async (req) => {
  const store = getStore("crew");
  const moves = (await store.get("practiceMoves", { type: "json" })) || {};
  if (req.method === "GET") return json({ moves });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: "Bad request" }, 400); }
  const from = String(b.from || ""), to = String(b.to == null ? "" : b.to);
  if (!isDate(from) || (to && !isDate(to))) return json({ error: "Bad date" }, 400);
  if (to && Math.abs(new Date(to) - new Date(from)) > 7 * DAY) return json({ error: "Keep it within a week" }, 400);
  const by = String(b.by || "").replace(/[<>]/g, "").trim().slice(0, 20);
  if (to === from) delete moves[from];
  else moves[from] = { to, by, at: new Date().toISOString() };
  // keep the list short: drop moves older than 60 days
  const cut = new Date(Date.now() - 60 * DAY).toISOString().slice(0, 10);
  Object.keys(moves).forEach(k => { if (k < cut) delete moves[k]; });
  await store.setJSON("practiceMoves", moves);
  return json({ ok: true, moves });
};
