// Game Shape intake inbox. The intake page saves every finished profile here so nothing gets lost in a text.
// POST {id, name, profile}      -> saves (keeps the newest 20 per person)
// GET  ?pin=ADMIN_PIN           -> { items: [{id, name, at, profile}] } newest first (Brett only)
import { getStore } from "@netlify/blobs";
const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
export default async (req) => {
  const store = getStore("intakes");
  const items = (await store.get("items", { type: "json" })) || [];
  if (req.method === "GET") {
    const pin = new URL(req.url).searchParams.get("pin");
    if (!process.env.ADMIN_PIN || pin !== process.env.ADMIN_PIN) return json({ error: "PIN required" }, 401);
    return json({ items: items.slice().sort((a, b) => (b.at || "").localeCompare(a.at || "")) });
  }
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: "Bad request" }, 400); }
  const raw = JSON.stringify(b.profile || null);
  if (!b.profile || raw.length > 60000) return json({ error: "Bad request" }, 400);
  const id = String(b.id || "friend").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 20) || "friend";
  const name = String(b.name || id).replace(/[<>]/g, "").slice(0, 30);
  if (items.filter(x => Date.now() - Date.parse(x.at) < 60000).length >= 5) return json({ error: "Slow down" }, 429);
  items.push({ id, name, at: new Date().toISOString(), profile: b.profile });
  const keep = []; const per = {};
  items.slice().reverse().forEach(x => { per[x.id] = (per[x.id] || 0) + 1; if (per[x.id] <= 20) keep.unshift(x); });
  await store.setJSON("items", keep);
  return json({ ok: true });
};
