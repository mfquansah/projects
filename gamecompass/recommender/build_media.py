"""Build the public image list from Wikidata (P18 image, P154 logo) + Commons license metadata.
Only files whose Commons license is Public domain, CC0, CC BY or CC BY-SA are kept (attribution shown in the UI). Everything else is dropped and the
game keeps its generated tile. Images are hotlinked from Wikimedia (no copies are stored in this repo). Run after data/raw/wikidata/commons.py."""
import json, re, html, collections
RAW = "../data/raw/wikidata/commons.json"; d = json.load(open(RAW)); games = {g["game_id"] for g in json.load(open("../data/catalog_public/games.json"))["games"]}
OK = re.compile(r"^(Public domain|CC0|CC BY(-SA)? [\d.]+)$")
def clean(s): return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s or ""))).strip()
out, stats = {}, collections.Counter()
for qid, r in d["rows"].items():
    if qid not in games: continue
    for kind in ("image", "logo"):
        f = r.get(kind); m = d["meta"].get(f) if f else None
        if not m: stats[kind + "_missing"] += 1; continue
        e = m["ext"]; lic = e.get("LicenseShortName") or ""
        if not OK.match(lic) or e.get("NonFree") == "true" or "personality" in (e.get("Restrictions") or "") or not m.get("thumburl"): stats[kind + "_license_dropped"] += 1; continue
        if not re.match(r"https://(upload|thumb)\.wikimedia\.org/", m["thumburl"]): stats[kind + "_bad_url"] += 1; continue
        out[qid] = {"src": m["thumburl"], "kind": kind, "license": lic, "license_url": e.get("LicenseUrl") or "", "author": clean(e.get("Artist"))[:120] or "Unknown author",
                    "page": m["descriptionurl"], "trademark": "trademark" in (e.get("Restrictions") or "")}
        stats[kind + "_used"] += 1; break
json.dump({"source": "Wikimedia Commons via Wikidata (P18, P154); licenses as listed on each file page", "items": out}, open("../data/catalog_public/media.json", "w"), indent=0)
json.dump(out, open("../web/public/data-public/media.json", "w"), separators=(",", ":"))
print(len(out), "of", len(games), "games have a free image;", dict(stats))
