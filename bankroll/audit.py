"""Bankroll content audit. Fails (exit 1) on banned phrases, em dashes, missing fields or missing links.
Usage: python3 bankroll/audit.py bankroll/latest.json [bankroll/lessons.json]"""
import json, sys, re
BANNED = ["buy now", "price target", "will go up", "guaranteed", "can't lose", "cant lose", "stocks to buy", "sell now", "must buy", "—"]
REQ = ["date", "edition", "asOf", "snapshot", "brief", "topStories", "trends", "lessonId", "kidsTip", "business", "trumpAccounts", "disclaimer"]
bad = []
def scan(path):
    raw = open(path, encoding="utf-8").read(); low = raw.lower()
    for b in BANNED:
        if b in low: bad.append(f"{path}: banned phrase {b!r}")
    return json.loads(raw)
for i, p in enumerate(sys.argv[1:] or ["bankroll/latest.json"]):
    d = scan(p)
    if isinstance(d, dict):
        for k in REQ:
            if k not in d: bad.append(f"{p}: missing {k}")
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", d.get("date", "")): bad.append(f"{p}: bad date")
        if d.get("edition") not in ("weekday", "weekend"): bad.append(f"{p}: bad edition")
        if len(d.get("brief", [])) != 5: bad.append(f"{p}: brief must have 5 bullets")
        for s in d.get("snapshot", []) + d.get("topStories", []):
            if not str(s.get("url", "")).startswith("https://"): bad.append(f"{p}: missing link on {s}")
        if not str(d.get("business", {}).get("url", "")).startswith("https://"): bad.append(f"{p}: business link")
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", d.get("trumpAccounts", {}).get("lastChecked", "")): bad.append(f"{p}: trumpAccounts.lastChecked")
print("\n".join(bad) if bad else "AUDIT PASS")
sys.exit(1 if bad else 0)
