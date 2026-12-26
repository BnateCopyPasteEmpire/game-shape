#!/usr/bin/env python3
"""Log one finished run to Empire Station. Usage: python3 log.py BOT "short note, counts only"
Refuses anything that is not safe to show in public."""
import sys, re, json, subprocess, datetime, os, time
os.chdir(os.path.dirname(os.path.abspath(__file__)))
BOTS = ["marge", "nicolas", "ladybug", "buzz", "scout", "hunter", "closer", "inspector", "stamp", "dj", "cutter", "host", "halo", "tyty", "coley", "gurp", "brett"]
BAD = re.compile(r"[$€£@<>{}\[\]\\\u2013\u2014]|https?:|www\.|\bhm\b|hm solutions|rackzilla|dollar|password", re.I)
if len(sys.argv) != 3: sys.exit(__doc__)
bot, note = sys.argv[1].lower(), " ".join(sys.argv[2].split())
if bot not in BOTS: sys.exit("Unknown bot. Use one of: " + ", ".join(BOTS))
# Bnate is Brett himself (D561). Only his desk light and things he really did.
if bot == "brett" and not re.fullmatch(r"Desk light (gold|green)|\d{1,3} (cards? answered|videos? filmed|sales calls? taken)", note): sys.exit("For brett use only: Desk light gold, Desk light green, 2 cards answered, 1 video filmed, 1 sales call taken.")
if not note or len(note) > 90 or BAD.search(note): sys.exit("Note refused. Keep it under 90 characters: counts only, no names, money, links or emails.")
line = json.dumps({"bot": bot, "at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "note": note})
def git(*a): return subprocess.run(("git",) + a, capture_output=True, text=True)
for i in range(4):
    if git("fetch", "-q", "origin", "station-data").returncode == 0: git("reset", "-q", "--hard", "FETCH_HEAD")
    with open("runs.jsonl", "a") as f: f.write(line + "\n")
    git("add", "runs.jsonl"); c = git("commit", "-q", "-m", "station: " + bot + " run")
    if c.returncode: sys.exit("Commit failed: " + c.stderr)
    p = git("push", "-q", "origin", "HEAD:refs/heads/station-data")
    if p.returncode == 0: print("Logged:", line); sys.exit(0)
    time.sleep(2 * (i + 1))
sys.exit("Push failed: " + p.stderr)
