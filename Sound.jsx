import React, { useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
const storageKey = "s8-audio-v1";
let volume = 35,
  ctx;
try {
  let saved = localStorage.getItem(storageKey);
  if (saved !== null && Number.isFinite(+saved))
    volume = Math.min(100, Math.max(0, +saved));
} catch {}
const notes = {
  start: [392, 587],
  rep: [660],
  hit: [220, 440],
  series: [523, 784],
  ready: [784, 988],
  win: [392, 523, 659, 784, 1046],
  tick: [440],
  level: [523, 659, 784, 1046, 1318, 1568],
};
export function cue(type) {
  if (!volume || document.hidden) return;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!ctx || ctx.state === "closed") ctx = new Audio();
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    notes[type].forEach((freq, i) => {
      const start = ctx.currentTime + i * 0.095,
        osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = type === "hit" ? "triangle" : "sine";
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(
        (0.15 * volume) / 100,
        start + 0.012,
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.23);
    });
  } catch {
    /* O áudio é opcional, nunca interrompe o treino. */
  }
}
export function Sound() {
  const [v, V] = useState(volume);
  function change(x) {
    volume = x;
    V(x);
    try {
      localStorage.setItem(storageKey, String(x));
    } catch {}
  }
  return (
    <div className="sounds">
      <button
        aria-label={v ? "Silenciar sons" : "Ativar sons"}
        onClick={() => {
          change(v ? 0 : 35);
          cue("series");
        }}
      >
        {v ? <Volume2 /> : <VolumeX />} Sons
      </button>
      <input
        type="range"
        aria-label="Volume dos efeitos"
        min="0"
        max="100"
        value={v}
        onChange={(e) => change(+e.target.value)}
        onPointerUp={() => cue("series")}
        onKeyUp={() => cue("series")}
      />
      <output>{v}%</output>
    </div>
  );
}
