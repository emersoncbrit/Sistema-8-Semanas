import React, { useEffect, useState, useRef } from "react";
import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import { tracker } from "./tracking.mjs";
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
const bonds = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
];
export function Lens({ id, add, stop }) {
  const ref = useRef(),
    overlay = useRef(),
    plus = useRef(add),
    close = useRef(stop),
    [attempt, retry] = useState(0),
    [failed, fail] = useState(false),
    [hint, H] = useState("Preparando câmera…");
  plus.current = add;
  close.current = stop;
  useEffect(() => {
    fail(false);
    H("Preparando câmera…");
    let timer,
      stage = "camera";
    let stopped = false,
      stream,
      detector,
      frame,
      last = -1,
      prev = 0;
    const exit = () => {
      stopped = true;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
      detector?.close();
      detector = null;
    };
    function error(msg) {
      if (stopped) return;
      exit();
      fail(true);
      H(msg);
    }
    function watchdog(ms, msg) {
      clearTimeout(timer);
      timer = setTimeout(() => error(msg), ms);
    }
    const back = () => {
      if (document.hidden && stream && !stopped) {
        exit();
        close.current();
      }
    };
    document.addEventListener("visibilitychange", back);
    async function init() {
      try {
        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)
          return error("Abra o app por HTTPS no Safari ou Chrome.");
        watchdog(30000, "A câmera não respondeu. Confira a permissão.");
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
              facingMode: { ideal: "user" },
              width: { ideal: 640 },
              height: { ideal: 480 },
            },
          });
        } catch (e) {
          if (
            stopped ||
            !["OverconstrainedError", "NotFoundError", "AbortError"].includes(
              e.name,
            )
          )
            throw e;
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }
        if (stopped) return exit();
        let v = ref.current;
        const track = stream.getVideoTracks()[0];
        if (!track) return error("Câmera não encontrada.");
        track.onended = () => error("A câmera foi interrompida.");
        v.muted = true;
        v.playsInline = true;
        v.srcObject = stream;
        watchdog(10000, "Não foi possível iniciar o vídeo.");
        await v.play();
        if (stopped) return;
        stage = "model";
        watchdog(
          45000,
          "Detector indisponível. Confira a internet e tente novamente.",
        );
        H("Carregando detector local…");
        const files = await FilesetResolver.forVisionTasks(
          new URL("./pose", document.baseURI).href,
        );
        if (stopped) return;
        detector = await PoseLandmarker.createFromOptions(files, {
          baseOptions: {
            modelAssetPath: new URL("./pose/pose.task", document.baseURI).href,
          },
          runningMode: "VIDEO",
          numPoses: 1,
        });
        if (stopped) return exit();
        watchdog(7000, "Sem imagem. Feche outros apps que usam a câmera.");
        const calc = tracker(id),
          canvas = overlay.current,
          ctx = canvas.getContext("2d");
        function tick(now) {
          if (stopped) return;
          frame = requestAnimationFrame(tick);
          if (now - prev < 75 || last === v.currentTime || v.readyState < 2)
            return;
          if (!v.videoWidth || !v.videoHeight) return;
          watchdog(5500, "Vídeo interrompido. Tente novamente.");
          prev = now;
          last = v.currentTime;
          try {
            const W = v.videoWidth,
              L = v.videoHeight;
            if (canvas.width !== W || canvas.height !== L) {
              canvas.width = W;
              canvas.height = L;
            } else ctx.clearRect(0, 0, W, L);
            const pts = detector
              .detectForVideo(v, now)
              .landmarks[0]?.map((a) => ({
                ...a,
                x: a.x * W,
                y: a.y * L,
                visibility: a.x > 1 || a.y > 1 ? 0 : a.visibility,
              }));
            const result = calc(pts, now);
            ctx.strokeStyle = "#39bfff";
            ctx.lineWidth = W / 170;
            ctx.fillStyle = "white";
            if (pts)
              for (const [i, j] of bonds) {
                const a = pts[i],
                  b = pts[j];
                if (Math.min(a.visibility, b.visibility) < 0.55) continue;
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
                for (let point of [a, b]) {
                  ctx.beginPath();
                  ctx.arc(point.x, point.y, W / 125, 0, 2 * Math.PI);
                  ctx.fill();
                }
              }
            canvas.parentNode.style.setProperty(
              "--depth",
              result.depth * 100 + "%",
            );
            H(result.hint);
            if (result.inc) plus.current(result.inc);
          } catch {
            error("Detector interrompido. Tente novamente.");
          }
        }
        frame = requestAnimationFrame(tick);
      } catch (e) {
        error(
          stage === "model"
            ? "Falha no detector. Verifique a conexão."
            : {
                NotAllowedError: "Libere a câmera nas permissões do site.",
                NotReadableError: "Feche outros apps que usam a câmera.",
                NotFoundError: "Nenhuma câmera foi encontrada.",
                SecurityError: "Abra o link diretamente no navegador.",
              }[e.name] || "Não foi possível abrir a câmera.",
        );
      }
    }
    init();
    return () => {
      exit();
      document.removeEventListener("visibilitychange", back);
    };
  }, [id, attempt]);
  return (
    <div className="lens">
      <video muted autoPlay playsInline ref={ref} />
      <canvas ref={overlay} />
      <div aria-live="polite" className={failed ? "fault" : ""}>
        {hint}
        {failed && (
          <button onClick={() => retry((x) => x + 1)}>Tentar novamente</button>
        )}
      </div>
    </div>
  );
}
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
export function Quest({ p, n, log, names, meta }) {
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
                : 3 - a.length + " × " + meta(p, n, i) + (i === 3 ? " s" : "")}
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
