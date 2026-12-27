# Orbit Split

Pay every collaborator in **one atomic Stellar transaction** — all shares land, or none do.

Built for Stellar Hacks: Full Orbit (2026 Year in Review).

## Who it is for
Creators and small teams who split revenue with an editor, designer, musician,
or co-founder. Today that is three separate payments, three receipts, and one
person always paid last. Orbit Split takes a total and percentage shares and
settles everyone in a single transaction with a single verifiable receipt.

## How it works
- `split.js` plans shares in exact stroops (1 XLM = 10,000,000 stroops) using
  largest-remainder rounding, so shares always sum exactly to the total — no
  float drift, no missing dust.
- `demo.js` builds one Stellar transaction containing one payment operation
  per recipient (Stellar allows up to 100), signs it, submits it, then reads
  the transaction back from Horizon and checks every recipient balance moved
  by exactly their share.
- A memo (`orbit-split:video-42` in the demo) ties the receipt to the work
  being paid for.

## How to run
Requires Node.js 18+.

```bash
npm install
npm test    # unit tests for the split planner
npm run demo
```

The demo runs on **Stellar testnet** with throwaway keys funded by Friendbot.
No real funds, no secrets, no environment variables.

## Verified on testnet
- Transaction: `4e299ced3eb3b0cb593cead20bafb1b730316a9c1aa858e0d86efb6031552d4e`
- Explorer: https://stellar.expert/explorer/testnet/tx/4e299ced3eb3b0cb593cead20bafb1b730316a9c1aa858e0d86efb6031552d4e
- 250 XLM split 50/30/20 (125 / 75 / 50 XLM) in one transaction, 3 operations,
  memo `orbit-split:video-42`. Balances verified before and after.

## Honest status
Working: split planner with tests, atomic multi-payment transaction,
Horizon receipt verification. Not built yet: wallet-connect UI (Freighter),
non-XLM assets (USDC splits are the obvious next step), recurring splits.
