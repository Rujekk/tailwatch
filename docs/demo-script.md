# TailWatch demo video — script + shot list (≤3:00)

Target: 2:30–2:50. Record live UI (Playwright capture or manual screen record),
voiceover optional — burned-in captions carry the story if silent.

## Shot list

**0:00–0:15 — Hook.** TailWatch UI, empty state.
Caption/VO: "Your Solana wallet is full of long-tail tokens. Price trackers tell
you what they're worth. Nobody tells you which ones can hurt you."

**0:15–0:35 — The agent.** Paste a real wallet address, click Investigate.
Caption: "TailWatch is an agent. Paste any wallet — no connection, no signing,
read-only. It plans the investigation and starts calling tools."

**0:35–1:10 — Tool calls live.** Tool-call log filling in: walletBalances,
tokenInfo, topHolders, walletPnl, Solana RPC.
Caption: "Every number comes from the CoinGecko API — holdings, GT Score,
mint and freeze authority, holder concentration, PnL — cross-checked directly
against Solana RPC. The full tool log is on screen; nothing is invented."

**1:10–1:50 — The brief.** Scroll the cited risk brief: danger/watch counts,
at-risk %, top flagged tokens with reasons.
Caption: "The agent writes a cited risk brief. This token still has mint
authority. This one's top 10 holders own almost everything. This 'USDC' has
no market value at all. Every risk point carries its reason."

**1:50–2:20 — Decision log + transparency.** Decision log entry, risk-model
label, CoinGecko attribution footer.
Caption: "Scores are TailWatch's own transparent model over CoinGecko data —
labeled, not a rating, not financial advice. Every investigation lands in the
decision log."

**2:20–2:45 — Close.** Second wallet quick run or sample-mode banner.
Caption: "Check a counterparty before you accept their token. TailWatch —
built for Long Tail on the CoinGecko API. Repo and live demo in the submission."

## Recording notes
- Use a wallet with a rich long tail (many tokens, at least one flagged danger).
- Pre-warm: run once before recording so latency looks snappy; record the real run.
- 1080p, browser zoom ~110%, hide bookmarks bar.
- If silent: burn captions with ffmpeg drawtext or upload SRT to YouTube.
- End card: repo URL + "Data: CoinGecko API".
