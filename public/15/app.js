const $ = (s) => document.querySelector(s);
const api = "https://sxvmjdqpzbxsjcccqouy.supabase.co/functions/v1/diario-push";
let key = null;
const empty = () => ({
  days: {},
  profile: {},
  plan: [],
  dark: matchMedia("(prefers-color-scheme:dark)").matches,
  alerts: [],
});
let db = empty();
const meals = ["Café da manhã", "Almoço", "Lanche", "Jantar"];
const tabs = ["Hoje", "Plano", "Histórico", "Perfil"];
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
  if (!persist()) return;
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
const modes = ["Diário livre", "Plano do nutricionista"];
const units = [
  "g",
  "ml",
  "unidade(s)",
  "colher(es)",
  "xícara(s)",
  "fatia(s)",
  "porção(ões)",
];
function review() {
  const dateKey = db.quiz?.review;
  if (!dateKey) return "Sem data de revisão";
  const days = Math.round(
    (Date.parse(dateKey) - Date.parse(stamp(0))) / 86400000,
  );
  const label =
    days < 0
      ? "Hora de rever o plano"
      : days === 0
        ? "Revisão hoje"
        : days === 1
          ? "Revisão amanhã"
          : "Revisão em " + days + " dias";
  return label + " · " + dateKey.split("-").reverse().join("/");
}
const defaultTimes = ["07:30", "12:30", "16:00", "19:30"];
const timeOf = (i) => db.quiz?.hours?.[i] || defaultTimes[i];
const dish = (i) => `<span class="dish food${i}" aria-hidden="true"></span>`;
let setupOpen = false,
  section = "",
  draft = null;
const bioFields = [
  ["idade", "Idade (anos)", 1],
  ["sexo", "Sexo", ["Feminino", "Masculino", "Outro", "Prefiro não informar"]],
  [
    "atividade",
    "Nível de atividade",
    ["Pouco ativo", "Leve", "Moderado", "Intenso", "Variável"],
  ],
  [
    "rotina",
    "Rotina",
    ["Diurna", "Noturna", "Turnos alternados", "Horários flexíveis"],
  ],
];
const measures = [
  ["altura", "Altura (cm)", 0.1],
  ["peso", "Peso (kg)", 0.1],
  ["cintura", "Cintura (cm)", 0.1],
  ["pescoco", "Pescoço (cm)", 0.1],
  ["quadril", "Quadril (cm)", 0.1],
];
const careChoices = [
  "Nenhuma dessas situações",
  "Gestação",
  "Amamentação",
  "Histórico de transtorno alimentar",
  "Mais de uma dessas situações",
  "Prefiro não informar",
];
const adult = (age) =>
  /^\d{2,3}$/.test(String(age)) && Number(age) >= 18 && Number(age) <= 125;
function careNotice(p) {
  const height = Number(p.altura) / 100;
  const low =
    height > 0 &&
    Number(p.peso) > 0 &&
    Number(p.peso) / (height * height) < 18.5;
  const special = careChoices.slice(1, 5).includes(p.cuidado);
  return low || special || String(p.saude || "").trim()
    ? '<section class="card" role="status"><b>Orientação profissional</b><p>Converse com um profissional de saúde antes de alterar sua alimentação. Este diário não faz diagnóstico nem prescreve emagrecimento.</p></section>'
    : "";
}
const foodGroups = [
  [
    "Leite e derivados",
    [40, 41, 42],
    ["leite", "lactose", "laticinios", "proteina do leite"],
  ],
  ["Ovo", [43], ["ovos", "ovo"]],
  ["Trigo", [3, 4, 5], ["trigo"]],
  ["Glúten", [2, 3, 4, 5], ["gluten"]],
  ["Peixes", [46, 47], ["peixe", "peixes"]],
  ["Amendoim", [49], ["amendoim"]],
  ["Castanhas", [48], ["castanha", "castanhas", "castanha do para"]],
  [
    "Carnes e peixes",
    [44, 45, 46, 47],
    ["carnes e peixes", "vegetariano", "vegetariana"],
  ],
  ["Origem animal", [40, 41, 42, 43, 44, 45, 46, 47], ["vegano", "vegana"]],
];
const foodKey = (x) => normalize(String(x)).trim().replace(/[- ]+/g, " ");
function exclusions(p) {
  const list = new Set(String(p.filtros || "").split(","));
  const terms = [
    p.restricoes,
    p.alergias,
    ...String(p.preferencias || "")
      .split(/[,;]/)
      .filter((x) => /^(vegetarian[ao]|vegan[ao])$/.test(foodKey(x))),
  ]
    .map((x) => x || "")
    .join(",")
    .split(/[,;\n]|\s+e\s+/i)
    .map(foodKey)
    .filter(Boolean);
  const blocked = new Set();
  foodGroups.forEach(([name, idx, aliases], i) => {
    if (
      list.has(String(i)) ||
      terms.some((t) => aliases.includes(t) || t === foodKey(name))
    )
      for (const n of idx) blocked.add(foods[n]);
  });
  for (const f of foods)
    if (
      terms.some(
        (t) =>
          t.length >= 3 && (" " + foodKey(f) + " ").includes(" " + t + " "),
      )
    )
      blocked.add(f);
  return blocked;
}
function filterFields(p) {
  const list = String(p.filtros || "").split(",");
  return (
    '<fieldset class="foodRules"><legend>Ocultar da lista de alimentos</legend>' +
    foodGroups
      .map(
        ([label], i) =>
          `<label><input type="checkbox" name="bloqueio" value="${i}" ${list.includes(String(i)) ? "checked" : ""}> ${label}</label>`,
      )
      .join("") +
    "</fieldset><p>Use os grupos para filtrar. Também reconhecemos alguns nomes em restrições e alergias, separados por vírgulas. O filtro não verifica receitas nem contaminação cruzada. Confira os rótulos.</p>"
  );
}
function readCare(data) {
  const values = Object.fromEntries(data);
  delete values.bloqueio;
  values.filtros = data.getAll("bloqueio").join(",");
  return values;
}
const health = [
  ["cuidado", "Alguma destas situações se aplica a você?", careChoices],
  ["alergias", "Alergias e intolerâncias"],
  ["saude", "Condições de saúde e cuidados"],
  ["objetivo", "O que deseja acompanhar no diário?"],
];
const extraFields = [...bioFields, ...measures, ...health];
function profileInputs(fields, p) {
  return fields
    .map(([k, label, t]) => {
      const v = esc(p[k]);
      if (k === "idade")
        return `<label>Idade em anos · obrigatório<input type="number" name="idade" required min="18" max="125" step="1" inputmode="numeric" value="${v}"></label><small>Uso exclusivo para pessoas com 18 anos ou mais.</small>`;
      if (k === "cuidado")
        return `<label>${label}<select required name="cuidado"><option value="">Selecione uma resposta</option>${careChoices.map((c) => `<option ${c === p.cuidado ? "selected" : ""}>${c}</option>`).join("")}</select></label>`;
      return (
        "<label>" +
        label +
        (Array.isArray(t)
          ? '<select name="' +
            k +
            '"><option value="">Não informado</option>' +
            t
              .map(
                (x) =>
                  "<option " +
                  (x === p[k] ? "selected" : "") +
                  ">" +
                  x +
                  "</option>",
              )
              .join("") +
            "</select>"
          : '<input name="' +
            k +
            '" value="' +
            v +
            '" ' +
            (t
              ? 'type="number" min="' +
                t +
                '" max="' +
                (k === "idade" ? 125 : 999) +
                '" step="' +
                t +
                '" inputmode="' +
                (t === 1 ? "numeric" : "decimal") +
                '"'
              : 'maxlength="240"') +
            ' placeholder="Opcional">') +
        "</label>"
      );
    })
    .join("");
}
function personalSummary(p) {
  const rows = [
    ["nome", "Nome"],
    ...extraFields,
    ["preferencias", "Preferências"],
    ["restricoes", "Restrições"],
  ].filter(([k]) => p[k]);
  return rows.length
    ? '<details class="card wrap"><summary>Meus dados · ' +
        rows.length +
        " respostas</summary>" +
        rows
          .map(
            ([k, label]) => "<p>" + label + " · <b>" + esc(p[k]) + "</b></p>",
          )
          .join("") +
        "</details>"
    : "";
}
// TACO 4ª ed., por 100 g (traços arredondados a zero) ou leite UHT Italac por 100 ml.
// Energia, proteína, carboidrato, lipídios.
const composition = {
  "Arroz integral cozido": [124.0, 2.6, 25.8, 1.0],
  "Arroz tipo 1 cozido": [128.0, 2.5, 28.1, 0.2],
  "Aveia em flocos": [394.0, 13.9, 66.6, 8.5],
  "Pão francês": [300.0, 8.0, 58.6, 3.1],
  "Pão de forma integral": [253.0, 9.4, 49.9, 3.7],
  "Macarrão de trigo": [371.0, 10.0, 77.9, 1.3],
  "Farinha de mandioca": [361.0, 1.6, 87.9, 0.3],
  "Cuscuz de milho cozido": [113.0, 2.2, 25.3, 0.7],
  "Milho verde em conserva": [98.0, 3.2, 17.1, 2.4],
  "Biscoito de polvilho doce": [438.0, 1.3, 80.5, 12.2],
  "Feijão carioca cozido": [76.0, 4.8, 13.6, 0.5],
  "Feijão preto cozido": [77.0, 4.5, 14.0, 0.5],
  "Lentilha cozida": [93.0, 6.3, 16.3, 0.5],
  "Grão-de-bico": [355.0, 21.2, 57.9, 5.4],
  "Ervilha em conserva": [74.0, 4.6, 13.4, 0.4],
  "Alface crespa": [11.0, 1.3, 1.7, 0.2],
  "Tomate com semente": [15.0, 1.1, 3.1, 0.2],
  "Cenoura crua": [34.0, 1.3, 7.7, 0.2],
  "Batata inglesa cozida": [52.0, 1.2, 11.9, 0.0],
  "Batata doce cozida": [77.0, 0.6, 18.4, 0.1],
  "Mandioca cozida": [125.0, 0.6, 30.1, 0.3],
  "Abóbora cabotiá cozida": [48.0, 1.4, 10.8, 0.7],
  "Brócolis cozido": [25.0, 2.1, 4.4, 0.5],
  "Couve refogada": [90.0, 1.7, 8.7, 6.6],
  "Abobrinha italiana cozida": [15.0, 1.1, 3.0, 0.2],
  Pepino: [10.0, 0.9, 2.0, 0.0],
  "Beterraba cozida": [32.0, 1.3, 7.2, 0.1],
  Cebola: [39.0, 1.7, 8.9, 0.1],
  "Couve-flor cozida": [19.0, 1.2, 3.9, 0.3],
  "Berinjela cozida": [19.0, 0.7, 4.5, 0.1],
  "Banana prata": [98.0, 1.3, 26.0, 0.1],
  "Maçã Fuji": [56.0, 0.3, 15.2, 0.0],
  "Laranja pera": [37.0, 1.0, 8.9, 0.1],
  "Mamão formosa": [45.0, 0.8, 11.6, 0.1],
  "Manga Tommy Atkins": [51.0, 0.9, 12.8, 0.2],
  Abacaxi: [48.0, 0.9, 12.3, 0.1],
  Melancia: [33.0, 0.9, 8.1, 0.0],
  Abacate: [96.0, 1.2, 6.0, 8.4],
  Morango: [30.0, 0.9, 6.8, 0.3],
  "Uva Itália": [53.0, 0.7, 13.6, 0.2],
  "Leite integral": [60, 2.9, 5, 3],
  "Iogurte natural": [51.0, 4.1, 1.9, 3.0],
  "Queijo minas frescal": [264.0, 17.4, 3.2, 20.2],
  "Ovo de galinha cozido": [146.0, 13.3, 0.6, 9.5],
  "Peito de frango grelhado": [159.0, 32.0, 0.0, 2.5],
  "Patinho grelhado": [219.0, 35.9, 0.0, 7.3],
  "Sardinha assada": [164.0, 32.2, 0.0, 3.0],
  "Atum em óleo": [166.0, 26.2, 0.0, 6.0],
  "Castanha-do-Brasil": [643.0, 14.5, 15.1, 63.5],
  "Amendoim torrado": [606.0, 22.5, 18.7, 54.0],
};
const refUnit = (f) => (f === "Leite integral" ? "ml" : "g");
const qty = (x) => Number(String(x ?? "").replace(",", "."));
const preparation = {
  "Macarrão de trigo": "peso seco, antes de cozinhar",
  "Grão-de-bico": "peso seco, antes de cozinhar",
  "Farinha de mandioca": "crua",
  "Milho verde em conserva": "drenado",
  "Ervilha em conserva": "drenada",
  "Peito de frango grelhado": "sem pele",
  "Patinho grelhado": "sem gordura aparente",
  "Amendoim torrado": "salgado",
};
function breakdown(entries, compact = false) {
  if (!entries.length) return "";
  const sum = [0, 0, 0, 0],
    missing = [],
    notes = new Set();
  for (const [f, a] of entries) {
    const mass = qty(a?.unit === refUnit(f) ? a?.value : a?.equiv);
    if (!(
      mass > 0 &&
      Number.isFinite(mass) &&
      qty(a?.value) > 0 &&
      Object.hasOwn(composition, f)
    )) {
      missing.push(f);
      continue;
    }
    composition[f].forEach((n, i) => (sum[i] += (n * mass) / 100));
    if (preparation[f]) notes.add(f + " · " + preparation[f]);
  }
  const fmt = (n) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
  if (compact)
    return (
      '<span class="nutrition">' +
      (missing.length === entries.length
        ? "Sem porção de referência"
        : (missing.length ? "Parcial · " : "≈ ") + fmt(sum[0]) + " kcal") +
      "</span>"
    );
  return (
    '<div class="nutrition">' +
    (missing.length < entries.length
      ? "<strong>" +
        (missing.length ? "Parcial · " : "≈ ") +
        fmt(sum[0]) +
        ' kcal</strong><div class="macro">' +
        ["Proteína", "Carboidratos", "Gordura"]
          .map(
            (l, i) => "<span>" + l + "<b>" + fmt(sum[i + 1]) + " g</b></span>",
          )
          .join("") +
        "</div>"
      : "") +
    (missing.length
      ? "<p>Sem estimativa para os itens sem peso ou volume de referência · " +
        esc(missing.join(", ")) +
        ".</p>"
      : "") +
    [...notes].map((s) => "<small>" + esc(s) + "</small>").join("") +
    "</div>"
  );
}
const pairs = (items, amounts) => items.map((f) => [f, amounts?.[f]]);
function daySummary(d) {
  const list = d.items.flatMap((items, i) =>
    d.checks[i] === "Pulei" ? [] : pairs(items, d.amounts?.[i]),
  );
  if (!list.length)
    return `<section class="card"><b>Nutrição de hoje</b><p>As calorias e os nutrientes aparecem aqui quando você registra refeições com porções.</p>${btn("tab:0", "Escolher alimentos")}</section>`;
  return (
    '<section class="card" id="dailyNutrition"><b>Nutrição de hoje</b>' +
    breakdown(list) +
    "<small>Porções registradas, exceto refeições puladas. TACO 4ª ed. e leite integral UHT Italac. Valores variam conforme o preparo e a marca.</small></section>"
  );
}
function favorites(i) {
  const items = db.quiz?.favorites?.[i];
  return Array.isArray(items) ? foods.filter((f) => items.includes(f)) : [];
}
function recentFoods(i, dayKey) {
  const history = Object.keys(db.days)
    .filter((k) => k < dayKey)
    .sort()
    .reverse()
    .slice(0, 14);
  const counts = new Map();
  for (const k of history) {
    const d = db.days[k];
    if (d.checks[i] === "Pulei") continue;
    for (const f of d.items[i]) counts.set(f, (counts.get(f) || 0) + 1);
  }
  return [...counts.keys()]
    .sort((a, b) => counts.get(b) - counts.get(a))
    .slice(0, 5);
}
function quizComplete() {
  const q = db.quiz;
  return (
    q?.version === 5 &&
    adult(db.profile.idade) &&
    careChoices.includes(db.profile.cuidado) &&
    [0, 1].includes(q.mode) &&
    Array.isArray(q.hours) &&
    q.hours.length === meals.length &&
    Array.isArray(q.favorites) &&
    q.favorites.length === meals.length &&
    meals.every(
      (_, i) =>
        /^([01]\d|2[0-3]):[0-5]\d$/.test(q.hours[i]) &&
        Array.isArray(q.favorites[i]) &&
        q.favorites[i].every((f) => foods.includes(f)),
    ) &&
    Object.hasOwn(q, "review") &&
    (q.review === "" ||
      (/^\d{4}-\d{2}-\d{2}$/.test(q.review) &&
        Number.isFinite(Date.parse(q.review)))) &&
    [
      "nome",
      "preferencias",
      "restricoes",
      ...extraFields.map(([k]) => k),
    ].every((k) => typeof db.profile?.[k] === "string")
  );
}
function quiz(n = 0) {
  if (!draft)
    draft = {
      favorites: meals.map((_, i) => favorites(i)),
      extra: { ...db.profile },
      mode: db.quiz?.mode ?? null,
      goal: 0,
      nome: db.profile.nome || "",
      restricoes: db.profile.restricoes || "",
      preferencias: db.profile.preferencias || "",
      hours: meals.map((_, i) => timeOf(i)),
      review: db.quiz?.review ?? stamp(14),
    };
  setupOpen = true;
  document.body.classList.add("onboarding");
  $("header div").hidden = true;
  $("nav").replaceChildren();
  const blocked = exclusions({ ...draft.extra, restricoes: draft.restricoes });
  if (n === 6)
    draft.favorites = draft.favorites.map((items) =>
      items.filter((f) => !blocked.has(f)),
    );
  const steps = [
    [
      "Como quer organizar suas refeições?",
      db.quiz && !quizComplete()
        ? "Para acessar o diário, revise as oito etapas. Mantivemos suas respostas anteriores."
        : "Escolha o formato do seu diário.",
      profileInputs(bioFields.slice(0, 1), draft.extra) +
        modes
          .map(
            (m, i) =>
              `<button type="button" class="choice" data-mode="${i}" aria-pressed="${draft.mode === i}"><b>${m}</b><small>${i ? "Guarde o cardápio e as porções que seu nutricionista indicou." : "Escolha os alimentos e registre suas refeições ao longo do dia."}</small></button>`,
          )
          .join(""),
    ],
    [
      "O que costuma ir no seu prato?",
      "Use estes campos para lembrar suas preferências ao escolher os alimentos. Todos são opcionais.",
      `<label>Como quer ser chamado?<input name="nome" autocomplete="given-name" maxlength="60" placeholder="Seu nome" value="${esc(draft.nome)}"></label><label>Preferências alimentares<input name="preferencias" maxlength="240" placeholder="Ex. comida caseira, vegetariana" value="${esc(draft.preferencias)}"></label><label>Alimentos que evita<input name="restricoes" maxlength="240" placeholder="Ex. leite, amendoim" value="${esc(draft.restricoes)}"></label><p>Confira sempre os ingredientes. A busca não verifica alergias.</p>`,
    ],
    [
      "Como é seu dia?",
      "Ajuste os horários que aparecem no diário. Você pode mudar depois.",
      meals
        .map(
          (m, i) =>
            `<div class="row slot">${dish(i)}<label for="h${i}">${m}</label><input required id="h${i}" name="h${i}" type="time" value="${esc(draft.hours[i])}"></div>`,
        )
        .join(""),
    ],
    [
      "Qual é a sua rotina?",
      "Dados opcionais. As respostas ficam no aparelho e sincronizam com sua conta. Você pode apagá-las no Perfil.",
      profileInputs(bioFields.slice(1), draft.extra),
    ],
    [
      "Quer guardar suas medidas?",
      "Etapa opcional para consulta pessoal. Não usamos as medidas para prescrever porções ou prever mudanças corporais.",
      '<div class="measures">' +
        profileInputs(measures, draft.extra) +
        "</div>",
    ],
    [
      "Quais cuidados quer lembrar?",
      "Você pode escolher não informar. As respostas são salvas na conta. A triagem não substitui uma consulta.",
      profileInputs(health, draft.extra) + filterFields(draft.extra),
    ],
    [
      "O que gosta de comer em cada refeição?",
      "Escolha seus favoritos. Eles vão aparecer primeiro quando você montar o prato. Você pode deixar em branco.",
      meals
        .map(
          (m, i) =>
            `<section class="picks"><b>${m}</b><select aria-label="Adicionar favorito ao ${m}" data-pick="${i}"><option value="">Adicionar alimento…</option>${foods.map((f, j) => (blocked.has(f) ? "" : `<option value="${j}">${esc(f)}</option>`)).join("")}</select><div class="chips" id="fav${i}"></div></section>`,
        )
        .join(""),
    ],
    [
      "Tudo certo para começar?",
      "Confira as respostas. A data serve para rever a rotina, sem previsão de mudança corporal.",
      `${careNotice(draft.extra)}${personalSummary({ ...draft.extra, ...draft })}<section class="card"><b>${modes[draft.mode] || ""}</b>${meals.map((m, i) => `<div class="row recap"><span>${m}</span><b>${esc(draft.hours[i])}</b></div><small class="wrap">${esc(draft.favorites[i].join(", "))}</small>`).join("")}</section><label>Data da revisão (opcional)<input type="date" id="review" name="review" min="${stamp(0)}" value="${draft.review >= stamp(0) ? esc(draft.review) : ""}"></label>`,
    ],
  ];
  const [title, copy, fields] = steps[n];
  $("main").innerHTML =
    `<form id="setup" class="quiz"><div class="row"><small>SEU PLANO · ${n + 1} DE ${steps.length}</small>${quizComplete() ? btn("cancelQuiz", "Cancelar", "quiet") : accountButton("logout", "Sair", "quiet")}</div><progress value="${n + 1}" max="${steps.length}"></progress><h1>${title}</h1><p>${copy}</p>${fields}<div class="actions">${n ? btn("previous", "Voltar") : ""}<button class="primary" ${!n && draft.mode === null ? "disabled" : ""}>${n === steps.length - 1 ? "Confirmar e concluir" : "Continuar"}</button></div></form>`;
  const form = $("#setup");
  if ([1, 3, 4, 6].includes(n)) {
    const next = form.querySelector(".primary");
    const updateNext = () => {
      const answered =
        n === 6
          ? draft.favorites.some((x) => x.length)
          : [...new FormData(form).values()].some((x) => x.trim());
      next.textContent = answered
        ? "Continuar"
        : n === 6
          ? "Continuar sem favoritos"
          : "Prefiro não informar";
    };
    form.oninput = updateNext;
    form.onchange = updateNext;
    form.addEventListener("click", () => queueMicrotask(updateNext));
    updateNext();
  }
  if (n === 6) {
    const paint = (i) => {
      const box = $("#fav" + i);
      box.replaceChildren();
      for (const f of draft.favorites[i]) {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = f + " ×";
        b.setAttribute("aria-label", "Remover " + f);
        b.onclick = () => {
          draft.favorites[i] = draft.favorites[i].filter((x) => x !== f);
          paint(i);
        };
        box.append(b);
      }
    };
    for (const select of form.querySelectorAll("[data-pick]")) {
      const i = Number(select.dataset.pick);
      paint(i);
      select.onchange = () => {
        const f = foods[select.value];
        if (f && !draft.favorites[i].includes(f)) draft.favorites[i].push(f);
        select.value = "";
        paint(i);
      };
    }
  }
  function collect() {
    const data = new FormData(form);
    if (n === 0) draft.extra.idade = data.get("idade");
    if (n === 1)
      for (const k of ["nome", "preferencias", "restricoes"])
        draft[k] = data.get(k).trim();
    if (n === 2) draft.hours = meals.map((_, i) => data.get("h" + i));
    if (n >= 3 && n <= 4) for (const [k, v] of data) draft.extra[k] = v.trim();
    if (n === 5) Object.assign(draft.extra, readCare(data));
    if (n === steps.length - 1) draft.review = data.get("review");
  }
  form.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.mode !== undefined) {
      draft.mode = Number(b.dataset.mode);
      form
        .querySelectorAll(".choice")
        .forEach((a, i) => a.setAttribute("aria-pressed", i === draft.mode));
      form.querySelector(".primary").disabled = false;
    }
    if (b.dataset.do === "previous") {
      collect();
      quiz(n - 1);
    }
    if (b.dataset.do === "cancelQuiz" && quizComplete()) {
      draft = null;
      setupOpen = false;
      render();
    }
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!validSession() || !ready || draft.mode === null) return;
    collect();
    if (!adult(draft.extra.idade)) return quiz(0);
    if (n >= 5 && !careChoices.includes(draft.extra.cuidado)) return quiz(5);
    if (n < steps.length - 1) return quiz(n + 1);
    const { nome, preferencias, restricoes, extra, ...choices } = draft;
    db.profile = { ...db.profile, ...extra, nome, preferencias, restricoes };
    db.quiz = { ...choices, version: 5 };
    draft = null;
    setupOpen = false;
    section = "";
    offset = 0;
    tab = db.quiz.mode ? 1 : 0;
    save("Seu plano foi salvo.");
  };
  scrollTo(0, 0);
}
function mealCards(d, template = false) {
  return `<div class="menuGrid">${meals
    .map((name, i) => {
      const planned = db.templates?.[i] || { items: [] };
      const items = template ? planned.items : d.items[i];
      const line = describe(items, template ? planned.amounts : d.amounts?.[i]);
      const check = template ? "" : d.checks[i];
      const fallback = template
        ? "Definir porções"
        : planned.items.length
          ? "Escolher alimentos do plano"
          : favorites(i).length
            ? "Escolher entre meus favoritos"
            : "Escolher alimentos";
      return btn(
        (template ? "template:" : "meal:") + i,
        `${dish(i)}<span class="mealText"><small>${esc(timeOf(i))} ${check ? " · " + esc(check) : ""}</small><b>${name}</b><span class="wrap">${esc(line || fallback)}</span>${check === "Pulei" ? "" : breakdown(pairs(items, template ? planned.amounts : d.amounts?.[i]), true)}</span><span class="mealAction">${icon(items.length || check ? 10 : 11)}</span>`,
        "mealTile" + (check ? " logged" : ""),
      );
    })
    .join("")}</div>`;
}
function today() {
  const d = day(offset),
    total = d.items.filter((items, i) => items.length || d.checks[i]).length;
  return `<div class="row dayTitle"><div><small>${date(offset).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</small><h1>${offset ? "Refeições" : "Hoje"}</h1></div>${btn("repeat", "Repetir ontem", "repeat")}</div>
 <div class="week">${range.map((n) => btn("date:" + n, weekday(n) + "<b>" + date(n).getDate() + "</b>", n === offset ? "on" : "")).join("")}</div>
 ${db.quiz.review && db.quiz.review <= stamp(0) && !offset ? btn("review", "Rever minha rotina", "wide primary") : ""}
 <div class="row heading"><h2>Minhas refeições</h2><small>${total} de 4 registradas</small></div>
 ${mealCards(d)}
 <div class="row water"><b>Água · ${d.water * 250} ml</b><div class="row">${btn("less", "−")}${btn("more", "+ 250 ml")}</div></div>
 ${d.notes ? `<section class="card wrap"><b>Minha revisão</b><p>${esc(d.notes)}</p></section>` : ""}`;
}
function plan() {
  const d = day(0);
  const recorded = d.items.filter(
    (items, i) => items.length || d.checks[i],
  ).length;
  const days = range.filter((n) =>
    day(n).items.some((items, i) => items.length || day(n).checks[i]),
  ).length;
  const refs = meals.filter((_, i) =>
    db.templates?.[i]?.items?.some((f) => db.templates[i].amounts?.[f]?.value),
  ).length;
  return `<h1>Meu plano</h1>${careNotice(db.profile)}
 <section class="card wrap"><div class="row"><b>${modes[db.quiz.mode]}</b>${btn("quiz", "Editar")}</div>
 ${db.profile.objetivo ? `<p>Meu objetivo · ${esc(db.profile.objetivo)}</p>` : ""}
 <h2>${review()}</h2><small>A data indica a próxima revisão da rotina. O diário não prevê mudanças corporais.</small>
 <div class="macro"><span>Refeições hoje<b>${recorded} de 4</b></span><span>Últimos 7 dias<b>${days} com registro</b></span></div></section>
 ${daySummary(d)}
 <h2>Cardápio</h2><p>${refs} de 4 refeições com porções cadastradas. Em Hoje, o app aplica a porção do plano ao alimento escolhido na mesma refeição. O cálculo usa apenas as quantidades conhecidas.</p>${mealCards(null, true)}`;
}
function describe(items, amounts = {}) {
  return items
    .map((f) => {
      const a = amounts?.[f];
      return a?.value
        ? f +
            " · " +
            a.value +
            " " +
            a.unit +
            (a.equiv ? " (" + a.equiv + " " + refUnit(f) + ")" : "")
        : f;
    })
    .join(", ");
}

function progress() {
  const week = range.map((n) => day(n));
  return `<h1>Histórico</h1><p>Últimos 7 dias · ${date(-6).toLocaleDateString("pt-BR")} a ${date().toLocaleDateString("pt-BR")}</p>
  <section class="card"><b>Refeições registradas</b>
  <div class="chart">${week
    .map((d, i) => {
      const count = d.items.filter(
        (items, i) => items.length || d.checks[i],
      ).length;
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
  <h2>Histórico completo</h2><label>Consultar outro dia<input type="date" id="historyDay" max="${stamp(0)}" value="${stamp(0)}"></label>
  ${btn("history", "Abrir dia selecionado", "wide")}
  <h2>Diário da semana</h2>${[...range]
    .reverse()
    .map((n) =>
      btn(
        "date:" + n,
        weekday(n) +
          " · " +
          date(n).getDate() +
          " · " +
          day(n).items.filter((items, i) => items.length || day(n).checks[i])
            .length +
          " registros " +
          icon(10),
        "wide",
      ),
    )
    .join("")}`;
}
function profile() {
  const back = btn("section:", "‹ Perfil", "quiet");
  if (section === "data")
    return `${back}<h1>Conta e dados</h1>${accountCard()}<p>Os registros ficam na conta e neste aparelho enquanto você estiver conectado. Guarde as cópias exportadas em local privado.</p>${btn("erase", "Apagar diário", "wide danger")}${accountButton("delete", "Excluir conta completa", "wide danger")}`;
  if (section === "preferences")
    return `${back}<h1>Meus dados</h1><form id="profile" class="card">${[
      ["nome", "Nome"],
      ["preferencias", "Preferências alimentares"],
      ["restricoes", "Alimentos que evita"],
    ]
      .map(
        ([k, l]) =>
          `<label>${l}<input maxlength="240" name="${k}" value="${esc(db.profile[k])}"></label>`,
      )
      .join(
        "",
      )}<h2>Perfil</h2>${profileInputs(bioFields, db.profile)}<h2>Medidas opcionais</h2><div class="measures">${profileInputs(measures, db.profile)}</div><h2>Cuidados</h2>${profileInputs(health, db.profile)}${filterFields(db.profile)}<button class="primary wide">Salvar perfil</button></form>`;
  return `<h1>Perfil</h1><section class="card wrap"><b>${esc(db.profile.nome || "Minha conta")}</b><p>${esc(user.email)}</p><small id="syncNote">${esc(status15)}</small></section>
 ${personalSummary(db.profile)}
 ${[
   ["section:preferences", "Editar meus dados"],
   ["quiz", "Rever respostas do quiz"],
   ["alerts", "Lembretes"],
   ["section:data", "Conta e dados"],
 ]
   .map(([op, label]) => btn(op, label + icon(10), "settings"))
   .join("")}
 ${accountButton("logout", "Sair da conta")}
 <p>Catálogo adaptado da <a href="https://nepa.unicamp.br/wp-content/uploads/sites/27/2023/10/taco_4_edicao_ampliada_e_revisada.pdf" target="_blank" rel="noopener noreferrer">TACO · 4ª edição</a></p>`;
}
function render() {
  if (!ready || !user) return;
  if (!quizComplete()) {
    if (dialog.open) dialog.close();
    return quiz();
  }
  document.body.classList.remove("onboarding");
  $("header div").hidden = false;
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
  dialog.className = "";
  dialog.innerHTML =
    '<div class="row"><h2>' +
    title +
    "</h2>" +
    btn("close", icon(12)) +
    "</div>" +
    body;
  dialog.querySelector("button").ariaLabel = "Fechar";
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
function edit(i, template = false) {
  const selectedDay = stamp(offset);
  const d = day(offset);
  const planned = db.templates?.[i] || { items: [], amounts: {} };
  const chosen = new Set(template ? planned.items : d.items[i]);
  const amounts = structuredClone(
    (template ? planned.amounts : d.amounts?.[i]) || {},
  );
  const blocked = exclusions(db.profile);
  const fromPlan = !template && planned.items.some((f) => !blocked.has(f));
  const auto = fromPlan && offset === 0;
  const reference = (f) =>
    planned.items.includes(f) && planned.amounts?.[f]?.value
      ? planned.amounts[f]
      : null;
  function add(f, apply = auto) {
    if (blocked.has(f)) return;
    chosen.add(f);
    if (apply && reference(f) && !Object.hasOwn(amounts, f))
      amounts[f] = { ...reference(f) };
  }
  if (auto) for (const f of chosen) add(f);
  const amountLabel = (f) => {
    const a = amounts[f];
    return a?.value
      ? a.value + " " + a.unit + " · Alterar"
      : "Registrar quantidade (opcional)";
  };
  const pins = favorites(i);
  const quick = [
    ...new Set([
      ...(template ? [] : planned.items),
      ...pins,
      ...recentFoods(i, selectedDay),
    ]),
  ].filter((f) => !blocked.has(f));
  let status = template ? "" : d.checks[i];
  modal(
    (template ? "Plano · " : "") + meals[i],
    `<div class="plateIntro">${dish(i)}<div><small>${esc(timeOf(i))} · ${template ? "MEU PLANO" : date(offset).toLocaleDateString("pt-BR")}</small><b id="totalFoods"></b></div></div>
    ${fromPlan ? `<p>${auto ? "Escolha os alimentos. Confira as porções do plano antes de salvar." : "Use os atalhos ou adicione o plano completo."}</p>${btn("apply", "Adicionar cardápio do plano")}` : ""}${!template && db.plan[i] ? `<p class="wrap">${esc(db.plan[i])}</p>` : ""}
  ${db.profile.preferencias ? `<p class="wrap">Preferências · ${esc(db.profile.preferencias)}</p>` : ""}
  ${db.profile.alergias ? `<p class="wrap"><b>Alergias e intolerâncias</b> · ${esc(db.profile.alergias)}. Confira os ingredientes.</p>` : ""}
  ${db.profile.restricoes ? `<p class="wrap">Suas restrições · ${esc(db.profile.restricoes)}. Confira os ingredientes.</p>` : ""}
  ${blocked.size ? `<small>${blocked.size} itens ocultos pelos filtros. Confira sempre os ingredientes.</small>` : ""}
  <div id="fastFoods"></div><input type="search" id="search" aria-label="Buscar" placeholder="Buscar entre 50 alimentos">
  <div id="filters"></div><div class="results"></div><div id="chosen"></div><div id="estimate" aria-live="polite"></div>
  ${template ? `<label>Orientações e trocas<textarea id="instructions" maxlength="1500" rows="3" placeholder="Anote as orientações recebidas">${esc(db.plan[i])}</textarea></label>` : ""}
  <div ${template ? "hidden" : ""}>
  <small>Como foi a refeição?</small><div id="checks" class="actions"></div></div>
  <button class="wide primary" id="done">${template ? "Salvar porções" : "Salvar refeição"}</button>`,
  );
  dialog.classList.add("editor");
  dialog.querySelector("input").blur();
  dialog.scrollTop = 0;
  const groups = ["Todos", "Grãos", "Hortaliças", "Frutas", "Outros"];
  let group = 0;
  const recalc = () => {
    $("#estimate").innerHTML =
      !template && status === "Pulei"
        ? "Refeição pulada. Não entra na estimativa do dia."
        : breakdown(pairs([...chosen], amounts));
  };
  const refresh = () => {
    recalc();
    $("#fastFoods").innerHTML = quick.length
      ? `<small>Do plano, favoritos e recentes</small><div class="chips">${quick.map((f) => btn("quick:" + foods.indexOf(f), esc(f) + (chosen.has(f) ? " ✓" : " +"), chosen.has(f) ? "picked" : "")).join("")}</div>`
      : "";
    $("#totalFoods").textContent =
      chosen.size === 0
        ? "Escolha seus alimentos"
        : chosen.size === 1
          ? "1 alimento selecionado"
          : chosen.size + " alimentos selecionados";
    $("#filters").innerHTML = groups
      .map((t, i) => btn("group:" + i, t, i === group ? "active" : ""))
      .join("");

    const query = normalize($("#search").value.trim());
    $(".results").innerHTML =
      foods
        .map((f, j) =>
          (!group || group === (j < 15 ? 1 : j < 30 ? 2 : j < 40 ? 3 : 4)) &&
          !blocked.has(f) &&
          normalize(f).includes(query)
            ? btn(
                "food:" + j,
                f + (chosen.has(f) ? " ✓" : " +"),
                chosen.has(f) ? "active" : "",
              )
            : "",
        )
        .join("") || "<p>Nenhum resultado. Tente outro nome.</p>";
    dialog.classList.toggle("withItems", chosen.size > 0);
    $("#chosen").innerHTML = [...chosen]
      .map((f) => {
        const id = foods.indexOf(f);
        const a = amounts[f] || {};
        const hint = blocked.has(f)
          ? "Este registro anterior contém um alimento que você agora evita."
          : template
            ? ""
            : reference(f)
              ? "Porção do plano · " + describe([f], planned.amounts)
              : db.quiz.mode === 1
                ? "Sem porção cadastrada para esta refeição."
                : "";
        return `<div class="portion"><div class="row"><b>${esc(f)}</b>${btn("food:" + id, "Remover")}</div>${hint ? `<small class="wrap">${esc(hint)}</small>` : ""}${template ? "" : `<details><summary data-label="${id}">${esc(amountLabel(f))}</summary>`}<div class="row"><label>Quantidade<input aria-label="Quantidade de ${esc(f)}" data-amt="${id}" type="text" inputmode="decimal" maxlength="10" placeholder="Opcional" value="${esc(a.value)}"></label><label>Unidade<select aria-label="Unidade de ${esc(f)}" data-unit="${id}">${units.map((u) => `<option ${(a.unit || refUnit(f)) === u ? "selected" : ""}>${u}</option>`).join("")}</select></label></div><label data-extra="${id}" ${!a.unit || a.unit === refUnit(f) ? "hidden" : ""}>Equivalente total (${refUnit(f)})<input type="text" maxlength="10" inputmode="decimal" placeholder="Opcional, para a estimativa" data-equiv="${id}" value="${esc(a.equiv)}"></label>${template ? "" : "</details>"}</div>`;
      })
      .join("");
    $("#checks").innerHTML = ["Feita", "Troquei", "Pulei"]
      .map((f) => btn("check:" + f, f, status === f ? "active" : ""))
      .join("");
  };
  $("#chosen").oninput = (e) => {
    const input = e.target;
    const id = input.dataset.amt ?? input.dataset.unit ?? input.dataset.equiv;
    if (id === undefined) return;
    const f = foods[id];
    const value = $('[data-amt="' + id + '"]')
      .value.trim()
      .replace(".", ",");
    amounts[f] = { value, unit: $('[data-unit="' + id + '"]').value };
    const equiv = $('[data-equiv="' + id + '"]');
    if (input !== equiv) equiv.value = "";
    $('[data-extra="' + id + '"]').hidden = amounts[f].unit === refUnit(f);
    if (!template) $('[data-label="' + id + '"]').textContent = amountLabel(f);
    if (equiv.value) amounts[f].equiv = equiv.value.trim().replace(".", ",");
    recalc();
    input.setCustomValidity("");
  };
  $("#search").oninput = refresh;
  dialog.onclick = (e) => {
    const [op, v] = (e.target.closest("button")?.dataset.do || "").split(":");
    if (op === "group") {
      group = Number(v);
      refresh();
      $(".results").scrollTop = 0;
      return;
    }
    if (op === "apply") {
      for (const f of planned.items) add(f, true);
      refresh();
      return;
    }
    if (op === "food" || op === "quick") {
      const f = foods[v];
      chosen.has(f) ? chosen.delete(f) : add(f);
    } else if (op === "check") status = status === v ? "" : v;
    else return;
    refresh();
    if (op === "food" && chosen.has(foods[v]) && template) {
      $("#search").blur();
      $('[data-amt="' + v + '"]')
        .closest(".portion")
        .scrollIntoView({ block: "center" });
    }
  };
  $("#done").onclick = () => {
    const saved = {};
    for (const f of chosen) {
      const a = amounts[f];
      if (
        a?.equiv &&
        (!a.value || !/^\d+(,\d+)?$/.test(a.equiv) || !(qty(a.equiv) > 0))
      ) {
        const field = $('[data-equiv="' + foods.indexOf(f) + '"]');
        if (field.closest("details")) field.closest("details").open = true;
        field.setCustomValidity(
          "Confira a quantidade e o equivalente total ou deixe ambos em branco.",
        );
        field.reportValidity();
        return;
      }
      if (!a?.value) continue;
      if (
        !/^[0-9]+(,[0-9]+)?$/.test(a.value) ||
        Number(a.value.replace(",", ".")) <= 0
      ) {
        const input = $('[data-amt="' + foods.indexOf(f) + '"]');
        if (input.closest("details")) input.closest("details").open = true;
        input.setCustomValidity(
          "Digite uma quantidade positiva ou deixe o campo vazio.",
        );
        input.reportValidity();
        return;
      }
      saved[f] = a;
    }
    dialog.close();
    if (template) {
      db.plan[i] = $("#instructions").value;
      db.templates ??= {};
      db.templates[i] = { items: [...chosen], amounts: saved };
      save("Porções salvas no plano.");
      return;
    }
    d.amounts ??= {};
    d.amounts[i] = saved;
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
  if (e.target.id === "access") return access(e.target, f);
  if (!ready || !validSession() || setupOpen || !quizComplete()) return;
  if (e.target.id === "deleteAccount") return removeAccount(e.target, f);
  if (e.target.id === "alerts") return enable(f);
  if (e.target.id === "reviewForm") {
    db.days[stamp(0)] = { ...day(0), notes: f.get("notes") };
    db.quiz.review = stamp(14);
    dialog.close();
  }
  if (e.target.id === "profile") {
    db.profile = { ...db.profile, ...readCare(f) };
    const hidden = exclusions(db.profile);
    db.quiz.favorites = db.quiz.favorites.map((a) =>
      a.filter((f) => !hidden.has(f)),
    );
  }

  save("Alterações salvas.");
});
document.addEventListener("click", async (e) => {
  const [op, value] = (e.target.closest("button")?.dataset.do || "").split(":");
  const i = Number(value);
  if (op === "acct" && !locked && !authBusy) {
    if (!ready && !["login", "signup", "reset", "logout"].includes(value))
      return;
    if (setupOpen && value !== "logout") return;
    return accountAction(value);
  }
  if (!ready || locked || setupOpen || !validSession() || !quizComplete())
    return;
  if (!fresh()) return refreshTab();
  switch (op) {
    case "close":
      dialog.close();
      break;
    case "theme":
      db.dark = !db.dark;
      document.documentElement.classList.toggle("dark", db.dark);
      $('[data-do="theme"]').innerHTML = icon(db.dark ? 9 : 7);
      persist();
      break;
    case "section":
      section = value;
      render();
      scrollTo(0, 0);
      break;
    case "tab":
    case "date":
      section = "";
      tab = op === "tab" ? i : 0;
      offset = op === "date" ? i : 0;
      render();
      scrollTo(0, 0);
      break;
    case "review":
      modal(
        "Revisão da rotina",
        `<p>O que funcionou nas últimas duas semanas? Anote o que quer conversar com seu nutricionista.</p><form id="reviewForm"><label>Minha anotação<textarea name="notes" rows="4" maxlength="1000"></textarea></label><button class="wide primary">Salvar e rever em 14 dias</button></form>`,
      );
      break;

    case "quiz":
      quiz();
      break;
    case "template":
      edit(i, true);
      break;
    case "history": {
      const pick = $("#historyDay");
      if (!pick.value || !pick.reportValidity()) return;
      offset = Math.round(
        (Date.parse(pick.value) - Date.parse(stamp(0))) / 86400000,
      );
      tab = 0;
      render();
      scrollTo(0, 0);
      break;
    }
    case "meal":
      edit(i);
      break;
    case "more":
      update((d) => d.water++);
      break;
    case "less":
      update((d) => (d.water = Math.max(0, d.water - 1)));
      break;
    case "repeat": {
      const blocked = exclusions(db.profile);
      const previous = structuredClone(day(offset - 1));
      previous.items = previous.items.map((items, i) =>
        previous.checks[i] === "Pulei"
          ? []
          : items.filter((f) => !blocked.has(f)),
      );
      if (!previous.items.some((a) => a.length))
        return toast("Nenhum alimento disponível para repetir.");
      update((d) => {
        d.amounts ??= {};
        d.items = d.items.map((a, j) => {
          d.amounts[j] = {
            ...Object.fromEntries(
              Object.entries(previous.amounts?.[j] || {}).filter(([f]) =>
                previous.items[j].includes(f),
              ),
            ),
            ...d.amounts[j],
          };
          return [...new Set([...a, ...previous.items[j]])];
        });
      });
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
        `<p>Isso apaga o perfil, plano e histórico do diário ${user ? "neste aparelho e na nuvem" : "neste navegador"}. Os treinos e as cópias exportadas serão preservados.</p>${btn("confirm", "Apagar definitivamente", "danger wide")}${btn("close", "Cancelar", "wide")}`,
      );
      break;
    case "confirm":
      if (!(await disablePush())) return;
      if (!(await eraseDiary())) {
        if (dialog.open) dialog.close();
        return;
      }
      draft = null;
      section = "";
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
    ? navigator.serviceWorker
        .register("./sw.js", { updateViaCache: "none" })
        .catch(() => null)
    : Promise.resolve(null);
function alerts() {
  modal(
    "Lembretes",
    `<p>Escolha os horários locais. Com push, a inscrição do navegador, o fuso e os horários vão ao servidor. As refeições não são enviadas ao serviço de notificações.</p>
  <form id="alerts">${reminders.map((name, i) => `<div class="row"><label><input name="a${i}" type="checkbox" ${db.alerts[i] ? "checked" : ""}> ${name}</label><input aria-label="Horário de ${name}" type="time" required name="t${i}" value="${esc(db.times?.[i] || times[i])}"></div>`).join("")}
  <label><input type="checkbox" name="silent" ${db.silent ? "checked" : ""}> Modo silencioso · pausar tudo</label>
  <label><input type="checkbox" name="push" ${db.push ? "checked" : ""}> Receber com o app fechado</label>
  <p>No iPhone, adicione o 15% à Tela de Início pelo menu Compartilhar e abra pelo ícone para receber notificações.</p>
  ${btn("testNotification", "Testar notificação local", "wide")}
  <p id="message" role="status">${db.silent ? "Lembretes pausados." : db.push ? "Push configurado por 90 dias. Salve novamente para renovar." : "Avisos apenas com o app aberto."}</p>
  <button class="primary wide">Salvar lembretes</button></form>`,
  );
  dialog.classList.add("editor");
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
      const headers = { "Content-Type": "application/json" };
      if (user) {
        const session = (await client.auth.getSession()).data.session;
        if (!session || session.user.id !== user.id) throw Error();
        headers.Authorization = "Bearer " + session.access_token;
      }
      const res = await fetch(api + "/schedule", {
        method: "POST",
        headers,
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
  if (!ready || setupOpen) return;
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
start15().catch(() =>
  gate(
    "login",
    "Não foi possível carregar o diário. Verifique a conexão e os dados locais.",
  ),
);
setInterval(tick, 15000);
document.addEventListener("visibilitychange", tick);
// Recheck a long-lived installed app when it returns to the foreground.
if ("serviceWorker" in navigator) {
  let controlled =
    navigator.serviceWorker.controller?.scriptURL ===
    new URL("sw.js", document.baseURI).href;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!controlled) {
      controlled = true;
      return;
    }
    if (document.querySelector("#newVersion")) return;
    const button = document.createElement("button");
    button.id = "newVersion";
    button.textContent = "Nova versão · atualizar agora";
    button.className = "wide primary";
    button.onclick = () => location.reload();
    $("main").before(button);
  });
  document.addEventListener("visibilitychange", async () => {
    if (!document.hidden && navigator.onLine)
      (await worker)?.update().catch(() => {});
  });
}
