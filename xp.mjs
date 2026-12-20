// Uma única recompensa por missão. Descansos preservam a sequência.
export function stats(p, n) {
  let xp = 0,
    seq = 0,
    best = 0,
    perfect = false,
    total = [0, 0, 0, 0],
    weeks = new Set();
  for (let j = 0; j <= Math.min(n, 55); j++) {
    let l = p.logs[j];
    if (l?.done) {
      xp += 120;
      weeks.add(Math.floor(j / 7));
    }
    if (l?.done || l?.rest) seq++;
    else if (j < n) seq = 0;
    best = Math.max(best, seq);
    if (j % 7 === 6 && seq >= 7) perfect = true;
    total = total.map(
      (x, i) => x + (l?.sets?.[i] || []).reduce((a, b) => a + b, 0),
    );
  }
  let reps = total[0] + total[1] + total[2];
  // Pontos de rank combinam semanas ativas e repetições.
  let score = weeks.size * 100 + Math.min(400, reps / 4);
  return {
    xp,
    level: 1 + Math.floor(xp / 360),
    rank: "EDCBAS"[[130, 300, 520, 760, 990].filter((x) => score >= x).length],
    seq,
    best,
    perfect,
    total,
    reps,
  };
}
