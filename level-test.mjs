import assert from "node:assert/strict";
import { targetsFor } from "./progressao.mjs";
import { sumSets } from "./repeticoes.mjs";
const base = {
  start: 20000,
  logs: {},
  tests: { 0: [10, 12, 15, 30] },
  rest: [0, 3],
};
for (const d of [0, 21, 49]) {
  const plan = { ...base, levels: { [d]: { level: 1, target: 2 } } };
  for (let i = 0; i < 4; i++) {
    if (i === 2 && d === 0) assert.equal(sumSets(targetsFor(plan, d, i)), 100);
    else assert.deepEqual(targetsFor(plan, d, i), targetsFor(base, d, i));
  }
}
const hard = { ...base, logs: { 0: { rate: ["Muito difícil"] } } };
assert.equal(
  sumSets(
    targetsFor({ ...hard, levels: { 1: { level: 1, target: -1 } } }, 1, 0),
  ),
  50,
);
