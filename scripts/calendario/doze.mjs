import {
  startPlan,
  titles,
  kindAt,
  phaseAt,
  phases,
  boxRounds,
  blocks,
  routine,
  useTotals,
  prescription,
  session,
} from "../../trimestre.mjs";

// O modelo sem datas começa numa segunda. Exportações usam a data real do ciclo.
export function twelveCalendar(q, blank = false) {
  if (blank) q = startPlan(4);
  if (!Number.isInteger(q?.start) || !q.logs)
    throw Error("Confira o início do plano de 12 semanas.");
  const weeks = Array.from({ length: 12 }, (_, w) => {
    const phase = phaseAt(7 * w);
    const days = Array.from({ length: 7 }, (_, j) => {
      const n = w * 7 + j,
        log = q.logs[n],
        base = kindAt(q, n),
        kind = log?.kind || base;
      const pace = log?.pace || q.pace,
        pause = log?.pause || q.pause;
      const box = session("boxing", phase, pace).find(
        (x) => x.type === "effort",
      ).seconds;
      const target = {
        a: "Pernas, peito e ombros",
        b: "Costas, glúteos e abdômen",
        c: "Corpo inteiro em sequência",
        boxing:
          boxRounds(phase, pace) +
          " rounds de 3 min · " +
          box +
          " s / " +
          (60 - box) +
          " s",
        optional: "Caminhada, Tabata ou descanso",
        active: "Mobilidade ou caminhada leve",
        off: "Recuperação",
        walk: (pace === "light" ? 10 : 20) + " min em ritmo confortável",
        tabata: blocks(phase, pace) + " ciclos de 4 min",
      }[kind];
      return {
        day: n + 1,
        date: new Date((q.start + n) * 86400000).toISOString().slice(0, 10),
        kind,
        name: titles[kind],
        target,
        pause,
        pace,
        status: log?.done
          ? "Concluído"
          : log?.skipped
            ? "Descanso"
            : log
              ? "Iniciado"
              : "",
        exercises: routine(kind, phase, pace, useTotals(log)).map((m) => [
          m.name,
          prescription(m),
        ]),
      };
    });
    const tab = days.find((d) =>
      ["optional", "tabata", "walk"].includes(d.kind),
    );
    return {
      days,
      phase: phases[phase],
      tabata: blocks(phase, tab?.pace || q.pace),
    };
  });
  return { twelve: true, blank, weeks, checks: q.checks || {} };
}
