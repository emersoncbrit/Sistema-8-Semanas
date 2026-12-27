import { stopOnLogout } from "./Pwa";
import React, { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { url, publishable } from "./config";
import { ShieldCheck, ArrowRight } from "lucide-react";
export const db = createClient(url, publishable, {
  auth: { detectSessionInUrl: false },
});
const guestKey = "sistema8-casa-v3";
function read(k) {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function cloudPlan(p) {
  const { start, logs, seconds, tests, rest, ids, quiz, levels, active12, twelve } = p;
  return { start, logs, seconds, tests, rest, ids, quiz, levels, active12, twelve };
}
let queue = Promise.resolve();
export function upload(id, p) {
  const plan = cloudPlan(p);
  queue = queue
    .then(async () => {
      if (p.start == null)
        return !(await db.from("workouts").delete().eq("owner", id)).error;
      const { error } = await db
        .from("workouts")
        .upsert({ owner: id, plan, updated_at: new Date().toISOString() });
      if (error) return false;
      return true;
    })
    .catch(() => false);
  return queue;
}
export default function Account({ App }) {
  const [user, U] = useState(undefined),
    [guest, G] = useState(
      () =>
        read("guest-mode") === "yes" ||
        (!!read(guestKey) && read("guest-mode") !== "no"),
    ),
    [active, A] = useState(null),
    [signup, S] = useState(false),
    [busy, B] = useState(false),
    [msg, M] = useState(""),
    [retry, R] = useState(0);
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((event, session) => {
      U(session?.user?.id || null);
      if (!session) A(null);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!user) return;
    let stop = false;
    async function start() {
      const k = guestKey + ":" + user;
      await queue;
      const { data, error } = await db
        .from("workouts")
        .select("plan")
        .eq("owner", user)
        .maybeSingle();
      if (stop) return;
      const local = JSON.parse(read(k) || "null");
      if (error && !local) {
        M("Não foi possível carregar o treino.");
        return;
      }
      const initial = local?.pending
        ? local
        : data
          ? {
              ...data.plan,
              photos: local?.photos || {},
              measures: local?.measures || {},
              checkpoints: local?.start === data.plan.start ? local.checkpoints || {} : {},
            }
          : local;
      A({ id: user, key: k, initial });
    }
    start().catch(() => M("Não foi possível carregar o treino."));
    return () => {
      stop = true;
    };
  }, [user, retry]);
  function mode(v) {
    G(v);
    M("");
    try {
      localStorage.setItem("guest-mode", v ? "yes" : "no");
    } catch {}
  }
  async function leave() {
    mode(false);
    if (user) {
      await queue;
      await stopOnLogout(db, user).catch(() => {});
      // Preserve unsent offline records; the diary keeps them scoped to this account.
      const diaryKey = "diario15-user:" + user;
      try {
        if (!JSON.parse(read(diaryKey) || "null")?.dirty) localStorage.removeItem(diaryKey);
      } catch {}
      await db.auth.signOut({ scope: "local" });
      U(null);
      A(null);
    }
  }
  async function submit(e) {
    e.preventDefault();
    let f = new FormData(e.currentTarget),
      email = f.get("email").trim(),
      password = f.get("password");
    B(true);
    M("");
    try {
      let { data, error } = await (signup
        ? db.auth.signUp({ email, password })
        : db.auth.signInWithPassword({ email, password }));
      if (error)
        M(
          error.status === 429
            ? "Muitas tentativas. Aguarde alguns minutos."
            : signup
              ? "Confira o e-mail e a senha."
              : "Confira suas credenciais e confirme o e-mail.",
        );
      else {
        mode(false);
        S(false);
        if (!data.session) M("Confirme seu e-mail e volte para entrar.");
      }
    } catch {
      M("Confira sua conexão.");
    } finally {
      B(false);
    }
  }
  if (user === undefined) return <main>Carregando…</main>;
  if (user && active?.id === user)
    return <App key={user} account={active} leave={leave} />;
  if (!user && guest)
    return <App key="guest" account={{ key: guestKey }} leave={leave} />;
  if (user)
    return (
      <main>
        {msg || "Carregando treino…"}
        {msg && (
          <button
            onClick={() => {
              M("");
              R(retry + 1);
            }}
          >
            Tentar novamente
          </button>
        )}
        <button onClick={leave}>Sair</button>
      </main>
    );
  return (
    <main className="setup login">
      <header>
        <ShieldCheck /> SISTEMA / 12 SEMANAS
      </header>
      <form onSubmit={submit}>
        <h1>{signup ? "Criar conta" : "Entrar"}</h1>
        <p>
          Salve treinos na sua conta. Sincronize fotos e medidas em Ajustes.
        </p>
        <label>
          E-mail
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="voce@exemplo.com"
          />
        </label>
        <label>
          Senha
          <input
            name="password"
            type="password"
            autoComplete={signup ? "new-password" : "current-password"}
            minLength={signup ? 8 : 1}
            required
            placeholder={signup ? "Mínimo de 8 caracteres" : "Sua senha"}
          />
        </label>
        {msg && <p aria-live="polite">{msg}</p>}
        <button className="primary" disabled={busy}>
          {busy ? "Aguarde…" : signup ? "Criar conta" : "Entrar"}
          <ArrowRight />
        </button>
      </form>
      <footer>
        <button
          onClick={() => {
            S(!signup);
            M("");
          }}
        >
          {signup ? "Já tenho conta" : "Criar conta"}
        </button>
        <button onClick={() => window.location.assign("./15/")}>15% · Diário e recuperação de senha</button>
        <button onClick={() => mode(true)}>Continuar sem conta</button>
      </footer>
    </main>
  );
}
