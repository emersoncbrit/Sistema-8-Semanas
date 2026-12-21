import "./style.css";
import Quarter, { ChoosePlan } from "./Quarter";
import {startPlan} from "./trimestre.mjs";
import { Feedback } from "./Indicators";
import Level from "./Level";
import { usePrivateSync } from "./PrivateSync";
import { Measures, History, metrics } from "./Measures";
import { Forecast } from "./Forecast";
import { Sound, cue } from "./Sound";
import React, { useState as use, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  CalendarDays,
  House,
  ChartNoAxesColumn,
  Camera,
  Settings,
  Play,
  Check,
  ArrowRight,
  ArrowLeft,
  Timer,
  Flame,
  Pencil,
  ShieldCheck,
  CheckCircle2,
  Download,
  Plus,
} from "lucide-react";
import { Lens, Enemy, Quest, MedalShelf } from "./Arena";
import Motion, { names, tips } from "./ExerciseAnimation";
import { stats } from "./xp.mjs";
import { hoje, dia, meta, pausa } from "./progressao.mjs";
import Pwa from "./Pwa";
import Account, { db, upload } from "./Account";
const days = [
    "Domingo",
    "Segunda",
    "Terça",
    "Quarta",
    "Quinta",
    "Sexta",
    "Sábado",
  ],
  tabs = ["Hoje", "Progresso", "Fotos", "Ajustes"],
  range = (n) => Array.from({ length: n }, (_, i) => i),
  defaults = [6, 8, 10, 15],
  fresh = () => ({
    step: 0,
    rest: [3, 0],
    seconds: 75,
    ids: [0, 1, 2, 3],
    logs: {},
    measures: {},
    levels: {},
    checkpoints: {},
    photos: {},
    tests: {},
    answers: [],
  });
function load(key) {
  try {
    const stored = JSON.parse(localStorage.getItem(key));
    return stored?.retest
      ? { ...stored, retest: false, step: null }
      : stored || fresh();
  } catch {
    return fresh();
  }
}
function Action({ children, onClick, disabled }) {
  return (
    <button className="primary" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}
function Days({ p, set }) {
  return (
    <div className="pair">
      {p.rest.map((v, i) => (
        <select
          key={i}
          aria-label={"Descanso " + (i + 1)}
          value={v}
          onChange={(e) =>
            set({ rest: p.rest.map((a, j) => (i === j ? +e.target.value : a)) })
          }
        >
          {days.map((d, k) => (
            <option key={k} disabled={p.rest[1 - i] === k} value={k}>
              {d}
            </option>
          ))}
        </select>
      ))}
    </div>
  );
}
function EditQuiz({ p, set, show, week }) {
  const [values, change] = use(() => (p.quiz?.adjusted || p.tests[0]).map(String));
  return <>
    <section className="forecast quizEdit">
      <h1>Ajustar quiz</h1>
      <p>Os valores atualizam só a estimativa. Seu treino e seus testes ficam iguais.</p>
      {p.ids.map((id, i) => (
        <label key={id}>
          {names[id]} ({i === 3 ? "s" : "rep."})
          <input inputMode="numeric" value={values[i]} onChange={e => {
            const value = e.target.value;
            if (!/^([1-9]\d{0,2})?$/.test(value)) return;
            const next = values.map((v,j) => j === i ? value : v);
            change(next);
            if (next.every(Boolean)) set({ quiz: { ...p.quiz, adjusted: next.map(Number) } });
          }} />
        </label>
      ))}
      <Measures p={p} set={set} week={week} />
      {!values.every(Boolean) && <p>Preencha os quatro campos com valores de 1 a 999.</p>}
    </section>
    <Action disabled={!values.every(Boolean)} onClick={() => show("estimate")}>Ver estimativa</Action>
  </>;
}
function Setup({ p, set, notify, show }) {
  let step = p.step,
    j = step - 1,
    id = p.ids[j],
    answers = p.answers || [],
    options = [[0], [1, 4], [2, 5], [3, 6]][j];
  function finish(a) {
    const provided = defaults.map((_, i) => +a[i] > 0);

    if (p.retest) {
      if (
        a.some(
          (x, i) => +x > Math.max(...Object.values(p.tests).map((t) => t[i])),
        )
      )
        notify("NOVO RECORDE!");
      let week = Math.min(8, Math.floor((hoje() - p.start) / 7) + 1);
      set({
        step: null,
        retest: false,
        tests: provided.some(Boolean)
          ? {
              ...p.tests,
              [week]: defaults.map(
                (v, i) => +a[i] || Object.values(p.tests).at(-1)[i],
              ),
            }
          : p.tests,
        quiz: provided.some(Boolean) ? {
          ...p.quiz,
          variants: {...p.quiz?.variants,[week]:p.ids},
          tested: {...p.quiz?.tested, [week]:provided.map((v,i)=>v || !!p.quiz?.tested?.[week]?.[i])},
          ...(week===8 ? {final:provided.map((v,i)=>v || !!p.quiz?.final?.[i])} : {}),
        } : p.quiz,
        answers: [],
      });
      if (week === 8 && provided.some(Boolean)) show(true);
      return;
    }
    set({
      step: null,
      start: hoje(),
      quiz: { provided, rest: p.rest, variants: {0:p.ids} },
      tests: { 0: defaults.map((v, i) => +a[i] || v) },
      answers: [],
    });
    if (provided.some(Boolean) || p.measures[0]?.some(Boolean)) show(true);
  }
  function next(skip) {
    let a = [...answers];
    if (skip) a[j] = "";
    if (step === 4) finish(a);
    else set({ step: step + 1, answers: a });
  }
  return (
    <>
      <header>
        {step > 0 && (
          <button
            aria-label="Voltar"
            onClick={() =>
              set(p.retest ? { retest: false, step: null } : { step: step - 1 })
            }
          >
            <ArrowLeft />
          </button>
        )}
        <progress max="5" value={step + 1} />
        {step + 1} de 5
      </header>
      {!step ? (
        <>
          <div className="welcome">
            <CalendarDays size={44} />
            <small>SISTEMA / 8 SEMANAS</small>
            <h1>Quais são seus dois dias de descanso?</h1>
            <p>Responda a quatro perguntas para estimar seu treino.</p>
          </div>
          <Days {...{ p, set }} />
          <Measures p={p} set={set} />
        </>
      ) : (
        <>
          <div>
            <small>
              {p.retest ? "REAVALIAÇÃO" : "QUIZ INICIAL"} · {step} / 4
            </small>
            {p.retest || options.length === 1 ? (
              <h1>{names[id]}</h1>
            ) : (
              <select
                aria-label="Escolher variação"
                value={id}
                onChange={(e) => {
                  let a = [...answers];
                  a[j] = "";
                  set({
                    answers: a,
                    ids: p.ids.map((x, i) => (i === j ? +e.target.value : x)),
                  });
                }}
              >
                {options.map((x) => (
                  <option key={x} value={x}>
                    {names[x]}
                  </option>
                ))}
              </select>
            )}
          </div>
          <Motion key={id} id={id} />
          <label>
            {j === 3
              ? "Quantos segundos você mantém com boa técnica?"
              : "Quantas repetições confortáveis você faz?"}
            <input
              inputMode="numeric"
              placeholder={p.retest ? "Opcional" : "Padrão · " + defaults[j]}
              value={answers[j] || ""}
              onChange={(e) => {
                let a = [...answers];
                if (!/^([1-9]\d{0,2})?$/.test(e.target.value)) return;
                a[j] = e.target.value;
                set({ answers: a });
              }}
            />
          </label>
        </>
      )}
      <footer>
        <button onClick={() => (step ? next(true) : finish([]))}>
          {p.retest
            ? "Pular (manter referência)"
            : step
              ? "Pular (usar valor padrão)"
              : "Pular testes e usar padrões"}
        </button>
        <Action onClick={() => next(false)}>
          {step === 4
            ? p.retest
              ? "Concluir teste"
              : "Ver estimativa"
            : "Próximo"}{" "}
          <ArrowRight />
        </Action>
      </footer>
    </>
  );
}
function Progress({ p, s, w, set, go }) {
  let [metric, M] = use("Atributos"),
    items = [
      "Atributos",
      ...p.ids.map((i) => names[i]),

      "Treinos por semana",
      "Quiz e estimativa",
      ...metrics,
    ],
    idx = items.indexOf(metric) - 1;
  let values = range(8).map((k) =>
    idx === 4
      ? range(7).filter((j) => p.logs[7 * k + j]?.done).length
      : idx >= 5
        ? 0
        : range(7).reduce(
            (x, d) =>
              x +
              (p.logs[k * 7 + d]?.sets[idx]?.reduce((a, b) => a + b, 0) || 0),
            0,
          ),
  );
  let axes = [
    s.total[0] / 300,
    s.total[1] / 300,
    s.total[3] / 1800,
    s.xp / 4800,
    s.best / 56,
    s.total[2] / 300,
  ];
  let points = (f) =>
    axes
      .map((a, i) =>
        [
          180 + Math.sin(i * (Math.PI / 3)) * f(a),
          121 - Math.cos(i * (Math.PI / 3)) * f(a),
        ].join(","),
      )
      .join(" ");
  let awards = [
    "Primeira Missão",
    "7 Dias Seguidos",
    "Semana Perfeita",
    "Novo Máximo",
  ].filter(
    (_, i) =>
      [
        s.xp,
        s.best >= 7,
        s.perfect,
        Object.values(p.tests).some((a) => a.some((x, k) => x > p.tests[0][k])),
      ][i],
  );
  return (
    <>
      <header>
        <h1>Progresso</h1>
        <b className="rank">
          NV {s.level} · Rank {s.rank}
        </b>
      </header>
      <select
        aria-label="Gráfico"
        value={metric}
        onChange={(e) => M(e.target.value)}
      >
        {items.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      {idx >= 6 ? (
        <History p={p} set={set} index={idx-6} week={w} day={hoje()-p.start+1} />
      ) : idx === 5 ? (
        <Forecast p={p} openPhotos={() => go(3)} />
      ) : idx < 0 ? (
        <svg
          aria-label="Radar de atributos"
          role="img"
          className="chart"
          viewBox="0 0 360 245"
        >
          {[25, 50, 75].map((r) => (
            <polygon
              key={r}
              points={points(() => r)}
              stroke="currentColor"
              opacity=".35"
              fill="none"
            />
          ))}
          <polygon
            points={points((a) => 75 * Math.min(a, 1))}
            stroke="var(--blue)"
            fill="var(--blue)"
            fillOpacity=".25"
          />
          {[
            "Força",
            "Costas",
            "Core",
            "Resistência",
            "Constância",
            "Pernas",
          ].map((x, i) => (
            <text
              key={x}
              x={[180, 300, 297, 180, 58, 58][i]}
              y={[30, 86, 167, 224, 167, 86][i]}
              fill="currentColor"
              textAnchor="middle"
            >
              {x}
            </text>
          ))}
        </svg>
      ) : values.some(Boolean) ? (
        <div className="bars">
          {values.map((v, i) => (
            <div key={i} className={i === w ? "current" : ""}>
              {v || (i <= w ? "0" : "–")}
              <i
                style={{
                  height:
                    2 + (110 * v) / Math.max(idx === 4 ? 5 : 1, ...values),
                }}
              />
              S{i + 1}
            </div>
          ))}
        </div>
      ) : (
        <p>Seu primeiro registro aparecerá aqui.</p>
      )}
      {idx >= 5 ? null : (
        <p>
          {s.xp / 120} {s.xp === 120 ? "treino" : "treinos"} · {s.reps}{" "}
          repetições · {s.total[3]} s<br />
        </p>
      )}
      {idx < 0 && <MedalShelf awards={awards} s={s} />}
      <Action onClick={() => go(0)}>Voltar para Hoje</Action>
    </>
  );
}
function Photos({ p, set, n, marks=[0,2,4,6,8] }) {
  let current = marks.filter(k=>7*k<=n+1).at(-1),
    [pair, B] = use([0, current || marks[1]]),
    ref = useRef(),
    [target, H] = use(current),
    [err, E] = use("");
  async function add(file) {
    if (!file) return;
    try {
      let img = await createImageBitmap(file),
        c = document.createElement("canvas"),
        r = Math.min(1, 800 / Math.max(img.width, img.height));
      c.width = img.width * r;
      c.height = img.height * r;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      set({
        photos: { ...p.photos, [target]: c.toDataURL("image/jpeg", 0.7) },
      });
      B(target ? [0, target] : [0, marks[1]]);
      E("");
    } catch {
      E("Escolha outra imagem.");
    }
    ref.current.value = "";
  }
  let options = marks.map((v) => (
    <option value={v} key={v}>
      {v ? "Semana " + v : "Início"}
    </option>
  ));
  return (
    <>
      <header>
        <h1>Fotos</h1>
      </header>
      <p>{err || "Fotos privadas. Sincronização opcional em Ajustes."}</p>
      {marks.some(k=>p.photos[k]) ? (
        <div className="pair">
          {pair.map((v, i) => (
            <div key={i}>
              <select
                aria-label={i ? "Depois" : "Antes"}
                value={v}
                onChange={(e) =>
                  B(pair.map((x, j) => (i === j ? +e.target.value : x)))
                }
              >
                {options}
              </select>
              {p.photos[v] ? (
                <>
                  <img src={p.photos[v]} alt={"Registro " + v} />
                  <button
                    onClick={() => {
                      if (confirm("Excluir esta foto?"))
                        set({ photos: { ...p.photos, [v]: undefined } });
                    }}
                  >
                    Excluir
                  </button>
                </>
              ) : (
                <p>Sem foto</p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="empty">
          <Camera size={48} />
          Nenhuma foto ainda.
        </div>
      )}
      <label>
        Registrar em
        <select value={target} onChange={(e) => H(+e.target.value)}>
          {options}
        </select>
      </label>
      <input
        hidden
        ref={ref}
        type="file"
        accept="image/*"
        onChange={(e) => add(e.target.files[0])}
      />
      <Action
        onClick={() => {
          if (!p.photos[target] || confirm("Substituir a foto?"))
            ref.current.click();
        }}
      >
        <Plus />
        Adicionar foto
      </Action>
    </>
  );
}
function Count({ value }) {
  const [v, X] = use(0);
  useEffect(() => {
    let start = performance.now(),
      t = setInterval(() => {
        let f = Math.min(1, (performance.now() - start) / 500);
        X(Math.ceil(value * f));
        if (f === 1) clearInterval(t);
      }, 20);
    return () => clearInterval(t);
  }, [value]);
  return v;
}
function Burst({ level, week }) {
  return (
    <aside className="burst" role="status">
      [MISSÃO CONCLUÍDA] +120 XP
      {level ? " · Nível acima!" : week ? " · Semana concluída!" : ""}
      {(level || week) &&
        range(26).map((j) => (
          <i
            key={j}
            style={{
              left: ((j * 37) % 99) + "%",
              animationDelay: (j % 6) * 0.09 + "s",
              borderRadius: week ? 0 : "50%",
            }}
          />
        ))}
    </aside>
  );
}
function App({ account, leave }) {
  const key = account.key;
  const [sync, Y] = use(false);
  const [forecast, show] = use(false);
  const pending = useRef(0);

  let [p, P] = use(() => account.initial || load(key)),
    [tab, T] = use(0),
    [error, E] = use(false),
    [clock, N] = use(Date.now()),
    [help, H] = use(false),
    [camera, Cam] = use(false),
    [hits, Hit] = use(0),
    [message, M] = use("");
  let setup = p.start == null || p.retest === true,
    n = setup ? 0 : Math.max(0, hoje() - p.start),
    w = Math.min(7, Math.floor(n / 7)),
    log = p.logs[n] || {
      sets: [[], [], [], []],
      rate: {},
      rest: p.rest.includes(dia(p.start + n)),
    },
    value = log.draft || "",
    s = stats(p, n),
    i = log.sets.findIndex((a) => a.length < 3),
    id = p.ids[i],
    goal = i < 0 || setup || n >= 56 ? 0 : meta(p, n, i),
    left = Math.max(0, Math.ceil(((log.until || 0) - clock) / 1000)),
    elapsed = log.since
      ? Math.max(0, Math.floor((clock - log.since) / 1000))
      : 0;
  const lastTime = useRef({ left: 0, remaining: 0, hits: 0 });
  useEffect(() => {
    const before = lastTime.current;
    const remaining = log.since
      ? Math.max(0, (log.duration || goal) - elapsed)
      : 0;
    if (tab === 4) {
      if (before.left > 0 && !left) cue("ready");
      else if (
        remaining !== before.remaining &&
        before.remaining > 0 &&
        remaining <= 3
      )
        cue(remaining ? "tick" : "ready");
      else if (camera && hits > before.hits)
        cue(hits >= goal ? "ready" : log.battle ? "hit" : "rep");
    }
    lastTime.current = { left, remaining, hits };
  }, [left, elapsed, hits, tab, camera, goal, log.since]);
  function set(data, field) {
    const day = hoje() - p.start + 1;
    if (!p.active12 && data.measures && p.start != null && [30,56].includes(day)) {
      const record = [...(p.checkpoints?.[day] || [])];
      data.measures[w]?.forEach((value,i) => {
        if (i === field) record[i] = value;
      });
      data.checkpoints = {...p.checkpoints, [day]:record};
    }
    const v = { ...p, ...data, pending: !!account.id };
    if (account.id && (v.start != null || p.start != null)) {
      const rev = ++pending.current;
      upload(account.id, v).then((ok) => {
        if (rev !== pending.current) return;
        Y(!ok);
        if (ok)
          try {
            localStorage.setItem(key, JSON.stringify({ ...v, pending: false }));
          } catch {}
      });
    }
    try {
      localStorage.setItem(key, JSON.stringify(v));
      E(false);
    } catch {
      E(true);
    }
    P(v);
  }
  const [privateSync, flushPrivate] = usePrivateSync(db, account, p, set);
  function update(data) {
    set({ logs: { ...p.logs, [n]: { ...log, ...data } } });
  }
  useEffect(() => {
    const open = (e) => {
      if (e.data === "today") go(0);
    };
    navigator.serviceWorker?.addEventListener("message", open);
    return () => navigator.serviceWorker?.removeEventListener("message", open);
  }, []);
  function go(t) {
    Cam(false);
    Hit(0);
    H(false);

    T(t);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    let a = setInterval(() => N(Date.now()), 200);
    return () => clearInterval(a);
  }, []);
  useEffect(() => {
    if (setup || p.active12) return;
    go(0);
    if (!forecast && !message && n < 56 && !log.done && !log.rest)
      M("[SISTEMA] Missão diária disponível");
    let logs = { ...p.logs };
    for (let j = 0; j <= Math.min(55, n); j++)
      if (!logs[j])
        logs[j] = {
          sets: [[], [], [], []],
          rate: {},
          rest: p.rest.includes(dia(p.start + j)),
        };
    if (
      n > 0 &&
      n < 56 &&
      !logs[n - 1].done &&
      !logs[n - 1].rest &&
      !logs[n].rest &&
      !logs[n].started
    )
      M("Sem problema, retome hoje");
    if (i < 0 && !log.done && n < 56) logs[n] = { ...log, done: true };
    set({ logs });
  }, [n, setup, p.active12]);
  useEffect(() => {
    if (message) {
      let a = setTimeout(() => M(""), 3000);
      return () => clearTimeout(a);
    }
  }, [message]);
  function finish() {
    Cam(false);
    Hit(0);
    const amount =
      (camera ? hits : Number(value)) ||
      (log.since ? Math.min(log.duration || goal, elapsed) : goal);
    if (!amount) return;
    const last = i === 3 && log.sets[i].length === 2;
    const sets = log.sets.map((a, k) => (i === k ? [...a, amount] : a));
    update({
      sets,
      draft: "",
      since: null,
      until: last ? 0 : Date.now() + p.seconds * 1000,
      done: last,
      rate: {
        ...log.rate,
        [i]: amount < goal ? "Muito difícil" : log.rate[i] || "Ok",
      },
    });
    H(false);

    cue(last ? ((s.xp + 120) % 360 === 0 ? "level" : "win") : "series");
    if (last) go(5);
    navigator.vibrate?.(30);
  }
  function download() {
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(p)], { type: "application/json" }),
    );
    a.download = "treino.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  function reset() {
    if (confirm(p.twelve ? "Reiniciar e apagar os dois planos, incluindo fotos?" : "Reiniciar e apagar os dados deste ciclo, incluindo fotos?")) {
      set({...fresh(),twelve:null,active12:false,classic:false});
      go(0);
    }
  }
  function today() {
    let end = n >= 56 || (n === 55 && (log.done || log.rest));
    return (
      <>
        <header>
          <h1>Hoje</h1>
          <small>Semana {w + 1} / 8</small>
        </header>
        <div className="level">
          <b>
            Nível <Count value={s.level} />
          </b>
          <progress aria-label="XP do nível" value={s.xp % 360} max="360" />
          <span>
            <Flame />
            {s.seq} {s.seq === 1 ? "dia" : "dias"}
          </span>
        </div>
        {end ? (
          <>
            <div className="summary">
              <small>CHEFE FINAL</small>
              <h1>Reavaliação</h1>
              <p>
                {s.xp / 120} missões · {s.reps} repetições
              </p>
              <button onClick={() => show(true)}>Comparar com o quiz</button>
            </div>
            <button onClick={() => set({ step: 1, retest: true, answers: [] })}>
              Refazer teste
            </button>
            <Action
              onClick={() => {
                if (
                  confirm(
                    "Começar novo ciclo? Exporte o anterior em Ajustes para guardar o histórico.",
                  )
                )
                  set({
                    ...fresh(),
                    rest: p.rest,
                    seconds: p.seconds,
                    photos: p.photos,
                    checkpoints:Object.fromEntries(Object.entries(p.checkpoints||{}).filter(([k])=>k.startsWith("q"))),
                    quiz: {
                      variants: {0:p.ids},
                      provided: p.quiz?.final || p.quiz?.provided,
                      rest: p.rest,
                    },
                    tests: { 0: p.tests[8] || p.tests[0] },
                    ids: p.ids,
                    start: hoje(),
                    step: null,
                  });
              }}
            >
              Iniciar novo ciclo
            </Action>
          </>
        ) : log.rest || log.done ? (
          <>
            <div className="empty">
              <ShieldCheck size={64} />
              <h1>{log.rest ? "Zona Segura" : "Treino concluído"}</h1>
              <p>
                {log.rest
                  ? "Dia de descanso. Caminhada leve opcional."
                  : "Descanse até o próximo treino."}
              </p>
              {log.done && <Feedback {...{log,update}} />}
              {log.rest && (
                <div className="habits">
                  {["Dormi bem", "Mantive a hidratação"].map((x, j) => (
                    <label key={x}>
                      <input
                        type="checkbox"
                        checked={!!log[j]}
                        onChange={(e) => update({ [j]: e.target.checked })}
                      />
                      {x}
                    </label>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <Quest {...{ p, n, log, names, meta }} />
            <div className="modes">
              <p>
                {pausa(w)
                  ? "Semana de Restauração"
                  : log.sets.flat().length + " de 12 séries"}
              </p>
              <button
                aria-pressed={!!log.battle}
                onClick={() => update({ battle: !log.battle })}
              >
                {log.battle ? "✓ Batalha" : "Modo batalha"}
              </button>
            </div>
            <Action
              onClick={() => {
                cue("start");
                update({ started: true });
                M("");
                go(4);
              }}
            >
              <Play fill="currentColor" />
              {log.started || log.sets.flat().length
                ? "CONTINUAR"
                : "COMEÇAR TREINO"}
            </Action>
          </>
        )}
      </>
    );
  }
  function workout() {
    if (left) {
      let prev = log.sets[i].length ? i : i - 1;
      return (
        <>
          <h1>Descanso</h1>
          <strong role="timer">{left} s</strong>
          <p>
            A seguir · {names[id]}
            <br />
            Série {log.sets[i].length + 1} de 3
          </p>
          {prev >= 0 && !log.sets[i].length && (
            <div>
              <p>Como foi o exercício?</p>
              <div className="row">
                {["Fácil", "Ok", "Muito difícil"].map((x) => (
                  <button
                    key={x}
                    aria-pressed={log.rate[prev] === x}
                    onClick={() => update({ rate: { ...log.rate, [prev]: x } })}
                  >
                    {log.rate[prev] === x ? "✓ " : ""}
                    {x}
                  </button>
                ))}
              </div>
            </div>
          )}
          <Action onClick={() => update({ until: 0 })}>Pular</Action>
        </>
      );
    }
    return (
      <>
        <header>
          Exercício {i + 1} de 4
          <div className="dots">
            {range(4).map((k) => (
              <i key={k} className={k <= i ? "filled" : ""} />
            ))}
          </div>
        </header>
        <div className="title">
          <h1>{names[id]}</h1>
          <button
            aria-label="Dicas de técnica"
            aria-expanded={help}
            onClick={() => {
              if (camera) {
                update({ draft: hits ? String(hits) : "" });
                Cam(false);
              }
              H(!help);
            }}
          >
            {help ? "×" : "?"}
          </button>
        </div>
        {log.battle && (
          <Enemy
            i={i}
            n={n}
            goal={goal}
            hits={camera ? hits : log.since ? elapsed : Number(value) || 0}
          />
        )}
        {camera ? (
          <Lens
            key={id}
            id={id}
            stop={() => {
              if (hits) update({ draft: String(hits) });
              Cam(false);
            }}
            add={(inc) => Hit((x) => Math.min(goal, x + inc))}
          />
        ) : help ? (
          <div>
            {tips[id].split("|").map((t) => (
              <p key={t}>{t}</p>
            ))}
          </div>
        ) : (
          <Motion key={id} id={id} />
        )}
        <div className="target">
          <p>Série {log.sets[i].length + 1} de 3</p>
          {camera ? (
            <strong aria-live="polite">
              {hits} / {goal}
              {i === 3 ? " s" : ""}
            </strong>
          ) : log.since ? (
            <strong>{Math.max(0, (log.duration || goal) - elapsed)} s</strong>
          ) : (
            <label>
              <input
                aria-label="Quantidade realizada"
                type="text"
                inputMode="numeric"
                placeholder={String(goal)}
                value={value}
                onChange={(e) =>
                  update({
                    draft: e.target.value.replace(/\D/g, "").slice(0, 3),
                  })
                }
              />
              {i === 3 ? "segundos" : "repetições"}{" "}
              <Pencil className="inline" size={16} />
            </label>
          )}
          <div className="tools">
            {!log.since && (
              <button
                onClick={() => {
                  H(false);
                  if (camera) update({ draft: hits ? String(hits) : "" });
                  else Hit(Math.min(goal, Number(value) || 0));
                  Cam(!camera);
                }}
              >
                <Camera />
                {camera ? "Ajustar manualmente" : "Usar câmera"}
              </button>
            )}
            {i === 3 && !log.since && !camera && (
              <button
                onClick={() => {
                  update({
                    draft: "",
                    since: Date.now(),
                    duration: +value || goal,
                  });
                }}
              >
                <Timer />
                Iniciar cronômetro
              </button>
            )}
          </div>
        </div>
        <Action
          disabled={
            camera
              ? !hits
              : (!!log.since && !elapsed) || (value !== "" && !+value)
          }
          onClick={finish}
        >
          <Check /> FEITO
        </Action>
      </>
    );
  }
  function begin12(){
    const first=p.start==null;
    set({
      ...(first?{start:hoje(),step:null,tests:{0:defaults}}:{}),
      active12:true,
      twelve:p.twelve||{...startPlan(hoje()),hasClassic:!first}
    });
    show(false);go(0);
  }
  if(p.active12 && p.twelve) return <Quarter {...{p,set,tab,go,account,privateSync,download,Photos,error,sync}} leave={async()=>{
    if(await flushPrivate()||confirm("Sincronização pendente. Sair mesmo assim?")) leave();
  }}/>;
  if((p.start==null && !p.step && !p.classic) || forecast==="choose")
    return <ChoosePlan begin={begin12} returning={p.start!=null} classic={()=>{
      if(p.start==null)set({classic:true});
      show(false);
    }}/>;
  return (
    <>
      <main
        key={[tab, forecast, p.step, n, tab === 4 ? log.sets.flat().length : 0].join("-")}
        className={
          setup
            ? p.step
              ? "setup"
              : "setup welcomePage"
            : ["home", "options", "progressPage", "photos", "work", "reward"][
                tab
              ]
        }
      >
        {sync && <p role="alert">Sincronização pendente. Dados locais.</p>}
        {error && <p role="alert">Sem armazenamento. Exporte antes de sair.</p>}
        {message && tab === 0 && !setup && <div role="status">{message}</div>}
        {setup ? (
          <Setup {...{ p, set, notify: M, show }} />
        ) : tab === 1 && forecast === "level" ? (
          <Level {...{p,n,set}} close={()=>show(false)} />
        ) : tab === 1 && forecast === "edit" ? (
          <EditQuiz week={w} {...{ p, set, show }} />
        ) : tab === 1 && forecast === "estimate" ? (
          <>
            <Forecast p={p} estimateOnly openPhotos={() => {show(false);go(3)}} />
            <button onClick={() => show("edit")}>Ajustar quiz</button>
            <Action onClick={() => show(false)}>Voltar aos ajustes</Action>
          </>
        ) : tab === 0 && forecast ? (
          <>
            <Forecast p={p} openPhotos={() => {show(false);go(3)}} />
            <Action onClick={() => show(false)}>Ir para Hoje</Action>
          </>
        ) : tab === 0 ? (
          today()
        ) : tab === 4 && i >= 0 && n < 56 ? (
          workout()
        ) : tab === 5 ? (
          <>
            <Burst
              level={s.xp % 360 === 0}
              week={
                range(6 - (n % 7)).every((k) =>
                  p.rest.includes(dia(p.start + n + k + 1)),
                ) || n === 55
              }
            />
            <CheckCircle2 size={72} />
            <h1>Missão concluída</h1>
            <strong>
              +<Count value={120} /> XP
            </strong>
            <p>
              Sequência de {s.seq} {s.seq === 1 ? "dia" : "dias"}
            </p>
            <Feedback {...{log,update}} />
            <Action onClick={() => go(0)}>Fechar</Action>
          </>
        ) : tab === 2 ? (
          <Progress {...{ p, s, w, set, go }} />
        ) : tab === 3 ? (
          <Photos {...{ p, n, set }} />
        ) : tab === 1 ? (
          <>
            <header>
              <h1>Ajustes</h1>
              <button onClick={async () => {
                if (await flushPrivate() || confirm("Sincronização pendente. Sair mesmo assim?")) leave();
              }}>
                {account.id ? "Sair da conta" : "Entrar"}
              </button>
            </header>
            <button onClick={() => show("edit")}>Ajustar quiz</button>
            <button className="qOutline" onClick={()=>p.twelve ? begin12() : show("choose")}>{p.twelve?"Continuar plano de 12 semanas":"Plano de 12 semanas"}</button>
            <button onClick={()=>show("level")}>Mudar nível do treino</button>
            {privateSync}
            <Sound />
            <Pwa db={db} id={account.id} enter={leave} />
            <div className="daysLabel">
              Descanso a partir de amanhã
              <Days {...{ p, set }} />
            </div>
            <label>
              Pausa entre séries
              <select
                value={p.seconds}
                onChange={(e) => set({ seconds: +e.target.value })}
              >
                {[60, 75, 90].map((x) => (
                  <option key={x} value={x}>
                    {x} segundos
                  </option>
                ))}
              </select>
            </label>
            <div className="row">
              <button
                onClick={() => {
                  set({ step: 1, retest: true, answers: [] });
                  go(0);
                }}
              >
                Refazer teste
              </button>
              <button onClick={reset}>Reiniciar ciclo</button>
            </div>
            <Action onClick={download}>
              <Download />
              Exportar dados
            </Action>
          </>
        ) : (
          today()
        )}
      </main>
      {!setup && (
        <nav>
          {[House, ChartNoAxesColumn, Camera, Settings].map((Icon, j) => {
            let t = [0, 2, 3, 1][j];
            return (
              <button
                key={j}
                aria-current={
                  tab === t || (tab >= 4 && j === 0) ? "page" : undefined
                }
                onClick={() => {
                  show(false);
                  go(t);
                }}
              >
                <Icon />
                {tabs[j]}
              </button>
            );
          })}
        </nav>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<Account App={App} />);
