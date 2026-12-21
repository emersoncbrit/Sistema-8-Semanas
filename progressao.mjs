// Índices começam em zero. Dias civis independentes de horário de verão.
export function hoje() {
  let d = new Date();
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
}
export const dia = (d) => (d + 4) % 7;
export const pausa = (w) => w === 3 || w === 7;
export function meta(p, n, i) {
  let w = Math.floor(n / 7),
    base = 0;
  // Reteste na restauração passa a valer no bloco seguinte.
  for (let k = 0; k <= w; k++) {
    let test = p.tests[k];
    let notas = Object.entries(p.logs)
      .filter(([j]) => Math.floor(j / 7) === k - 1)
      .map(([, l]) => l.rate?.[i]);
    let taxa = notas.includes("Muito difícil")
      ? 0
      : notas.includes("Fácil")
        ? 0.08
        : 0.06;
    if (pausa(k)) base = Math.round(base * 0.8);
    else if (test) base = Math.ceil(test[i] * 0.65);
    else base = Math.ceil(base * (1 + taxa));
  }
  let ordem = 0;
  for (let j = w * 7; j < n; j++)
    if (!(p.logs[j]?.rest ?? p.rest.includes(dia(p.start + j)))) ordem++;
  // Volume normal nos dois primeiros dias. Terceiro leve e finais intensos.
  const goal = Math.max(1, Math.round(base * ([1, 1, 0.85, 1.08, 1.08][ordem] || 1)));
  const setting = p.levels?.[n];
  if (!setting || (setting.target !== -1 && setting.target !== i)) return goal;
  if (setting.level === -1) return Math.max(1, Math.floor(goal * 0.85));
  if (setting.level !== 1 || pausa(w)) return goal;
  for (let d=n-1; d>=0; d--) {
    if (p.logs[d]?.rate?.[i]) {
      if (p.logs[d].rate[i] === "Muito difícil") return goal;
      break;
    }
  }
  return goal + Math.min(i === 3 ? 3 : 1, Math.round(goal * 0.15));
}
