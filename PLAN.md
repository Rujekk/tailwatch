# TailWatch — plan to submission

Deadline: **15 Dec 2026, 23:59 UTC (16 Dec 07:59 WITA)** · Winners 22 Dec
Track: AI Agents — https://superteam.fun/earn/listing/long-tail-ai-agents-with-coingecko-data/

## Done (11 Dec)
- [x] Working app: agent loop, CoinGecko client (4 endpoints), Solana RPC cross-check,
      transparent risk model, cited brief, tool-call log, decision log, web UI.
- [x] Honest degradation without API key: setup banner + labeled offline sample report.
- [x] Smoke tests pass offline (`npm test`); server verified locally (UI 200, sample report,
      NO_KEY error path). Screenshot in `docs/screenshot-sample.png`.
- [x] README with setup, `.env.example`, "How CoinGecko API is used", "How Solana is used",
      attribution. `.gitignore` covers `.env`.

## Waiting on Tuan Raja
- [ ] **Claim free Analyst API key** — form https://tally.so/r/4arjxO, closes
      **12 Dec 23:59 UTC (13 Dec 07:59 WITA)**. Needs his Superteam Earn profile
      (referral link already in hand: https://superteam.fun/earn/r/PE2GDE9).
- [ ] Provide the key via Secure Vault (never in chat). Then it goes into server `.env` only.

## Once the key arrives (same day, ~1–2 h)
- [ ] Live integration test on 2–3 real wallets (incl. our Solana payout wallet and one
      memecoin-heavy public wallet). Fix any response-shape mismatches in `lib/coingecko.js`
      (parsing is defensive, but field names must be confirmed against real payloads).
- [ ] Verify rate limits behave (12 token-info + 12 top-holders calls per investigation;
      add small concurrency cap / cache if Analyst limits bite).
- [ ] Take 2–3 live screenshots for README (replace/augment sample screenshot).
- [ ] Optional polish if time: watchlist re-check diff ("what changed since last run"),
      shareable report link. Only if live path is solid first.

## Deploy (by 14 Dec)
- [ ] Public GitHub repo (fresh, MIT). Double-check no key in history before first push.
- [ ] Deploy server to a free host with `COINGECKO_API_KEY` as a platform secret
      (Railway/Render/Fly free tier — PatchPilot already runs on Railway). Key must stay
      server-side; verify `/api/status` live=true and a real investigation from the public URL.
- [ ] README: add live demo URL + repo URL.

## Demo video ≤ 3 min (record 14–15 Dec, after live deploy)
Script:
1. **0:00–0:25 Problem.** "Your Solana wallet is full of long-tail tokens. Which ones can
   actually hurt you?" Show a wallet with a look-alike USDC and a memecoin.
2. **0:25–1:20 Live investigation.** Paste the wallet, agent runs: point at the tool-call log
   filling with CoinGecko endpoints + Solana RPC cross-check.
3. **1:20–2:15 The brief.** DANGER holdings first: unvalued look-alike, active mint/freeze
   authority, top-10 holders 71%, $6.4k liquidity. Every number cited; risk model is ours,
   labeled as such.
4. **2:15–2:45 Decision log + second wallet.** Re-run another wallet; decision log shows the
   agent's track record. Read-only: investigate any wallet, sign nothing.
5. **2:45–3:00 Close.** CoinGecko API drives it, Solana RPC verifies it, attribution on screen.
Record against the deployed URL with a real wallet. No sample data in the video.

## Superteam submission fields (prepare 15 Dec, submit well before 23:59 UTC)
- Project name: TailWatch — Solana long-tail risk sentinel agent
- Track: AI Agents
- GitHub repo: (public URL)
- Demo video: (≤3 min URL)
- Live demo: (deployed URL)
- Description: problem, agent loop, CoinGecko endpoints used, Solana RPC cross-check,
  risk-model transparency, read-only safety.
- Team X handles: as required by the form (Tuan Raja's call — no X posting without his order).

## Risks / watch-outs
- Key claim form closes 12 Dec 23:59 UTC — missing it likely kills live mode; sample-only
  submission would be weak. This is the critical path.
- Analyst rate limits unknown until tested; keep per-investigation calls ≤ ~27.
- Never commit the key; leaked key = disqualified. Rotate if ever exposed.
- Do not present sample numbers as live anywhere (README screenshot is captioned as sample;
  replace with live screenshots before submitting if possible).
