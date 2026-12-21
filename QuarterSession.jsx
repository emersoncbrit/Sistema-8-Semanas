import React, { useEffect, useState, useRef } from "react";
import { ArrowLeft, Camera, Check, Pause, Play } from "lucide-react";
import { Lens } from "./Arena";
import { cue } from "./Sound";
import { clock, titles } from "./trimestre.mjs";
import QuarterMotion from "./QuarterMotion";

export function openStep(log, steps, pos) {
  const step = steps[pos];
  return {
    ...log,
    pos,
    holdTarget: 0,
    done: !step,
    until: step?.seconds ? Date.now() + step.seconds * 1000 : 0,
    remaining: 0,
  };
}
export default function QuarterSession({ steps, log, commit, back }) {
  const step = steps[log.pos],
    next = steps[log.pos + 1];
  const [camera, cam] = useState(false),
    [amount, edit] = useState(log.holdTarget ? String(log.holdTarget) : ""),
    [help, hint] = useState(false);
  const left = log.until
    ? Math.max(0, Math.ceil((log.until - Date.now()) / 1000))
    : log.remaining || step.seconds || step.target;
  const timer = !!step.seconds,
    hold = step.time,
    paused = !!log.remaining;
  const lock = useRef(false);
  const rest = step.type === "rest",
    prep = step.type === "warm";
  const number = +(amount || step.target);
  function advance(skip = false) {
    if (lock.current) return;
    lock.current = true;
    const record = { ...log.records };
    if (!skip && !rest && !prep && step.type !== "cool")
      record[log.pos] = timer ? step.seconds : number;
    const after = openStep({ ...log, records: record }, steps, log.pos + 1);
    cue(after.done ? "win" : rest ? "ready" : "series");
    if (after.done) navigator.vibrate?.(25);
    commit(after);
  }
  function toggle() {
    if (log.until) commit({ ...log, until: 0, remaining: Math.max(1, left) });
    else
      commit({
        ...log,
        holdTarget: hold ? number : 0,
        until: Date.now() + (log.remaining || number) * 1000,
        remaining: 0,
      });
  }
  const pauseCurrent = useRef();
  pauseCurrent.current = () => {
    if (log.until && !lock.current)
      commit({
        ...log,
        until: 0,
        remaining: Math.max(1, Math.ceil((log.until - Date.now()) / 1000)),
      });
  };
  useEffect(() => {
    const hide = () => {
      if (document.hidden) pauseCurrent.current();
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);
  useEffect(() => {
    if (!log.until) return;
    if (left === 0 && !document.hidden) advance();
    else if (left <= 3) cue("tick");
  }, [left, log.until]);
  const leave = () => {
    pauseCurrent.current();
    back();
  };
  return (
    <>
      <header>
        <button aria-label="Voltar para Hoje" onClick={leave}>
          <ArrowLeft />
        </button>
        <b>{titles[log.kind]}</b>
        <button
          aria-label="Dicas de técnica"
          aria-expanded={help}
          onClick={() => hint(!help)}
        >
          ?
        </button>
      </header>
      <progress
        value={log.pos + 1}
        max={steps.length}
        aria-label="Etapas do treino"
      />
      <div className="qTitle">
        <small>
          {step.label || (prep ? "Preparação" : rest ? "Pausa" : "Movimento")}
          {step.side ? " · " + step.side : ""}
        </small>
        <h1>{step.name}</h1>
      </div>
      {camera ? (
        <Lens
          id={step.camera}
          add={(v) => edit((a) => String(Math.min(step.target, +a + v)))}
          stop={() => cam(false)}
        />
      ) : (
        <div className="qStage">
          <QuarterMotion step={step} />
        </div>
      )}
      {(help || timer || step.camera == null) && (
        <p>{rest ? "Respire. Volte quando se sentir pronto." : step.hint}</p>
      )}
      {step.note && <small>{step.note}</small>}
      {timer || log.until || paused ? (
        <strong role="timer">{clock(left)}</strong>
      ) : (
        <div className="qAmount">
          <label>
            <input
              aria-label="Quantidade realizada"
              inputMode="numeric"
              value={amount}
              placeholder={String(step.target)}
              onChange={(e) =>
                edit(e.target.value.replace(/\D/g, "").slice(0, 3))
              }
            />
            {hold ? "segundos" : "repetições"}
          </label>
          {step.camera != null && (
            <button
              aria-label={camera ? "Usar contagem manual" : "Ativar câmera"}
              aria-pressed={camera}
              onClick={() => {
                cam(!camera);
                if (!camera) edit("0");
              }}
            >
              <Camera />
            </button>
          )}
        </div>
      )}
      {timer && next && <p>A seguir · {next.name}</p>}
      <footer>
        {(timer || hold) && !camera && (
          <button
            className={timer && !prep && !rest ? "primary" : "qOutline"}
            disabled={!timer && !number && !log.until && !paused}
            onClick={toggle}
          >
            {log.until ? <Pause /> : <Play />}
            {log.until ? "Pausar" : paused ? "Retomar" : "Iniciar cronômetro"}
          </button>
        )}
        {(prep || rest) && (
          <button className="primary" onClick={() => advance(true)}>
            Pular
          </button>
        )}
        {!timer && !log.until && !paused && (
          <button
            className="primary"
            disabled={!number}
            onClick={() => advance()}
          >
            <Check />
            Feito
          </button>
        )}
        {hold && (log.until || paused) && (
          <button
            onClick={() =>
              commit({ ...log, until: 0, remaining: 0, holdTarget: 0 })
            }
          >
            Voltar à contagem manual
          </button>
        )}
      </footer>
    </>
  );
}
