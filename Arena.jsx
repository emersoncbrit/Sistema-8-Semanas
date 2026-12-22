import React from "react";
import {targetsFor} from "./progressao.mjs";
import {sumSets} from "./repeticoes.mjs";
import {
  Shield,
  Check,
  Flame,
  Zap,
  Target,
  Trophy,
  Star,
  Swords,
  Clock,
  Activity,
} from "lucide-react";
export function Enemy({ i, n, goal, hits }) {
  const left = Math.max(0, goal - hits);
  return (
    <div className="enemy">
      <svg key={hits} viewBox="0 0 120 100" aria-hidden="true">
        {[0, 1].map((a) => (
          <g
            key={a}
            transform={a ? "translate(120 0) scale(-1 1)" : ""}
            stroke="#65eaff"
            strokeLinejoin="round"
          >
            <path
              fill="#15326a"
              d="M60 22L36 33 6 5 16 42 3 32 25 63 16 61 44 85 60 96Z"
            />
            <path
              fill="#091431"
              d="M60 28L27 20 42 40 22 35 38 65 48 66 60 94Z"
            />
            <path fill="#4d82e8" d="M60 6L43 30 60 61 54 32Z" />
            <path fill="#bafaff" d="M29 43L54 52 49 59 40 56Z" />
            <path fill="#379afa" d="M42 68L60 77 60 87Z" />
          </g>
        ))}
      </svg>
      <div>
        <b>
          {left
            ? ["Draco de gelo", "Sentinela", "Colosso", "Wyrm da noite"][i]
            : "Vitória!"}
        </b>
        <progress value={left} max={goal} />
      </div>
      <b>
        {left} / {goal}
      </b>
    </div>
  );
}
export function Quest({ p, n, log, names }) {
  return (
    <div className="quest">
      <header>
        <small>MISSÃO DIÁRIA</small>
        <b>{log.sets.filter((x) => x.length === 3).length} / 4</b>
      </header>
      {p.ids.map((id, i) => {
        let a = log.sets[i],
          Icon = a.length === 3 ? Check : [Zap, Shield, Activity, Clock][i];
        return (
          <div key={id}>
            <Icon />
            <div>
              <b>{names[id]}</b>
              <progress max="3" value={a.length} />
            </div>
            <p>
              {a.length === 3
                ? "Feito"
                : sumSets(targetsFor(p,n,i).slice(a.length)) + (i === 3 ? " s" : " rep.")}
            </p>
          </div>
        );
      })}
    </div>
  );
}
export function MedalShelf({ awards, s }) {
  return (
    <div className="medals">
      {[
        "Primeira Missão",
        "7 Dias Seguidos",
        "Semana Perfeita",
        "Novo Máximo",
      ].map((x, i) => {
        let Icon = [Star, Flame, Trophy, Target][i];
        return (
          <div key={x} className={awards.includes(x) ? "won" : ""} title={x}>
            <Icon />
            <div>
              {x}
              <br />
              {awards.includes(x) ? "✓ Obtida" : "Bloqueada"}
            </div>
          </div>
        );
      })}
    </div>
  );
}
