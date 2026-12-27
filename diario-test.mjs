import { chromium } from "playwright";
import assert from "node:assert/strict";
import { slot } from "./server15/time.js";
const sunday = [null, null, null, null, "09:00"];
assert(slot("America/Sao_Paulo", sunday, new Date("2026-12-27T12:00Z")));
assert(!slot("America/Sao_Paulo", sunday, new Date("2026-12-26T12:00Z")));
const browser = await chromium.launchPersistentContext("", {
  executablePath: process.env.CHROMIUM,
  viewport: { width: 390, height: 844 },
  permissions: ["notifications"],
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.DIARIO_URL || "http://localhost:8173/15/");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  const click = (action) =>
    page
      .locator('[data-do="' + action + '"]')
      .first()
      .click();
  const press = (text) => page.getByText(text, { exact: true }).last().click();
  const data = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("diario15-guest")));
  await click("acct:guest");
  if (process.env.SCREEN) await page.screenshot({ path: "/tmp/15.png" });
  await click("next");
  await page.locator('[data-choice="1"]').click();
  await click("next");
  await page.fill("#review", "2030-04-17");
  await click("next");
  assert.equal((await data()).quiz.mode, 1);
  await click("template:1");
  await click("food:10");
  await page.fill('[data-amt="10"]', "1,5");
  await page.selectOption('[data-unit="10"]', "colher(es)");
  await press("Salvar porções");
  await click("tab:0");
  await click("meal:1");
  assert.equal(await page.inputValue('[data-amt="10"]'), "1,5");
  await page.fill('[data-amt="10"]', "2");
  await press("Salvar refeição");
  assert.equal(
    Object.values((await data()).templates[1].amounts)[0].value,
    "1,5",
  );
  await click("date:-1");
  await click("meal:1");
  await page.fill("#search", "feijao");
  await click("food:10");
  await page.fill('[data-amt="10"]', "3");
  await click("check:Feita");
  await press("Salvar refeição");
  await click("date:0");
  await click("repeat");
  await click("repeat");
  await click("more");
  await click("train");
  const current = Object.entries((await data()).days)
    .sort()
    .at(-1)[1];
  assert.equal(Object.values(current.amounts[1])[0].value, "2");
  assert.equal(current.items[1].length, 1);
  assert(!current.checks[1]);
  assert(current.train && current.water === 1);
  await click("tab:1");
  await page.fill("textarea[name=p1]", "Arroz e feijão");
  await press("Salvar plano");
  await click("tab:3");
  await page.fill("[name=nome]", "Teste");
  await press("Salvar perfil");
  await click("alerts");
  await page.context().grantPermissions(["notifications"], {
    origin: new URL(page.url()).origin,
  });
  await click("testNotification");
  await page.getByText(/Teste local solicitado|Permita notificações/).waitFor();
  console.log(await page.locator("#message").textContent());
  await page.check("[name=a4]");
  await page.fill("[name=t4]", "11:35");
  await page.check("[name=silent]");
  await press("Salvar lembretes");
  assert.equal((await data()).silent, true);
  await click("alerts");
  await page.uncheck("[name=silent]");
  await page.fill("[name=t4]", "09:00");
  await press("Salvar lembretes");
  assert.equal((await data()).silent, false);
  await click("tab:0");
  await click("meal:3");
  await click("check:Troquei");
  await press("Salvar refeição");
  await click("meal:2");
  await click("check:Pulei");
  await press("Salvar refeição");
  await click("meal:0");
  assert.equal(await page.locator(".results button").count(), 50);
  await click("close");
  await click("tab:2");
  assert.equal(
    await page
      .locator(".chart div")
      .last()
      .innerText()
      .then((t) => t[0]),
    "2",
  );
  await click("theme");
  await page.context().setOffline(true);
  await page.reload();
  await click("meal:1");
  await press("Arroz e feijão");
  await click("close");
  assert.equal((await data()).alerts[4], "09:00");
  for (const width of [320, 390, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    for (const i of [0, 1, 2, 3]) {
      await click("tab:" + i);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
  }
  await click("quiz");
  await click("next");
  await page.locator('[data-choice="0"]').click();
  await click("next");
  await click("next");
  assert.equal((await data()).quiz.mode, 0);
  await click("tab:3");
  await click("erase");
  await click("confirm");
  assert.equal(await data(), null);
  assert.deepEqual(errors, []);
  console.log(
    "Diário, horários, repetição, tema, offline, layout e exclusão OK",
  );
} finally {
  await browser.close();
}
