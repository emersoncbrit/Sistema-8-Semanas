import assert from "node:assert/strict";
import {
  duration,
  kindAt,
  phaseAt,
  routine,
  session,
  required,
  startPlan,
  summary,
} from "./trimestre.mjs";
for (let i = 0; i < 7; i++) {
  const q = startPlan(20093 + i);
  const groups = {};
  for (let n = 0; n < duration; n++) {
    const kind = kindAt(q, n),
      ph = phaseAt(n);
    groups[kind] = (groups[kind] || 0) + 1;
    assert.equal(ph, Math.floor(n / 28));
    if (required(kind)) q.logs[n] = { done: true };
  }
  assert.deepEqual(groups, {
    off: 12,
    a: 12,
    boxing: 12,
    active: 12,
    b: 12,
    c: 12,
    optional: 12,
  });
  assert.equal(summary(q, 84).done, 48);
  assert.equal(summary(q, 84).xp, 5760);
  assert.equal(
    summary(q, 84).seq,
    84 - Array.from({ length: 7 }, (_, n) => kindAt(q, n)).findIndex(required),
  );
  assert.equal(summary(startPlan(q.start), 84).seq, 0);
}
for (let ph = 0; ph < 3; ph++) {
  const box = session("boxing", ph),
    sat = session("tabata", ph);
  assert.equal(
    box
      .filter((x) => ["effort", "easy"].includes(x.type))
      .reduce((s, x) => s + x.seconds, 0),
    [5, 6, 6][ph] * 180,
  );
  assert.equal(
    box.filter((x) => x.type === "effort")[0].seconds,
    ph === 2 ? 40 : 30,
  );
  assert.equal(sat.filter((x) => x.type === "effort").length, (ph + 2) * 8);
  for (const kind of ["a", "b", "c"]) {
    const routineSteps = routine(kind, ph);
    const plan = session(kind, ph);
    assert.equal(routineSteps.length, kind === "b" ? 7 : 6);
    assert.equal(plan[0].seconds, 300);
    assert.equal(plan.at(-1).type, "strength");
    assert.ok(plan.every((x) => x.seconds > 0 || x.target > 0));
    if (kind === "c")
      assert.deepEqual(
        plan
          .filter((x) => x.type === "strength")
          .slice(0, 6)
          .map((x) => x.id),
        routineSteps.map((x) => x.id),
      );
  }
}
console.log("Ciclos de 84 dias, fases, força e intervalos OK");
