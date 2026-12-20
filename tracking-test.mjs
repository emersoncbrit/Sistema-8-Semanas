import { tracker } from "./tracking.mjs";
import assert from "node:assert/strict";
function pose(id, down) {
  const points = [];
  const add = (i, x, y) => (points[i] = { x, y, visibility: 1 });
  add(11, 50, 10);
  add(13, 50, 30);
  add(15, down ? 70 : 50, down ? 30 : 50);
  add(23, 100, 10);
  add(25, 130, 10);
  add(27, 160, 10);
  if (id === 2 || id === 5) {
    add(23, down ? 10 : 50, down ? 55 : 30);
    add(25, 50, 55);
    add(27, 50, 90);
  }
  if (id === 4) add(15, down ? 90 : 10, 10);
  return points;
}
for (let id of [0, 1, 2, 4, 5]) {
  const step = tracker(id);
  let n = 0,
    t = 0;
  for (const down of [false, true, false, true, false]) {
    for (let i = 0; i < 12; i++) n += step(pose(id, down), (t += 100)).inc;
  }
  assert.equal(n, 2);
  for (let i = 0; i < 10; i++) assert.equal(step([], (t += 100)).inc, 0);
}
for (const id of [3, 6]) {
  const step = tracker(id);
  let n = 0;
  for (let i = 1; i <= 21; i++) n += step(pose(id, false), i * 100).inc;
  assert.equal(n, 2);
}
console.log("7 movimentos sintéticos OK");
const plank = tracker(3);
let elapsed = 0;
for (let j = 1; j <= 11; j++) {
  const points = pose(3, false);
  delete points[15];
  elapsed += plank(points, j * 100).inc;
}
assert.equal(elapsed, 1);
