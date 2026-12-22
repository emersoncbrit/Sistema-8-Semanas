// Lê uma exportação local do app. Não envia dados ao servidor.
import fs from "node:fs";
import { createRequire } from "node:module";
import { transformSync } from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { dia, targetsFor, pausa } from "../../progressao.mjs";

import { twelveCalendar } from "./doze.mjs";
const blank=process.argv[2]==="--modelo-12";
const p=blank ? {} : JSON.parse(fs.readFileSync(0, "utf8"));
if (blank || p.active12) {
 fs.writeFileSync(1,JSON.stringify(twelveCalendar(p.twelve,blank)));
 process.exit(0);
}
if (
  !Number.isInteger(p.start) ||
  !p.tests?.[0] ||
  p.ids?.length !== 4 ||
  !p.rest ||
  !p.logs
)
  throw Error("Use o JSON de um ciclo iniciado em Ajustes → Exportar dados.");

// Usa os nomes e os desenhos do próprio componente, com um quadro fixo de cada exercício.
const src = fs.readFileSync(
  new URL("../../ExerciseAnimation.jsx", import.meta.url),
  "utf8",
);
const library = {};
const { code } = transformSync(
  src.replace(
    "[t, T] = useState(0)",
    "[t, T] = useState(id === 0 ? 1.4 : Math.PI)",
  ),
  { loader: "jsx", format: "cjs", define: { __EXERCISES__: "[]" } },
);
const module = { exports: library };
new Function("module", "exports", "require", code)(
  module,
  library,
  createRequire(import.meta.url),
);
const { names, tips, default: Motion } = module.exports;
const moves = p.ids.map((id) => {
  const html = renderToStaticMarkup(React.createElement(Motion, { id }));
  const svg = html
    .match(/<svg[\s\S]*?<\/svg>/)[0]
    .replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
  return { id, name: names[id], tips: tips[id].split("|"), svg };
});
const plus = (a, b) => a + b;
const sum = (days) =>
  moves.map((_, i) => days.reduce((a, d) => a + d.total[i], 0));
let serial = 0;
const weeks = Array.from({ length: 8 }, (_, w) => {
  const days = Array.from({ length: 7 }, (_, j) => {
    const n = w * 7 + j,
      log = p.logs[n],
      sets = log?.sets ?? [[], [], [], []];
    const saved = sets.some((s) => s.length);
    const rest = !saved && (log?.rest ?? p.rest.includes(dia(p.start + n)));
    const goal = moves.map((_, i) => (rest ? [] : targetsFor(p, n, i)));
    const total = goal.map(
      (g, i) =>
        sets[i].reduce(plus, 0) + (log?.done ? 0 : g.slice(sets[i].length).reduce(plus,0)),
    );
    return {
      day: n + 1,
      date: new Date((p.start + n) * 86400000).toISOString().slice(0, 10),
      number: rest ? null : ++serial,
      rest,
      done: !!log?.done,
      sets,
      goal,
      total,
    };
  });
  return { days, light: pausa(w), total: sum(days) };
});
const all = weeks.flatMap((w) => w.days);
console.log(
  JSON.stringify({
    seconds: p.seconds,
    moves,
    weeks,
    refs: p.tests[0],
    count: serial,
    done: all.filter((d) => d.done).length,
    total: sum(all),
  }),
);
