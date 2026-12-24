#!/usr/bin/env python3
"""Post one line to "New in AI" on copypasteempire.com (D499). It goes live in about 5 minutes. No deploy needed.
Usage:  python3 post.py item.json          item.json = {"tag":"ai" or "games","t":"headline","d":"why you'd care","try":"a prompt to copy, or empty","url":"https://...","src":"site name"}
        python3 post.py --pull ITEM-ID     takes an item down
Limits: t 80 characters, d 190, try 420, src 30. At most 3 "ai" and 2 "games" a day."""
import sys, re, json, subprocess, datetime, os, time
from urllib.parse import urlparse
from zoneinfo import ZoneInfo
BAD = re.compile(r"[<>{}\\\u2013\u2014]|\bhm\b|hm solutions|rackzilla|janitorial|password|game.changer|revolutioni[sz]|\bunlock|guarantee|get rich|passive income", re.I)
if len(sys.argv) not in (2, 3): sys.exit(__doc__)
pull = sys.argv[1] == "--pull"
item = {"pull": sys.argv[2]} if pull else json.load(open(sys.argv[1], encoding="utf8"))
os.chdir(os.path.dirname(os.path.abspath(__file__)))
today = datetime.datetime.now(ZoneInfo("America/New_York")).strftime("%Y-%m-%d")
if not pull:
    r = {k: " ".join(str(item.get(k, "")).split()) if k != "try" else str(item.get(k, "")).strip() for k in ("tag", "t", "d", "try", "url", "src")}
    if r["tag"] not in ("ai", "games"): sys.exit('tag must be "ai" or "games"')
    for k, m in (("t", 80), ("d", 190), ("try", 420), ("src", 30)):
        if len(r[k]) > m: sys.exit(f"{k} is {len(r[k])} characters. The limit is {m}.")
        if BAD.search(r[k]): sys.exit(f"{k} refused: it has a word or character we don't publish: {BAD.search(r[k]).group()!r}")
    if not (r["t"] and r["d"] and r["src"]): sys.exit("t, d and src can't be empty")
    u = urlparse(r["url"])
    if u.scheme != "https" or not u.hostname or u.username or len(r["url"]) > 300: sys.exit("url must be a plain https link")
    item = {"id": today + "-" + re.sub(r"[^a-z0-9]+", "-", r["t"].lower()).strip("-")[:44].strip("-"), "date": today, **r}
def git(*a): return subprocess.run(("git",) + a, capture_output=True, text=True)
for i in range(4):
    if git("fetch", "-q", "origin", "station-data").returncode == 0: git("reset", "-q", "--hard", "FETCH_HEAD")
    rows = [json.loads(x) for x in open("news.jsonl", encoding="utf8") if x.strip()] if os.path.exists("news.jsonl") else []
    gone = {x["pull"] for x in rows if "pull" in x}; live = [x for x in rows if "id" in x and x["id"] not in gone]
    if pull:
        if item["pull"] not in [x["id"] for x in live]: sys.exit("No live item with that id. Live now:\n" + "\n".join(x["id"] for x in live[-10:]))
    else:
        base, n = item["id"], 2
        while item["id"] in [x.get("id") for x in rows]: item["id"], n = f"{base}-{n}", n + 1      # a pulled item can be fixed and posted again
        if item["t"].lower() in [x["t"].lower() for x in live] or item["url"] in [x["url"] for x in live if x["tag"] == item["tag"]]: sys.exit("Already posted.")
        if sum(x["date"] == today and x["tag"] == item["tag"] for x in live) >= (3 if item["tag"] == "ai" else 2): sys.exit("Today's limit is reached for " + item["tag"])
    with open("news.jsonl", "a", encoding="utf8") as f: f.write(json.dumps(item, ensure_ascii=False) + "\n")
    git("add", "news.jsonl"); c = git("commit", "-q", "-m", "station: new in ai")
    if c.returncode: sys.exit("Commit failed: " + c.stderr)
    p = git("push", "-q", "origin", "HEAD:refs/heads/station-data")
    if p.returncode == 0: print("Pulled" if pull else "Posted:", item.get("id") or item["pull"]); sys.exit(0)
    time.sleep(2 * (i + 1))
sys.exit("Push failed: " + p.stderr)
