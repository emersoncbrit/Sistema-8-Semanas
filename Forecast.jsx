import React from "react";
import { meta, dia } from "./progressao.mjs";
import { names } from "./ExerciseAnimation";

// A projeção inicial permanece fixa para permitir comparação com os registros.
export function Forecast({ p }) {
  const plan = {
    ...p,
    logs: {},
    tests: { 0: p.tests[0] },
    rest: p.quiz?.rest || p.rest,
  };
  const days = Array.from({ length: 56 }, (_, j) => j).filter(
    (j) => !plan.rest.includes(dia(plan.start + j)),
  );
  const final = p.tests[8];
  return (
    <section className="forecast">
      <h1>{final ? "Reavaliação" : "Seu plano de 8 semanas"}</h1>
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
                (p.quiz?.provided?.[i] === false
                  ? "Padrão"
                  : p.quiz
                    ? "Quiz"
                    : "Referência")}
              {!final && " · " + p.tests[0][i] + " " + unit + " · "}Ciclo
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
    </section>
  );
}
