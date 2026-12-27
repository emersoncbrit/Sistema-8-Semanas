import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const url = process.env.DIARIO_URL || "http://127.0.0.1:8188/15/";
const base = new URL(url).origin;
const errors = [];
let cloud = null,
  rev = 0,
  recovered = false,
  created = false;
const mockUser = {
  id: "10000000-0000-4000-a000-000000000001",
  email: "fixture@example.invalid",
  aud: "authenticated",
  role: "authenticated",
  app_metadata: { provider: "email" },
  user_metadata: {},
};
async function pageFor(context) {
  const p = await context.newPage();
  p.setDefaultTimeout(5000);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/*", async (route) => {
    const request = route.request(),
      u = new URL(request.url());
    if (u.origin === base) return route.continue();
    const json = (obj, status = 200) =>
      route.fulfill({
        status,
        json: obj,
        headers: { "Access-Control-Allow-Origin": base },
      });
    if (request.method() === "OPTIONS")
      return route.fulfill({
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": base,
          "Access-Control-Allow-Headers": "*",
          "Access-Control-Allow-Methods": "GET, POST, PUT",
        },
      });
    if (u.pathname === "/auth/v1/signup") {
      created = true;
      return json(mockUser);
    }
    if (u.pathname === "/auth/v1/recover") {
      recovered = true;
      return json({});
    }
    if (u.pathname === "/auth/v1/token")
      return json({
        access_token: "fixture",
        refresh_token: "fixture-refresh",
        expires_in: 3600,
        token_type: "bearer",
        user: mockUser,
      });
    if (u.pathname === "/auth/v1/user") return json(mockUser);
    if (u.pathname === "/auth/v1/logout") return json({});
    if (u.pathname === "/rest/v1/diario_contas")
      return json(cloud ? [cloud] : []);
    if (u.pathname === "/rest/v1/rpc/diario_save") {
      const body = request.postDataJSON();
      if (body.expected !== (cloud?.revision ?? null))
        return json({ code: "PT409", message: "conflict" }, 409);
      cloud = { payload: body.content, revision: String(++rev) };
      return json(cloud.revision);
    }
    return route.abort();
  });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto(url);
  return p;
}
const click = (p, op) =>
  p
    .locator('[data-do="' + op + '"]')
    .first()
    .click();
async function sign(p) {
  await p.fill("[name=email]", mockUser.email);
  if (await p.locator("[name=password]").count())
    await p.fill("[name=password]", "example-only");
  if (await p.locator("[name=repeat]").count())
    await p.fill("[name=repeat]", "example-only");
  await p.click("#access .primary");
}
const screen = async (p, name) => {
  if (process.env.SCREEN) await p.screenshot({ path: "/tmp/" + name + ".png" });
};
async function quizFlow(p, mode = 0) {
  await p.locator("#setup").waitFor();
  assert.equal(await p.locator("nav button").count(), 0);
  await p.keyboard.press("Escape");
  await screen(p, "q15");
  await p.click('[data-mode="' + mode + '"].choice');
  await p.click("#setup .primary");
  assert.equal(await p.locator("[name=idade]").count(), 1);
  await p.fill("[name=idade]", "17");
  await p.click("#setup .primary");
  assert.equal(await p.locator("[name=nome],nav button").count(), 0);
  await p.fill("[name=idade]", "31");
  await p.click("#setup .primary");
  await p.fill("[name=nome]", "Ana");
  await p.fill("[name=preferencias]", "Comida caseira");
  await p.click("#setup .primary");
  await p.fill("#h0", "08:15");
  await p.click("#setup .primary");

  await p.selectOption("[name=rotina]", "Turnos alternados");
  await p.click("#setup .primary");
  await p.fill("[name=altura]", "170");
  await p.click("#setup .primary");
  await p.fill("[name=alergias]", "Castanhas");
  await p.check('[name=bloqueio][value="0"]');
  await p.click("#setup .primary");
  assert.equal(await p.locator("[data-pick]").count(), 0);
  await p.selectOption(
    "[name=cuidado]",
    mode ? "Gestação" : "Prefiro não informar",
  );
  await p.click("#setup .primary");
  for (const id of [40, 41, 42, 48])
    assert.equal(
      await p.locator('[data-pick="0"] option[value="' + id + '"]').count(),
      0,
    );
  await p.selectOption('[data-pick="0"]', "30");
  await p.selectOption('[data-pick="1"]', "0");
  await screen(p, "favorites8");
  await p.click("#setup .primary");
  await p.click("#setup .primary");
  await p.locator(".mealTile").first().waitFor();
}
try {
  const context = await browser.newContext();
  const p = await pageFor(context);
  await p.locator("#access").waitFor();
  await screen(p, "gate15");
  assert.equal(
    await p.locator('[data-do="acct:guest"],nav button,.mealTile').count(),
    0,
  );
  await p.evaluate(() => localStorage.setItem("diario15-guest-mode", "yes"));
  await p.reload();
  await click(p, "acct:signup");
  await sign(p);
  assert(!created);
  await p.check("[name=adult]");
  await sign(p);
  await p.getByText(/Confira o e-mail para confirmar/).waitFor();
  await click(p, "acct:reset");
  await sign(p);
  await p.getByText(/Se o e-mail estiver cadastrado/).waitFor();
  assert(created && recovered);
  await sign(p);
  await quizFlow(p);
  await p.getByText("08:15", { exact: false }).first().waitFor();
  await p.reload();
  await p.locator(".mealTile").first().waitFor();
  await screen(p, "day15");
  await context.setOffline(true);
  await p.reload();
  await p.locator(".mealTile").first().waitFor({ timeout: 4500 });
  await context.setOffline(false);
  await click(p, "meal:0");
  for (const id of [40, 41, 42, 48])
    assert.equal(await p.locator('[data-do="food:' + id + '"]').count(), 0);
  await screen(p, "editor15");
  await click(p, "group:3");
  assert.equal(await p.locator(".results button").count(), 10);
  await click(p, "food:30");
  await p.click('[data-label="30"]');
  await p.fill('[data-amt="30"]', "1,5");
  await p.selectOption('[data-unit="30"]', "unidade(s)");
  await p
    .getByText(/Sem estimativa para/)
    .first()
    .waitFor();
  await p.fill('[data-equiv="30"]', "100");
  await p
    .locator("#estimate")
    .getByText(/98 kcal/)
    .waitFor();
  await screen(p, "newedit");
  await p.click("#done");
  await p.getByText("1 de 4 registradas").waitFor();
  await screen(p, "newday");
  await click(p, "meal:1");
  await click(p, "food:0");
  await p.click('[data-label="0"]');
  await p.fill('[data-amt="0"]', "100");
  await click(p, "food:10");
  await p.click('[data-label="10"]');
  await p.fill('[data-amt="10"]', "50");
  await p
    .locator("#estimate")
    .getByText(/162 kcal/)
    .waitFor();
  await p.click("#done");
  assert.equal(await p.locator("#dailyNutrition").count(), 0);
  await click(p, "tab:1");
  await p
    .locator("#dailyNutrition")
    .getByText(/260 kcal/)
    .waitFor();
  await screen(p, "plan9");
  await click(p, "tab:0");
  await click(p, "meal:1");
  await click(p, "check:Pulei");
  await p.click("#done");
  await click(p, "tab:1");
  await p
    .locator("#dailyNutrition")
    .getByText(/98 kcal/)
    .waitFor();
  assert.equal(await p.getByText(/260 kcal/).count(), 0);
  await click(p, "tab:3");
  await click(p, "section:preferences");
  await p.getByText("Ocultar da lista de alimentos").waitFor();
  assert(await p.isChecked('[name=bloqueio][value="0"]'));
  for (const answer of [
    "Gestação",
    "Amamentação",
    "Histórico de transtorno alimentar",
  ]) {
    await p.selectOption("[name=cuidado]", answer);
    await p.click("#profile button");
    await click(p, "tab:1");
    await p.getByText("Orientação profissional").waitFor();
    await click(p, "tab:3");
    await click(p, "section:preferences");
  }
  await p.selectOption("[name=cuidado]", "Prefiro não informar");
  await p.fill("[name=peso]", "50");
  await p.click("#profile button");
  await click(p, "tab:1");
  await p.getByText("Orientação profissional").waitFor();
  await click(p, "tab:3");
  await click(p, "section:preferences");
  await p.fill("[name=peso]", "");

  assert.equal(await p.inputValue("[name=altura]"), "170");
  await p.fill("[name=nome]", "Amostra");
  await p.click("#profile button");
  await click(p, "tab:3");
  await p.getByText("Sincronizado", { exact: true }).waitFor();
  assert.equal(cloud.payload.profile.nome, "Amostra");
  const q = await pageFor(await browser.newContext());
  await sign(q);
  await q.getByText(/Banana prata · 1,5/).waitFor();
  await click(q, "tab:3");
  await click(q, "section:data");
  await click(q, "erase");
  await click(q, "confirm");
  await q.locator("#setup").waitFor();
  assert.equal(cloud.payload, null);
  await click(p, "theme");
  await p.getByText(/Há outra versão/).waitFor();
  assert.equal(cloud.payload, null);
  await click(p, "section:data");
  p.on("dialog", (d) => d.accept());
  await click(p, "acct:reload");
  await p.locator("#setup").waitFor();
  await click(p, "acct:logout");
  await p.locator("#access").waitFor();
  assert.equal(await p.locator(".mealTile").count(), 0);
  await quizFlow(q, 1);
  await q.getByText("Orientação profissional").waitFor();
  await click(q, "template:1");
  await q.fill("#search", "feijao");
  await click(q, "food:10");
  await q.fill('[data-amt="10"]', "82");
  await q.fill("#instructions", "Anotação de teste");
  await q.click("#done");
  await click(q, "tab:0");
  await click(q, "meal:1");
  await q.getByText("Anotação de teste").waitFor();
  assert.equal(await q.locator("[data-amt]").count(), 0);
  await click(q, "quick:10");
  assert.equal(await q.inputValue('[data-amt="10"]'), "82");
  await click(q, "quick:0");
  assert.equal(await q.inputValue('[data-amt="0"]'), "");
  await q.getByText(/Sem porção cadastrada/).waitFor();
  await q.click('[data-label="10"]');
  await q.fill('[data-amt="10"]', "65");
  await click(q, "apply");
  assert.equal(await q.inputValue('[data-amt="10"]'), "65");
  await screen(q, "meal8");
  await click(q, "check:Troquei");
  await q.click("#done");
  await click(q, "more");
  await click(q, "tab:3");
  await q.getByText("Sincronizado", { exact: true }).waitFor();
  await click(q, "section:data");
  const download = q.waitForEvent("download");
  await click(q, "acct:export");
  const backup = await (await download).path();
  q.on("dialog", (d) => d.accept());
  const chooser = q.waitForEvent("filechooser");
  await click(q, "acct:restore");
  await (await chooser).setFiles(backup);
  await q.getByText("Cópia restaurada.").waitFor();
  for (const width of [320, 390, 1024]) {
    await q.setViewportSize({ width, height: 844 });
    for (const i of [0, 1, 2, 3]) {
      await click(q, "tab:" + i);
      assert(
        await q.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
  }
  await click(q, "alerts");
  await q.check("[name=push]");
  await q.click("#alerts .primary");
  await q.getByText(/Selecione ao menos/).waitFor();
  await q.check("[name=a0]");
  await q.fill("[name=t0]", "07:43");
  await q.check("[name=silent]");
  await q.click("#alerts .primary");
  await click(q, "alerts");
  assert(await q.isChecked("[name=silent]"));
  assert.equal(await q.inputValue("[name=t0]"), "07:43");
  assert.equal(await q.isChecked("[name=push]"), false);
  await q.click("#alerts .primary");
  await click(q, "tab:3");
  await q.getByText("Sincronizado", { exact: true }).waitFor();
  await click(q,"tab:0");
  await click(q,"date:-1");
  await click(q,"meal:1");
  await click(q,"food:10");
  await click(q,"food:30");
  await q.click("#done");
  await click(q,"tab:3");
  await click(q,"section:preferences");
  await q.fill('[name=restricoes]',"feijão");
  await q.click("#profile button");
  await click(q,"tab:0");
  await click(q,"repeat");
  await click(q,"meal:1");
  assert.equal(await q.locator('[data-do="quick:10"],.results [data-do="food:10"],[data-do=apply]').count(),0);
  await q.getByText(/registro anterior contém/).waitFor();
  await q.locator('[data-amt="30"]').waitFor({state:"attached"});
  await click(q,"food:10");
  await q.click("#done");
  await click(q,"repeat");
  await click(q,"meal:1");
  assert.equal(await q.locator('[data-amt="10"]').count(),0);
  await q.click("#done");
  await click(q,"tab:3");await q.getByText("Sincronizado",{exact:true}).waitFor();
  cloud.payload.quiz.version = 3;
  const legacy = await pageFor(await browser.newContext());
  await sign(legacy);
  await legacy.locator("#setup").waitFor();
  assert.equal(
    await legacy.locator("nav button,[data-do=cancelQuiz]").count(),
    0,
  );
  await legacy.click("#setup .primary");
  assert.equal(await legacy.inputValue("[name=nome]"), "Ana");
  await legacy.reload();
  await legacy.locator("#setup").waitFor();
  for (let i = 0; i < 8; i++) await legacy.click("#setup .primary");
  await legacy.locator(".mealTile").first().waitFor();
  await click(legacy, "tab:3");
  await legacy.getByText("Sincronizado", { exact: true }).waitFor();
  delete cloud.payload.quiz.hours;
  const partial = await pageFor(await browser.newContext());
  await sign(partial);
  await partial.locator("#setup").waitFor();
  assert.equal(
    await partial.locator("nav button,[data-do=cancelQuiz]").count(),
    0,
  );
  const checks = await legacy.evaluate(() =>
    [...Array(9).keys()].map((i) =>
      [...exclusions({ filtros: String(i) })].map((f) => foods.indexOf(f)),
    ),
  );
  assert.deepEqual(checks, [
    [40, 41, 42],
    [43],
    [3, 4, 5],
    [2, 3, 4, 5],
    [46, 47],
    [49],
    [48],
    [44, 45, 46, 47],
    [40, 41, 42, 43, 44, 45, 46, 47],
  ]);
  assert.deepEqual(errors, []);
  console.log(
    "Login, idade, quiz, triagem, nove filtros, repetição, porções, lembretes, restauração, sincronização simulada e telas responsivas OK",
  );
} finally {
  await browser.close();
}
