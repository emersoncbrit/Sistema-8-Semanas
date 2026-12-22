import React, {useState} from "react";
import {sumSets} from "./repeticoes.mjs";
import {dia, targetsFor} from "./progressao.mjs";
import {names} from "./ExerciseAnimation";

const focus = ["Peito, ombros e tríceps", "Costas", "Pernas e glúteos", "Abdômen"];
const benefits = ["empurrar o corpo na flexão", "controlar os ombros e as costas", "levantar do agachamento", "estabilizar o tronco"];
export default function Level({p,n,set,close}) {
  const days = Array.from({length:56},(_,d)=>d).filter(d=>{
    const log=p.logs[d];
    return d>=n && !log?.done && !log?.started && !log?.sets?.flat().length &&
      !(log?.rest ?? p.rest.includes(dia(p.start+d)));
  });
  const start=days[0];
  const [level,L]=useState(p.levels?.[start]?.level ?? 0);
  const [target,T]=useState(p.levels?.[start]?.target ?? -1);
  if (!days.length) return <><h1>Mudar nível do treino</h1><p>Não há treinos novos neste ciclo.</p><button onClick={close}>Voltar</button></>;
  const levels={...p.levels};
  for(let d=start;d<56;d++) levels[d]={level,target};
  const next={...p,levels};
  return <>
    <h1>Mudar nível do treino</h1>
    <section className="forecast">
      <label>Intensidade
        <select value={level} onChange={e=>L(+e.target.value)}>
          <option value="-1">Mais leve · 50 rep.</option>
          <option value="0">Por fase · 50, 80 e 100</option>
          <option value="1">Mais repetições · 100</option>
        </select>
      </label>
      {level!==0 && <label>Aplicar a
        <select value={target} onChange={e=>T(+e.target.value)}>
          <option value="-1">Corpo inteiro</option>
          {focus.map((f,i)=><option key={f} value={i}>{f}</option>)}
        </select>
      </label>}
      <p>Próximo treino · antes → depois por exercício</p>
      {p.ids.map((id,i)=>{
        const unit=i===3?"s":"rep.";
        const total=plan=>days.reduce((a,d)=>a+sumSets(targetsFor(plan,d,i)),0);
        const change=total(next)-total(p);
        return <article key={id}>
          <b>{names[id]}</b>
          <span>{sumSets(targetsFor(p,start,i))} → {sumSets(targetsFor(next,start,i))} {unit}</span>
          <div>Até o fim · {total(next)} {unit} ({change>0?"+":""}{change})</div>
        </article>;
      })}
      <p>{level===1 ? (target<0?"Pode melhorar a resistência muscular geral.":"Pode melhorar a resistência ao "+benefits[target]+".") :
        level<0?"Menos volume para praticar com controle.":"Retoma as metas automáticas do plano."}</p>
      <p>{days.length} treinos restantes, sem novos reajustes. Sem aumento nas semanas de recuperação ou após “Muito difícil”. Reduza se perder a técnica.</p>
    </section>
    <button onClick={close}>Cancelar</button>
    <button className="primary" onClick={()=>{set({levels});close()}}>Aplicar aos treinos restantes</button>
  </>;
}
