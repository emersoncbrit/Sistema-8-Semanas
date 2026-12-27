import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Camera,
  ChartNoAxesColumn,
  CheckCircle2,
  Download,
  Flame,
  Footprints,
  House,
  Play,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { hoje, dia } from "./progressao.mjs";
import {
  duration,
  phases,
  days,
  titles,
  subtitle,
  kindAt,
  phaseAt,
  routine,
  useTotals,
  prescription,
  boxRounds,
  blocks,
  session,
  summary,
  formatDate,
  required,
} from "./trimestre.mjs";
import QuarterSession, { openStep } from "./QuarterSession";
import QuarterMotion from "./QuarterMotion";
import { Measures } from "./Measures";
import { Sound, cue } from "./Sound";
import Pwa from "./Pwa";
import { db } from "./Account";
import "./quarter.css";

const stamps = [0, 4, 8, 12];
const primary = (label, click) => (
  <button className="primary" onClick={click}>
    {label}
    <ArrowRight size={20} />
  </button>
);
const phaseLine = (kind, phase, pace, totals = true) => {
  if (kind === "boxing")
    return (
      boxRounds(phase, pace) +
      " rounds de 3 min · " +
      (phase === 2 && pace !== "light" ? "40 s / 20 s" : "30 s / 30 s")
    );
  if (kind === "tabata")
    return blocks(phase, pace) + " ciclos de 4 min · 20 s / 10 s";
  if (kind === "walk") return pace === "light" ? "10 minutos" : "20 minutos";
  if (!required(kind)) return subtitle[kind];
  const r = routine(kind, phase, pace, totals);
  if (r[0]?.total)
    return (
      r[0].total +
      " rep. por exercício · " +
      r[0].sets +
      (kind === "c" ? " voltas" : " séries")
    );
  return (
    r.length +
    " exercícios · " +
    (kind === "c"
      ? r[0].sets + " voltas"
      : r.reduce((a, x) => a + x.sets, 0) + " séries")
  );
};

export function ChoosePlan({ begin, classic, returning }) {
  return (
    <main className="setup quarter qWelcome">
      <small>SISTEMA / TREINO EM CASA</small>
      <div className="qIntro">
        <CalendarDays size={48} />
        <h1>12 semanas em casa</h1>
        <p>Três fases de quatro semanas, sem pesos ou aparelhos.</p>
      </div>
      <section className="qInfo">
        <div>
          <b>Seg · Qui · Sex</b>Força A, B e circuito C
        </div>
        <div>
          <b>Terça</b>Boxe sem contato
        </div>
        <div>
          <b>Qua · Dom</b>Recuperação
        </div>
        <div>
          <b>Sábado</b>Atividade opcional
        </div>
      </section>
      <p>
        {returning
          ? "Seu plano anterior ficará salvo e seguirá o calendário original. "
          : ""}
        Escolha a intensidade em Ajustes e pare se sentir dor.
      </p>
      <footer>
        <button onClick={classic}>
          {returning ? "Voltar ao meu plano" : "Plano clássico de 8 semanas"}
        </button>
        {primary("Iniciar 12 semanas", begin)}
      </footer>
    </main>
  );
}

function Agenda({ q, n, back }) {
  const [week, W] = useState(Math.min(11, Math.floor(n / 7)));
  const phase = phaseAt(week * 7);
  return (
    <>
      <header>
        <button aria-label="Voltar" onClick={back}>
          <ArrowLeft />
        </button>
        <h1>Plano semanal</h1>
        <CalendarDays />
      </header>
      <label>
        Semana
        <select value={week} onChange={(e) => W(+e.target.value)}>
          {Array.from({ length: 12 }, (_, j) => (
            <option key={j} value={j}>
              {j + 1} · {formatDate(q.start + j * 7)} a{" "}
              {formatDate(q.start + j * 7 + 6)}
            </option>
          ))}
        </select>
      </label>
      <small>
        Fase {phase + 1} · {phases[phase]}
      </small>
      <section className="qAgenda">
        {Array.from({ length: 7 }, (_, j) => {
          const d = week * 7 + j,
            log = q.logs[d],
            kind = log?.kind || kindAt(q, d),
            pace = log?.pace || q.pace;
          return (
            <details key={d}>
              <summary>
                <b>
                  {days[dia(q.start + d)].slice(0, 3)} {formatDate(q.start + d)}
                </b>{" "}
                {titles[kind]}
                {log?.done ? " ✓" : d === n ? " · Hoje" : ""}
              </summary>
              <p>{phaseLine(kind, phase, pace, useTotals(log))}</p>
              {["a", "b", "c"].includes(kind) && (
                <p>
                  Aquecimento de 5 min ·{" "}
                  {kind === "c" ? "15 s entre exercícios e " : ""}
                  {Math.max(
                    !phase || kind === "c" ? 60 : 45,
                    log?.pause || q.pause,
                  )}{" "}
                  s entre {kind === "c" ? "voltas" : "séries"}.
                </p>
              )}
              {routine(kind, phase, pace, useTotals(log)).map((m) => (
                <p key={m.id}>
                  {m.name} · {prescription(m)} {m.note}
                </p>
              ))}
              {kind === "optional" && (
                <p>Caminhada ou {phaseLine("tabata", phase, pace)}</p>
              )}
              {kind === "boxing" && (
                <p>Alterne ritmo ativo e leve. Descanse 1 min entre rounds.</p>
              )}
              {["boxing", "optional", "tabata"].includes(kind) && (
                <p>
                  {[
                    ...new Set(
                      session(kind === "boxing" ? kind : "tabata", phase, pace)
                        .filter((t) => t.type === "effort")
                        .map((t) => t.name),
                    ),
                  ].join(" · ")}
                </p>
              )}
              {log?.done && (
                <p>
                  Concluído · {Object.keys(log.records || {}).length} etapas
                  registradas
                </p>
              )}
            </details>
          );
        })}
      </section>
      {primary("Voltar para Hoje", back)}
    </>
  );
}

function Radar12({ q, n, s }) {
  const kinds = ["a", "boxing", "b", "c"];
  const counts = kinds.map(
    (kind) =>
      Object.entries(q.logs).filter(
        ([i, l]) => Number(i) <= n && l.done && l.kind === kind,
      ).length,
  );
  const labels = ["Força A", "Boxe", "Força B", "Circuito C"];
  const points = (values) =>
    values
      .map((v, i) =>
        [
          164 + Math.sin((i * Math.PI) / 2) * v * 75,
          112 - Math.cos((i * Math.PI) / 2) * v * 75,
        ].join(","),
      )
      .join(" ");
  return (
    <>
      <section className="qInfo">
        <h2>Radar de treinos</h2>
        <p>12 treinos por modalidade</p>
        <svg
          role="img"
          aria-label={labels
            .map((v, i) => v + " " + counts[i] + " de 12")
            .join(", ")}
          viewBox="0 0 316 225"
          style={{ width: "100%", maxHeight: 205 }}
        >
          {[0.25, 0.5, 0.75, 1].map((r) => (
            <polygon
              key={r}
              points={points(kinds.map(() => r))}
              fill="none"
              stroke="#496e99"
            />
          ))}
          <path d="M89 112H239M164 37V187" stroke="#496e99" />
          <polygon
            points={points(counts.map((c) => c / 12))}
            stroke="#54ceff"
            strokeWidth={2}
            fill="#38bdf8"
            fillOpacity={0.25}
          />
          {counts.map((c, i) => (
            <circle
              key={i}
              cx={164 + (Math.sin((i * Math.PI) / 2) * c * 75) / 12}
              cy={112 - (Math.cos((i * Math.PI) / 2) * c * 75) / 12}
              fill="#8ee8ff"
              r="4"
            />
          ))}
          {labels.map((name, i) => (
            <text
              key={i}
              fontSize="17"
              textAnchor="middle"
              fontWeight="bold"
              fill="#dfedff"
              x={[164, 277, 164, 45][i]}
              y={[22, 108, 213, 108][i]}
            >
              {name}
              <tspan
                fill="#75dcff"
                x={[213, 277, 213, 45][i]}
                dy={i % 2 ? 22 : 0}
              >
                {counts[i]}
              </tspan>
            </text>
          ))}
        </svg>
      </section>
      <section className="qInfo">
        <h2>Conquistas</h2>
        {[
          [s.done > 0, "Primeira missão"],
          [s.weeks.includes(4), "Semana perfeita"],
          [s.weeks.slice(0, 4).every((v) => v === 4), "Primeira fase completa"],
          [s.done === 48, "Ciclo completo"],
        ].map(([ok, label]) => (
          <div key={label}>
            {label}
            <b>{ok ? "Concluída" : "Pendente"}</b>
          </div>
        ))}
      </section>
    </>
  );
}

const SessionHistory = React.memo(function SessionHistory({ q }) {
  return (
    <section className="qAgenda">
      {!Object.values(q.logs).some((l) => l.done) && (
        <p>Conclua um treino para ver o histórico.</p>
      )}
      {Object.entries(q.logs)
        .reverse()
        .filter(([, l]) => l.done)
        .map(([i, l]) => {
          const plan = session(
            l.kind,
            phaseAt(+i),
            l.pace,
            l.pause,
            useTotals(l),
          );
          return (
            <details key={i}>
              <summary>
                {formatDate(q.start + Number(i))} · {titles[l.kind]}
              </summary>
              {Object.entries(l.records).map(([j, v]) => {
                const st = plan[j];
                return (
                  st && (
                    <p key={j}>
                      {st.name} {st.side} · {v}{" "}
                      {st.time || st.seconds ? "s" : "rep."}
                    </p>
                  )
                );
              })}
            </details>
          );
        })}
    </section>
  );
});

function Progress12({ q, n, s, update, back, p, set, photos }) {
  const [view, viewAs] = useState(n >= 83 ? "checks" : "weekly");
  const [stamp, mark] = useState(stamps.filter((k) => k * 7 <= n + 1).at(-1));
  const key = "q" + q.start + "-" + stamp;
  const values = q.checks[stamp] || [];
  const names = [
    "Flexões seguidas",
    "Agachamentos em 1 minuto",
    "Prancha em segundos",
  ];
  return (
    <>
      <header>
        <h1>Progresso</h1>
        <b>{s.xp} XP</b>
      </header>
      <select
        aria-label="Gráfico"
        value={view}
        onChange={(e) => viewAs(e.target.value)}
      >
        <option value="weekly">Treinos por semana</option>
        <option value="radar">Radar e conquistas</option>
        <option value="checks">Avaliações e medidas</option>
        <option value="log">Histórico de treinos</option>
      </select>
      {view === "weekly" ? (
        <>
          <section className="qInfo">
            <h2>{s.done} de 48 sessões principais</h2>
            <progress value={s.done} max={48} />
            <p>{s.optional} opcionais concluídas</p>
            <p>
              {s.due
                ? "Constância até hoje · " +
                  Math.round((s.done / s.due) * 100) +
                  "%"
                : "As sessões concluídas aparecerão aqui."}
            </p>
          </section>
          <section className="qWeeks">
            {s.weeks.map((v, i) => (
              <div key={i}>
                <b>S{i + 1}</b>
                <progress value={v} max={4} />
                {n < i * 7 ? "—" : v + "/4"}
              </div>
            ))}
          </section>
          <button className="qOutline" onClick={() => viewAs("checks")}>
            Ver avaliações
          </button>
        </>
      ) : view === "radar" ? (
        <Radar12 {...{ q, n, s }} />
      ) : view === "checks" ? (
        <>
          <label>
            Avaliação
            <select
              aria-label="Avaliação"
              value={stamp}
              onChange={(e) => mark(+e.target.value)}
            >
              {stamps.map((k) => (
                <option key={k} value={k}>
                  {k ? "Semana " + k : "Início"}
                </option>
              ))}
            </select>
          </label>
          <section className="qInfo">
            <p>
              Registre apenas o que fez com boa técnica. Pare se sentir dor.
            </p>
            {names.map((name, i) => (
              <label key={name}>
                {name}
                <input
                  inputMode="numeric"
                  placeholder="Opcional"
                  value={values[i] || ""}
                  onChange={(e) => {
                    const next = [...values];
                    next[i] = e.target.value.replace(/\D/g, "").slice(0, 3);
                    update({ checks: { ...q.checks, [stamp]: next } });
                  }}
                />
                {stamp > 0 && q.checks[0]?.[i] && (
                  <small>
                    Início · {q.checks[0][i]}
                    {values[i] &&
                      "  /  Diferença " +
                        (Number(values[i]) > Number(q.checks[0][i])
                          ? "+"
                          : "") +
                        (Number(values[i]) - Number(q.checks[0][i]))}
                  </small>
                )}
              </label>
            ))}
          </section>
          <Measures
            p={{ measures: { [stamp]: p.checkpoints?.[key] || [] } }}
            week={stamp}
            label={stamp ? "Semana " + stamp : "Início"}
            set={({ measures }) =>
              set({ checkpoints: { ...p.checkpoints, [key]: measures[stamp] } })
            }
          />
          <button className="qOutline" onClick={photos}>
            Comparar fotos
          </button>
        </>
      ) : (
        <SessionHistory q={q} />
      )}
      {primary("Voltar para Hoje", back)}
    </>
  );
}

function Photos12({ Photos, p, set, n, q }) {
  const [view, V] = useState("Frente");
  const prefix = "q" + q.start + "-" + view + "-";
  const photos = Object.fromEntries(
    stamps.map((k) => [k, p.photos[prefix + k]]),
  );
  const save = ({ photos }) =>
    set({
      photos: {
        ...p.photos,
        ...Object.fromEntries(stamps.map((k) => [prefix + k, photos[k]])),
      },
    });
  return (
    <>
      <select
        aria-label="Ângulo"
        value={view}
        onChange={(e) => V(e.target.value)}
      >
        {["Frente", "Lado", "Costas"].map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <Photos key={view} p={{ photos }} set={save} n={n} marks={stamps} />
    </>
  );
}

function Level12({ q, update }) {
  return (
    <>
      <label>
        Intensidade dos próximos treinos
        <select
          value={q.pace}
          onChange={(e) => update({ pace: e.target.value })}
        >
          <option value="light">Leve · 50 repetições</option>
          <option value="base">Por fase · 50, 80 e 100</option>
          <option value="extra">Avançada · 100 repetições</option>
        </select>
      </label>
      <label>
        Descanso entre séries
        <select
          value={q.pause}
          onChange={(e) => update({ pause: +e.target.value })}
        >
          {[45, 60, 75, 90].map((x) => (
            <option key={x} value={x}>
              {x} segundos
            </option>
          ))}
        </select>
      </label>
      <p>
        Total por exercício, somando os dois lados. Registre menos se precisar.
        As mudanças valem para os próximos treinos.
      </p>
    </>
  );
}

export default function Quarter({
  p,
  set,
  tab,
  go,
  account,
  leave,
  privateSync,
  download,
  Photos,
  error,
  sync,
}) {
  const q = p.twelve,
    n = Math.max(0, hoje() - q.start),
    week = Math.min(12, 1 + Math.floor(n / 7)),
    phase = phaseAt(n);
  const log = q.logs[n],
    s = summary(q, n);
  const [choice, select] = useState("walk");
  const base = kindAt(q, n),
    kind = log?.kind || (base === "optional" ? choice : base);
  const pace = log?.pace || q.pace;
  const steps = useMemo(
    () => session(kind, phase, pace, log?.pause || q.pause, useTotals(log)),
    [kind, phase, pace, log?.pause, q.pause, log?.repPlan],
  );
  const stage = steps[log?.pos || 0];
  const ended =
    n >= duration ||
    (n === 83 && (log?.done || log?.skipped || (!required(base) && !log)));
  const update = (data) => set({ twelve: { ...q, ...data } });
  const commit = (next) => {
    update({ logs: { ...q.logs, [n]: next } });
    if (next.done) go(5);
  };
  const home = () => go(0);
  useEffect(() => {
    if (tab === 4 && (!stage || !log || log.done || ended)) home();
  }, [n, tab]);
  function begin() {
    if (!log)
      commit(
        openStep(
          { kind, pace, pause: q.pause, records: {}, repPlan: 1 },
          steps,
          0,
        ),
      );
    else if (log.until)
      commit({
        ...log,
        until: 0,
        remaining: stage.seconds || log.holdTarget || stage.target,
      });
    cue("start");
    go(4);
  }
  const optional = n < duration && base === "optional" && !log;
  const rest = base === "off" || base === "active" || log?.skipped;
  const end = new Date((q.start + 83) * 86400000).toLocaleDateString("pt-BR", {
    timeZone: "UTC",
  });
  function today() {
    const finished = ended && !(n === 83 && optional);
    const label = finished
      ? "Reavaliação"
      : log?.done
        ? "Missão concluída"
        : log?.skipped
          ? "Descanso"
          : titles[log?.kind || base];
    const preview = routine(kind, phase, pace, useTotals(log));
    const shown = preview.length
      ? preview[0]
      : steps.find((step) => step.id) || stage;
    return (
      <>
        <header>
          <h1>Hoje</h1>
          <small>Semana {week} / 12</small>
        </header>
        <div className="level">
          <b>Nível {1 + Math.floor(s.xp / 360)}</b>
          <progress aria-label="XP do nível" max="360" value={s.xp % 360} />
          <span>
            <Flame size={20} />
            {s.seq} {s.seq === 1 ? "dia" : "dias"}
          </span>
        </div>
        <section className="qCard">
          <small>
            FASE {phase + 1} · {phases[phase]}
          </small>
          <h1>{label}</h1>
          <p>
            {finished
              ? s.done + " de 48 sessões principais · " + end
              : log?.done
                ? "Treino salvo. Descanse e hidrate-se."
                : subtitle[log?.kind || base]}
          </p>
          <div className="qHero">
            {finished || log?.done ? (
              <CheckCircle2 />
            ) : rest ? (
              <ShieldCheck />
            ) : optional ? (
              <Footprints />
            ) : shown ? (
              <QuarterMotion step={log ? stage : shown} />
            ) : (
              <Activity />
            )}
          </div>
          {optional && (
            <select
              aria-label="Atividade opcional"
              value={choice}
              onChange={(e) => select(e.target.value)}
            >
              <option value="walk">Caminhada leve</option>
              <option value="tabata">Tabata adaptado</option>
            </select>
          )}
          {!finished && !rest && !log?.done && (
            <b>
              {log
                ? "A seguir · " + stage.name
                : phaseLine(kind, phase, pace, useTotals(log))}
            </b>
          )}
          {rest && !finished && <p>O descanso preserva a sequência.</p>}
        </section>
        <footer>
          <button className="qOutline" onClick={() => go(6)}>
            <CalendarDays />
            Ver plano semanal
          </button>
          {finished || log?.done || rest ? (
            primary(finished ? "Ver avaliação final" : "Ver progresso", () =>
              go(2),
            )
          ) : (
            <button className="primary" onClick={begin}>
              <Play />
              {log
                ? "Continuar"
                : optional
                  ? "Iniciar opcional"
                  : "Começar treino"}
            </button>
          )}
          {optional && (
            <button
              onClick={() =>
                commit({ kind: "off", rest: true, done: false, skipped: true })
              }
            >
              Descansar hoje
            </button>
          )}
        </footer>
      </>
    );
  }
  const playing = tab === 4 && log && stage && !log.done && !ended;
  return (
    <>
      <main
        key={[tab, n, log?.pos].join("-")}
        className={
          "quarter " +
          (playing
            ? "qSession setup"
            : tab === 1
              ? "options"
              : tab === 3
                ? "photos"
                : "")
        }
      >
        {error && (
          <p role="alert">Sem espaço local. Exporte os dados em Ajustes.</p>
        )}
        {sync && <p role="alert">Sincronização pendente. Dados locais.</p>}
        {playing ? (
          <QuarterSession {...{ steps, log, commit, back: home }} />
        ) : tab === 1 ? (
          <>
            <header>
              <h1>Ajustes</h1>
              <button onClick={leave}>
                {account.id ? "Sair da conta" : "Entrar"}
              </button>
            </header>
            <button className="qOutline" onClick={() => window.location.assign("./15/")}>15% · Diário alimentar</button>
            <section className="qInfo">
              <b>Plano de 12 semanas · até {end}</b>
              <Level12 {...{ q, update }} />
            </section>
            <Sound />
            {privateSync}
            <Pwa db={db} id={account.id} enter={leave} />
            {q.hasClassic && (
              <button
                className="qOutline"
                onClick={() => {
                  set({ active12: false });
                  home();
                }}
              >
                Voltar ao plano de 8 semanas
              </button>
            )}
            {ended && (
              <button
                className="qOutline"
                onClick={() => {
                  if (
                    confirm(
                      "Iniciar outras 12 semanas? O ciclo atual ficará no arquivo exportável.",
                    )
                  ) {
                    update({
                      start: hoje(),
                      logs: {},
                      checks: {},
                      previous: [
                        ...(q.previous || []),
                        { start: q.start, logs: q.logs, checks: q.checks },
                      ],
                    });
                    home();
                  }
                }}
              >
                Novo ciclo de 12 semanas
              </button>
            )}
            <a className="qOutline" download href="./Treinos-12-Semanas.pdf">
              <Download />
              Plano padrão em PDF
            </a>
            <button className="primary" onClick={download}>
              <Download />
              Exportar dados
            </button>
          </>
        ) : tab === 2 ? (
          <Progress12
            {...{ q, n, s, update, p, set, back: home, photos: () => go(3) }}
          />
        ) : tab === 3 ? (
          <Photos12 {...{ Photos, p, set, n, q }} />
        ) : tab === 5 ? (
          <>
            <CheckCircle2 size={70} />
            <h1>Missão concluída</h1>
            <strong>+120 XP</strong>
            <p>
              Sequência de {s.seq} {s.seq === 1 ? "dia" : "dias"}
            </p>
            {primary("Fechar", home)}
          </>
        ) : tab === 6 ? (
          <Agenda {...{ q, n, back: home }} />
        ) : (
          today()
        )}
      </main>
      {!playing && (
        <nav>
          {[House, ChartNoAxesColumn, Camera, Settings].map((Icon, j) => {
            const dest = [0, 2, 3, 1][j];
            return (
              <button
                key={j}
                aria-current={
                  tab === dest || (tab >= 5 && dest === 0) ? "page" : undefined
                }
                onClick={() => go(dest)}
              >
                <Icon />
                {["Hoje", "Progresso", "Fotos", "Ajustes"][j]}
              </button>
            );
          })}
        </nav>
      )}
    </>
  );
}
