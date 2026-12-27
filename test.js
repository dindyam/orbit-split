import assert from "node:assert";
import { planSplit, xlmToStroops, stroopsToXlm } from "./split.js";
const A = "G" + "A".repeat(55), B = "G" + "B".repeat(55), C = "G" + "C".repeat(55);
// exact thirds of 100 XLM: 33.3333334 + 33.3333333 + 33.3333333 = 100
const p = planSplit("100", [{address:A,bps:3334},{address:B,bps:3333},{address:C,bps:3333}]);
assert.equal(p.reduce((a,r)=>a+r.stroops,0n), xlmToStroops("100"));
assert.equal(p[0].xlm, "33.34");
// tiny total, largest remainder keeps the sum exact
const q = planSplit("0.0000010", [{address:A,bps:5000},{address:B,bps:5000}]);
assert.equal(q.reduce((a,r)=>a+r.stroops,0n), 10n);
assert.equal(stroopsToXlm(xlmToStroops("12.5000000")), "12.5");
assert.throws(() => planSplit("10", [{address:A,bps:5000}]));            // shares != 100%
assert.throws(() => planSplit("10", [{address:A,bps:5000},{address:A,bps:5000}])); // duplicate
assert.throws(() => planSplit("10", [{address:"nope",bps:10000}]));     // bad address
assert.throws(() => planSplit("0", [{address:A,bps:10000}]));           // zero total
assert.throws(() => planSplit("0.0000001", [{address:A,bps:5000},{address:B,bps:5000}])); // rounds to zero
console.log("ALL TESTS PASS");
