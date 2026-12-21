import React from "react";
import {names} from "./ExerciseAnimation";
import {metrics} from "./Measures";

export function Feedback({log,update}) {
  return <section className="feedback">
    <label>Técnica nas 12 séries
      <select value={log.technique || ""} onChange={e=>update({technique:e.target.value})}>
        <option value="">Sem avaliação</option>
        <option value="all">Mantive em todas</option>
        <option value="some">Perdi em algumas</option>
      </select>
    </label>
    <label>Esforço e recuperação
      <select value={log.effort || ""} onChange={e=>update({effort:e.target.value})}>
        <option value="">Sem avaliação</option>
        <option>Leve</option><option>Moderado</option><option>Muito difícil</option>
        <option>Preciso de mais descanso</option>
      </select>
    </label>
  </section>;
}

export function Indicators({p,done,due,totals}) {
  const [metric,choose]=React.useState(0);
  const i=metric<4?metric:0;
  const technique=done.filter(d=>p.logs[d].technique);
  const reports=done.filter(d=>p.logs[d].effort);
  const recent=done.at(-1);
  const effort=p.logs[recent]?.effort;
  const tests=Object.keys(p.tests).map(Number).filter(k=>!p.quiz?.variants?.[k] || p.quiz.variants[k][i]===p.ids[i]).filter(k=> k===0 ?
    p.quiz?.provided?.[i] : p.quiz?.tested?.[k]?.[i] || (k===8 && p.quiz?.final?.[i]));
  const t=totals[i];
  const weekly=metric>=4;
  const values=weekly ? Array.from({length:8},(_,w)=>Number(String(p.measures[w]?.[metric-4]).replace(",","."))||null)
    : [t.first,t.current,t.final];
  const max=Math.max(1,...values);
  const unit=i===3?"s":"rep.";
  return <>
    <section className="trend">
      <label>Gráfico de evolução
        <select value={metric} onChange={e=>choose(+e.target.value)}>
          <optgroup label="Por treino">{p.ids.map((id,j)=><option key={id} value={j}>{names[id]}</option>)}</optgroup>
          <optgroup label="Medidas por semana">{metrics.map((name,j)=><option key={name} value={4+j}>{name}</option>)}</optgroup>
        </select>
      </label>
      {values.map((v,j)=><div key={j} className="plotRow">
        <span>{weekly?"Sem. "+(j+1):["Inicial","Atual","Projeção"][j]}</span>
        <div><i style={{width:(100*v/max)+"%"}} /></div>
        <b>{v==null?"—":v.toLocaleString("pt-BR")+(weekly?"":" "+unit)}</b>
      </div>)}
      <p>{weekly?"— indica semana sem registro.":"Primeiro e último treinos concluídos e meta do último treino previsto. — indica dado indisponível."}</p>
    </section>
    <section className="resultRows">
      <h2>Indicadores do ciclo</h2>
      <p>Condicionamento · esforço percebido no primeiro e último treinos avaliados</p>
      <p>{reports.length>1 ? p.logs[reports[0]].effort+" → "+p.logs[reports.at(-1)].effort : "Aguardando duas avaliações."} Compare treinos de carga semelhante.</p>
      <div><b>Força · teste de {names[p.ids[i]].toLowerCase()}</b>
        <span>{tests.length>1 ? p.tests[tests[0]][i]+" → "+p.tests[tests.at(-1)][i]+" "+unit : (tests.length?"Aguardando novo teste":"Sem testes informados")}</span>
        <small>Indicador indireto. Compare a mesma variação.</small></div>
      <div><b>Resistência</b><span>{technique.length ? technique.filter(d=>p.logs[d].technique==="all").length+" de "+technique.length+" treinos avaliados com boa técnica nas 12 séries":"Sem avaliação de técnica"}</span></div>
      <div><b>Constância</b><span>{due.length?Math.round(100*done.length/due.length)+"% · "+done.length+" de "+due.length+" sessões":"Sem sessões vencidas"}</span></div>
      <div><b>Recuperação</b><span>{effort||"Último treino sem avaliação"}</span>
        {["Muito difícil","Preciso de mais descanso"].includes(effort)&&<small>Descanse até se recuperar. Reduza a intensidade se necessário.</small>}</div>
    </section>
  </>;
}
