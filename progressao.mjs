import { volumes, splitTotal } from "./repeticoes.mjs";
// Índices começam em zero. Dias civis independentes de horário de verão.
export function hoje() {
  let d = new Date();
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
}
export const dia = (d) => (d + 4) % 7;
export const pausa = (w) => w === 3 || w === 7;
function originalGoal(p, n, i) {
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
  const goal = Math.max(
    1,
    Math.round(base * ([1, 1, 0.85, 1.08, 1.08][ordem] || 1)),
  );
  const setting = p.levels?.[n];
  if (!setting || (setting.target !== -1 && setting.target !== i)) return goal;
  if (setting.level === -1) return Math.max(1, Math.floor(goal * 0.85));
  if (setting.level !== 1 || pausa(w)) return goal;
  for (let d = n - 1; d >= 0; d--) {
    if (p.logs[d]?.rate?.[i]) {
      if (p.logs[d].rate[i] === "Muito difícil") return goal;
      break;
    }
  }
  return goal + Math.min(i === 3 ? 3 : 1, Math.round(goal * 0.15));
}

// Uma nova sessão salva a distribuição. Sessões antigas já iniciadas mantêm a meta.
export function targetsFor(p, n, i) {
  const log = p.logs[n];
  if (log?.targets?.[i]) return log.targets[i];
  if (i === 3 || log?.started || log?.done || log?.sets?.some((s) => s.length))
    return Array(3).fill(originalGoal(p, n, i));
  const week = Math.floor(n / 7);
  const setting = p.levels?.[n];
  const level =
    setting?.target === -1 || setting?.target === i ? setting.level : 0;
  let phase = week < 2 ? 0 : week < 5 ? 1 : 2;
  if (level === -1) phase = 0;
  if (level === 1) phase = 2;
  for (let d = n - 1; d >= 0; d--) {
    const rating = p.logs[d]?.rate?.[i];
    if (!rating) continue;
    if (rating === "Muito difícil") phase = 0;
    break;
  }
  return splitTotal(volumes[pausa(week) ? 0 : phase], 3);
}
