import React from "react";
import { cycle } from "./cycle.mjs";
import { Indicators } from "./Indicators";
import { hoje } from "./progressao.mjs";
import { names } from "./ExerciseAnimation";
import { metrics } from "./Measures";

const fmt = v => v.toLocaleString("pt-BR");
const volume = (v,i) => i===3 ? Math.floor(v/60)+" min "+v%60+" s" : fmt(v)+" rep.";

export function Results({p,openPhotos}) {
  const today = hoje()-p.start;
  const {done,remaining,due,totals}=cycle(p,today);
  const end = new Date((p.start+55)*86400000).toLocaleDateString("pt-BR",{timeZone:"UTC"});
  const weeks = Object.keys(p.measures).map(Number).sort((a,b)=>a-b);
  const rows = metrics.map((label,i)=>{
    const readings = weeks.map(w=>({w,v:Number(String(p.measures[w]?.[i]).replace(",","."))})).filter(x=>x.v>0);
    if (!readings.length) return null;
    const first = readings[0], last = readings.at(-1);
    const show = r => fmt(r.v)+" "+label.split("(")[1].slice(0,-1);
    const delta=Number((last.v-first.v).toFixed(2));
    const unit=i===3?"p.p.":label.split("(")[1].slice(0,-1);
    return <div key={label}>
      <b>{label.split(" (")[0]}</b>
      <span>{show(first)}{last!==first && " → "+show(last)}</span>
      <small>Semana {first.w+1}{last===first ? " · Registro único" : " → semana "+(last.w+1)+" · Diferença "+(delta>0?"+":"")+fmt(delta)+" "+unit}</small>
      {today>=55 && last.w!==7 && <small>Sem registro na semana 8</small>}
    </div>;
  }).filter(Boolean);
  return <>
    <div className="resultInfo">
      <b>{today>=56 ? "Ciclo encerrado" : "Fim do ciclo"} · {end}</b>
      <p>{done.length} {done.length===1?"treino concluído":"treinos concluídos"}{remaining.length>0 && " · "+remaining.length+" disponíveis até o fim"}</p>
    </div>
    <section className="resultRows">
      <h2>{today>=55?"Comparação de 8 semanas":"Medidas registradas"}</h2>
      <p>Primeiro registro → mais recente</p>
      {rows.length ? rows.slice(0,4) : <p>Registre suas medidas em Ajustes → Ajustar quiz.</p>}
      {rows.length>4 && <details><summary>Ver mais {rows.length-4} medidas</summary>{rows.slice(4)}</details>}

      <button onClick={openPhotos}>Comparar fotos reais</button>
    </section>
    <Indicators {...{p,done,due,totals}} />
    <section className="resultRows">
      <h2>{remaining.length ? "Acumulado → fim do ciclo" : "Total registrado"}</h2>
      {p.ids.map((id,i)=>{
        const {actual,projected}=totals[i];
        return <div key={id}><b>{names[id]}</b><span>{volume(actual,i)}{remaining.length>0 && " → "+volume(projected,i)}</span></div>;
      })}
      {remaining.length>0 && <p>Total registrado mais as metas das séries restantes, incluindo ajustes e semanas de recuperação.</p>}
    </section>
  </>;
}
