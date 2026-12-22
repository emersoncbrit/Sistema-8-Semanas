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
  await tap("Plano clássico de 8 semanas");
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
  await page.getByText("Medidas registradas").waitFor();
  await tap("Simular treino");
  assert.equal(await page.locator(".forecast article").count(), 4);
  const base = await page.locator(".forecast article").first().innerText();
  await page.getByLabel("Dificuldade").selectOption("Muito difícil");
  assert.notEqual(await page.locator(".forecast article").first().innerText(),base);
  await page.getByLabel("Até a semana").selectOption("4");
  await page.getByText("Total por exercício · treino 1 → treino 20 de 40").waitFor();
  await page.locator(".bodyData summary").click();
  const summary = await page.locator(".bodyData").innerText();
  for (const v of ["70,5 kg", "170 cm", "20,2 %", "90 cm"]) assert.ok(summary.includes(v));
  await tap("Hoje");
  for (const [days, reading] of [[29,"71,2"],[26,"71,8"]]) {
    await page.clock.fastForward(days * 86400000);
    await tap("Progresso");
    await page.getByLabel("Gráfico").selectOption({label:"Peso (kg)"});
    await page.locator(".history input").fill(reading);
    await page.reload();
    await tap("Progresso");
    await page.getByLabel("Gráfico").selectOption({label:"Peso (kg)"});
    const stats = await page.locator(".history .compare").allInnerTexts();
    assert.ok(stats[0].includes("70,5 kg") && stats[1].includes(reading));
    assert.ok(stats[1].includes("71,2 kg"));
    await page.getByLabel("Gráfico").selectOption({label:"Quiz e estimativa"});
    await page.getByText("70,5 kg → "+reading+" kg").waitFor();
    await page.getByLabel("Gráfico de evolução").selectOption({label:"Peso (kg)"});
    assert.equal(await page.locator(".plotRow").count(),8);
    assert.match(await page.locator(".plotRow").first().innerText(),/70,5/);
    assert.match(await page.locator(".plotRow").nth(1).innerText(),/—/);
    await page.getByText(/Diferença \+/).first().waitFor();
    assert.ok(!(await page.locator(".resultInfo").innerText()).includes("40 disponíveis"));
    await tap("Hoje");
  }
  await page.clock.fastForward(86400000);
  await tap("Refazer teste");
  await page.locator("input").fill("12");
  await tap("Próximo");
  for (let j = 0; j < 3; j++) await tap("Pular (manter referência)");
  await page.locator(".forecast").waitFor();
  assert.match(await page.locator(".forecast").innerText(), /10 → 12 rep/);
  assert.match(await page.locator(".forecast").innerText(), /30 → — s/);
  await tap("Seu resultado");
  await page.getByText("Comparação de 8 semanas").waitFor();
  await page.getByText("10 → 12 rep.").waitFor();
  console.log("Quiz e teste final OK");
} finally {
  await b.close();
}
