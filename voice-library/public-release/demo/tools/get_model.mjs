// Download the embedding model (Xenova/all-MiniLM-L6-v2, quantised ONNX, Apache-2.0) into public/models/ once,
// so the demo serves it from its own origin. Needs access to huggingface.co. Re-running skips files already present.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repo = "Xenova/all-MiniLM-L6-v2";
const files = ["config.json", "tokenizer.json", "tokenizer_config.json", "special_tokens_map.json", "onnx/model_quantized.onnx"];
for (const f of files) {
  const dest = path.join(root, "public/models", repo, f);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) { console.log("have", f); continue; }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const url = `https://huggingface.co/${repo}/resolve/main/${f}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
  console.log("got ", f, (fs.statSync(dest).size / 1e6).toFixed(1), "MB");
}
