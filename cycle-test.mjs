import assert from "node:assert/strict";
import { cycle } from "./cycle.mjs";
import { targetsFor } from "./progressao.mjs";
const p = {
  start: 20094,
  ids: [0, 1, 2, 3],
  rest: [0, 3],
  tests: { 0: [10, 12, 16, 30] },
  logs: {
    0: {
      done: true,
      sets: [
        [16, 16, 17],
        [6, 6, 5],
        [7, 7, 7],
        [10, 10, 10],
      ],
    },
    3: { started: true, sets: [[5], [], [], []] },
  },
};
const { totals, remaining, due } = cycle(p, 3);
assert.equal(totals[0].actual, 54);
assert.equal(
  totals[0].projected,
  54 +
    remaining.reduce(
      (s, d) =>
        s +
        targetsFor(p, d, 0)
          .slice(d === 3 ? 1 : 0)
          .reduce((a, b) => a + b, 0),
      0,
    ),
);
assert.ok(!remaining.includes(1));
assert.equal(due.length, 2);
assert.equal(cycle(p, 56).totals[0].projected, 54);
assert.equal(cycle(p, 56).totals[0].final, null);
const withTargets = {
  ...p,
  logs: {
    ...p.logs,
    3: {
      started: true,
      sets: [[5], [], [], []],
      targets: [
        [17, 17, 16],
        [17, 17, 16],
        [17, 17, 16],
        [10, 10, 10],
      ],
    },
  },
};
assert.equal(
  cycle(withTargets, 3).totals[0].projected - totals[0].projected,
  33 - 2 * targetsFor(p, 3, 0)[0],
);
