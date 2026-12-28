// Browser test of the static build's empty states and local-only interactions. Needs `playwright` (with Chromium) and a prior `npm run build`.
// Usage: npm run build && node e2e/empty-states.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"); // CommonJS resolution honours NODE_PATH for a globally installed Playwright
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "out");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, res) => {
  let p = path.join(dir, decodeURIComponent(q.url.split("?")[0]));
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, "index.html");
  if (!fs.existsSync(p)) { res.statusCode = 404; return res.end("nf"); }
  res.setHeader("content-type", TYPES[path.extname(p)] ?? "application/octet-stream"); res.end(fs.readFileSync(p));
}).listen(0);
const base = `http://localhost:${srv.address().port}`;
let failed = 0; const ok = (c, m) => { if (!c) { failed++; console.log("FAIL", m); } else console.log("ok  ", m); };
const b = await chromium.launch();
const exp = JSON.parse(fs.readFileSync(path.join(dir, "evidence/export.json"), "utf8"));
ok(exp.runs.length === 0 && exp.counts.runs_executed === 0, "this test expects the real empty export (0 runs)");

for (const [w, h, tag] of [[1440, 900, "desktop"], [390, 844, "mobile"]]) {
  const pg = await b.newPage({ viewport: { width: w, height: h } }); const errs = [];
  pg.on("console", (m) => m.type() === "error" && errs.push(m.text())); pg.on("pageerror", (e) => errs.push(String(e)));
  for (const r of ["", "find", "compare", "case-study", "about", "methodology", "lab", "requests", "backlog"]) {
    await pg.goto(`${base}/${r}${r ? "/" : ""}`); const t = await pg.innerText("body"); const name = `${tag} /${r}`;
    ok(!/SYNTHETIC TEST DATA/i.test(t), `${name}: no synthetic banner`);
    ok(!/(?<!than )\$0(?![.\d])(\.00)?\b/.test(t), `${name}: never shows $0 for missing cost`);
    ok(!/Millennium/i.test(t), `${name}: no employer naming`);
    ok((await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0, `${name}: no horizontal overflow`);
    ok(await pg.locator("h1").count() === 1, `${name}: exactly one h1`);
    ok(await pg.locator("form[action]:not([action=\"/find/\"]):not([action=\"/advise/\"])").count() === 0 && await pg.locator("form[method=post]").count() === 0, `${name}: no form posts anywhere but a GET to this site's own /find/`);
  }
  await pg.goto(`${base}/`);
  const nav = await pg.locator('nav[aria-label^="Primary"]').first().evaluate((n) => n.textContent);
  ok(["Find a tool", "Explore tools", "Evaluations", "Methodology", "Product case study", "About"].every((s) => nav.includes(s)), `${tag}: six primary destinations present`);
  ok(/no agent has been evaluated yet/i.test(await pg.innerText("body")), `${tag}: overview shows neutral no-evidence copy`);
  await pg.goto(`${base}/compare/`); ok(/Nothing to compare yet/.test(await pg.innerText("body")), `${tag}: compare empty state`);
  await pg.goto(`${base}/lab/`); ok(/No runs to inspect yet/.test(await pg.innerText("body")), `${tag}: lab empty state`);
  await pg.goto(`${base}/find/?q=Debug%20a%20Python%20application`); await pg.getByText(/enough (comparable )?evidence/).first().waitFor(); const dt = await pg.innerText("body");
  ok(!/Recommended\b/.test(dt.replace(/Recommended tool/g, "")) , `${tag}: find a tool recommends nothing without evidence`);
  ok(errs.length === 0, `${tag}: no console errors ${errs.join("|")}`);
  await pg.close();
}

// Local-only interaction: drafting a plan works, sends no network request, and offers no way to run an agent.
const pg = await b.newPage(); const reqs = [];
await pg.goto(`${base}/requests/`); pg.on("request", (r) => !r.url().startsWith(base) && reqs.push(r.url()));
await pg.getByLabel(/What AI-tool decision/).fill("Which agent should our analysts use to repair Python data quality pipelines?");
const before = reqs.length; await pg.getByRole("button", { name: "Draft evaluation plan" }).click();
await pg.getByText("Proposed evaluation plan").first().waitFor();
const t = await pg.innerText("body");
ok(/Review and edit before running/.test(t) && /Rule-based draft/.test(t), "intake drafts an editable, labelled plan");
ok(reqs.length === before, "drafting a plan makes no external network request");
ok(!(await pg.getByRole("button", { name: /run|execute|start/i }).count()), "no button can start an agent run");
await b.close(); srv.close();
console.log(failed ? `${failed} FAILED` : "all passed"); process.exit(failed ? 1 : 0);
