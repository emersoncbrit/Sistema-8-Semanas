import React from "react";
import { hoje, dia, meta } from "./progressao.mjs";
import { names } from "./ExerciseAnimation";
import { metrics } from "./Measures";

const fmt = v => v.toLocaleString("pt-BR");
const volume = (v,i) => i===3 ? Math.floor(v/60)+" min "+v%60+" s" : fmt(v)+" rep.";

export function Results({p,openPhotos}) {
  const today = hoje()-p.start;
  const days = Array.from({length:56},(_,i)=>i).filter(d=>
    p.logs[d]?.done || !(p.logs[d]?.rest ?? p.rest.includes(dia(p.start+d))));
  const done = days.filter(d=>p.logs[d]?.done);
  const remaining = days.filter(d=>d>=today && !p.logs[d]?.done);
  const end = new Date((p.start+55)*86400000).toLocaleDateString("pt-BR",{timeZone:"UTC"});
  const weeks = Object.keys(p.measures).map(Number).sort((a,b)=>a-b);
  const rows = metrics.map((label,i)=>{
    const readings = weeks.map(w=>({w,v:Number(String(p.measures[w]?.[i]).replace(",","."))})).filter(x=>x.v>0);
    if (!readings.length) return null;
    const first = readings[0], last = readings.at(-1);
    const show = r => fmt(r.v)+" "+label.split("(")[1].slice(0,-1);
    return <div key={label}>
      <b>{label.split(" (")[0]}</b>
      <span>{show(first)}{last!==first && " → "+show(last)}</span>
      <small>Semana {first.w+1}{last===first ? " · Registro único" : " → semana "+(last.w+1)}</small>
    </div>;
  }).filter(Boolean);
  return <>
    <div className="resultInfo">
      <b>{today>=56 ? "Ciclo encerrado" : "Fim do ciclo"} · {end}</b>
      <p>{done.length} {done.length===1?"treino concluído":"treinos concluídos"}{remaining.length>0 && " · "+remaining.length+" disponíveis até o fim"}</p>
    </div>
    <section className="resultRows">
      <h2>Medidas registradas</h2>
      {rows.length ? rows.slice(0,4) : <p>Registre suas medidas em Ajustes → Ajustar quiz.</p>}
      {rows.length>4 && <details><summary>Ver mais {rows.length-4} medidas</summary>{rows.slice(4)}</details>}
      <p>O treino sozinho não permite prever peso, gordura ou medidas finais.</p>
      <button onClick={openPhotos}>Comparar fotos reais</button>
    </section>
    <section className="resultRows">
      <h2>{remaining.length ? "Acumulado → fim do ciclo" : "Total registrado"}</h2>
      {p.ids.map((id,i)=>{
        const sets = d => p.logs[d]?.sets?.[i] || [];
        const sum = d => sets(d).reduce((a,b)=>a+Number(b),0);
        const actual = days.reduce((a,d)=>a+sum(d),0);
        const recent = done.slice(-5);
        const pace = recent.reduce((a,d)=>a+sum(d),0)/Math.max(1,recent.length*3);
        const planned = remaining.reduce((a,d)=>a+(3-sets(d).length)*meta(p,d,i),0);
        const extra = remaining.reduce((a,d)=>a+(3-sets(d).length)*(pace || meta(p,d,i)),0);
        return <div key={id}><b>{names[id]}</b><span>{volume(actual,i)}{remaining.length>0 && " → "+volume(Math.round(actual+extra),i)}</span>{remaining.some(d=>p.levels?.[d]?.level) && <small>Seguindo as metas · {volume(actual+planned,i)}</small>}</div>;
      })}
      {remaining.length>0 && <p>Se completar as séries restantes {done.length===1 ? "no ritmo do primeiro treino." : done.length ? "no ritmo dos últimos "+Math.min(5,done.length)+" treinos." : "seguindo as metas do plano."}</p>}
    </section>
  </>;
}
