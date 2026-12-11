// CoinGecko API client (server-side only — the key never reaches the browser).
// Base: https://pro-api.coingecko.com/api/v3, header x-cg-pro-api-key.
// Response shapes verified live against the Analyst plan on 2026-12-11:
// every endpoint returns JSON:API-style { data: { attributes: { ... } } }
// with the row array nested inside attributes (balances / token_stats /
// holders), numeric fields as strings, and mint/freeze authority as the
// strings "yes"/"no" (NOT addresses — "no" must not read as truthy).
const BASE = "https://pro-api.coingecko.com/api/v3";

export function hasKey() {
  return Boolean(process.env.COINGECKO_API_KEY);
}

async function cg(path) {
  if (!hasKey()) throw new Error("COINGECKO_API_KEY is not set");
  const res = await fetch(BASE + path, {
    headers: { "x-cg-pro-api-key": process.env.COINGECKO_API_KEY, accept: "application/json" },
  });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { raw: text.slice(0, 500) }; }
  if (!res.ok) {
    const err = new Error(`CoinGecko ${res.status} on ${path}: ${JSON.stringify(body).slice(0, 300)}`);
    err.status = res.status;
    throw err;
  }
  return body;
}

// Unwrap { data: { attributes } } (falling back to flatter shapes).
function attrsOf(body) {
  const d = body?.data ?? body;
  if (!d || typeof d !== "object") return {};
  return { ...(d.attributes ?? {}), ...d };
}
function rowsOf(body, keys) {
  const a = attrsOf(body);
  for (const k of keys) if (Array.isArray(a[k])) return a[k];
  if (Array.isArray(body?.data)) return body.data.map((n) => ({ ...(n.attributes ?? {}), ...n }));
  return [];
}
const num = (v) => (v === null || v === undefined || v === "" ? null : Number(v));
// Authority fields arrive as "yes"/"no"; older shapes may carry an address.
const authority = (v) => (v === "yes" ? "yes" : v === "no" || !v ? null : v);

export const tools = {
  // Top-50 holdings by value for a Solana wallet (Analyst+).
  // attributes: { total_value_usd, total_holdings, balances: [...] }
  async walletBalances(address) {
    const body = await cg(`/onchain/wallets/${address}/balances?networks=solana`);
    const meta = attrsOf(body);
    const holdings = rowsOf(body, ["balances", "holdings", "tokens"]).map((h) => ({
      address: h.address ?? h.token_address ?? h.mint ?? null,
      symbol: h.symbol ?? h.token_symbol ?? null,
      name: h.name ?? h.token_name ?? null,
      balance: num(h.balance ?? h.amount),
      priceUsd: num(h.price_usd ?? h.price),
      valueUsd: num(h.value_usd ?? h.value),
      change24hPct: num(h.h24_price_change_percentage ?? h.price_change_percentage_24h ?? h.change_24h),
      liquidityUsd: num(h.total_reserve_in_usd ?? h.liquidity_usd ?? h.pool_liquidity_usd ?? h.liquidity),
    }));
    // balances is capped at top-50; total_* cover the whole wallet.
    return { holdings, totalValueUsd: num(meta.total_value_usd), totalHoldings: num(meta.total_holdings) };
  },

  // Safety profile: GT Score, mint/freeze authority, holder count.
  async tokenInfo(address) {
    const body = await cg(`/onchain/networks/solana/tokens/${address}/info`);
    const t = attrsOf(body);
    return {
      address,
      name: t.name ?? null,
      symbol: t.symbol ?? null,
      gtScore: num(t.gt_score ?? t.gtScore),
      mintAuthority: authority(t.mint_authority),
      freezeAuthority: authority(t.freeze_authority),
      holders: num(t.holders?.count ?? t.holders_count ?? (typeof t.holders === "number" ? t.holders : null)),
      imageUrl: t.image_url ?? null,
    };
  },

  // Holder concentration (Analyst+).
  // attributes: { holders: [{ rank, address, percentage, ... }] } (top 10)
  async topHolders(address) {
    const body = await cg(`/onchain/networks/solana/tokens/${address}/top_holders`);
    const rows = rowsOf(body, ["holders", "top_holders"]);
    const pcts = rows
      .map((r) => num(r.percentage ?? r.percent ?? r.share_percentage))
      .filter((v) => v !== null);
    return {
      topCount: rows.length,
      top10Pct: pcts.length ? pcts.slice(0, 10).reduce((a, b) => a + b, 0) : null,
      top1Pct: pcts.length ? Math.max(...pcts) : null,
    };
  },

  // Realized/unrealized PnL per token (Analyst+).
  // attributes: { total_realized_pnl_usd, total_tokens, token_stats: [...] }
  async walletPnl(address) {
    const body = await cg(`/onchain/wallets/${address}/pnl?networks=solana`);
    return rowsOf(body, ["token_stats", "tokens", "pnl"]).map((p) => ({
      address: p.address ?? p.token_address ?? null,
      symbol: p.symbol ?? null,
      realizedUsd: num(p.realized_pnl_usd ?? p.realized_pnl),
      unrealizedUsd: num(p.unrealized_pnl_usd ?? p.unrealized_pnl),
    }));
  },
};
