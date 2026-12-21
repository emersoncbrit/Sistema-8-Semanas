import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await b.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(6000);
  await page.clock.install({ time: new Date("2026-02-02T12:00:00") });
  const tap = (name) => page.getByRole("button", { name, exact: true }).click();
  await page.goto("http://localhost:8077");
  await tap("Continuar sem conta");
  await page.locator(".bodyData summary").click();
  await page.getByLabel("Peso atual (kg)").fill("70,5");
  await page.getByLabel("Altura (cm)").fill("170");
  await page.getByLabel("Gordura corporal (%)").fill("20,2");
  await page.getByLabel("Quadril (cm)").fill("90");
  await page.locator(".bodyData summary").click();
  await tap("Próximo");
  for (const [i, v] of [10, 12, 16, 30].entries()) {
    await page.locator("input").fill(String(v));
    await tap(i === 3 ? "Ver estimativa" : "Próximo");
  }
  await page.locator(".forecast").waitFor();
  await page.waitForTimeout(500);
  console.log(await page.locator(".forecast").innerText());
  await page.screenshot({ path: "/workspace/Quiz-V11.png" });
  await tap("Ir para Hoje");
  await page.reload();
  await tap("Progresso");
  await page.getByLabel("Gráfico").selectOption({ label: "Quiz e estimativa" });
  assert.equal(await page.locator(".forecast article").count(), 4);
  await page.locator(".bodyData summary").click();
  const summary = await page.locator(".bodyData").innerText();
  for (const v of ["70,5 kg", "170 cm", "20,2 %", "90 cm"]) assert.ok(summary.includes(v));
  await tap("Hoje");
  await page.clock.fastForward(56 * 86400000);
  await tap("Refazer teste");
  await page.locator("input").fill("12");
  await tap("Próximo");
  for (let j = 0; j < 3; j++) await tap("Pular (manter referência)");
  await page.locator(".forecast").waitFor();
  assert.match(await page.locator(".forecast").innerText(), /10 → 12 rep/);
  assert.match(await page.locator(".forecast").innerText(), /30 → — s/);
  console.log("Quiz e teste final OK");
} finally {
  await b.close();
}
