import { Results } from "./Results";
import { Summary } from "./Measures";
import React from "react";
import {formatSets,sumSets} from "./repeticoes.mjs";
import { targetsFor, dia } from "./progressao.mjs";
import { names } from "./ExerciseAnimation";


export function Forecast({ p, estimateOnly = false, openPhotos }) {
  const [week, chooseWeek] = React.useState(8);
  const [rating, rate] = React.useState("Ok");
  const [results, toggle] = React.useState(!estimateOnly && !p.tests[8]);
  const final = !estimateOnly && p.tests[8];
  const adjusted = !final && p.quiz?.adjusted;
  const reference = adjusted || p.tests[0];
  const plan = {
    ...p,
    logs: {},
    tests: { 0: reference },
    rest: p.quiz?.rest || p.rest,
  };
  const days = Array.from({ length: 56 }, (_, j) => j).filter(
    (j) => !plan.rest.includes(dia(plan.start + j)),
  );

  const end = days[week * 5 - 1];
  if (!final) {
    for (const d of days) plan.logs[d] = {rate: p.ids.map(() => rating)};
  }
  return (
    <section className="forecast">
      <div className="resultTabs">
        <button aria-pressed={results} onClick={()=>toggle(true)}>Seu resultado</button>
        <button aria-pressed={!results} onClick={()=>toggle(false)}>{final ? "Teste final" : "Simular treino"}</button>
      </div>
      {results ? <Results p={p} openPhotos={openPhotos} /> : <>
      <h1>{final ? "Reavaliação" : adjusted ? "Estimativa ajustada" : "Simule seu treino"}</h1>
      {!final && <div className="scenario">
        <label>Até a semana
          <select value={week} onChange={e => chooseWeek(+e.target.value)}>
            {Array.from({length:8},(_,i) => <option key={i} value={i+1}>{i+1} de 8</option>)}
          </select>
        </label>
        <label>Dificuldade
          <select value={rating} onChange={e => rate(e.target.value)}>
            {["Muito difícil","Ok","Fácil"].map(x => <option key={x}>{x}</option>)}
          </select>
        </label>
      </div>}
      <p>
        {final
          ? "Teste inicial → teste final"
          : `Total por exercício · treino 1 → treino ${week * 5} de 40`}
      </p>
      {p.ids.map((id, i) => {
        const unit = i === 3 ? "s" : "rep.";
        const total = days.slice(0,final ? 40 : week*5).reduce((sum, d) => sum + sumSets(targetsFor(plan, d, i)), 0);
        const initial = p.quiz?.provided?.[i] === false ? "—" : p.tests[0][i];
        const last = p.quiz?.final?.[i] === false ? "—" : final?.[i];
        return (
          <article key={id}>
            <b>{names[id]}</b>
            <span>
              {final ? initial : sumSets(targetsFor(plan, days[0], i))} →{" "}
              {final
                ? last
                : sumSets(targetsFor(plan, end, i))}{" "}
              {unit}
            </span>
            <div>
              {!final &&
                (adjusted ? "Ajuste" : p.quiz?.provided?.[i] === false
                  ? "Padrão"
                  : p.quiz
                    ? "Quiz"
                    : "Referência")}
              {!final && " · " + reference[i] + " " + unit + " · "}Total previsto · {i === 3 ? Math.floor(total/60)+" min "+total%60+" s" : total.toLocaleString("pt-BR")+" rep."}
              {!final && <div>Treino {week*5} · {formatSets(targetsFor(plan,end,i))} {unit}</div>}
            </div>
          </article>
        );
      })}
      <p>
        {final
          ? "— indica resposta pulada. Compare apenas testes na mesma variação."
          : `Simulação com a mesma dificuldade em todos os treinos. Nas semanas 4 e 8, o plano prioriza a recuperação. O plano não prevê mudanças na aparência.`}
      </p>
      <Summary p={p} />
      <button onClick={openPhotos}>Comparar fotos reais</button>
      </>}
    </section>
  );
}
