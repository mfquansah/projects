// DEV ONLY: assemble .dev/site/ for UI checks when the real audio and model aren't available:
// the real site files, estimated timings (build_data --estimate), and quiet stand-in audio of the right length made with ffmpeg.
// Nothing here is published. The real audio comes from tools/make_audio.py.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const site = path.join(root, ".dev/site");
fs.rmSync(site, { recursive: true, force: true });
fs.cpSync(path.join(root, "public"), site, { recursive: true, filter: (p) => !p.includes(`${path.sep}audio${path.sep}`) && !p.includes(`${path.sep}models`) });
fs.mkdirSync(path.join(site, "audio"), { recursive: true });
execFileSync("node", [path.join(root, "tools/build_data.mjs"), "--estimate", "--no-embeddings", "--out", path.join(site, "data")], { stdio: "inherit" });
const lib = JSON.parse(fs.readFileSync(path.join(site, "data/library.json"), "utf8"));
for (const r of lib.recordings) {
  r.peaks = Array.from({ length: 96 }, (_, i) => +(0.25 + 0.75 * Math.abs(Math.sin(i * 0.37 + r.durationS))).toFixed(3));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", `sine=frequency=220:duration=${r.durationS}`, "-af", "volume=0.05", "-c:a", "aac", "-b:a", "32k", path.join(site, r.audio)]);
}
fs.writeFileSync(path.join(site, "data/library.json"), JSON.stringify(lib));
console.log("Dev site ready in .dev/site");
