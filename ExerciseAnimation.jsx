import React, { useState, useEffect } from "react";
export const names = [
  "Flexão de braço",
  "Superman com puxada",
  "Agachamento livre",
  "Prancha isométrica",
  "Anjo reverso no chão",
  "Agachamento com pausa",
  "Prancha com elevação de pernas",
];
const ids = [
  "flexao",
  "superman",
  "agachamento",
  "prancha",
  "anjo",
  "agachamento-pausa",
  "elevacao",
];
export const tips = [
  "Corpo alinhado|Cotovelos a 45°|Desça controlando",
  "De bruços, olhe para baixo|Puxe os cotovelos para as costelas|Evite arquear a lombar",
  "Pés inteiros no chão|Leve o quadril para trás|Joelhos na direção dos pés",
  "Apoie os antebraços|Quadril alinhado|Respire normalmente",
  "De bruços, pescoço neutro|Deslize os braços em arco|Mantenha o tronco estável",
  "Calcanhares apoiados|Pause por um segundo embaixo|Suba com controle",
  "Abdômen firme|Alterne as pernas|Evite girar o quadril",
];
export default function ExerciseAnimation({ id }) {
  let [ext, E] = useState(0),
    [t, T] = useState(0);
  useEffect(() => {
    let a = setInterval(() => T((v) => v + 0.12), 50);
    return () => clearInterval(a);
  }, []);
  let media = ["gif", "webm", "mp4"]
      .map((x) => ids[id] + "." + x)
      .filter((x) => __EXERCISES__.includes(x)),
    url = "./exercicios/" + media[ext],
    q = (1 - Math.cos(t)) / 2;
  let s,
    h,
    k,
    f,
    e,
    w,
    b,
    gear = null;
  let line = (points, color = "#132a54", width = 10) => (
    <polyline
      points={points.join(" ")}
      stroke={color}
      strokeWidth={width}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );

  const costas = id === 1 || id === 4;
  if (costas) {
    // Vista superior, atleta de bruços.
    h = [95, 100];
    s = [148, 100];
    b = [169, 100];
    f = [16, 108];
    k = [56, 106];
    const angle = id === 1 ? 0.14 + 2.12 * q : 0.16 + 2.82 * q;
    e = [148 + 31 * Math.cos(angle), 116 + 31 * Math.sin(angle)];
    w =
      id === 1
        ? [e[0] + 32, e[1] + 7 * q]
        : [e[0] + 32 * Math.cos(angle), e[1] + 32 * Math.sin(angle)];
    gear = (
      <>
        {line(
          [
            [95, 95],
            [56, 94],
            [16, 92],
          ],
          "#101a34",
          14,
        )}
        {line(
          [
            [148, 84],
            [e[0], 200 - e[1]],
            [w[0], 200 - w[1]],
          ],
          "#85b6da",
          9,
        )}
        {line(
          [
            [148, 84],
            [148, 116],
          ],
          "#2265d8",
          17,
        )}
      </>
    );
  } else if (id === 2 || id === 5) {
    const v = id === 5 ? Math.min(1, q * 1.45) : q;
    f = [111, 155];
    k = [111 + 41 * Math.sin(0.51 * v), 155 - 41 * Math.cos(0.51 * v)];
    h = [k[0] - 43 * Math.sin(1.53 * v), k[1] - 43 * Math.cos(1.53 * v)];
    s = [h[0] + 51 * Math.sin(0.65 * v), h[1] - 51 * Math.cos(0.65 * v)];
    b = [s[0] + 4, s[1] - 18];
    e = [s[0] + 28, s[1]];
    w = [e[0] + 28, e[1]];
    gear = line(
      [
        [106, 160],
        [131, 160],
      ],
      "#101a34",
      9,
    );
  } else {
    const r = id === 0 ? 0.45 - 0.32 * q : 0.23;
    f = [31, 143];
    s = [31 + 144 * Math.cos(r), 143 - 144 * Math.sin(r)];
    h = [31 + 84 * Math.cos(r), 143 - 84 * Math.sin(r)];
    k = h;
    b = [s[0] + 19, s[1] - 5];
    w = [id === 0 ? 161 : 200, 146];
    e = [s[0], 146];
  }
  if (id === 0) {
    let dx = w[0] - s[0],
      dy = w[1] - s[1],
      length = Math.hypot(dx, dy);
    let arm = [33, 30.2, 29.6, 0, 39.2, 31.3][id];
    let offset =
      (Math.sqrt(Math.max(0, arm ** 2 - length ** 2 / 4)) / length) *
      Math.sign(dy);
    e = [s[0] + dx / 2 - dy * offset, s[1] + dy / 2 + dx * offset];
  }
  if (id === 3) b[1] += 1.4 * Math.sin(t);
  function limb(a, b, r, d, fill) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const angle = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    return (
      <g transform={`translate(${a}) rotate(${angle})`}>
        <path
          fill={fill}
          stroke="#74dfff"
          strokeWidth=".7"
          d={`M0 ${-r} Q${len * 0.35} ${-r * 1.23} ${len} ${-d} a${d} ${d} 0 0 1 0 ${2 * d} Q${len * 0.33} ${r * 1.08} 0 ${r} a${r} ${r} 0 0 1 0 ${-2 * r}`}
        />
      </g>
    );
  }
  const knee = k === h ? [(h[0] + f[0]) / 2, (h[1] + f[1]) / 2] : k;
  const arm = costas ? [148, 116] : s;
  const sleeve = [
    arm[0] + (e[0] - arm[0]) * 0.49,
    arm[1] + (e[1] - arm[1]) * 0.49,
  ];
  return (
    <section className="motion">
      {ext < media.length && location.protocol !== "file:" ? (
        url.endsWith(".gif") ? (
          <img src={url} onError={() => E(1)} />
        ) : (
          <video
            autoPlay
            muted
            playsInline
            loop
            src={url}
            onError={() => E(ext + 1)}
          />
        )
      ) : (
        <svg
          viewBox={
            costas
              ? "0 10 230 180"
              : id === 2 || id === 5
                ? "28 -24 196 200"
                : id === 0
                  ? "0 49 230 122"
                  : "0 67 230 108"
          }
        >
          {!costas && (
            <path
              d={id === 2 || id === 5 ? "M50 165H198" : "M10 152H220"}
              fill="none"
              stroke="currentColor"
              opacity=".35"
            />
          )}
          {gear}
          {limb(knee, f, 5.7, 3.3, "#122449")}
          {limb(h, knee, 9, 5.6, "#0c1634")}
          {[0, 3, 6].includes(id) &&
            line(
              [
                [31, 143],
                [39, 148],
              ],
              "#85b6da",
              8,
            )}
          {id === 6 &&
            line(
              [h, [31, 143 - 28 * Math.abs(Math.sin(t))]],
              Math.sin(t) > 0 ? "#224883" : "#102145",
              12,
            )}
          {limb(s, b, 6, 5, "#9dcee7")}
          {limb(h, s, costas ? 12 : 8.8, costas ? 19 : 12, "#1558bd")}
          {limb(
            h,
            [h[0] + (s[0] - h[0]) * 0.21, h[1] + (s[1] - h[1]) * 0.21],
            9,
            9,
            "#101e40",
          )}
          {limb(arm, e, 6, 4, "#98c6de")}
          {limb(e, w, 4.6, 3.1, "#acd8ee")}
          {limb(arm, sleeve, 7.5, 6, "#12398c")}
          {id === 0 && line([w, [w[0] + 12, 148]], "#85b6da", 7)}
          <g transform={"translate(" + b + ")"}>
            <circle
              stroke="#90e5ff"
              strokeWidth=".6"
              r="11"
              fill={costas ? "#080f23" : "#97c9df"}
            />
            <path
              fill="#080f23"
              d="M-9 8L-17 -3L-12 -3L-16 -13L-6 -10L-5 -18L3 -12L14 -14L11 -8L16 -5L1 1L-2 -4Z"
            />
          </g>
        </svg>
      )}
    </section>
  );
}
