import { investigate } from "../lib/agent.js";
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  try {
    const wallet = String(req.body?.wallet ?? "").trim();
    const report = await investigate(wallet, { sample: req.body?.sample === true });
    return res.status(200).json({ ...report, decisionLog: [] });
  } catch (e) {
    return res.status(e.code === "NO_KEY" ? 503 : 400).json({ error: e.message, code: e.code ?? null });
  }
}
