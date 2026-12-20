// Coordenadas em pixels evitam distorção de ângulo em telas verticais.
const angle = (a, b, c) => {
  let d =
    (Math.abs(
      Math.atan2(a.y - b.y, a.x - b.x) - Math.atan2(c.y - b.y, c.x - b.x),
    ) *
      180) /
    Math.PI;
  return d > 180 ? 360 - d : d;
};
export function tracker(id) {
  let phase = 0,
    last = 0,
    stable = 0,
    previous = "",
    duration = 0,
    preferred = 0,
    missing = 0;
  return (points, now) => {
    let seconds = id === 3 || id === 6,
      dt = last ? Math.min(250, now - last) : 0;
    last = now;
    const back = id === 1 || id === 4,
      squat = id === 2 || id === 5;
    const required = seconds
      ? [11, 13, 23, 27]
      : back
        ? [11, 13, 15, 23]
        : squat
          ? [11, 23, 25, 27]
          : [11, 13, 15, 23, 27];
    const quality = (side) =>
      Math.min(
        ...required.map((j) => {
          let a = points?.[j + side];
          return a && a.x >= 0 && a.y >= 0 ? (a.visibility ?? 1) : 0;
        }),
      );
    // Evite alternar o braço ou a perna de referência em cada quadro.
    if (
      quality(preferred) < 0.55 ||
      quality(1 - preferred) > quality(preferred) + 0.18
    )
      preferred = 1 - preferred;
    const side = preferred;
    if (quality(side) < 0.55) {
      previous = "";
      stable = 0;
      missing += dt;
      if (missing > 450) phase = 0;
      return { hint: "Enquadre o corpo inteiro", inc: 0, depth: 0 };
    }
    missing = 0;
    let [s, e, w, h, k, f] = [11, 13, 15, 23, 25, 27].map(
      (j) => points[j + side],
    );
    if (seconds) {
      const held =
        angle(s, h, f) > 147 &&
        Math.abs(s.x - f.x) > Math.abs(s.y - f.y) * 1.5 &&
        e.y > s.y &&
        Math.abs(e.x - s.x) < Math.hypot(s.x - h.x, s.y - h.y) * 0.65;
      if (held && previous === "hold") duration += dt;
      previous = held ? "hold" : "";
      const inc = Math.floor(duration / 1000);
      duration %= 1000;
      return {
        hint: held ? "Posição detectada" : "De lado · alinhe o quadril",
        inc,
        depth: held ? 1 : 0,
      };
    }
    let a = squat ? angle(h, k, f) : id === 4 ? angle(h, s, w) : angle(s, e, w);
    const high = id === 4 ? 130 : 150,
      low = id === 4 ? 45 : 112;
    const valid =
      back ||
      (squat
        ? s.y < h.y && h.y < f.y
        : Math.abs(s.x - f.x) > Math.abs(s.y - f.y) && angle(s, h, f) > 138);
    let state = !valid ? "" : a >= high ? "up" : a <= low ? "down" : "mid";
    if (state !== previous) {
      stable = now;
      previous = state;
    }
    let inc = 0;
    if (!valid) phase = 0;
    if (now - stable >= 85) {
      if (state === "up") {
        if (phase === 2) inc = 1;
        phase = 1;
      }
      if (
        state === "down" &&
        phase === 1 &&
        now - stable >= (id === 5 ? 850 : 85)
      )
        phase = 2;
    }
    return {
      inc,
      depth: Math.max(0, Math.min(1, (high - a) / (high - low))),
      hint: !valid
        ? "Ajuste a posição"
        : phase === 2
          ? "Volte ao início"
          : id === 5 && state === "down"
            ? "Mantenha a pausa"
            : phase
              ? "Movimento detectado"
              : back
                ? "Estenda os braços à frente"
                : "Comece na posição alta",
    };
  };
}
