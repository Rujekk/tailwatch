// TailWatch risk model — OUR OWN scoring, computed from CoinGecko API fields.
// It is not a CoinGecko field and is labeled as such in the UI.
// Score 0 (calm) → 100 (danger). Every point added carries a cited reason.

export function scoreHolding(h) {
  const reasons = [];
  let score = 0;
  const add = (pts, text) => { score += pts; reasons.push({ pts, text }); };

  if (h.valueUsd === null || h.valueUsd === undefined) {
    add(35, "CoinGecko could not value this token (value_usd is null) — a classic look-alike / illiquid long-tail signal.");
  }
  if (h.mintAuthority) add(20, `Mint authority still active${h.mintAuthority !== "yes" ? ` (${short(h.mintAuthority)})` : ""} — supply can be inflated.`);
  if (h.freezeAuthority) add(15, `Freeze authority still active${h.freezeAuthority !== "yes" ? ` (${short(h.freezeAuthority)})` : ""} — your tokens can be frozen.`);
  if (h.gtScore !== null && h.gtScore !== undefined) {
    if (h.gtScore < 40) add(20, `GT Score ${Math.round(h.gtScore)}/100 — weak trust signals.`);
    else if (h.gtScore < 65) add(10, `GT Score ${Math.round(h.gtScore)}/100 — middling trust signals.`);
  } else {
    add(8, "No GT Score available for this token.");
  }
  if (h.top10Pct !== null && h.top10Pct !== undefined) {
    if (h.top10Pct > 60) add(20, `Top 10 holders control ${h.top10Pct.toFixed(1)}% of supply — exit liquidity can vanish in one wallet move.`);
    else if (h.top10Pct > 40) add(12, `Top 10 holders control ${h.top10Pct.toFixed(1)}% of supply.`);
    else if (h.top10Pct > 25) add(5, `Top 10 holders control ${h.top10Pct.toFixed(1)}% of supply.`);
  }
  if (h.liquidityUsd !== null && h.liquidityUsd !== undefined && h.valueUsd) {
    const ratio = h.liquidityUsd / Math.max(h.valueUsd, 1);
    if (h.liquidityUsd < 10_000) add(15, `Pool liquidity is only $${fmt(h.liquidityUsd)} — selling any size will move the price hard.`);
    else if (ratio < 5) add(8, `Pool liquidity $${fmt(h.liquidityUsd)} is under 5× your position value.`);
  }
  if (h.change24hPct !== null && h.change24hPct !== undefined && Math.abs(h.change24hPct) > 40) {
    add(8, `24h move of ${h.change24hPct.toFixed(1)}% — extreme volatility in the last day.`);
  }
  if (h.holders !== null && h.holders !== undefined && h.holders < 500) {
    add(8, `Only ${h.holders} holders — a very thin long-tail market.`);
  }

  score = Math.min(100, score);
  const band = score >= 60 ? "DANGER" : score >= 35 ? "WATCH" : score >= 15 ? "CAUTION" : "CALM";
  const action =
    band === "DANGER" ? "Consider exiting or trimming first; verify contract authorities before holding more."
    : band === "WATCH" ? "Keep position small; set a manual alert on liquidity and top-holder moves."
    : band === "CAUTION" ? "Acceptable long-tail exposure; re-check weekly."
    : "No structural red flags found in current data.";
  return { score, band, reasons, action };
}

export function portfolioSummary(holdings) {
  const valued = holdings.filter((h) => h.valueUsd !== null && h.valueUsd !== undefined);
  const total = valued.reduce((a, h) => a + h.valueUsd, 0);
  const atRisk = holdings
    .filter((h) => h.risk.band === "DANGER" || h.risk.band === "WATCH")
    .reduce((a, h) => a + (h.valueUsd ?? 0), 0);
  return {
    totalValueUsd: total,
    valuedCount: valued.length,
    unvaluedCount: holdings.length - valued.length,
    atRiskValueUsd: atRisk,
    atRiskPct: total > 0 ? (atRisk / total) * 100 : 0,
    dangerCount: holdings.filter((h) => h.risk.band === "DANGER").length,
    watchCount: holdings.filter((h) => h.risk.band === "WATCH").length,
  };
}

const short = (a) => (a && a.length > 10 ? `${a.slice(0, 4)}…${a.slice(-4)}` : a);
const fmt = (n) => Math.round(n).toLocaleString("en-US");
