// Vercel Function entry (api/interpret.js in a deployment that enables natural-language interpretation). Not part of the static export.
const { handle } = require("./interpret-core.cjs");
module.exports = async (req, res) => {
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > 4000) { res.statusCode = 413; return res.end(JSON.stringify({ error: "too_large" })); } chunks.push(c); }
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || (req.socket && req.socket.remoteAddress) || "unknown";
  const out = await handle({ method: req.method, body: Buffer.concat(chunks).toString("utf8"), ip, env: process.env });
  res.statusCode = out.status; res.setHeader("content-type", "application/json"); res.setHeader("cache-control", "no-store"); res.end(JSON.stringify(out.body));
};
