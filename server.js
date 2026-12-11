// TailWatch server — zero-dependency Node. Serves the UI and one JSON API.
// The CoinGecko key lives only here (server env), never in client code.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { investigate } from "./lib/agent.js";
import { hasKey } from "./lib/coingecko.js";

// Minimal .env loader (no dependency).
try {
  const env = await readFile(new URL(".env", import.meta.url), "utf8");
  for (const line of env.split("\n")) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch { /* no .env — sample mode still works */ }

const PORT = Number(process.env.PORT || 8787);
const indexHtml = await readFile(new URL("./public/index.html", import.meta.url), "utf8");

// Decision log: every investigation the agent runs, newest first (in-memory;
// the brief + tool log inside each entry is the audit trail).
const decisionLog = [];

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const json = (code, obj) => {
    res.writeHead(code, { "content-type": "application/json" });
    res.end(JSON.stringify(obj));
  };

  if (url.pathname === "/" ) {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(indexHtml);
  }
  if (url.pathname === "/api/status") {
    return json(200, { live: hasKey(), service: "tailwatch" });
  }
  if (url.pathname === "/api/investigate" && req.method === "POST") {
    let body = "";
    for await (const chunk of req) body += chunk;
    let parsed = {};
    try { parsed = JSON.parse(body || "{}"); } catch { return json(400, { error: "Invalid JSON body." }); }
    try {
      const report = await investigate(String(parsed.wallet ?? "").trim(), { sample: parsed.sample === true });
      decisionLog.unshift({
        at: report.generatedAt, mode: report.mode, wallet: report.wallet,
        danger: report.summary.dangerCount, watch: report.summary.watchCount,
        atRiskPct: Number(report.summary.atRiskPct.toFixed(1)),
      });
      return json(200, { ...report, decisionLog: decisionLog.slice(0, 10) });
    } catch (e) {
      return json(e.code === "NO_KEY" ? 503 : 400, { error: e.message, code: e.code ?? null });
    }
  }
  return json(404, { error: "Not found." });
});

server.listen(PORT, () => {
  console.log(`TailWatch listening on http://localhost:${PORT}  (live CoinGecko: ${hasKey() ? "yes" : "no — sample mode only"})`);
});
