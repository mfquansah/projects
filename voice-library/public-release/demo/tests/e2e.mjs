// Browser test of the demo. Needs Playwright (npm i -g playwright, or run where it is installed).
//   NODE_PATH=$(npm root -g) node tests/e2e.mjs [siteDir]      siteDir defaults to .dev/site (make it with tools/dev_site.mjs) or pass public
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const site = path.resolve(process.argv[2] || path.join(root, ".dev/site"));
const port = 8811, base = `http://127.0.0.1:${port}/`;
const server = spawn("node", [path.join(root, "tools/serve.mjs"), site, String(port)], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 600));

let failed = 0, passed = 0;
const check = (ok, msg) => { if (ok) passed++; else { failed++; console.log("  FAIL:", msg); } };
const section = (t) => console.log(t);
const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
const errors = [];
async function page(vp = { width: 1280, height: 860 }, setup) {
  const ctx = await browser.newContext({ viewport: vp });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); if (/Content Security Policy|Refused to/i.test(m.text())) errors.push("CSP: " + m.text()); });
  if (setup) await setup(p);
  return p;
}
const audioTime = (p) => p.evaluate(() => [...document.querySelectorAll("audio")].length || 0);

try {
  section("Library");
  let p = await page();
  await p.goto(base); await p.waitForSelector(".hero");
  check((await p.textContent("h1")).includes("Your memories, rediscovered."), "headline");
  check(await p.locator(".banner").count() === 1, "fictional-library banner shown");
  check(await p.locator(".rows .row").count() === 11, "11 recordings listed");
  check(await p.locator(".try").count() === 3, "three example queries");
  check((await p.getAttribute("input[name=q]", "placeholder")).startsWith("Find a conversation, idea or moment"), "search placeholder");
  const originals = await p.locator(".row .orig").allTextContents();
  check(originals.some((t) => /^New Recording \d+/.test(t)), "vague original filenames are shown next to generated titles");
  check(await p.locator(".cards a").count() === 4 && (await p.locator(".cards a .t").first().textContent()) === "Ideas", "four collection cards, biggest first");
  await p.click(".chip:has-text('Ideas')");
  const ideas = await p.locator(".rows .row").count();
  check(ideas > 0 && ideas < 11, `topic filter narrows the list (${ideas})`);
  check(await p.locator(".cols a[aria-current=page]:has-text('Ideas')").count() === 1, "sidebar highlights the chosen collection");
  await p.click(".chip:has-text('All')");
  check(await p.locator(".cols a[aria-current=page]").count() === 0, "sidebar highlight clears on All");
  const names = await p.locator(".cols a .name").allTextContents();
  const counts = (await p.locator(".cols a .c").allTextContents()).map(Number);
  check(names.length >= 4 && names.includes("Family memories") && names.at(-1) === "Other" && counts.reduce((a, b) => a + b, 0) === 11, `sidebar lists collections with counts (${names.join(", ")})`);
  await p.click(".cols a:has-text('Family memories')");
  await p.waitForFunction(() => { const n = document.querySelectorAll(".rows .row").length; return n > 0 && n < 11; });
  const fam = await p.locator(".rows .row").count();
  check(fam > 0 && fam < 11 && await p.locator(".chip.on:has-text('Family memories')").count() === 1, `sidebar collection filters the library (${fam})`);
  await p.click(".nav a:has-text('Library')");
  await p.waitForFunction(() => document.querySelectorAll(".rows .row").length === 11, null, { timeout: 5000 }).catch(() => {});
  check(await p.locator(".rows .row").count() === 11, "Library link shows everything again");
  await p.selectOption("select[aria-label=Sort]", "longest");
  const first = await p.locator(".rows .row .row-meta span:nth-child(2)").first().textContent();
  check(/min/.test(first), "longest first shows a long recording first");
  await p.selectOption("select[aria-label=Sort]", "newest");
  check(/This is a demo/.test(await p.textContent(".banner")) && await p.locator(".banner a[href*='github.com/mfquansah/kasa-adaka']").count() === 1, "library page says it is a demo and links to GitHub");
  await p.goto(base + "#/?tag=solar"); await p.waitForSelector(".rows .row");
  const tagged = await p.locator(".rows .row").count();
  check(tagged >= 2 && tagged < 11, `tag filter via link (${tagged})`);
  await p.close();

  section("Search and playback");
  p = await page();
  await p.goto(base); await p.waitForSelector(".try");
  await p.click(".try:has-text('Ghana')");
  await p.waitForSelector(".result");
  const title = await p.textContent(".result:first-child .result-title");
  check(/energy|solar/i.test(title), `top result is about energy (${title})`);
  check(await p.locator(".result:first-child .why").count() === 1, "explains why it matched");
  check(await p.locator(".result:first-child mark").count() > 0, "matched words are highlighted in the excerpt");
  const tsText = await p.textContent(".result:first-child button.t");
  await p.click(".result:first-child button.t");
  await p.waitForSelector("#bar:not([hidden])");
  await p.waitForTimeout(900);
  const want = await p.evaluate(() => 0);
  check(await p.locator("#bar .bar-title").count() === 1, "bottom player appears");
  const t1 = await p.evaluate(() => document.querySelector("#bar .bar-track .time").textContent);
  check(t1 !== "0:00" || tsText.trim() === "0:00", `timestamp button seeks (clicked ${tsText.trim()}, bar shows ${t1})`);
  await p.click("#bar .pbtn.play"); await p.waitForTimeout(150); // pause
  check((await p.getAttribute("#bar .pbtn.play", "aria-label")) === "Play", "pause works");
  await p.click("#bar .pbtn.play"); await p.waitForTimeout(150); check((await p.getAttribute("#bar .pbtn.play", "aria-label")) === "Pause", "play works");
  // keyboard: submit a new search with Enter
  await p.fill("input[name=q]", "leaking tap"); await p.press("input[name=q]", "Enter");
  await p.waitForFunction(() => location.hash.includes("leaking"));
  await p.waitForSelector(".searchstatus:not(:empty)");
  // playback continues while browsing
  check(await p.evaluate(() => !document.querySelector("#bar").hidden), "player persists across pages");
  // no results
  await p.goto(base + "#/search?q=" + encodeURIComponent("recipe for jollof rice"));
  await p.waitForSelector(".empty");
  check((await p.textContent(".empty h2")).includes("Nothing in this library matches"), "no-results message");
  check(await p.locator(".result").count() === 0, "no invented results");
  await p.close();

  section("Recording page");
  p = await page();
  await p.goto(base + "#/r/r02"); await p.waitForSelector(".seg");
  const nSeg = await p.locator(".seg").count();
  const lib = await (await fetch(base + "data/library.json")).json();
  check(nSeg === lib.recordings.find((r) => r.id === "r02").segments.length, "every transcript segment is shown");
  check((await p.textContent(".tag-src")).includes("Source"), "transcript labelled as source");
  check((await p.textContent(".tag-gen")).includes("Generated"), "summary labelled as generated");
  await p.click(".seg:nth-child(5) button.t");
  await p.waitForTimeout(800);
  check(await p.locator(".seg.now").count() === 1, "clicking a line highlights it while it plays");
  const startAt = lib.recordings.find((r) => r.id === "r02").segments[4].start;
  const barT = await p.evaluate(() => document.querySelector("#bar .bar-track .time").textContent);
  const [mm, ss] = barT.split(":").map(Number);
  check(Math.abs(mm * 60 + ss - startAt) <= 2, `seeks to the clicked line (${barT} vs ${startAt.toFixed(1)})`);
  await p.click("button[aria-label='Forward 10 seconds'] >> nth=0");
  await p.goto(base + "#/r/r02?t=" + lib.recordings[1].segments[6].start.toFixed(2));
  await p.waitForSelector(".seg.target");
  check(await p.locator(".seg.target").count() === 1, "deep link marks the target line");
  await p.goto(base + "#/r/r01"); await p.waitForSelector(".seg");
  check(await p.locator(".relist li").count() >= 1, "related recordings listed");
  await p.goto(base + "#/r/nope"); await p.waitForSelector(".empty");
  check((await p.textContent(".empty h2")).includes("isn't in the sample library"), "unknown recording handled");
  await p.close();

  section("Audio error");
  p = await page({ width: 1280, height: 860 }, (pg) => pg.route("**/audio/r03.m4a", (r) => r.abort()));
  await p.goto(base + "#/r/r03"); await p.waitForSelector(".seg");
  await p.click(".player-card .pbtn.big");
  await p.waitForSelector(".perr:not(:empty), .bar-err:not(:empty)", { timeout: 5000 });
  check(true, "an audio failure is reported");
  check(await p.locator(".player-card .ghost:visible").count() === 1, "retry button offered");
  await p.close();

  section("About");
  p = await page();
  await p.goto(base + "#/about"); await p.waitForSelector("h1");
  check(await p.locator("a[href*='github.com/mfquansah/kasa-adaka']").count() >= 1, "links to the source");
  check(await p.locator("a[href='https://michaelquansah.com']").count() >= 1, "links to the portfolio");
  check((await p.textContent("body")).includes("Not affiliated with or endorsed by Apple"), "Apple disclaimer");
  check(await p.locator(".fullapp a[href*='github.com/mfquansah/kasa-adaka']").count() === 1, "About explains the full app and links to GitHub");
  check(await p.locator("a.gh-link").count() === 1, "sidebar has the GitHub link");
  await p.close();

  section("Phone layout");
  for (const hash of ["#/", "#/search?q=launch", "#/r/r01", "#/about"]) {
    p = await page({ width: 390, height: 800 });
    await p.goto(base + hash); await p.waitForSelector("h1");
    await p.waitForTimeout(300);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(over <= 1, `${hash} has no horizontal scroll (${over}px)`);
    await p.close();
  }
} catch (e) { failed++; console.log("  ERROR:", e.message); }

check(errors.length === 0, `no console errors${errors.length ? ": " + errors.join(" | ") : ""}`);
await browser.close(); server.kill();
console.log(`${passed} checks passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
