// TailWatch agent loop.
// The agent plans a fixed investigation, executes it through named tools,
// and logs every tool call (endpoint + timestamp) so each number in the
// brief is traceable to the API response that produced it. Brief text is
// generated deterministically from tool results — no number is invented.
import { tools, hasKey } from "./coingecko.js";
import { walletOnchain, isValidSolanaAddress } from "./solana.js";
import { scoreHolding, portfolioSummary } from "./risk.js";
import { readFile } from "node:fs/promises";

const NATIVE_SOL = "11111111111111111111111111111111";

export async function investigate(wallet, { sample = false } = {}) {
  const log = [];
  const step = async (tool, endpoint, fn) => {
    const t0 = Date.now();
    try {
      const out = await fn();
      log.push({ tool, endpoint, ok: true, ms: Date.now() - t0, at: new Date().toISOString() });
      return out;
    } catch (e) {
      log.push({ tool, endpoint, ok: false, ms: Date.now() - t0, at: new Date().toISOString(), error: String(e.message).slice(0, 200) });
      return null;
    }
  };

  if (sample) return sampleReport(log);
  if (!isValidSolanaAddress(wallet)) throw new Error("That does not look like a Solana address (base58, 32–44 chars).");
  if (!hasKey()) {
    const err = new Error("COINGECKO_API_KEY is not set on the server. Add it to .env (see .env.example) or load the labeled sample report.");
    err.code = "NO_KEY";
    throw err;
  }

  // 1) Holdings from CoinGecko + independent Solana RPC cross-check, in parallel.
  const [balanceResult, onchain, pnl] = await Promise.all([
    step("coingecko.walletBalances", "GET /onchain/wallets/{address}/balances?networks=solana", () => tools.walletBalances(wallet)),
    step("solana.walletOnchain", "Solana RPC getBalance + getTokenAccountsByOwner", () => walletOnchain(wallet)),
    step("coingecko.walletPnl", "GET /onchain/wallets/{address}/pnl?networks=solana", () => tools.walletPnl(wallet)),
  ]);
  if (!balanceResult) throw new Error("CoinGecko wallet balances call failed — see tool log.");
  const balances = balanceResult.holdings;

  // 2) Enrich the most valuable / most suspicious holdings with safety data.
  const targets = [...balances]
    .filter((h) => h.address && h.address !== NATIVE_SOL)
    .sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0))
    .slice(0, 12);
  const enriched = new Map();
  for (const h of targets) {
    const [info, holders] = await Promise.all([
      step("coingecko.tokenInfo", `GET /onchain/networks/solana/tokens/${h.address}/info`, () => tools.tokenInfo(h.address)),
      step("coingecko.topHolders", `GET /onchain/networks/solana/tokens/${h.address}/top_holders`, () => tools.topHolders(h.address)),
    ]);
    enriched.set(h.address, { ...(info ?? {}), ...(holders ?? {}) });
  }

  const pnlByMint = new Map((pnl ?? []).map((p) => [p.address, p]));
  const holdings = balances.map((h) => {
    const merged = { ...h, ...(enriched.get(h.address) ?? {}), pnl: pnlByMint.get(h.address) ?? null };
    merged.risk = h.address === NATIVE_SOL
      ? { score: 0, band: "CALM", reasons: [], action: "Native SOL — no contract-authority risk." }
      : scoreHolding(merged);
    return merged;
  }).sort((a, b) => b.risk.score - a.risk.score || (b.valueUsd ?? 0) - (a.valueUsd ?? 0));

  const summary = portfolioSummary(holdings);
  return {
    mode: "live",
    wallet,
    generatedAt: new Date().toISOString(),
    onchain,
    summary,
    holdings,
    brief: writeBrief(wallet, summary, holdings, onchain, balanceResult),
    toolLog: log,
  };
}

function writeBrief(wallet, s, holdings, onchain, meta = null) {
  const lines = [];
  const scope = meta?.totalHoldings > holdings.length
    ? `CoinGecko values the full wallet at $${fmt(meta.totalValueUsd ?? s.totalValueUsd)} across ${meta.totalHoldings.toLocaleString("en-US")} holdings; TailWatch deep-checks the top ${holdings.length} by value ($${fmt(s.totalValueUsd)}).`
    : `Wallet ${wallet.slice(0, 4)}…${wallet.slice(-4)} holds $${fmt(s.totalValueUsd)} across ${s.valuedCount} valued tokens` +
      (s.unvaluedCount ? `, plus ${s.unvaluedCount} token(s) CoinGecko could not value` : "") + ".";
  lines.push(scope);
  if (onchain) lines.push(`Solana RPC cross-check: ${onchain.solBalance.toFixed(4)} SOL, ${onchain.nonzeroMints} non-zero token mints on-chain.`);
  if (s.dangerCount || s.watchCount) {
    lines.push(`${s.dangerCount} holding(s) score DANGER and ${s.watchCount} WATCH on the TailWatch risk model; $${fmt(s.atRiskValueUsd)} (${s.atRiskPct.toFixed(1)}% of valued holdings) sits in those bands.`);
  } else {
    lines.push("No holding scores WATCH or DANGER on the TailWatch risk model right now.");
  }
  for (const h of holdings.slice(0, 3)) {
    if (h.risk.score === 0) continue;
    lines.push(`${h.symbol ?? "Unknown"} (${h.risk.band}, ${h.risk.score}/100): ${h.risk.reasons[0]?.text ?? ""} ${h.risk.action}`);
  }
  lines.push("Risk scores are TailWatch's own model computed from CoinGecko API fields — not a CoinGecko rating, and not financial advice.");
  return lines;
}

async function sampleReport(log) {
  const raw = await readFile(new URL("../fixtures/sample.json", import.meta.url), "utf8");
  const fx = JSON.parse(raw);
  log.push({ tool: "fixture.sample", endpoint: "fixtures/sample.json (OFFLINE SAMPLE — not live data)", ok: true, ms: 0, at: new Date().toISOString() });
  const holdings = fx.holdings.map((h) => ({ ...h, risk: scoreHolding(h) }))
    .sort((a, b) => b.risk.score - a.risk.score);
  const summary = portfolioSummary(holdings);
  return {
    mode: "sample",
    wallet: fx.wallet,
    generatedAt: new Date().toISOString(),
    onchain: fx.onchain,
    summary,
    holdings,
    brief: ["SAMPLE REPORT — offline fixture data, not live. Set COINGECKO_API_KEY and run a real wallet for live results.",
      ...writeBrief(fx.wallet, summary, holdings, fx.onchain)],
    toolLog: log,
  };
}

const fmt = (n) => Math.round(n).toLocaleString("en-US");
