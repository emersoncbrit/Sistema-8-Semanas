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
    if (u.pathname === "/rest/v1/workouts")
      return json([
        {
          plan: {
            start: Math.floor(
              Date.parse(new Date().toLocaleDateString("sv-SE")) / 86400000,
            ),
            logs: { 0: { done: true } },
          },
        },
      ]);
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
try {
  const one = await browser.newContext();
  const p = await pageFor(one);
  await click(p, "acct:signup");
  await sign(p);
  await p.getByText(/Confira o e-mail para confirmar/).waitFor();
  await click(p, "acct:reset");
  await sign(p);
  await p.getByText(/Se o e-mail estiver cadastrado/).waitFor();
  assert(created && recovered);
  await sign(p);
  await click(p, "close");
  await p.getByText("Concluído nos treinos ✓").waitFor();
  await click(p, "tab:3");
  await p.fill("[name=nome]", "Amostra");
  await p.click("#profile button");
  await p.getByText("Sincronizado", { exact: true }).waitFor();
  assert.equal(cloud.payload.profile.nome, "Amostra");
  const q = await pageFor(await browser.newContext());
  await sign(q);
  await click(q, "close");
  await q.getByText("Olá, Amostra!").waitFor();
  await click(q, "tab:3");
  await click(q, "erase");
  await click(q, "confirm");
  await q.getByText("Diário apagado.").waitFor();
  assert.equal(cloud.payload, null);
  await click(p, "theme");
  await p.getByText(/Há outra versão/).waitFor();
  assert.equal(cloud.payload, null);
  p.on("dialog", (d) => d.accept());
  await click(p, "acct:reload");
  await click(p, "close");
  await click(p, "tab:3");
  await click(p, "acct:logout");
  await p.locator("#access").waitFor();
  const g = await pageFor(await browser.newContext());
  await click(g, "acct:guest");
  await click(g, "close");
  await click(g, "tab:3");
  await g.fill("[name=nome]", "Perfil descartável");
  await g.click("#profile button");
  const download = g.waitForEvent("download");
  await click(g, "acct:export");
  const backup = await (await download).path();
  await g.fill("[name=nome]", "Outro nome");
  await g.click("#profile button");
  g.on("dialog", (d) => d.accept());
  const chooser = g.waitForEvent("filechooser");
  await click(g, "acct:restore");
  await (await chooser).setFiles(backup);
  await g.getByText("Cópia restaurada.").waitFor();
  assert.equal(await g.inputValue("[name=nome]"), "Perfil descartável");
  const other = await pageFor(g.context());
  await click(other, "close");
  await click(g, "erase");
  await click(g, "confirm");
  await other.locator(".quiz").waitFor();
  await click(other, "close");
  await click(other, "theme");
  assert(
    !(await other.evaluate(() =>
      localStorage.getItem("diario15-guest")?.includes("descartável"),
    )),
  );
  assert.deepEqual(errors, []);
  console.log(
    "Fluxo de conta simulado, restauração em outro navegador, treinos, exclusão, conflito e segunda aba OK",
  );
} finally {
  await browser.close();
}
