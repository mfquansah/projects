"""Upload web/out to the Vercel project `agentbench` as a production deployment (static files, no build on Vercel).
Auth: set VERCEL_TOKEN, or run where an authenticating proxy is configured. Never commit a token.
Refuses to deploy a build that contains synthetic test data."""
import hashlib, json, os, sys, urllib.request, urllib.error
OUT = os.path.join(os.path.dirname(__file__), "..", "web", "out")
HDR = {"Authorization": f"Bearer {os.environ['VERCEL_TOKEN']}"} if os.environ.get("VERCEL_TOKEN") else {}
def call(url, data, headers):
    req = urllib.request.Request(url, data=data, method="POST", headers={**HDR, **headers})
    return urllib.request.urlopen(req)
# Natural-language interpretation endpoint: OFF unless --with-interpret is passed (requires owner approval, NL_ENABLED=1 and AI_GATEWAY_API_KEY on the Vercel project).
WEB = os.path.join(os.path.dirname(__file__), "..", "web")
EXTRA = []
if "--with-interpret" in sys.argv:
    core = open(os.path.join(WEB, "server", "interpret-core.cjs")).read().replace("../shared/catalog.json", "./_catalog.json").replace("../shared/taxonomy.json", "./_taxonomy.json")
    EXTRA = [("api/_core.cjs", core.encode()), ("api/_catalog.json", open(os.path.join(WEB, "shared", "catalog.json"), "rb").read()), ("api/_taxonomy.json", open(os.path.join(WEB, "shared", "taxonomy.json"), "rb").read()),
             ("api/interpret.js", open(os.path.join(WEB, "server", "vercel-entry.cjs")).read().replace("./interpret-core.cjs", "./_core.cjs").encode())]
files = []
for d, _, fs in os.walk(OUT):
    for f in fs:
        p = os.path.join(d, f); b = open(p, "rb").read()
        if b"SYNTHETIC TEST DATA" in b: sys.exit(f"refusing to deploy: synthetic test data found in {p}")
        h = hashlib.sha1(b).hexdigest()
        try: call("https://api.vercel.com/v2/files", b, {"Content-Type": "application/octet-stream", "x-vercel-digest": h}).read()
        except urllib.error.HTTPError as e:
            if e.code != 409: sys.exit(f"upload failed {p}: {e.code}")
        files.append({"file": os.path.relpath(p, OUT), "sha": h, "size": len(b)})
for rel, b in EXTRA:
    h = hashlib.sha1(b).hexdigest()
    try: call("https://api.vercel.com/v2/files", b, {"Content-Type": "application/octet-stream", "x-vercel-digest": h}).read()
    except urllib.error.HTTPError as e:
        if e.code != 409: sys.exit(f"upload failed {rel}: {e.code}")
    files.append({"file": rel, "sha": h, "size": len(b)})
body = {"name": "agentbench", "files": files, "target": "production", "projectSettings": {"framework": None, "buildCommand": None, "installCommand": None, "outputDirectory": None}}
r = json.load(call("https://api.vercel.com/v13/deployments", json.dumps(body).encode(), {"Content-Type": "application/json"}))
print(r["id"], r["url"], r["readyState"], r.get("alias"))
