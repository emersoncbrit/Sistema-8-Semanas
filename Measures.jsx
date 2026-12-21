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

export function Measures({p, set, week = 0, label}) {
  const row = p.measures[week] || [];
  return <details className="bodyData">
    <summary>Medidas atuais (opcional)</summary>
    <p>{label || "Semana " + (week+1)} · Sincronização opcional em Ajustes. Se não souber algum valor, deixe em branco.</p>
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
                set({measures: {...p.measures, [week]: next}}, i);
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

export const metrics = groups.flatMap(g => g.slice(1)).map((name,i) =>
  (i ? name : "Peso") + " (" + unit(i) + ")");

export function History({p, set, index, week, day}) {
  const rows = Array.from({length:8}, (_,k) => number(p.measures[k]?.[index]));
  const data = rows.filter(v => v > 0);
  const display = v => v > 0 ? v.toLocaleString("pt-BR")+" "+unit(index) : "—";
  const max = Math.max(1,...data);
  const milestone = d => {
    const value = number(p.checkpoints?.[d]?.[index]);
    return day < d ? "Pendente" : value > 0 ? display(value) : "Sem registro";
  };
  return <section className="history">
    <div className="compare">
      <span>Primeiro<b>{display(data[0])}</b></span>
      <span>Atual<b>{display(data.at(-1))}</b></span>
    </div>
    {data.length ? <div aria-label="Histórico semanal" className="weeks">
      {rows.map((v,k) => <div key={k}>
        Semana {k+1}<b>{display(v)}</b>
        <div><div style={{width: (v > 0 ? v/max*100 : 0)+"%"}} /></div>
      </div>)}
    </div> : <p>Registre a primeira medida abaixo.</p>}
    <div className="compare">
      <span>Dia 30<b>{milestone(30)}</b></span>
      <span>Dia 56<b>{milestone(56)}</b></span>
    </div>
    <label>Semana {week+1} · {metrics[index]}
      <input inputMode="decimal" placeholder="Registrar medida" value={p.measures[week]?.[index] ?? ""}
        onChange={e => {
          const value = e.target.value;
          if (!/^(?:\d{1,3}(?:[.,]\d{0,2})?)?$/.test(value) || (index === 3 && number(value)>100)) return;
          const row = [...(p.measures[week] || [])];
          row[index] = value;
          set({measures:{...p.measures,[week]:row}}, index);
        }}/>
    </label>
  </section>;
}
