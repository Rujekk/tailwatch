// Smoke tests: risk model + sample investigation (no network, no API key).
import assert from "node:assert";
import { scoreHolding, portfolioSummary } from "../lib/risk.js";
import { investigate } from "../lib/agent.js";
import { isValidSolanaAddress } from "../lib/solana.js";

// Look-alike unvalued token with active mint authority must score DANGER.
const scam = scoreHolding({ valueUsd: null, mintAuthority: "X".repeat(40), freezeAuthority: "Y".repeat(40),
  gtScore: 12, top10Pct: 88, liquidityUsd: null, change24hPct: null, holders: 41 });
assert.equal(scam.band, "DANGER");
assert.ok(scam.reasons.length >= 4, "every score point must carry a cited reason");

// Clean blue-chip-like holding must stay CALM/CAUTION.
const clean = scoreHolding({ valueUsd: 1000, mintAuthority: null, freezeAuthority: null,
  gtScore: 95, top10Pct: 10, liquidityUsd: 5_000_000, change24hPct: 1.2, holders: 900_000 });
assert.ok(clean.score <= 15, `clean holding scored ${clean.score}`);

// Sample investigation runs offline and is labeled as sample.
const report = await investigate("", { sample: true });
assert.equal(report.mode, "sample");
assert.ok(report.brief[0].includes("SAMPLE"), "sample brief must be labeled");
assert.ok(report.holdings.length >= 4);
assert.ok(report.toolLog.length >= 1);
const s = portfolioSummary(report.holdings);
assert.ok(s.dangerCount >= 1, "sample contains a DANGER holding");
assert.ok(s.unvaluedCount >= 1, "sample contains an unvalued look-alike");

// Address validation.
assert.ok(isValidSolanaAddress("7xKzTGsW2kPqLmN8vR4sT6uVwXyZ1aB3cD5eF7gH9jK"));
assert.ok(!isValidSolanaAddress("not an address!"));
assert.ok(!isValidSolanaAddress("0x1234"));

console.log("smoke tests passed");
