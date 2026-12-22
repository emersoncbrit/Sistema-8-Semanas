// Dias civis no mesmo formato do plano clássico. Cada fase dura quatro semanas.
import { volumes, splitTotal, formatSets } from "./repeticoes.mjs";
import { dia } from "./progressao.mjs";
export const duration = 84;
export const phases = [
  "Técnica e base",
  "Volume e controle",
  "Força e estabilidade",
];
export const days = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];
export const schedule = ["off", "a", "boxing", "active", "b", "c", "optional"];
export const titles = {
  a: "Força A",
  b: "Força B",
  c: "Circuito C",
  boxing: "Boxe sem contato",
  active: "Descanso ativo",
  off: "Descanso",
  optional: "Sábado livre",
  walk: "Caminhada leve",
  tabata: "Tabata adaptado",
};
export const subtitle = {
  a: "Pernas, peito e ombros",
  b: "Costas, glúteos e abdômen",
  c: "Corpo inteiro",
  boxing: "Intervalos sem equipamento",
  active: "Alongamento ou caminhada leve de 30 a 40 min, se estiver bem.",
  off: "Hoje é dia de descansar.",
  optional: "Escolha uma atividade ou descanse.",
  walk: "Ritmo confortável, no lugar ou ao ar livre.",
  tabata: "20 s de movimento e 10 s de pausa",
};
export const required = (kind) => ["a", "b", "c", "boxing"].includes(kind);
export const phaseAt = (n) => Math.min(2, Math.max(0, Math.floor(n / 28)));
export const kindAt = (q, n) => schedule[dia(q.start + n)];
export const formatDate = (d) =>
  new Date(d * 86400000).toLocaleDateString("pt-BR", {
    timeZone: "UTC",
    day: "2-digit",
    month: "2-digit",
  });
export const clock = (s) =>
  Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
export const startPlan = (start) => ({
  start,
  logs: {},
  checks: {},
  pace: "base",
  pause: 60,
});

const moves = {
  squat: ["Agachamento", "Pés inteiros no chão. Leve o quadril para trás.", 2],
  split: [
    "Afundo parado",
    "Mantenha os dois pés no chão e o joelho da frente alinhado. Troque a perna ao terminar.",
  ],
  push: [
    "Flexão de braço",
    "Corpo alinhado. Aproxime os cotovelos do tronco. Apoie os joelhos se precisar.",
    0,
  ],
  pike: [
    "Flexão em pike",
    "Quadril alto, dobre os cotovelos sem apoiar a cabeça no chão. Reduza a amplitude se precisar.",
  ],
  wall: [
    "Flexão na parede",
    "Mãos na linha do peito, cotovelos perto do corpo. Aproxime o tronco da parede.",
  ],
  calf: [
    "Panturrilha em pé",
    "Eleve os calcanhares devagar. Use a parede para equilíbrio.",
  ],
  pull: [
    "Superman com puxada",
    "De bruços, puxe os cotovelos para as costelas sem arquear a lombar.",
    1,
  ],
  bridge: [
    "Elevação pélvica",
    "Pés no chão. Eleve o quadril sem forçar a coluna.",
  ],
  hinge: [
    "Inclinação de quadril",
    "Joelhos soltos, coluna neutra. Leve o quadril para trás e volte.",
  ],
  angel: [
    "Anjo reverso",
    "De bruços, deslize os braços em arco. Mantenha o pescoço neutro.",
    4,
  ],
  curl: [
    "Rosca com as mãos",
    "Com o cotovelo ao lado do corpo, flexione o braço contra a resistência suave da outra mão.",
  ],
  plank: [
    "Prancha",
    "Antebraços apoiados. Mantenha o quadril alinhado e respire.",
    3,
  ],
  side: [
    "Prancha lateral",
    "Apoie o antebraço sob o ombro e os joelhos dobrados. Eleve o quadril.",
  ],
  lunge: [
    "Afundo alternado",
    "Dê um passo para trás. Alterne as pernas a cada repetição.",
  ],
  bike: [
    "Abdominal bicicleta",
    "Alterne os lados sem puxar a cabeça. Cada lado conta uma repetição.",
  ],
  jab: ["Jab e direto", "Alterne socos no ar, sem travar os cotovelos."],
  hook: ["Gancho e cruzado", "Gire o quadril e os pés. Retorne à guarda."],
  duck: [
    "Esquiva e agachamento",
    "Mantenha a guarda alta e flexione os joelhos com controle.",
  ],
  knees: [
    "Joelhada alternada",
    "Eleve um joelho de cada vez, sem perder o equilíbrio.",
  ],
  sprawl: [
    "Sprawl sem salto",
    "Agache, apoie as mãos e leve um pé por vez para trás. Volte devagar.",
  ],
  rope: [
    "Corda imaginária",
    "Alterne passos curtos, girando os punhos sem saltar.",
  ],
  climber: [
    "Escalador",
    "Na posição de prancha alta, aproxime um joelho de cada vez do peito.",
  ],
  jack: [
    "Polichinelo sem salto",
    "Abra um pé de cada vez enquanto eleva os braços.",
  ],
};
const template = {
  // [movimento, metas nas três fases, opção de unidade]
  a: [
    ["squat", 15, 12, 10],
    ["split", 8, 10, 10, "perna"],
    ["push", [8, 12], [10, 15], 10],
    ["pike", [6, 10], [8, 12], 10],
    ["wall", 10, 12, 12],
    ["calf", 20, 20, 15],
  ],
  b: [
    ["pull", 12, 12, 10],
    ["bridge", 15, 15, 10],
    ["hinge", 12, 12, 10],
    ["angel", 15, 15, 15],
    ["curl", 12, 12, 10, "braço"],
    ["plank", 30, 45, 60, "s"],
    ["side", 20, 30, 40, "lado"],
  ],
  c: ["squat", "wall", "lunge", "pull", "bridge", "bike"].map((id) =>
    id === "bike" ? [id, 20, 20, 20] : [id, 15, [15, 20], [15, 20]],
  ),
};
// Planos salvos antes desta versão precisam manter a ordem e o tamanho das séries.
export const useTotals = (log) => !log || log.repPlan === 1;
export const phaseGoal = (phase, pace) =>
  pace === "light"
    ? volumes[0]
    : pace === "extra"
      ? volumes[2]
      : volumes[phase];

export function routine(kind, phase, pace = "base", totals = true) {
  return (template[kind] || []).map((row) => {
    const id = row[0],
      [name, hint, motion] = moves[id];
    const goal = row[1 + phase],
      range = Array.isArray(goal);
    const time = ["plank", "side"].includes(id);
    let target = range ? goal[pace === "extra" ? 1 : 0] : goal;
    let unit = row[4] || "rep.",
      note = "";
    if (phase === 1 && kind === "a" && id === "squat")
      note = "Desça em 3 segundos.";
    if (phase === 2) {
      if (kind !== "c" && pace !== "light" && ["bridge", "calf"].includes(id)) {
        unit = "perna";
        note = "Uma perna por vez, apenas se confortável.";
      }
      if (["push", "squat", "pike", "hinge", "curl"].includes(id))
        note = "Desça em 3 segundos.";
      if (id === "angel" || id === "pull")
        note = "Pause 2 segundos na contração.";
    }
    const count = phase === 0 || time ? 3 : 4;
    const light = pace === "light";
    const sets = light && (!totals || time) ? Math.ceil(count / 2) : count;
    if (light) target = Math.max(1, Math.ceil(target * 0.7));
    const item = { id, name, hint, motion, unit, time, sets, target, note };
    if (time || !totals) return item;
    const total = phaseGoal(phase, pace);
    const perSide = unit === "perna" || unit === "braço";
    const targets = splitTotal(perSide ? total / 2 : total, sets);
    return { ...item, total, targets, target: targets[0], perSide };
  });
}
export function prescription(m) {
  if (m.targets) {
    const split = formatSets(m.targets);
    return m.total + " rep. · " + split + (m.perSide ? " por " + m.unit : "");
  }
  const suffix =
    m.unit === "lado"
      ? "s por lado"
      : m.unit === "s"
        ? "s"
        : m.unit === "rep."
          ? "rep."
          : "por " + m.unit;
  return m.sets + " × " + m.target + " " + suffix;
}
export const boxRounds = (phase, pace) =>
  pace === "light" ? 3 : phase === 0 ? 5 : 6;
export const blocks = (phase, pace) => (pace === "light" ? 1 : phase + 2);
export function session(kind, phase, pace = "base", pause = 60, totals = true) {
  const list = [];
  const timer = (type, name, seconds, hint = "", more = {}) =>
    list.push({ type, name, seconds, hint, ...more });
  const rest = (seconds) => timer("rest", "Descanso", seconds);
  if (kind === "walk") {
    timer("walk", titles.walk, pace === "light" ? 600 : 1200, subtitle.walk);
  } else if (kind === "boxing" || kind === "tabata") {
    timer(
      "warm",
      "Aquecimento",
      180,
      "Marche no lugar e mova os ombros devagar.",
    );
    const box = kind === "boxing",
      count = box ? boxRounds(phase, pace) : blocks(phase, pace);
    const on = box ? (phase === 2 && pace !== "light" ? 40 : 30) : 20;
    const sequence = box
      ? ["jab", "hook", "duck", "knees", "sprawl", "rope"]
      : ["squat", "climber", "jack", "sprawl"];
    const reps = box ? 3 : 8;
    for (let r = 0; r < count; r++) {
      for (let j = 0; j < reps; j++) {
        const id = sequence[(r * reps + j) % sequence.length],
          [name, hint] = moves[id];
        const label =
          (box ? "Round " : "Ciclo ") +
          (r + 1) +
          " de " +
          count +
          " · " +
          (j + 1) +
          "/" +
          reps;
        timer("effort", name, on, hint, { label, id });
        timer(
          box ? "easy" : "rest",
          box ? "Passos leves" : "Descanso",
          box ? 60 - on : 10,
          "Respire e reduza o ritmo.",
          { label },
        );
      }
      if (r < count - 1) rest(box ? 60 : 90);
    }
    timer("cool", "Volta à calma", 60, "Caminhe devagar e alongue sem forçar.");
  } else if (template[kind]) {
    timer(
      "warm",
      "Aquecimento",
      300,
      "Marche no lugar. Gire ombros e quadril. Faça agachamentos leves e uma prancha curta.",
    );
    const exercises = routine(kind, phase, pace, totals);
    const tasks = [];
    exercises.forEach((m, i) => {
      for (let j = 1; j <= m.sets; j++) {
        const sides =
          m.unit === "perna" || m.unit === "braço" || m.unit === "lado" ? 2 : 1;
        for (let side = 0; side < sides; side++) {
          tasks.push({
            ...m,
            target: m.targets?.[j - 1] ?? m.target,
            type: "strength",
            i,
            round: j,
            side: sides === 2 ? (side ? "Esquerda" : "Direita") : "",
            label: (kind === "c" ? "Volta " : "Série ") + j + " de " + m.sets,
          });
        }
      }
    });
    if (kind === "c") tasks.sort((a, b) => a.round - b.round);
    tasks.forEach((task, i) => {
      list.push(task);
      const next = tasks[i + 1];
      if (!next) return;
      if (task.side === "Direita") rest(10);
      else if (kind === "c")
        rest(task.round === next.round ? 15 : Math.max(60, pause));
      else rest(Math.max(phase === 0 ? 60 : 45, pause));
    });
  }
  return list;
}
export function summary(q, n) {
  let done = 0,
    optional = 0,
    due = 0,
    seq = 0,
    xp = 0;
  const weeks = Array(12).fill(0);
  for (let i = 0; i < 84 && i <= n; i++) {
    const log = q.logs[i],
      needed = required(kindAt(q, i));
    if (needed && (i < n || log?.done)) due++;
    if (log?.done) {
      if (needed) {
        done++;
        weeks[Math.floor(i / 7)]++;
      } else optional++;
      xp += 120;
    }
    if (log?.done || (!needed && seq > 0)) seq++;
    else if (i < n) seq = 0;
  }
  return { done, optional, due, seq, xp, weeks };
}
