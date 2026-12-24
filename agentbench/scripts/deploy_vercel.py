"""Upload web/out to the Vercel project `agentbench` as a production deployment (static files, no build on Vercel).
Auth: set VERCEL_TOKEN, or run where an authenticating proxy is configured. Never commit a token.
Refuses to deploy a build that contains synthetic test data."""
import hashlib, json, os, sys, urllib.request, urllib.error
OUT = os.path.join(os.path.dirname(__file__), "..", "web", "out")
HDR = {"Authorization": f"Bearer {os.environ['VERCEL_TOKEN']}"} if os.environ.get("VERCEL_TOKEN") else {}
def call(url, data, headers):
    req = urllib.request.Request(url, data=data, method="POST", headers={**HDR, **headers})
    return urllib.request.urlopen(req)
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
body = {"name": "agentbench", "files": files, "target": "production", "projectSettings": {"framework": None, "buildCommand": None, "installCommand": None, "outputDirectory": None}}
r = json.load(call("https://api.vercel.com/v13/deployments", json.dumps(body).encode(), {"Content-Type": "application/json"}))
print(r["id"], r["url"], r["readyState"], r.get("alias"))
