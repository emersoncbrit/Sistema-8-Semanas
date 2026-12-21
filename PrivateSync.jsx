import React, { useEffect, useRef, useState } from "react";

const part = ({start,photos,measures,checkpoints}) =>
  ({start,photos,measures,checkpoints:checkpoints || {}});
const filled = v => v != null && v !== "";
function combine(local, cloud) {
  const merged = structuredClone(cloud);
  let conflict = local.start !== cloud.start;
  for (const group of ["photos","measures","checkpoints"]) {
    for (const [key, value] of Object.entries(local[group])) {
      const old = merged[group][key];
      if (group === "photos") {
        if (!value) continue;
        if (old && old !== value) conflict = true;
        merged[group][key] = value;
      } else {
        const row = [...(old || [])];
        value.forEach((v,i) => {
          if (!filled(v)) return;
          if (filled(row[i]) && row[i] !== v) conflict = true;
          row[i] = v;
        });
        merged[group][key] = row;
      }
    }
  }
  return conflict ? null : merged;
}

export function usePrivateSync(db, account, p, set) {
  const key = account.key + ":private";
  const state = useRef(null);
  if (!state.current) {
    let meta = {};
    try { if (account.id) meta = JSON.parse(localStorage.getItem(key) || "{}"); } catch {}
    state.current = {meta, current:p, live:true};
  }
  const s = state.current;
  const [status, report] = useState(s.meta.on ? "Sincronizando…" : "");
  const save = meta => {
    s.meta = meta;
    try { localStorage.setItem(key,JSON.stringify(meta)); } catch { report("Sem espaço local"); }
  };
  const table = () => db.from("private_progress");
  const owned = q => q.eq("owner",account.id);
  async function sync() {
    if (!account.id || !s.meta.on || s.busy || !s.live) return;
    clearTimeout(s.timer);
    s.busy = true;
    report("Sincronizando…");
    try {
      const {data,error} = await owned(table().select("revision,payload")).maybeSingle();
      if (error) throw error;
      if (!s.live) return;
      const local = part(s.current);
      let next = local;
      if (data && data.revision !== s.meta.rev) {
        if (data.payload.start !== local.start) throw Error("cycle");
        next = s.meta.rev ? (s.meta.dirty ? null : data.payload) : combine(local,data.payload);
        if (!next) {
          if (confirm("Há registros diferentes. Usar as fotos e medidas da nuvem e substituir as locais? Cancele para manter ambas separadas.")) next = data.payload;
          else if (confirm("Substituir todas as fotos e medidas na nuvem pelas deste dispositivo?")) next = local;
          else throw Error("conflict");
        }
      }
      if (next !== local) {
        const {photos,measures,checkpoints} = next;
        s.applied = photos;
        s.apply({photos,measures,checkpoints});
      }
      if (data && (next === data.payload || (!s.meta.dirty && s.meta.rev === data.revision))) {
        save({on:true,rev:data.revision});
      } else {
        const revision = crypto.randomUUID();
        const row = {owner:account.id,revision,payload:next};
        const write = data
          ? owned(table().update(row)).eq("revision",data.revision)
          : table().insert(row);
        const result = await write.select("revision").single();
        if (result.error || !result.data) throw Error("write");
        save({on:true,rev:revision,dirty:!!s.again});
      }
      report("Fotos e medidas sincronizadas");
    } catch (e) {
      report(e.message === "cycle" ? "Ciclos diferentes. Cópias preservadas." : "Sincronização pendente");
    } finally {
      s.busy = false;
      if (s.again) { s.again = false; sync(); }
    }
  }
  s.apply = set;
  useEffect(() => {
    s.live = true;
    if (s.meta.on && (p.start != null || s.meta.dirty)) sync();
    window.addEventListener("online",sync);
    return () => { s.live = false; window.removeEventListener("online",sync); };
  },[]);
  useEffect(() => {
    const prev = s.current;
    s.current = p;
    if (!account.id || !s.meta.on || prev === p) return;
    if (s.applied && s.applied === p.photos) { s.applied = null; return; }
    if (prev.photos === p.photos && prev.measures === p.measures && prev.checkpoints === p.checkpoints && prev.start === p.start) return;
    save({...s.meta,dirty:true});
    if (s.busy) s.again = true;
    else if ((prev.measures !== p.measures || prev.checkpoints !== p.checkpoints) && p.start != null) {
      clearTimeout(s.timer);
      report("Salvando medidas…");
      s.timer = setTimeout(sync,600);
    } else sync();
  },[p]);
  const flush = async () => {
    if (s.meta.on && s.meta.dirty && !s.busy) await sync();
    return !s.busy && !s.meta.dirty;
  };
  if (!account.id) return [null, flush];
  return [<div key="private" className="privateSync">
    {status && <p aria-live="polite">{status}</p>}
    <button disabled={status==="Sincronizando…"} onClick={()=>{
      if (!s.meta.on) {
        if (!confirm("Enviar fotos e medidas existentes e futuras ao Supabase e baixar os registros da sua conta neste dispositivo?")) return;
        save({on:true,dirty:true});
      }
      sync();
    }}>{s.meta.on ? "Sincronizar agora" : "Sincronizar fotos e medidas"}</button>
    {s.meta.on && <button disabled={status==="Sincronizando…"} onClick={()=>{
      clearTimeout(s.timer);
      save({});
      report("Pausada. Cópia na nuvem mantida.");
    }}>Pausar neste dispositivo</button>}
  </div>, flush];
}
