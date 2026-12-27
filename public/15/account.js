// Shares the training app's Supabase session. Guest data never uploads implicitly.
const origin15 = "https://sxvmjdqpzbxsjcccqouy.supabase.co";
const returning = location.hash.includes("type=recovery");
const callbackError = location.hash.includes("error_description=");
const guestKey = "diario15-guest",
  guestMode = "diario15-guest-mode";
const client = supabase.createClient(origin15, window.diarioPublicKey);
let user = null,
  ready = false,
  snapshot = null,
  inFlight = null,
  queued = false,
  remoteConflict = false;
let status15 = "",
  training = null,
  authBusy = false,
  locked = false;
const guest = () => localStorage.getItem(guestMode) === "yes";
const label15 = () => (user ? user.email : "Visitante");
const accountButton = (op, label, cls = "wide") =>
  btn("acct:" + op, label, cls);
function state15(message) {
  status15 = message;
  const el = $("#syncNote");
  if (el) el.textContent = message;
}
function gate(mode = "login", msg = "") {
  ready = false;
  dialog.close();
  document.body.classList.add("signin");
  document.documentElement.classList.toggle("dark", db.dark);
  $("nav").replaceChildren();
  $("header div").hidden = true;
  const login = mode === "login",
    signup = mode === "signup",
    reset = mode === "reset",
    renew = mode === "renew";
  const title = login
    ? "Entre na sua conta"
    : signup
      ? "Criar conta"
      : reset
        ? "Recuperar senha"
        : "Nova senha";
  $("main").innerHTML =
    `<section class="hero"><img src="bowl.svg" alt=""><small>SEU DIÁRIO</small><h1>Refeições e treinos juntos.</h1></section>
 <form id="access" data-mode="${mode}" class="card"><h2>${title}</h2>
 <p>${reset ? "Enviaremos um link para definir uma nova senha." : renew ? "Escolha uma senha para a conta do diário e dos treinos." : "Use a mesma conta dos treinos. Seu diário será salvo neste navegador e sincronizado com o Supabase."}</p>
 ${renew ? "" : '<label>E-mail<input type="email" name="email" required autocomplete="email" placeholder="voce@exemplo.com"></label>'}
 ${reset ? "" : `<label>Senha<input type="password" required name="password" minlength="${login ? 1 : 8}" autocomplete="${login ? "current-password" : "new-password"}" placeholder="${login ? "Sua senha" : "Mínimo de 8 caracteres"}"></label>`}
 ${signup || renew ? '<label>Confirme a senha<input type="password" name="repeat" autocomplete="new-password" required></label>' : ""}
 <p role="status" id="feedback">${esc(msg)}</p>
 <button class="wide primary">${login ? "Entrar" : signup ? "Criar conta" : reset ? "Enviar link" : "Salvar senha"}</button>
 ${login ? accountButton("reset", "Esqueci minha senha", "quiet") : ""}</form>
 ${renew ? accountButton("logout", "Cancelar e sair") : login ? accountButton("signup", "Criar conta") : accountButton("login", "Voltar para entrar")}
 ${login ? accountButton("guest", "Continuar sem conta") + "<p>O modo visitante usa somente este navegador. Quem usa o mesmo perfil pode abrir esses dados.</p>" : ""}`;
}
async function access(form, f) {
  if (authBusy) return;
  const mode = form.dataset.mode,
    email = String(f.get("email") || "").trim(),
    password = f.get("password");
  const note = $("#feedback"),
    submit = form.querySelector(".primary");
  if (f.has("repeat") && f.get("repeat") !== password) {
    note.textContent = "As senhas precisam ser iguais.";
    return;
  }
  const redirectTo = new URL("./", document.baseURI).href;
  authBusy = submit.disabled = true;
  note.textContent = "Aguarde…";
  try {
    const { data, error } = await (mode === "reset"
      ? client.auth.resetPasswordForEmail(email, { redirectTo })
      : mode === "renew"
        ? client.auth.updateUser({ password })
        : mode === "signup"
          ? client.auth.signUp({
              email,
              password,
              options: { emailRedirectTo: redirectTo },
            })
          : client.auth.signInWithPassword({ email, password }));
    if (error) throw error;
    if (mode === "reset")
      return gate(
        "login",
        "Se o e-mail estiver cadastrado, confira a caixa de entrada e o spam.",
      );
    if (mode === "signup" && !data.session)
      return gate(
        "login",
        "Confira o e-mail para confirmar a conta antes de entrar.",
      );
    localStorage.removeItem(guestMode);
    location.replace(new URL("./", document.baseURI).href);
  } catch (err) {
    note.textContent =
      err.status === 429
        ? "Aguarde antes de tentar novamente."
        : !navigator.onLine
          ? "Conecte-se para acessar a conta."
          : mode === "login"
            ? "Confira o e-mail, a senha e a confirmação da conta."
            : mode === "renew"
              ? "Solicite um novo link ou escolha outra senha."
              : "Não foi possível concluir. Confira a conexão e os dados.";
  } finally {
    authBusy = submit.disabled = false;
  }
}
function payload(x) {
  const { days, profile, plan, templates, quiz, care } = x;
  return { days, profile, plan, templates, quiz, care };
}
function localPrefs(x) {
  const { dark, alerts, times, silent, push, expires } = x;
  return { dark, alerts, times, silent, push, expires };
}
function fresh() {
  return snapshot === localStorage.getItem(key);
}
function refreshTab() {
  ready = false;
  dialog.close();
  $("main").replaceChildren();
  location.reload();
}
function persist(changed = true) {
  if (!ready || locked) return false;
  if (!fresh()) {
    refreshTab();
    return false;
  }
  if (user && changed) db.dirty = true;
  try {
    const raw = JSON.stringify(db);
    localStorage.setItem(key, raw);
    snapshot = raw;
  } catch {
    toast("Espaço local insuficiente. Exporte uma cópia antes de sair.");
    return false;
  }
  if (user && changed) {
    state15("Alterações pendentes");
    void sync15();
  }
  return true;
}
function safeData(x) {
  if (!x || typeof x.days !== "object" || !x.profile || !Array.isArray(x.plan))
    throw Error("invalid");
  for (const [d, v] of Object.entries(x.days)) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(d) ||
      !Array.isArray(v.items) ||
      v.items.length !== 4 ||
      v.items.some(
        (a) => !Array.isArray(a) || a.some((f) => !foods.includes(f)),
      ) ||
      !Array.isArray(v.checks) ||
      !Number.isInteger(v.water) ||
      v.water < 0
    )
      throw Error("invalid");
  }
  for (const entry of Object.values(x.templates || {}))
    if (!entry.items.every((f) => foods.includes(f))) throw Error("invalid");
  if (
    x.quiz &&
    (![0, 1].includes(x.quiz.mode) ||
      ![0, 1, 2].includes(x.quiz.goal) ||
      (x.quiz.review && !/^\d{4}-\d{2}-\d{2}$/.test(x.quiz.review)))
  )
    throw Error("invalid");
  return payload(x);
}
function conflict() {
  remoteConflict = true;
  state15("Há outra versão. Abra Perfil para revisar.");
  if (tab === 3 && !dialog.open) render();
}
async function sync15() {
  if (!ready || !user || locked || remoteConflict) return;
  if (!navigator.onLine) {
    state15("Offline · dados neste aparelho");
    return;
  }
  if (inFlight) {
    queued = true;
    return inFlight;
  }
  const id = user.id;
  inFlight = (async () => {
    state15("Sincronizando…");
    try {
      if (!fresh()) return refreshTab();
      if (db.dirty) {
        const sent = snapshot;
        const { data, error } = await client.rpc("diario_save", {
          expected: db.rev || null,
          content: payload(db),
        });
        if (error?.code === "PT409") return conflict();
        if (error || !data) throw error;
        if (!ready || user?.id !== id || !fresh()) return;
        db.rev = data;
        db.dirty = sent !== snapshot;
        persist(false);
        if (db.dirty) queued = true;
      } else {
        const { data, error } = await client
          .from("diario_contas")
          .select("revision,payload")
          .eq("owner", id)
          .maybeSingle();
        if (error) throw error;
        if (!ready || user?.id !== id || !fresh()) return;
        if (data && data.revision !== db.rev) {
          if (db.dirty) return conflict();
          if (
            data.payload &&
            snapshot &&
            !document.body.classList.contains("signin") &&
            (dialog.open || tab === 1 || tab === 3)
          ) {
            state15("Versão nova disponível. Reabra o diário para atualizar.");
            return;
          }
          db = {
            ...empty(),
            ...localPrefs(db),
            ...(data.payload ? safeData(data.payload) : {}),
            rev: data.revision,
          };
          persist(false);
          if (!data.payload) dialog.close();
          if (!document.body.classList.contains("signin")) render();
        }
      }
      state15(db.dirty ? "Alterações pendentes" : "Sincronizado");
    } catch {
      state15("Sem sincronização · salvo neste dispositivo");
    }
  })();
  try {
    await inFlight;
  } finally {
    inFlight = null;
    if (queued) {
      queued = false;
      void sync15();
    }
  }
}
function accountCard() {
  return `<section class="card"><b class="wrap">${esc(label15())}</b><p id="syncNote">${esc(status15)}</p>
 ${
   user
     ? `${remoteConflict ? "<p>Uma edição ou exclusão foi feita em outro aparelho. Exporte os dados locais se quiser guardá-los antes de carregar a nuvem.</p>" + accountButton("reload", "Usar versão da nuvem") : accountButton("sync", "Sincronizar agora")}
 ${localStorage.getItem(guestKey) ? accountButton("importGuest", "Importar diário de visitante") : ""}
 ${accountButton("logout", "Sair da conta")}`
     : accountButton("login", "Entrar ou criar conta", "wide primary")
 }
 ${accountButton("export", "Exportar diário em JSON")}${accountButton("restore", "Restaurar cópia do diário")}
 <input type="file" accept=".json,application/json" hidden id="restoreFile">
 </section>`;
}
function exportFile() {
  const blob = new Blob(
    [JSON.stringify({ version: 1, diary: payload(db) }, null, 2)],
    { type: "application/json" },
  );
  const a = document.createElement("a");
  a.download = "meu-diario-" + stamp(0) + ".json";
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function restore(data) {
  try {
    const clean = safeData(data);
    if (
      !confirm(
        "Substituir os registros atuais pela cópia selecionada?" +
          (user ? " A cópia será sincronizada com sua conta." : ""),
      )
    )
      return false;
    db = { ...empty(), ...localPrefs(db), ...clean, rev: db.rev };
    save("Cópia restaurada.");
    return true;
  } catch {
    toast("Cópia incompatível. Seus registros foram preservados.");
    return false;
  }
}
async function signOut15(deleted = false) {
  if (
    !deleted &&
    db.dirty &&
    !confirm(
      "Há dados locais ainda não sincronizados. Sair remove essa cópia. Deseja sair mesmo assim?",
    )
  )
    return;
  if (!deleted && !(await disablePush())) return;
  const id = user?.id;
  locked = true;
  if (inFlight) await inFlight;
  authBusy = true;
  if (id) {
    localStorage.removeItem("diario15-user:" + id);
    if (deleted) localStorage.removeItem("sistema8-casa-v3:" + id);
  }
  localStorage.removeItem(guestMode);
  localStorage.setItem("guest-mode", "no");
  const out = await client.auth
    .signOut({ scope: "local" })
    .catch(() => ({ error: true }));
  if (out.error) {
    // The SDK can fail to revoke remotely while offline. Clear only this app's local session.
    localStorage.removeItem("sb-sxvmjdqpzbxsjcccqouy-auth-token");
  }
  ready = false;
  location.replace(new URL("./", document.baseURI).href);
}
async function eraseDiary() {
  if (!user) return true;
  if (!navigator.onLine || remoteConflict) {
    toast("Conecte-se e sincronize antes de apagar.");
    return false;
  }
  if (inFlight) await inFlight;
  if (!fresh() || db.dirty || remoteConflict) {
    toast("Sincronize antes de apagar.");
    return false;
  }
  locked = true;
  try {
    const { data, error } = await client.rpc("diario_save", {
      expected: db.rev || null,
      content: null,
    });
    if (error || !data) throw Error();
    db = { ...empty(), rev: data };
    locked = false;
    persist(false);
    return true;
  } catch {
    locked = false;
    dialog.close();
    toast("Não foi possível apagar na nuvem. Sincronize e tente novamente.");
    return false;
  }
}
async function removeAccount(form, f) {
  const note = $("#removeNote");
  if (!user || f.get("confirm") !== "EXCLUIR") return;
  const submit = form.querySelector(".primary");
  submit.disabled = true;
  try {
    if (!(await disablePush())) return;
    const { error } = await client.functions.invoke("diario-account", {
      body: { password: f.get("password"), confirm: "EXCLUIR" },
    });
    if (error) throw error;
    await signOut15(true);
  } catch {
    note.textContent =
      "A exclusão não foi confirmada. Confira a senha e a conexão.";
    submit.disabled = false;
  }
}
function accountAction(op) {
  switch (op) {
    case "guest":
      localStorage.setItem(guestMode, "yes");
      return enter15(null);
    case "signup":
    case "login":
    case "reset":
      if (ready && op === "login") {
        localStorage.removeItem(guestMode);
        return location.reload();
      }
      return gate(op);
    case "sync":
      return sync15().then(loadTraining);
    case "logout":
      return signOut15();
    case "delete":
      return modal(
        "Excluir conta",
        `<p>Esta ação é permanente. Exclui o acesso e os registros na nuvem do diário e dos treinos, incluindo fotos e medidas. Cópias exportadas e dados locais de outros dispositivos não são removidos.</p><form id="deleteAccount"><label>Senha atual<input required type="password" name="password" autocomplete="current-password"></label><label>Digite EXCLUIR<input required name="confirm" pattern="EXCLUIR"></label><p id="removeNote"></p><button class="wide primary">Excluir conta e dados</button></form>${btn("close", "Cancelar", "wide")}`,
      );
    case "reload":
      if (
        confirm(
          "Descartar a cópia deste aparelho e carregar a versão da nuvem?",
        )
      ) {
        localStorage.removeItem(key);
        location.reload();
      }
      break;
    case "export":
      return exportFile();
    case "restore": {
      const input = $("#restoreFile");
      input.onchange = async () => {
        try {
          const file = input.files[0];
          if (!file || file.size > 4000000) throw Error();
          const json = JSON.parse(await file.text());
          if (json.version !== 1) throw Error();
          restore(json.diary);
        } catch {
          toast("Selecione um arquivo JSON exportado pelo diário.");
        }
      };
      input.click();
      break;
    }
    case "importGuest":
      restore(JSON.parse(localStorage.getItem(guestKey)));
      break;
  }
}
async function loadTraining() {
  const id = user?.id;
  const local = JSON.parse(
    localStorage.getItem("sistema8-casa-v3" + (id ? ":" + id : "")) || "null",
  );
  training = local;
  if (id && navigator.onLine && !local?.pending) {
    const { data, error } = await client
      .from("workouts")
      .select("plan")
      .eq("owner", id)
      .maybeSingle();
    if (!error && user?.id === id) training = data?.plan || local;
  }
  if (ready && tab === 0) render();
}
function workout(n) {
  const t = training?.active12 ? training.twelve : training;
  if (!t?.start) return false;
  const k = Date.parse(stamp(n)) / 86400000 - t.start;
  return Boolean(t.logs?.[k]?.done && !t.logs[k].rest);
}
async function enter15(sessionUser) {
  user = sessionUser;
  key = user ? "diario15-user:" + user.id : guestKey;
  snapshot = localStorage.getItem(key);
  db = snapshot ? JSON.parse(snapshot) : empty();
  ready = true;
  if (user) {
    state15("Sincronizando…");
    await sync15();
  } else state15("Dados apenas neste navegador");
  if (!ready) return;
  document.body.classList.remove("signin");
  $("header div").hidden = false;
  render();
  void loadTraining();
  if (!db.quiz) quiz();
}
async function start15() {
  if (!localStorage.getItem("diario15-migrated")) {
    const legacy = localStorage.getItem("diario15-v1");
    if (legacy && !localStorage.getItem(guestKey))
      localStorage.setItem(guestKey, legacy);
    localStorage.setItem("diario15-migrated", "yes");
    localStorage.removeItem("diario15-v1");
  }
  document.body.classList.add("signin");
  $("main").innerHTML = "<p>Abrindo seu diário…</p>";
  const {
    data: { session },
  } = await client.auth.getSession();
  user = session?.user || null;
  if (returning && user) gate("renew");
  else if (user || guest()) await enter15(user);
  else
    gate(
      "login",
      callbackError ? "Link inválido ou vencido. Solicite um novo link." : "",
    );
  client.auth.onAuthStateChange((event, session) => {
    if (authBusy || locked || event === "INITIAL_SESSION") return;
    if ((session?.user?.id || null) !== (user?.id || null)) {
      if (user && !db.dirty)
        localStorage.removeItem("diario15-user:" + user.id);
      refreshTab();
    }
  });
}
window.addEventListener("storage", (e) => {
  if (
    ready &&
    user &&
    e.key === "sb-sxvmjdqpzbxsjcccqouy-auth-token" &&
    !e.newValue
  )
    return refreshTab();
  if (ready && (e.key === key || e.key === null) && !fresh()) {
    if (!e.newValue || !user) return refreshTab();
    // Give the writing tab time to commit its pending revision.
    if (JSON.parse(e.newValue).dirty) {
      ready = false;
      dialog.close();
      $("main").innerHTML = "<p>Atualizando o diário…</p>";
      setTimeout(() => location.reload(), 1500);
    } else refreshTab();
  }
});
window.addEventListener("pageshow", () => {
  if (ready && !fresh()) refreshTab();
});
window.addEventListener("online", () => {
  if (ready && user) sync15().then(loadTraining);
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && ready) {
    if (!fresh()) return refreshTab();
    if (user) void sync15();
    void loadTraining();
  }
});
