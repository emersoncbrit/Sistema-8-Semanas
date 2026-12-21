import React, { useState, useEffect } from "react";
import { Bell, Download } from "lucide-react";
import { url } from "./config";
let promptInstall;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  promptInstall = e;
});
const running = () =>
  navigator.standalone || matchMedia("(display-mode: standalone)").matches;
const ios =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const registration =
  "serviceWorker" in navigator && location.protocol !== "file:"
    ? navigator.serviceWorker
        .register("./sw.js")
        .then(() => navigator.serviceWorker.ready)
        .catch(() => null)
    : Promise.resolve(null);
const supported =
  "Notification" in window &&
  "PushManager" in window &&
  "serviceWorker" in navigator &&
  location.protocol !== "file:";
async function remove(db, id, sub) {
  if (!sub) return;
  const { error } = await db
    .from("training_devices")
    .delete()
    .eq("owner", id)
    .eq("endpoint", sub.endpoint);
  await sub.unsubscribe();
  if (error) throw error;
}
export async function stopOnLogout(db, id) {
  if (!supported) return;
  const reg = await registration;
  if (reg) await remove(db, id, await reg.pushManager.getSubscription());
}
export default function Pwa({ db, id, enter }) {
  const [installed, I] = useState(running),
    [time, T] = useState("18:00"),
    [active, A] = useState(""),
    [hint, H] = useState(""),
    [busy, B] = useState(false);
  useEffect(() => {
    const installedNow = () => I(true);
    window.addEventListener("appinstalled", installedNow);
    if (id && supported)
      registration
        .then(async (reg) => {
          const sub = await reg?.pushManager.getSubscription();
          if (!sub) return;
          const { data } = await db
            .from("training_devices")
            .select("reminder")
            .eq("owner", id)
            .eq("endpoint", sub.endpoint)
            .maybeSingle();
          if (data) {
            T(data.reminder.slice(0, 5));
            A(data.reminder.slice(0, 5));
          }
        })
        .catch(() => H("Verifique a conexão."));
    return () => window.removeEventListener("appinstalled", installedNow);
  }, [id]);
  async function install() {
    if (promptInstall) {
      const e = promptInstall;
      promptInstall = null;
      await e.prompt();
      if ((await e.userChoice).outcome === "accepted") I(true);
    } else
      H(
        ios
          ? "Safari → Compartilhar → Adicionar à Tela de Início."
          : "Menu do navegador → Instalar aplicativo ou Adicionar à tela inicial.",
      );
  }
  async function change() {
    if (!id) {
      enter();
      return;
    }
    if (ios && !running()) {
      H("Instale no Safari e abra pela Tela de Início.");
      return;
    }
    if (!supported) {
      H("Use HTTPS e um navegador com notificações.");
      return;
    }
    B(true);
    H("");
    try {
      const off = active === time;
      if (!off && (await Notification.requestPermission()) !== "granted") {
        H("Permita notificações nos ajustes do dispositivo.");
        return;
      }
      const reg = await registration;
      if (!reg) throw Error();
      let sub = await reg.pushManager.getSubscription();
      if (off) {
        await remove(db, id, sub);
        A("");
        H("Lembretes desativados.");
        return;
      }
      if (!sub) {
        const response = await fetch(url + "/functions/v1/training-push");
        const { publicKey } = await response.json();
        if (!publicKey) throw Error();
        const key = Uint8Array.from(
          atob(publicKey.replace(/-/g, "+").replace(/_/g, "/") + "="),
          (c) => c.charCodeAt(0),
        );
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: key,
        });
      }
      const { error } = await db
        .from("training_devices")
        .upsert(
          {
            owner: id,
            endpoint: sub.endpoint,
            zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            reminder: time,
          },
          { onConflict: "owner,endpoint" },
        );
      if (error) throw error;
      A(time);
      H("Lembrete ativo nos dias de treino.");
      await reg
        .showNotification("Sistema 12 Semanas", {
          body: "Lembrete ativado para " + time,
          icon: "./icon-192.png",
          tag: "s8-test",
        })
        .catch(() => {});
    } catch {
      H("Não foi possível atualizar. Confira a conexão e as permissões.");
    } finally {
      B(false);
    }
  }
  return (
    <section className="pwa">
      {!installed && (
        <button onClick={install}>
          <Download />
          Instalar aplicativo
        </button>
      )}
      {id && (
        <label>
          Horário local do treino
          <input type="time" value={time} onChange={(e) => T(e.target.value)} />
        </label>
      )}
      <button disabled={busy || !time} onClick={change}>
        <Bell />
        {!id
          ? "Entrar para receber lembretes"
          : busy
            ? "Aguarde…"
            : !active
              ? "Ativar notificações"
              : active === time
                ? "Desativar notificações"
                : "Alterar horário"}
      </button>
      {hint && <p aria-live="polite">{hint}</p>}
    </section>
  );
}
