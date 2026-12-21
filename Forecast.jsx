import { Summary } from "./Measures";
import React from "react";
import { meta, dia } from "./progressao.mjs";
import { names } from "./ExerciseAnimation";

// A projeção inicial permanece fixa para permitir comparação com os registros.
export function Forecast({ p, estimateOnly = false }) {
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

  return (
    <section className="forecast">
      <h1>{final ? "Reavaliação" : adjusted ? "Estimativa ajustada" : "Seu plano de 8 semanas"}</h1>
      <p>
        {final
          ? "Teste inicial → teste final"
          : "Meta por série no primeiro treino das semanas 1 e 8"}
      </p>
      {p.ids.map((id, i) => {
        const unit = i === 3 ? "s" : "rep.";
        const total = days.reduce((sum, d) => sum + 3 * meta(plan, d, i), 0);
        const initial = p.quiz?.provided?.[i] === false ? "—" : p.tests[0][i];
        const last = p.quiz?.final?.[i] === false ? "—" : final?.[i];
        return (
          <article key={id}>
            <b>{names[id]}</b>
            <span>
              {final ? initial : meta(plan, days[0], i)} →{" "}
              {final
                ? last
                : meta(
                    plan,
                    days.find((d) => d >= 49),
                    i,
                  )}{" "}
              {unit}
            </span>
            <div>
              {!final &&
                (adjusted ? "Ajuste" : p.quiz?.provided?.[i] === false
                  ? "Padrão"
                  : p.quiz
                    ? "Quiz"
                    : "Referência")}
              {!final && " · " + reference[i] + " " + unit + " · "}Ciclo
              previsto · {total.toLocaleString("pt-BR")} {unit}
            </div>
          </article>
        );
      })}
      <p>
        {final
          ? "— indica resposta pulada. Compare apenas testes na mesma variação."
          : "Estimativa para 40 treinos sem reajustes. A semana 8 é de recuperação. Seu desempenho pode variar."}
      </p>
      <Summary p={p} />
    </section>
  );
}
