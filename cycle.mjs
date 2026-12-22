import {sumSets} from "./repeticoes.mjs";
import {dia,targetsFor} from "./progressao.mjs";

export function cycle(p,today) {
  const days = Array.from({length:56},(_,d)=>d).filter(d=>
    p.logs[d]?.done || p.logs[d]?.sets?.some(a=>a.length) || !(p.logs[d]?.rest ?? p.rest.includes(dia(p.start+d))));
  const done=days.filter(d=>p.logs[d]?.done);
  const remaining=days.filter(d=>d>=today && !p.logs[d]?.done);
  const due=days.filter(d=>d<today || p.logs[d]?.done);
  const totals=p.ids.map((_,i)=>{
    const sets=d=>p.logs[d]?.sets?.[i] || [];
    const sum=d=>sets(d).reduce((a,b)=>a+Number(b),0);
    const actual=days.reduce((a,d)=>a+sum(d),0);
    const pending=d=>sumSets(targetsFor(p,d,i).slice(sets(d).length));
    const projected=actual+remaining.reduce((a,d)=>a+pending(d),0);
    const last=remaining.at(-1);
    return {actual,projected,first:done.length ? sum(done[0]):null,
      current:done.length>1 ? sum(done.at(-1)):null,
      final:last==null ? null : sum(last)+pending(last)};
  });
  return {done,remaining,due,totals};
}
