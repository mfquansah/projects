"""Fetch PCGamingWiki multiplayer data for the catalog games. Run this on YOUR OWN computer (PCGamingWiki's Cloudflare blocks cloud IPs).
Needs only Python 3.9+ and the standard library:   python3 recommender/fetch_pcgw.py
Output: data/raw/pcgw/multiplayer.json  (send that file back; it is gitignored on purpose until we decide what to publish).
PCGamingWiki text is CC BY-SA 3.0: anything derived from it must credit PCGamingWiki and stay under the same license.
Be polite: one request every 2 seconds, descriptive User-Agent, a few dozen requests in total."""
import json, os, sys, time, urllib.parse, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
API = "https://www.pcgamingwiki.com/w/api.php"
UA = "GameCompassPrototype/0.1 (independent portfolio research prototype; read-only, rate limited)"
ours = {str(g["steam_app_id"]): g["game_id"] for g in json.load(open(os.path.join(ROOT, "data/catalog_public/games.json")))["games"] if g.get("steam_app_id")}
def call(params, tries=4):
    url = API + "?" + urllib.parse.urlencode({**params, "format": "json"})
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60) as r: return json.load(r)
        except Exception as e:
            print("  retry", k + 1, str(e)[:100], flush=True); time.sleep(10 * (k + 1))
    sys.exit("giving up: " + url[:150])
fields = call({"action": "cargofields", "table": "Multiplayer"})
print("Multiplayer table fields:", json.dumps(fields)[:600], flush=True)
names = [k for k in (fields.get("cargofields") or {}).keys()] or []
want = [n for n in names if not n.startswith("_")]
if not want: sys.exit("could not read the Multiplayer table fields; paste the output above to Claude")
def read_table(table, flds):
    out, offset = [], 0
    while True:
        d = call({"action": "cargoquery", "tables": table, "fields": ",".join(flds), "limit": 500, "offset": offset})
        if "error" in d: sys.exit(f"API error on {table}: " + json.dumps(d["error"])[:400])
        batch = [x["title"] for x in d.get("cargoquery", [])]
        out += batch; print(f"{table} offset {offset}: +{len(batch)} (total {len(out)})", flush=True)
        if len(batch) < 500: return out
        offset += 500; time.sleep(2)
mp = read_table("Multiplayer", ["_pageName=Page"] + want)
info = read_table("Infobox_game", ["_pageName=Page", "Steam_AppID"])
steam_by_page = {r["Page"]: r.get("Steam AppID") or r.get("Steam_AppID") or "" for r in info}
rows = [{**r, "Steam_AppID": steam_by_page.get(r["Page"], "")} for r in mp]
keep = []
for r in rows:
    ids = [s.strip() for s in str(r.get("Steam AppID") or r.get("Steam_AppID") or "").replace(";", ",").split(",") if s.strip()]
    hit = [i for i in ids if i in ours]
    if hit: keep.append({**r, "_steam_app_id": hit[0], "_game_id": ours[hit[0]]})
os.makedirs(os.path.join(ROOT, "data/raw/pcgw"), exist_ok=True)
out = os.path.join(ROOT, "data/raw/pcgw/multiplayer.json")
json.dump({"source": "PCGamingWiki Cargo API (CC BY-SA 3.0)", "retrieved": time.strftime("%Y-%m-%d"), "fields": want, "rows_total": len(rows), "rows": keep}, open(out, "w"), indent=1)
print(f"\nDone: {len(rows)} rows read, {len(keep)} match our {len(ours)} catalog games.\nSend this file back: {out}")
