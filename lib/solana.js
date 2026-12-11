// Direct Solana mainnet RPC reads — independent on-chain cross-check of what
// the CoinGecko wallet endpoints report. Read-only; no signing, no transactions.
const RPC = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

async function rpc(method, params) {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const body = await res.json();
  if (body.error) throw new Error(`Solana RPC ${method}: ${body.error.message}`);
  return body.result;
}

export async function walletOnchain(address) {
  const [balance, classic, t22] = await Promise.all([
    rpc("getBalance", [address]),
    rpc("getTokenAccountsByOwner", [address, { programId: TOKEN_PROGRAM }, { encoding: "jsonParsed" }]),
    rpc("getTokenAccountsByOwner", [address, { programId: TOKEN_2022_PROGRAM }, { encoding: "jsonParsed" }]).catch(() => ({ value: [] })),
  ]);
  const accounts = [...(classic?.value ?? []), ...(t22?.value ?? [])];
  const mints = accounts
    .map((a) => a.account?.data?.parsed?.info)
    .filter(Boolean)
    .map((info) => ({
      mint: info.mint,
      amount: Number(info.tokenAmount?.uiAmount ?? 0),
    }))
    .filter((m) => m.amount > 0);
  return {
    solBalance: (balance?.value ?? 0) / 1e9,
    tokenAccountCount: accounts.length,
    nonzeroMints: mints.length,
    mints: mints.map((m) => m.mint),
  };
}

export function isValidSolanaAddress(s) {
  return typeof s === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s.trim());
}
