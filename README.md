# TailWatch — Solana long-tail risk sentinel agent

**Long Tail hackathon (CoinGecko API × Superteam) · AI Agents track · built 11–15 Dec 2026**

Solana wallets accumulate long-tail tokens: airdrops, memecoins, look-alike stables, dead pools.
Price trackers tell you what they're worth; nobody tells you which ones can hurt you.
**TailWatch is an agent that investigates any Solana wallet** — it pulls the wallet's holdings,
checks each token's contract authorities, holder concentration, pool liquidity and trust score,
cross-checks the chain directly over Solana RPC, and writes a **cited risk brief** where every
number traces to a logged tool call. Holdings are ranked by a transparent risk model (every point
carries its reason), with a decision log of every investigation the agent has run.

![TailWatch live report](docs/screenshot-live.png)
*Live report (11 Dec 2026) on a real Solana wallet: CoinGecko holdings, GT Score, holder
concentration, liquidity, Solana RPC cross-check, and the full tool-call log. The labeled offline
sample report (`docs/screenshot-sample.png`) remains available when no API key is set.*

## Run it

Requires Node ≥ 20. Zero dependencies — nothing to install.

```bash
cp .env.example .env        # then set COINGECKO_API_KEY in .env
npm start                   # http://localhost:8787
npm test                    # offline smoke tests (no key, no network)
```

Without an API key the app still runs: it shows a clear setup banner and offers a **labeled
offline sample report** (fixture data, watermarked in the UI and in the brief — never presented
as live). With `COINGECKO_API_KEY` set, paste any Solana wallet and the agent investigates it live.

## How CoinGecko API is used

CoinGecko data drives the entire product. The server (never the browser) calls
`https://pro-api.coingecko.com/api/v3` with the `x-cg-pro-api-key` header:

| Agent tool | Endpoint | What it feeds |
|---|---|---|
| `coingecko.walletBalances` | `GET /onchain/wallets/{address}/balances?networks=solana` | Top-50 holdings: balance, price, value, 24h change, pool liquidity. A null `value_usd` flags look-alike/illiquid tokens. |
| `coingecko.tokenInfo` | `GET /onchain/networks/solana/tokens/{address}/info` | GT Score, mint authority, freeze authority, holder count — the contract-safety core of the risk model. |
| `coingecko.topHolders` | `GET /onchain/networks/solana/tokens/{address}/top_holders` | Holder concentration (top-1 / top-10 share of supply). |
| `coingecko.walletPnl` | `GET /onchain/wallets/{address}/pnl?networks=solana` | Realized/unrealized PnL per token, attached to each holding. |

Every call is recorded in the on-screen **tool-call log** (tool, endpoint, latency, timestamp),
so each figure in the brief is traceable to the API response that produced it. Market and
on-chain data is attributed to the CoinGecko API in the UI footer.

**Risk scores are TailWatch's own model** (`lib/risk.js`), computed from CoinGecko fields —
unvalued token, active mint/freeze authority, GT Score, top-10 concentration, liquidity vs.
position size, 24h volatility, holder count. They are not a CoinGecko rating and not financial
advice; the UI says so wherever scores appear.

## How Solana is used

- **Wallet investigation target:** any Solana mainnet wallet address is the agent's subject.
- **Direct on-chain cross-check:** the agent independently reads the wallet over Solana JSON-RPC
  (`getBalance`, `getTokenAccountsByOwner` for both the classic Token program and Token-2022)
  and reports SOL balance and non-zero mint count alongside the CoinGecko view — discrepancies
  between the two are themselves a signal.
- **Read-only by design:** no wallet connection, no signing, no transactions. TailWatch can
  investigate any wallet, including ones you don't own (e.g. checking a counterparty before
  accepting payment in a long-tail token).

## Architecture

```
server.js          zero-dependency HTTP server; serves UI + POST /api/investigate
lib/agent.js       agent loop: plan → tool calls → enrichment → cited brief + decision log
lib/coingecko.js   CoinGecko API client (server-side key, defensive response parsing)
lib/solana.js      Solana RPC reads + address validation
lib/risk.js        transparent risk model (every point carries a cited reason)
public/index.html  single-file UI
fixtures/          labeled offline sample data (never shown as live)
test/smoke.mjs     offline smoke tests
```

The brief is generated deterministically from tool results — the agent cannot invent a number,
because every sentence is templated from API fields and the tool log is shown next to it.

## Security notes

- The API key lives only in server-side `.env` (git-ignored); it is never sent to the browser.
- `.env.example` contains placeholders only.
- Sample/fixture data is labeled in the file, the API response (`mode: "sample"`), the brief
  text, and a red UI banner.

## Deploy (live demo)
- **Vercel:** import this repo, set env `COINGECKO_API_KEY`, deploy — `api/` serverless
  functions + `vercel.json` are included; the key stays server-side.
- **Railway:** `railway.json` included; set `COINGECKO_API_KEY` in service variables.
- **Render:** `render.yaml` blueprint included (free plan); set `COINGECKO_API_KEY`.
- Static sample demo: https://rujekk.github.io/tailwatch/ (labeled offline sample).
