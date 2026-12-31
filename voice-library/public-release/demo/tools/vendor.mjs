// Copy the browser runtime for meaning search into public/vendor so the site serves it itself (no CDN, nothing third-party at runtime).
//   npm install && npm run vendor
// The embedding model files themselves are fetched once by tools/get_model.mjs into public/models/.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "node_modules/@xenova/transformers/dist");
const out = path.join(root, "public/vendor");
fs.mkdirSync(path.join(out, "ort"), { recursive: true });
fs.copyFileSync(path.join(dist, "transformers.min.js"), path.join(out, "transformers.min.js"));
// Single-threaded SIMD build only: the page isn't cross-origin isolated, so the threaded variants would never be used.
// Browsers without WebAssembly SIMD (before about 2021) fall back to keyword search, which the page says so.
for (const f of ["ort-wasm-simd.wasm"]) fs.copyFileSync(path.join(dist, f), path.join(out, "ort", f));
console.log("Copied the runtime into public/vendor/");
for (const f of ["transformers.min.js", "ort/ort-wasm-simd.wasm"]) console.log(" ", f, (fs.statSync(path.join(out, f)).size / 1e6).toFixed(1), "MB");
