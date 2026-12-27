// Orbit Split demo on Stellar TESTNET (throwaway keys, no real funds).
// One transaction pays every collaborator atomically: all shares land or none do.
import * as StellarSdk from "@stellar/stellar-sdk";
import { planSplit } from "./split.js";

const server = new StellarSdk.Horizon.Server("https://horizon-testnet.stellar.org");

async function fund(publicKey) {
  const res = await fetch(`https://friendbot.stellar.org?addr=${publicKey}`);
  if (!res.ok) throw new Error(`Friendbot failed for ${publicKey}: ${res.status}`);
}
async function xlmBalance(publicKey) {
  const acct = await server.loadAccount(publicKey);
  return acct.balances.find((b) => b.asset_type === "native").balance;
}

const payer = StellarSdk.Keypair.random();
const crew = [
  { label: "Editor", bps: 5000, kp: StellarSdk.Keypair.random() },
  { label: "Designer", bps: 3000, kp: StellarSdk.Keypair.random() },
  { label: "Music", bps: 2000, kp: StellarSdk.Keypair.random() },
];
console.log("Funding testnet accounts via Friendbot...");
await Promise.all([payer, ...crew.map((c) => c.kp)].map((kp) => fund(kp.publicKey())));

const total = "250"; // XLM, testnet
const shares = planSplit(total, crew.map((c) => ({ address: c.kp.publicKey(), bps: c.bps, label: c.label })));
const before = await Promise.all(crew.map((c) => xlmBalance(c.kp.publicKey())));

const account = await server.loadAccount(payer.publicKey());
const builder = new StellarSdk.TransactionBuilder(account, {
  fee: StellarSdk.BASE_FEE,
  networkPassphrase: StellarSdk.Networks.TESTNET,
}).addMemo(StellarSdk.Memo.text("orbit-split:video-42"));
for (const s of shares) {
  builder.addOperation(StellarSdk.Operation.payment({
    destination: s.address, asset: StellarSdk.Asset.native(), amount: s.xlm,
  }));
}
const tx = builder.setTimeout(120).build();
tx.sign(payer);
const hash = tx.hash().toString("hex");
console.log(`\nSubmitting split of ${total} XLM, tx hash: ${hash}`);
try {
  const res = await fetch("https://horizon-testnet.stellar.org/transactions", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ tx: tx.toEnvelope().toXDR("base64") }),
    signal: AbortSignal.timeout(120000),
  });
  if (!res.ok) console.log(`Submit HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
}
catch (e) { console.log(`Submit response unclear (${e.code || e.message}); polling Horizon for the hash...`); }
let result = null;
for (let i = 0; i < 30 && !result; i++) {
  try { result = await server.transactions().transaction(hash).call(); }
  catch { await new Promise((r) => setTimeout(r, 4000)); }
}
if (!result) { console.error("Transaction not found on Horizon after polling"); process.exit(1); }
result = { hash };
console.log(`Explorer: https://stellar.expert/explorer/testnet/tx/${result.hash}`);

const after = await Promise.all(crew.map((c) => xlmBalance(c.kp.publicKey())));
let ok = true;
shares.forEach((s, i) => {
  const gained = (Number(after[i]) - Number(before[i])).toFixed(7);
  const match = Number(gained) === Number(s.xlm);
  ok &&= match;
  console.log(`${s.label.padEnd(9)} ${s.bps / 100}%  expected ${s.xlm} XLM  received ${gained} XLM  ${match ? "OK" : "MISMATCH"}`);
});
const fetched = await server.transactions().transaction(result.hash).call();
console.log(`Receipt check: ledger ${fetched.ledger_attr}, operations ${fetched.operation_count}, memo "${fetched.memo}"`);
if (!ok || fetched.operation_count !== shares.length) process.exit(1);
console.log("VERIFIED: every share landed atomically in a single Stellar transaction.");
