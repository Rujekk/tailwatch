# TailWatch — Superteam submission draft (Long Tail, AI Agents track)

> Draft prepared 11 Dec 2026. Submit via the AI Agents track listing before
> **15 Dec 2026 23:59 UTC** (16 Dec 07:59 WITA). Do not submit before the
> demo video link is filled in.

## Project name
TailWatch — Solana long-tail risk sentinel agent

## One-liner
Paste any Solana wallet; an agent investigates every long-tail token in it —
contract authorities, holder concentration, liquidity, GT Score, PnL — cross-checks
the chain over Solana RPC, and writes a cited risk brief where every number traces
to a logged CoinGecko API call.

## Links
- GitHub repo: https://github.com/Rujekk/tailwatch
- Live demo (labeled sample; live mode runs locally with your own key): https://rujekk.github.io/tailwatch/
- Demo video (47s, live run): https://youtu.be/RsNgR2vBF38 (unlisted)

## Problem
Solana wallets accumulate long-tail tokens — airdrops, memecoins, look-alike stables,
dead pools. Price trackers show what they are worth; nobody shows which ones can hurt
you: active mint/freeze authority, 90% held by one wallet, no liquidity to exit, or a
token that only *looks* like USDC. Checking each mint by hand across explorers does not
scale past a handful of tokens.

## What TailWatch does
1. You paste any Solana wallet address (no connection, no signing — read-only).
2. The agent pulls the wallet's top-50 holdings from CoinGecko, then enriches the
   riskiest positions with token info (GT Score, mint/freeze authority, holder count),
   top-holder concentration, and per-token PnL.
3. It independently cross-checks the wallet over Solana JSON-RPC (SOL balance,
   Token + Token-2022 account counts) — discrepancies are themselves a signal.
4. It ranks holdings with a transparent risk model (every point carries its reason:
   unvalued token, active authority, low GT Score, concentration, thin liquidity,
   volatility) and writes a cited brief. Every figure traces to the on-screen
   tool-call log (tool, endpoint, latency, timestamp). The agent cannot invent a
   number: the brief is templated deterministically from API fields.
5. A decision log records every investigation the agent has run.

## How CoinGecko API is used
CoinGecko data drives the entire product. Server-side calls to
`https://pro-api.coingecko.com/api/v3` with `x-cg-pro-api-key` (key never reaches
the browser):

| Agent tool | Endpoint | Feeds |
|---|---|---|
| `coingecko.walletBalances` | `GET /onchain/wallets/{address}/balances?networks=solana` | Holdings, price, value, 24h change, pool liquidity; null `value_usd` flags look-alike/illiquid tokens |
| `coingecko.tokenInfo` | `GET /onchain/networks/solana/tokens/{address}/info` | GT Score, mint/freeze authority, holder count — contract-safety core |
| `coingecko.topHolders` | `GET /onchain/networks/solana/tokens/{address}/top_holders` | Top-1/top-10 holder concentration |
| `coingecko.walletPnl` | `GET /onchain/wallets/{address}/pnl?networks=solana` | Realized/unrealized PnL per token |

Attribution to the CoinGecko API is shown in the UI footer. Risk scores are
TailWatch's own model computed from CoinGecko fields, labeled as such — not a
CoinGecko rating, not financial advice.

## Solana integration
- Investigation target is any Solana mainnet wallet.
- Direct on-chain cross-check via Solana JSON-RPC: `getBalance` +
  `getTokenAccountsByOwner` for both the classic Token program and Token-2022.
- Read-only by design: investigate counterparty wallets before accepting payment
  in a long-tail token, without connecting anything.

## Run it yourself
Node ≥ 20, zero dependencies:
```bash
git clone https://github.com/Rujekk/tailwatch
cd tailwatch
cp .env.example .env   # set COINGECKO_API_KEY
npm start              # http://localhost:8787
npm test               # offline smoke tests
```
Without a key it still runs with a clearly labeled offline sample report
(watermarked in UI and brief, never presented as live).

## Built during the hackathon
Built 11–15 Dec 2026 for Long Tail. Live-verified against real Solana wallets
with the Analyst API key on 11 Dec 2026.

---

## FINAL — paste-ready Superteam fields (11 Dec 2026)

**Project title:** TailWatch — Solana long-tail risk sentinel agent

**One-liner / short description:** Paste any Solana wallet; an agent investigates
every long-tail token in it — contract authorities, holder concentration,
liquidity, GT Score, PnL — cross-checks the chain over Solana RPC, and writes a
cited risk brief where every number traces to a logged CoinGecko API call.

**GitHub repo:** https://github.com/Rujekk/tailwatch

**Live demo:** https://rujekk.github.io/tailwatch/ (labeled offline sample;
full live mode: clone repo, set COINGECKO_API_KEY, `npm start` — zero
dependencies, live in under a minute; one-click deploy configs for
Vercel/Railway/Render included in repo)

**Demo video:** https://youtu.be/RsNgR2vBF38

**How CoinGecko API is used:** Server-side `pro-api.coingecko.com/api/v3` with
`x-cg-pro-api-key` (never in browser): wallet balances (holdings/price/liquidity),
token info (GT Score, mint/freeze authority, holders), top holders
(concentration), wallet PnL. Every call is shown in the on-screen tool-call log;
attribution in UI footer. Risk score is TailWatch's own transparent model over
CoinGecko fields, labeled not-a-CoinGecko-rating.

**Solana integration:** Any Solana mainnet wallet is the investigation target;
direct JSON-RPC cross-check (`getBalance`, `getTokenAccountsByOwner` Token +
Token-2022). Read-only: no connection, no signing.

**Problem & solution:** (paste "Problem" + "What TailWatch does" sections above)

**Remaining step for Tuan Raja:** login Superteam (Google syngnaniii@gmail.com),
join Long Tail + AI Agents listing, paste fields above, submit before
15 Dec 2026 23:59 UTC.
