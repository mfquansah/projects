// Browser test for a build that contains real runs: every page loads, no synthetic banner, no console errors, no overflow at desktop and
// mobile widths, and the numbers shown in the UI reconcile with out/evidence/export.json (the only source of displayed results).
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "out");
const exp = JSON.parse(fs.readFileSync(path.join(dir, "evidence/export.json"), "utf8"));
const MIME = { ".html": "text/html", ".json": "application/json", ".css": "text/css", ".js": "text/javascript" };
const srv = http.createServer((q, s) => { let f = path.join(dir, decodeURIComponent(q.url.split("?")[0].split("#")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) { s.statusCode = 404; return s.end("nf"); } s.setHeader("content-type", MIME[path.extname(f)] ?? "application/octet-stream"); s.end(fs.readFileSync(f)); }).listen(0);
const base = `http://localhost:${srv.address().port}`; const fails = []; const ok = (c, m) => { if (!c) fails.push(m); };
const b = await chromium.launch();
for (const [name, vp] of [["desktop", { width: 1280, height: 900 }], ["mobile", { width: 390, height: 844 }]]) {
  const pg = await (await b.newContext({ viewport: vp })).newPage(); const errs = []; pg.on("console", (m) => m.type() === "error" && errs.push(m.text())); pg.on("pageerror", (e) => errs.push(String(e)));
  for (const u of ["/", "/workbench/", "/lab/", "/decision/", "/case-study/", "/about/", "/methodology/", "/requests/", "/backlog/"]) {
    await pg.goto(base + u, { waitUntil: "networkidle" }); const t = await pg.evaluate(() => ({ txt: document.body.innerText, ow: document.documentElement.scrollWidth - innerWidth, h1: document.querySelectorAll("h1").length }));
    ok(t.ow <= 0, `${name} ${u} overflows by ${t.ow}px`); ok(t.h1 === 1, `${name} ${u} has ${t.h1} h1`); ok(!/SYNTHETIC/.test(t.txt), `${name} ${u} shows a synthetic banner`);
    ok(!/(?<!than )\$0(?![.\d])/.test(t.txt), `${name} ${u} shows a $0 value`); ok(!/millennium/i.test(t.txt), `${name} ${u} names an employer`);
    ok(!/Run (this|an) (agent|evaluation)|Start (a )?run/i.test(t.txt), `${name} ${u} offers to run something`);
  }
  // reconciliation: compare page task table vs export records
  await pg.goto(base + "/workbench/", { waitUntil: "networkidle" }); const rows = await pg.$$eval("#res ~ div tbody tr, section[aria-labelledby=res] tbody tr", (trs) => trs.map((tr) => [...tr.querySelectorAll("th,td")].map((c) => c.innerText.replace(/\s+/g, " ").trim())));
  for (const r of rows) { const task = r[0].split(" ")[0];
    exp.configs.forEach((c, i) => { const rs = exp.runs.filter((x) => x.task_id === task && x.config_id === c.config_id); const pass = rs.filter((x) => x.grade?.success === true).length; ok(r[i + 1].startsWith(`${pass}/${rs.length} pass`), `${name} compare ${task}/${c.config_id}: shows "${r[i + 1]}", records say ${pass}/${rs.length}`); }); }
  ok(rows.length === 5, `${name} compare shows ${rows.length} task rows`);
  const home = await (async () => { await pg.goto(base + "/", { waitUntil: "networkidle" }); return pg.innerText("body"); })(); ok(home.includes(String(exp.counts.runs_executed)), `${name} overview does not show ${exp.counts.runs_executed} runs`);
  // lab: audit history present, a run selectable via hash, grading table matches record
  await pg.goto(base + "/lab/", { waitUntil: "networkidle" }); const lab = await pg.innerText("body");
  ok((exp.audit_runs?.length ?? 0) === 0 || lab.includes("Audit history"), `${name} lab hides the audit history`);
  const target = exp.runs.find((r) => r.grade && !r.grade.success) ?? exp.runs[0];
  await pg.goto(base + `/lab/#${target.run_id}`, { waitUntil: "networkidle" }); await pg.reload({ waitUntil: "networkidle" }); const lab2 = await pg.innerText("body");
  ok(lab2.includes(target.run_id) && lab2.includes(`${target.grade.tests.passed} / ${target.grade.tests.executed}`), `${name} lab run ${target.run_id} does not match its record`);
  ok(errs.length === 0, `${name} console errors: ${errs.slice(0, 2).join(" | ")}`);
}
await b.close(); srv.close();
if (fails.length) { console.error("FAILED:\n" + fails.join("\n")); process.exit(1); } console.log("populated-site checks passed");
