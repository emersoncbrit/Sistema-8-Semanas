import React from "react";

const groups = [
  ["Dados gerais", "Peso atual", "Cintura", "Altura", "Gordura corporal"],
  ["Tronco", "Pescoço", "Ombros", "Tórax", "Abdômen"],
  ["Braços", "Braço direito", "Braço esquerdo", "Antebraço direito", "Antebraço esquerdo"],
  ["Pernas", "Coxa direita", "Coxa esquerda", "Panturrilha direita", "Panturrilha esquerda"],
  ["Quadril", "Quadril"],
];
const unit = i => i === 0 ? "kg" : i === 3 ? "%" : "cm";
const number = value => Number(String(value).replace(",", "."));

export function Measures({p, set, week = 0}) {
  const row = p.measures[week] || [];
  return <details className="bodyData">
    <summary>Medidas atuais (opcional)</summary>
    <p>Semana {week + 1} · Só neste dispositivo. Se não souber algum valor, deixe em branco.</p>
    {groups.map(([group, ...fields], g) => (
      <fieldset key={group}>
        <legend>{group}</legend>
        {fields.map((name, j) => {
          const i = 4*g+j;
          return <label key={name}>{name} ({unit(i)})
            <input inputMode="decimal" value={row[i] ?? ""}
              onChange={e => {
                const value = e.target.value;
                if (!/^(?:\d{1,3}(?:[.,]\d{0,2})?)?$/.test(value) ||
                    (i === 3 && number(value) > 100)) return;
                const next = [...row];
                next[i] = value;
                set({measures: {...p.measures, [week]: next}});
              }} />
          </label>;
        })}
      </fieldset>
    ))}
  </details>;
}

export function Summary({p}) {
  const weeks = Object.keys(p.measures).sort((a,b) => b-a);
  const values = groups.flatMap(group => group.slice(1)).map((name,i) => {
    const week = weeks.find(w => number(p.measures[w]?.[i]) > 0);
    if (week == null) return null;
    const value = number(p.measures[week][i]).toLocaleString("pt-BR");
    return <p key={name}>{name} · {value} {unit(i)} · sem. {+week+1}</p>;
  }).filter(Boolean);
  return values.length ? <details className="bodyData">
    <summary>Últimas medidas ({values.length})</summary>
    <p>Registros pessoais. A estimativa usa apenas os exercícios.</p>
    {values}
  </details> : null;
}
