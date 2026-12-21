// Tiny static file server WITH byte-range support (needed so audio can seek; python's http.server has none).
//   node tools/serve.mjs [dir=public] [port=8799]
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

// Send the same security headers Vercel will (from ../vercel.json), so a Content-Security-Policy problem shows up locally.
const cfg = JSON.parse(fs.readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
const sec = Object.fromEntries(cfg.headers.find((x) => x.source === "/(.*)").headers.map((x) => [x.key, x.value]));
const dir = path.resolve(process.argv[2] || "public"), port = Number(process.argv[3] || 8799);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".m4a": "audio/mp4", ".wasm": "application/wasm", ".woff2": "font/woff2", ".bin": "application/octet-stream", ".onnx": "application/octet-stream", ".svg": "image/svg+xml", ".txt": "text/plain" };
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const file = path.join(dir, p);
  if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end("Not found"); }
  const size = fs.statSync(file).size, type = types[path.extname(file)] || "application/octet-stream";
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || "");
  if (range) {
    const start = range[1] ? Number(range[1]) : size - Number(range[2]), end = range[1] && range[2] ? Number(range[2]) : size - 1;
    res.writeHead(206, { ...sec, "Content-Type": type, "Content-Range": `bytes ${start}-${end}/${size}`, "Accept-Ranges": "bytes", "Content-Length": end - start + 1 });
    fs.createReadStream(file, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { ...sec, "Content-Type": type, "Content-Length": size, "Accept-Ranges": "bytes" });
    fs.createReadStream(file).pipe(res);
  }
}).listen(port, "127.0.0.1", () => console.log(`Serving ${dir} at http://127.0.0.1:${port}`));
