const $ = (s) => document.querySelector(s);
const api = "https://sxvmjdqpzbxsjcccqouy.supabase.co/functions/v1/diario-push";
const key = "diario15-v1";
const empty = () => ({
  days: {},
  profile: {},
  plan: [],
  dark: matchMedia("(prefers-color-scheme:dark)").matches,
  alerts: [],
});
let db = JSON.parse(localStorage.getItem(key)) || empty();
const meals = ["Café da manhã", "Almoço", "Lanche", "Jantar"];
const tabs = ["Hoje", "Plano", "Progresso", "Perfil"];
const foods =
  "Arroz integral cozido|Arroz tipo 1 cozido|Aveia em flocos|Pão francês|Pão de forma integral|Macarrão de trigo|Farinha de mandioca|Cuscuz de milho cozido|Milho verde em conserva|Biscoito de polvilho doce|Feijão carioca cozido|Feijão preto cozido|Lentilha cozida|Grão-de-bico|Ervilha em conserva|Alface crespa|Tomate com semente|Cenoura crua|Batata inglesa cozida|Batata doce cozida|Mandioca cozida|Abóbora cabotiá cozida|Brócolis cozido|Couve refogada|Abobrinha italiana cozida|Pepino|Beterraba cozida|Cebola|Couve-flor cozida|Berinjela cozida|Banana prata|Maçã Fuji|Laranja pera|Mamão formosa|Manga Tommy Atkins|Abacaxi|Melancia|Abacate|Morango|Uva Itália|Leite integral|Iogurte natural|Queijo minas frescal|Ovo de galinha cozido|Peito de frango grelhado|Patinho grelhado|Sardinha assada|Atum em óleo|Castanha-do-Brasil|Amendoim torrado".split(
    "|",
  );
const paths = [
  "M3 10l9-7 9 7v11h-7v-7h-4v7H3z",
  "M5 3h14v18H5z M9 8h6M9 12h6M9 16h4",
  "M4 20v-7m8 7V4m8 16V9",
  "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
  "M3 8h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM17 9h2a3 3 0 0 1 0 6h-2M7 3v2m5-2v2",
  "M2 12h20a10 9 0 0 1-20 0M6 9a6 6 0 0 1 12 0M13 12l8-9",
  "M12 7Q13 2 18 2Q17 7 12 7M12 8C-3 1 4 24 12 20C20 24 27 1 12 8Z",
  "M21 14A10 10 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z",
  "M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 2 4 0",
  "M12 2v20M2 12h20M5 5l14 14M5 19L19 5M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0",
  "M9 6l6 6-6 6",
  "M5 12h14M12 5v14",
  "M6 6l12 12M6 18L18 6",
];
const icon = (i) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="' +
  paths[i] +
  '"/></svg>';
const esc = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const btn = (action, label, cls = "") =>
  '<button type="button" class="' +
  cls +
  '" data-do="' +
  action +
  '">' +
  label +
  "</button>";
const date = (offset = 0) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d;
};
const stamp = (n) => date(n).toLocaleDateString("sv-SE");
const day = (n) =>
  db.days[stamp(n)] || {
    items: [[], [], [], []],
    checks: [],
    water: 0,
    train: false,
  };
let tab = 0,
  offset = 0,
  timer;
function toast(message) {
  clearTimeout(timer);
  $("output").textContent = message;
  timer = setTimeout(() => ($("output").textContent = ""), 4000);
}
function save(message) {
  try {
    localStorage.setItem(key, JSON.stringify(db));
  } catch {
    toast("Sem espaço para salvar. Os dados desta sessão podem se perder.");
    return;
  }
  render();
  if (message) toast(message);
}
function update(fn) {
  const entry = day(offset);
  fn(entry);
  db.days[stamp(offset)] = entry;
  save();
}
const range = Array.from({ length: 7 }, (_, i) => i - 6);
const weekday = (n) =>
  ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][date(n).getDay()];
function today() {
  const d = day(offset);
  const total = d.checks.filter(Boolean).length;
  return `${db.profile.nome ? `<p class="wrap">Olá, ${esc(db.profile.nome)}!</p>` : ""}<div class="week">${range.map((n) => btn("date:" + n, weekday(n) + "<b>" + date(n).getDate() + "</b>", n === offset ? "on" : "")).join("")}</div>
  <section class="hero"><img src="bowl.svg" alt=""><small>${offset ? weekday(offset).toUpperCase() + " · " + date(offset).toLocaleDateString("pt-BR") : "HOJE"} · ${total} DE 4 REGISTROS</small>
  <h1>${total === 4 ? "Dia registrado." : "O que vai no prato?"}</h1>
  ${btn(
    "meal:" +
      Math.max(
        0,
        meals.findIndex((_, i) => !d.checks[i]),
      ),
    total === 4 ? "Revisar dia" : "Escolher alimentos",
    "primary",
  )}</section>
  <div class="row"><h2>Refeições</h2>${btn("repeat", "Repetir ontem")}</div>
  <div class="grid">${meals.map((name, i) => btn("meal:" + i, `<span class="badge">${icon(i + 4)}</span><span class="wrap">${name}<small>${esc([d.checks[i], d.items[i].join(", ")].filter(Boolean).join(" · ") || "Adicionar alimentos")}</small></span>${icon(10)}`, "meal")).join("")}</div>
  <section class="card row"><div><b>Água</b><small> · ${d.water * 250} ml</small></div><div class="row">${btn("less", "−")}${btn("more", "+ 250 ml")}</div></section>
  <section class="card row"><b>Treino</b>${btn("train", d.train ? "Feito ✓" : "Marcar como feito", d.train ? "active" : "")}</section>
  <p>Registre o dia como foi. Tudo bem mudar de ideia.</p>`;
}
function plan() {
  return `<h1>Meu plano</h1><p>Registre as orientações do seu nutricionista. As anotações ficam disponíveis todos os dias.</p>
  <form id="plan">${meals.map((m, i) => `<label>${m}<textarea name="p${i}" rows="3" maxlength="1500" placeholder="Alimentos, porções e opções de troca">${esc(db.plan[i])}</textarea></label>`).join("")}
  <button class="primary wide">Salvar plano</button></form>`;
}
function progress() {
  const week = range.map((n) => day(n));
  return `<h1>Progresso</h1><p>Últimos 7 dias · ${date(-6).toLocaleDateString("pt-BR")} a ${date().toLocaleDateString("pt-BR")}</p>
  <section class="card"><b>Refeições registradas</b>
  <div class="chart">${week
    .map((d, i) => {
      const count = d.checks.filter(Boolean).length;
      return (
        "<div>" +
        count +
        '<i style="height:' +
        (count * 28 + 3) +
        'px"></i>' +
        weekday(i - 6) +
        "</div>"
      );
    })
    .join("")}</div>
  <small>Todos os registros contam, inclusive trocas e refeições puladas.</small></section>
  <div class="card row">Água registrada <b>${(week.reduce((a, d) => a + d.water, 0) / 4).toLocaleString("pt-BR")} L</b></div>
  <div class="card row">Dias com treino <b>${week.filter((d) => d.train).length}</b></div>
  <h2>Diário da semana</h2>${[...range]
    .reverse()
    .map((n) =>
      btn(
        "date:" + n,
        weekday(n) +
          " · " +
          date(n).getDate() +
          " — " +
          day(n).water * 250 +
          " ml " +
          icon(10),
        "wide",
      ),
    )
    .join("")}`;
}
function profile() {
  return `<h1>Perfil</h1><p>Preenchimento opcional. Os dados ficam neste navegador e podem ser vistos por quem usa o mesmo perfil do dispositivo.</p>
  <form id="profile">${[
    ["nome", "Como quer ser chamado?"],
    ["restricoes", "Restrições alimentares"],
    ["saude", "Observações de saúde"],
  ]
    .map(
      ([k, l]) =>
        `<label>${l}<input maxlength="240" name="${k}" value="${esc(db.profile[k])}"></label>`,
    )
    .join("")}
  <p>Confira os ingredientes de cada alimento. A busca não filtra alergias.</p><button class="wide primary">Salvar perfil</button></form>
  ${btn("alerts", "Meus lembretes", "wide")}
  <a href="https://sistema-8-semanas.vercel.app/" class="wide">Voltar ao Sistema de treinos</a>
  <h2>Privacidade</h2><p>O 15% não cria conta nem sincroniza seu diário. Limpar os dados do navegador também apaga os registros.</p>
  ${btn("erase", "Apagar dados do 15%", "wide danger")}
  <small>Alimentos com nomes adaptados da <a href="https://nepa.unicamp.br/wp-content/uploads/sites/27/2023/10/taco_4_edicao_ampliada_e_revisada.pdf" target="_blank" rel="noopener noreferrer">TACO · 4ª edição</a></small>`;
}
function render() {
  document.documentElement.classList.toggle("dark", db.dark);
  $('[data-do="alerts"]').innerHTML = icon(8);
  $('[data-do="theme"]').innerHTML = icon(db.dark ? 9 : 7);
  $("nav").innerHTML = tabs
    .map((t, i) => btn("tab:" + i, icon(i) + t))
    .join("");
  $("nav").children[tab].setAttribute("aria-current", "page");
  $("main").innerHTML = [today, plan, progress, profile][tab]();
}
const dialog = $("dialog");
function modal(title, body) {
  dialog.innerHTML =
    '<div class="row"><h2>' +
    title +
    "</h2>" +
    btn("close", icon(12)) +
    "</div>" +
    body;
  dialog.querySelector("button").ariaLabel = "Fechar";
  if (!dialog.open) dialog.showModal();
}
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
function edit(i) {
  const selectedDay = stamp(offset);
  const d = day(offset);
  const chosen = new Set(d.items[i]);
  let status = d.checks[i];
  modal(
    meals[i],
    `<p class="wrap">${esc(db.plan[i] || "Escolha os alimentos desta refeição.")}</p>
  ${db.profile.restricoes ? `<p class="wrap">Suas restrições · ${esc(db.profile.restricoes)}. Confira os ingredientes.</p>` : ""}
  <input type="search" id="search" aria-label="Buscar" placeholder="Buscar entre 50 alimentos">
  <div class="results"></div><div id="chosen" class="actions"></div>
  <small>Como foi a refeição?</small><div id="checks" class="actions"></div>
  <button class="wide primary" id="done">Salvar refeição</button>`,
  );
  const refresh = () => {
    const query = normalize($("#search").value.trim());
    $(".results").innerHTML =
      foods
        .map((f, j) =>
          normalize(f).includes(query)
            ? btn(
                "food:" + j,
                f + (chosen.has(f) ? " ✓" : " +"),
                chosen.has(f) ? "active" : "",
              )
            : "",
        )
        .join("") || "<p>Nenhum resultado. Tente outro nome.</p>";
    $("#chosen").innerHTML = [...chosen]
      .map((f) => btn("food:" + foods.indexOf(f), esc(f) + " ×"))
      .join("");
    $("#checks").innerHTML = ["Feita", "Troquei", "Pulei"]
      .map((f) => btn("check:" + f, f, status === f ? "active" : ""))
      .join("");
  };
  $("#search").oninput = refresh;
  dialog.onclick = (e) => {
    const [op, v] = (e.target.closest("button")?.dataset.do || "").split(":");
    if (op === "food") {
      const f = foods[v];
      chosen.has(f) ? chosen.delete(f) : chosen.add(f);
    } else if (op === "check") status = status === v ? "" : v;
    else return;
    refresh();
  };
  $("#done").onclick = () => {
    dialog.close();
    d.items[i] = [...chosen];
    d.checks[i] = status || "";
    db.days[selectedDay] = d;
    save();
  };
  refresh();
}
dialog.onclose = () => (dialog.onclick = null);
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  if (e.target.id === "alerts") return enable(f);
  if (e.target.id === "profile") db.profile = Object.fromEntries(f);
  if (e.target.id === "plan") db.plan = meals.map((_, i) => f.get("p" + i));
  save("Alterações salvas.");
});
document.addEventListener("click", async (e) => {
  const [op, value] = (e.target.closest("button")?.dataset.do || "").split(":");
  const i = Number(value);
  switch (op) {
    case "close":
      dialog.close();
      break;
    case "theme":
      db.dark = !db.dark;
      document.documentElement.classList.toggle("dark", db.dark);
      $('[data-do="theme"]').innerHTML = icon(db.dark ? 9 : 7);
      try {
        localStorage.setItem(key, JSON.stringify(db));
      } catch {
        toast("Tema temporário.");
      }
      break;
    case "tab":
    case "date":
      tab = op === "tab" ? i : 0;
      offset = op === "date" ? i : 0;
      render();
      scrollTo(0, 0);
      break;
    case "meal":
      edit(i);
      break;
    case "more":
      update((d) => d.water++);
      break;
    case "less":
      update((d) => (d.water = Math.max(0, d.water - 1)));
      break;
    case "train":
      update((d) => (d.train = !d.train));
      break;
    case "repeat": {
      const previous = day(offset - 1);
      if (!previous.items.some((a) => a.length))
        return toast("Nenhum alimento no dia anterior.");
      update(
        (d) =>
          (d.items = d.items.map((a, j) => [
            ...new Set([...a, ...previous.items[j]]),
          ])),
      );
      toast("Alimentos adicionados. Marcações preservadas.");
      break;
    }
    case "testNotification":
      try {
        if (
          !("Notification" in window) ||
          (Notification.permission === "default"
            ? await Notification.requestPermission()
            : Notification.permission) !== "granted"
        )
          throw Error();
        const reg = await worker;
        await reg.showNotification("15%", {
          body: "Seu aviso de teste chegou.",
          tag: "diario15-test",
        });
        $("#message").textContent =
          "Teste local solicitado. Confira as notificações do aparelho.";
      } catch {
        if ($("#message"))
          $("#message").textContent =
            "Permita notificações nas configurações. No iPhone, abra o app pela Tela de Início.";
      }
      break;
    case "alerts":
      alerts();
      break;
    case "erase":
      modal(
        "Apagar o diário?",
        `<p>Isso remove perfil, plano, lembretes e todos os registros locais do 15%. Os treinos do sistema anterior são independentes.</p>${btn("confirm", "Apagar definitivamente", "danger wide")}${btn("close", "Cancelar", "wide")}`,
      );
      break;
    case "confirm":
      if ((db.push || db.expires) && !(await disablePush())) {
        modal(
          "Servidor indisponível",
          "<p>Não foi possível confirmar a remoção no servidor. Você pode apagar o diário local agora. A inscrição remota expira em até 90 dias.</p>" +
            btn(
              "localErase",
              "Apagar apenas neste dispositivo",
              "danger wide",
            ) +
            btn("close", "Cancelar", "wide"),
        );
        return;
      }
    // Após cancelar o push, faça a mesma limpeza local.
    case "localErase":
      if (db.push)
        worker
          .then((reg) => reg?.pushManager?.getSubscription())
          .then((sub) => sub?.unsubscribe())
          .catch(() => {});
      localStorage.removeItem(key);
      db = empty();
      tab = offset = 0;
      dialog.close();
      render();
      toast("Diário apagado.");
      break;
  }
});
const reminders = [
  "Escolher alimentos",
  "Registrar refeição",
  "Pausa para água",
  "Revisar o dia",
  "Revisão de domingo",
];
const times = ["08:00", "12:30", "15:00", "20:00", "09:00"];
const worker =
  "serviceWorker" in navigator
    ? navigator.serviceWorker.register("./sw.js").catch(() => null)
    : Promise.resolve(null);
function alerts() {
  modal(
    "Lembretes",
    `<p>Escolha os horários locais. Com push, a inscrição do navegador, o fuso e os horários vão ao servidor. O diário fica aqui.</p>
  <form id="alerts">${reminders.map((name, i) => `<div class="row"><label><input name="a${i}" type="checkbox" ${db.alerts[i] ? "checked" : ""}> ${name}</label><input aria-label="Horário de ${name}" type="time" required name="t${i}" value="${db.times?.[i] || times[i]}"></div>`).join("")}
  <label><input type="checkbox" name="silent" ${db.silent ? "checked" : ""}> Modo silencioso · pausar tudo</label>
  <label><input type="checkbox" name="push" ${db.push ? "checked" : ""}> Receber com o app fechado</label>
  <p>No iPhone, adicione o 15% à Tela de Início pelo menu Compartilhar e abra pelo ícone para receber notificações.</p>
  ${btn("testNotification", "Testar notificação local", "wide")}
  <p id="message" role="status">${db.silent ? "Lembretes pausados." : db.push ? "Push configurado por 90 dias. Salve novamente para renovar." : "Avisos apenas com o app aberto."}</p>
  <button class="primary wide">Salvar lembretes</button></form>`,
  );
}
async function disablePush() {
  if (!db.push && !db.expires) return true;
  try {
    const reg = await worker;
    if (!reg) throw Error();
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      const result = await fetch(api + "/remove", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sub }),
      });
      if (!result.ok) throw Error();
      await sub.unsubscribe();
    }
    db.push = false;
    db.expires = null;
    return true;
  } catch {
    modal(
      "Não foi possível desativar",
      "<p>Reconecte o dispositivo para cancelar a inscrição e tente de novo.</p>" +
        btn("close", "Voltar"),
    );
    return false;
  }
}
async function enable(f) {
  const schedule = times.map((_, i) =>
    f.has("a" + i) ? f.get("t" + i) : null,
  );
  const silent = f.has("silent");
  if (f.has("push") && !silent && !schedule.some(Boolean)) {
    $("#message").textContent =
      "Selecione ao menos um horário para ativar o envio.";
    return;
  }
  const push = f.has("push") && !silent && schedule.some(Boolean);
  const submit = $("#alerts .primary");
  submit.disabled = true;
  try {
    if (push) {
      if (
        !("PushManager" in window) ||
        !("Notification" in window) ||
        (Notification.permission === "default"
          ? await Notification.requestPermission()
          : Notification.permission) !== "granted"
      )
        throw Error("Permissão indisponível.");
      const reg = await worker;
      if (!reg?.active) throw Error("Aguarde a instalação do aplicativo.");
      const cfg = await (
        await fetch(api + "/key", { cache: "no-store" })
      ).json();
      if (!cfg.key) throw Error();
      const sub =
        (await reg.pushManager.getSubscription()) ||
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: cfg.key,
        }));
      const res = await fetch(api + "/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sub,
          schedule,
          zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      });
      if (!res.ok) throw Error();
      db.expires = Date.parse((await res.json()).expires);
    } else if (!(await disablePush())) return;
    Object.assign(db, {
      alerts: schedule,
      times: times.map((_, i) => f.get("t" + i)),
      silent,
      push,
    });
    dialog.close();
    lastMinute = "";
    save(
      silent
        ? "Lembretes pausados."
        : push
          ? "Push configurado por 90 dias. Salve novamente para renovar."
          : "Preferências salvas para o app aberto.",
    );
  } catch {
    if ($("#message"))
      $("#message").textContent =
        "Push indisponível. Confira a conexão, a permissão e o servidor ou desmarque “Receber com o app fechado” para salvar avisos locais.";
  } finally {
    submit.disabled = false;
  }
}
let lastMinute = "",
  opened = stamp(0);
function tick() {
  const now = new Date();
  const hhmm = now.toTimeString().slice(0, 5);
  if (opened !== stamp(0) && !dialog.open && tab === 0) {
    opened = stamp(0);
    offset = 0;
    render();
  }
  if (
    db.push &&
    (db.expires <= Date.now() ||
      !("Notification" in window) ||
      Notification.permission !== "granted")
  ) {
    db.push = false;
    toast("Reative os lembretes para receber com o app fechado.");
  }
  if (
    db.silent ||
    db.push ||
    hhmm === lastMinute ||
    document.hidden ||
    dialog.open
  )
    return;
  lastMinute = hhmm;
  const due = reminders.filter(
    (_, i) => db.alerts[i] === hhmm && (i !== 4 || now.getDay() === 0),
  );
  if (due.length) toast("Quando puder · " + due.join(" · "));
}
render();
setInterval(tick, 15000);
document.addEventListener("visibilitychange", tick);
