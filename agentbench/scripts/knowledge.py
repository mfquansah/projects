#!/usr/bin/env python3
"""Knowledge-base tooling: fetch source pages as plain text, and verify registry claims against them.

  python3 scripts/knowledge.py fetch URL [URL...] --out DIR     save readable text snapshots (untrusted data; never executed)
  python3 scripts/knowledge.py verify [--refresh] [--out DIR]   check every quoted claim still appears on its source page
  python3 scripts/knowledge.py stale                            list claims/tools older than the staleness window

A claim whose quote no longer appears on its page is reported as CHANGED and must be re-reviewed by a person; nothing is rewritten
automatically, and unverified changes are never treated as established facts.
"""
import argparse, hashlib, json, os, re, sys, urllib.request, datetime as dt
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REG = os.path.join(ROOT, "web", "knowledge", "registry.json")
UA = "AgentBenchKnowledgeBot/1.0 (documentation verification)"

class _Text(HTMLParser):
    SKIP = {"script", "style", "noscript", "svg", "head"}
    def __init__(self): super().__init__(); self.out = []; self.skip = 0
    def handle_starttag(self, t, a):
        if t in self.SKIP: self.skip += 1
        if t in ("p", "br", "li", "h1", "h2", "h3", "h4", "tr", "div", "section"): self.out.append("\n")
    def handle_endtag(self, t):
        if t in self.SKIP and self.skip: self.skip -= 1
    def handle_data(self, d):
        if not self.skip: self.out.append(d)

def norm(s):  # quotes are compared after whitespace, quote-mark and case normalisation
    s = s.replace("\u2019", "'").replace("\u2018", "'").replace("\u201c", '"').replace("\u201d", '"').replace("\u00a0", " ")
    return re.sub(r"\s+", " ", s).strip().lower()

def page_text(url, timeout=25):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html,text/plain,*/*"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        raw = r.read(4_000_000).decode(r.headers.get_content_charset() or "utf-8", "replace"); ctype = r.headers.get("content-type", "")
    if "html" in ctype or raw.lstrip().startswith("<"):
        p = _Text(); p.feed(raw); raw = "".join(p.out)
    return re.sub(r"\n\s*\n+", "\n", raw)

def snap_path(out, url): return os.path.join(out, re.sub(r"[^a-z0-9]+", "_", url.lower())[:120] + ".txt")

def cmd_fetch(a):
    os.makedirs(a.out, exist_ok=True)
    for u in a.urls:
        try: t = page_text(u); open(snap_path(a.out, u), "w").write(t); print(f"ok   {len(t):>7} chars  {u}")
        except Exception as e: print(f"FAIL {u}: {type(e).__name__} {str(e)[:80]}")

def claims(reg):
    for t in reg["tools"]:
        for k, v in iter_claims(t): yield t["id"], k, v

def iter_claims(node, path=""):
    if isinstance(node, dict):
        if "quote" in node and "source_url" in node: yield path, node
        for k, v in node.items(): yield from iter_claims(v, f"{path}.{k}" if path else k)
    elif isinstance(node, list):
        for i, v in enumerate(node): yield from iter_claims(v, f"{path}[{i}]")

def cmd_verify(a):
    reg = json.load(open(REG)); cache = {}; bad = 0; n = 0
    for tid, k, c in claims(reg):
        if not c.get("quote") or not c.get("source_url"): continue
        n += 1; u = c["source_url"]
        if u not in cache:
            p = snap_path(a.out, u)
            if a.refresh or not os.path.exists(p):
                try: os.makedirs(a.out, exist_ok=True); open(p, "w").write(page_text(u))
                except Exception as e: cache[u] = None; print(f"UNREACHABLE {tid}.{k}: {u} ({type(e).__name__})"); bad += 1; continue
            cache[u] = norm(open(p).read())
        if cache[u] is None: continue
        if norm(c["quote"]) not in cache[u]: bad += 1; print(f"CHANGED     {tid}.{k}: quote not found at {u}")
    print(f"{n} quoted claims checked, {bad} need review"); return 1 if bad else 0

def cmd_stale(a):
    reg = json.load(open(REG)); days = a.days; today = dt.date.today(); out = 0
    for t in reg["tools"]:
        age = (today - dt.date.fromisoformat(t["last_verified"])).days
        if age > days: out += 1; print(f"STALE {t['id']}: last verified {t['last_verified']} ({age} days)")
    print(f"{out} tools older than {days} days"); return 0

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest="c", required=True)
    f = sp.add_parser("fetch"); f.add_argument("urls", nargs="+"); f.add_argument("--out", required=True); f.set_defaults(fn=cmd_fetch)
    v = sp.add_parser("verify"); v.add_argument("--refresh", action="store_true"); v.add_argument("--out", default=os.path.join(ROOT, "evidence-private", "knowledge-snapshots")); v.set_defaults(fn=cmd_verify)
    s = sp.add_parser("stale"); s.add_argument("--days", type=int, default=90); s.set_defaults(fn=cmd_stale)
    a = ap.parse_args(); sys.exit(a.fn(a))
