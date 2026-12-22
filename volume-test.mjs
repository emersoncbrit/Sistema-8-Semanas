import assert from "node:assert/strict";
import { splitTotal, sumSets } from "./repeticoes.mjs";
import { session, routine, prescription, startPlan } from "./trimestre.mjs";
import { twelveCalendar } from "./scripts/calendario/doze.mjs";
import { targetsFor } from "./progressao.mjs";

assert.deepEqual(splitTotal(50, 3), [17, 17, 16]);
assert.deepEqual(splitTotal(100, 3), [34, 33, 33]);
assert.deepEqual(splitTotal(50, 4), [13, 13, 12, 12]);
assert.deepEqual(splitTotal(100, 4), [25, 25, 25, 25]);
for (const phase of [0, 1, 2]) {
  for (const pace of ["light", "base", "extra"]) {
    const total =
      pace === "base" ? [50, 80, 100][phase] : pace === "light" ? 50 : 100;
    for (const kind of ["a", "b", "c"]) {
      const tasks = session(kind, phase, pace).filter(
        (t) => t.type === "strength",
      );
      const old = session(kind, phase, pace, 60, false).filter(
        (t) => t.type === "strength",
      );
      const holds = (steps) =>
        steps.filter((t) => t.time).map((t) => [t.id, t.target, t.side]);
      assert.deepEqual(holds(tasks), holds(old));
      for (const move of routine(kind, phase, pace).filter((x) => !x.time)) {
        const actual = tasks.filter((t) => t.id === move.id);
        const values = actual.map((t) => t.target);
        assert.equal(sumSets(values), total);
        assert.ok(Math.max(...values) - Math.min(...values) <= 1);
        assert.equal(move.sets, phase === 0 ? 3 : 4);
        assert.ok(prescription(move).startsWith(total + " rep."));
        if (move.perSide)
          for (const side of ["Direita", "Esquerda"]) {
            assert.equal(
              sumSets(
                actual.filter((t) => t.side === side).map((t) => t.target),
              ),
              total / 2,
            );
          }
      }
    }
    for (const k of ["walk", "boxing", "tabata"])
      assert.deepEqual(
        session(k, phase, pace),
        session(k, phase, pace, 60, false),
      );
  }
}
const q = startPlan(4);
q.logs[0] = { kind: "a", pace: "light", pause: 60, records: { 1: 5 } };
const cal = twelveCalendar(q);
assert.equal(cal.weeks[0].days[0].exercises[0][1], "2 × 11 rep.");
assert.equal(cal.weeks[4].days[0].exercises[0][1], "80 rep. · 4 × 20");
assert.equal(
  cal.weeks[11].days[0].exercises[1][1],
  "100 rep. · 13 + 13 + 12 + 12 por perna",
);
const p = { start: 4, rest: [3, 0], tests: { 0: [6, 7, 6, 10] }, logs: {} };
for (let d = 0; d < 56; d++) {
  for (let i = 0; i < 3; i++)
    assert.equal(
      sumSets(targetsFor(p, d, i)),
      [50, 50, 80, 50, 80, 100, 100, 50][Math.floor(d / 7)],
    );
}
assert.deepEqual(
  targetsFor({ ...p, logs: { 0: { started: true } } }, 0, 0),
  [4, 4, 4],
);
assert.deepEqual(targetsFor(p, 0, 3), [7, 7, 7]);
console.log(
  "Somas por fase, por lado e por série, calendários e dados legados OK",
);
