// Game Shape feedback box. Anyone can send; only Brett (ADMIN_PIN) can read or manage.
// POST {cat, text, days}                       -> saves one ANONYMOUS item (no id, name, or version stored)
// POST {named: true, id, name, cat, text, days} -> saves with the sender's name (they turned on "Add my name")
// GET  ?pin=ADMIN_PIN                                            -> { items: [...] } newest first
// POST {pin, action: "status", fid, status} | {pin, action: "delete", fid} | {pin, action: "note", fid, note}
// Storage: Netlify Blobs store "feedback", key "items".
import { getStore } from "@netlify/blobs";

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const clean = (v, max) => String(v == null ? "" : v).replace(/[<>]/g, "").trim().slice(0, max);
const CATS = ["idea", "bug", "workout", "equipment", "group", "question", "other"];
const STATUS = ["new", "planned", "done", "skip"];

export default async (req) => {
  const store = getStore("feedback");
  const items = (await store.get("items", { type: "json" })) || [];
  const pinOk = p => !!process.env.ADMIN_PIN && p === process.env.ADMIN_PIN;
  if (req.method === "GET") {
    if (!pinOk(new URL(req.url).searchParams.get("pin"))) return json({ error: "PIN required" }, 401);
    return json({ items: items.slice().sort((a, b) => (b.at || "").localeCompare(a.at || "")) });
  }
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: "Bad request" }, 400); }
  if (b.action) {
    if (!pinOk(b.pin)) return json({ error: "Wrong PIN" }, 401);
    const i = items.findIndex(x => x.fid === b.fid);
    if (i < 0) return json({ error: "Not found" }, 404);
    if (b.action === "delete") items.splice(i, 1);
    else if (b.action === "status" && STATUS.includes(b.status)) items[i].status = b.status;
    else if (b.action === "note") items[i].note = clean(b.note, 500);
    else return json({ error: "Unknown action" }, 400);
    await store.setJSON("items", items);
    return json({ ok: true });
  }
  const named = b.named === true;
  const id = named ? String(b.id || "").toLowerCase() : "";
  const text = clean(b.text, 2000);
  const days = (Array.isArray(b.days) ? b.days : []).slice(0, 7).map(n => Math.max(0, Math.min(6, Math.round(+n || 0))));
  if ((named && !/^[a-z0-9-]{2,20}$/.test(id)) || (!text && !days.length)) return json({ error: "Bad request" }, 400);
  const recent = items.filter(x => Date.now() - Date.parse(x.at) < 60000).length;   // site-wide spam guard (anonymous items carry no sender)
  if (recent >= 10) return json({ error: "Slow down" }, 429);
  const item = { fid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), id, name: named ? (clean(b.name, 20) || id) : "Anonymous", anon: !named,
    cat: CATS.includes(b.cat) ? b.cat : "other", text, days: [...new Set(days)], at: new Date().toISOString(), status: "new", note: "" };
  items.push(item);
  await store.setJSON("items", items.slice(-500));
  return json({ ok: true, fid: item.fid });
};
