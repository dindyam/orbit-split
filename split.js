// Core split planning: exact stroop arithmetic, no float drift.
// 1 XLM = 10,000,000 stroops. Percentages are basis points (10000 = 100%).
export const STROOPS_PER_XLM = 10_000_000n;

export function xlmToStroops(xlm) {
  const s = String(xlm).trim();
  if (!/^\d+(\.\d{1,7})?$/.test(s)) throw new Error(`Invalid XLM amount: ${xlm}`);
  const [whole, frac = ""] = s.split(".");
  return BigInt(whole) * STROOPS_PER_XLM + BigInt(frac.padEnd(7, "0"));
}

export function stroopsToXlm(stroops) {
  const whole = stroops / STROOPS_PER_XLM;
  const frac = (stroops % STROOPS_PER_XLM).toString().padStart(7, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : `${whole}`;
}

// recipients: [{ address, bps, label? }] bps must sum to 10000.
// Largest-remainder rounding so shares always sum exactly to the total.
export function planSplit(totalXlm, recipients) {
  const total = xlmToStroops(totalXlm);
  if (total <= 0n) throw new Error("Total must be positive");
  if (!Array.isArray(recipients) || recipients.length === 0)
    throw new Error("At least one recipient is required");
  if (recipients.length > 100)
    throw new Error("Stellar transactions cap at 100 operations");
  const bpsSum = recipients.reduce((a, r) => a + r.bps, 0);
  if (bpsSum !== 10000) throw new Error(`Shares must sum to 100% (got ${bpsSum / 100}%)`);
  const seen = new Set();
  for (const r of recipients) {
    if (!/^G[A-Z2-7]{55}$/.test(r.address)) throw new Error(`Invalid Stellar address: ${r.address}`);
    if (seen.has(r.address)) throw new Error(`Duplicate recipient: ${r.address}`);
    seen.add(r.address);
    if (!Number.isInteger(r.bps) || r.bps <= 0) throw new Error("Each share must be a positive basis-point integer");
  }
  const raw = recipients.map((r) => {
    const exact = total * BigInt(r.bps);
    return { ...r, floor: exact / 10000n, remainder: exact % 10000n };
  });
  let leftover = total - raw.reduce((a, r) => a + r.floor, 0n);
  const byRemainder = [...raw].sort((a, b) => (b.remainder > a.remainder ? 1 : -1));
  for (const r of byRemainder) {
    if (leftover === 0n) break;
    r.floor += 1n;
    leftover -= 1n;
  }
  return raw.map((r) => {
    if (r.floor === 0n) throw new Error(`Share for ${r.address} rounds to zero; raise the total`);
    return { address: r.address, label: r.label || "", bps: r.bps, stroops: r.floor, xlm: stroopsToXlm(r.floor) };
  });
}
