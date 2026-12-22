import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
    serviceWorkers: "block",
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e);
    console.log(e.message);
  });
  await p.clock.install({ time: new Date("2026-02-02T12:00:00") });
  p.setDefaultTimeout(4500);
  const read = () =>
    p.evaluate(() => JSON.parse(localStorage["sistema8-casa-v3"]));
  const tap = (name) => p.getByRole("button", { name, exact: true }).click();
  async function shot(name) {
    await p.waitForTimeout(330);
    console.log(
      name,
      await p.evaluate(() => [
        document.body.scrollWidth,
        document.body.scrollHeight,
      ]),
    );
    await p.screenshot({ path: "/tmp/tri-" + name + ".png", fullPage: true });
  }
  await p.goto("http://localhost:8077");
  await tap("Continuar sem conta");
  await shot("setup");
  await tap("Iniciar 12 semanas");
  await shot("home");
  await tap("Ver plano semanal");
  await p.getByLabel("Semana").selectOption("11");
  await shot("plan");
  await tap("Voltar para Hoje");
  await tap("Começar treino");
  await shot("start");
  await tap("Pular");
  await shot("squat");
  assert.equal(
    await p.getByLabel("Quantidade realizada").getAttribute("placeholder"),
    "17",
  );
  assert.match(
    await p.locator(".qSplit").innerText(),
    /50 no total · 17 \+ 17 \+ 16/,
  );
  await p.getByLabel("Quantidade realizada").fill("7");
  await tap("Feito");
  await tap("Pausar");
  await p.reload();
  await tap("Continuar");
  await tap("Pular");
  await tap("Feito");
  assert.equal((await read()).twelve.logs[0].records[1], 7);
  await tap("Voltar para Hoje");
  await tap("Continuar");
  for (let i = 0; i < 45; i++) {
    const log = (await read()).twelve.logs[0];
    if (log.done) break;
    await tap(log.until || log.remaining ? "Pular" : "Feito");
  }
  await p.getByText("Missão concluída", { exact: true }).waitFor();
  await tap("Fechar");
  assert.equal(Object.keys((await read()).twelve.logs[0].records).length, 21);
  const records = (await read()).twelve.logs[0].records;
  assert.deepEqual(
    Object.values(records).slice(0, 9),
    [7, 17, 16, 9, 9, 8, 8, 8, 8],
  );
  await tap("Progresso");
  await shot("progress");
  await p.getByLabel("Gráfico").selectOption("radar");
  await p.getByRole("img", { name: /Força A 1 de 12/ }).waitFor();
  await shot("radar");
  await p.getByLabel("Gráfico").selectOption("log");
  await p.locator(".qAgenda summary").first().click();
  await p
    .getByText(/Agachamento.*7 rep/)
    .first()
    .waitFor();
  await p.getByLabel("Gráfico").selectOption("weekly");
  await tap("Ver avaliações");
  await p.getByLabel("Avaliação", { exact: true }).selectOption("12");
  await p.getByLabel("Flexões seguidas").fill("7");
  await p.getByText("Medidas atuais (opcional)").click();
  await p.getByLabel("Altura (cm)").fill("170");
  await p.getByText("Medidas atuais (opcional)").click();
  await shot("checks");
  await tap("Fotos");
  await p.getByLabel("Ângulo").selectOption("Lado");
  await p.getByLabel("Registrar em").selectOption("12");
  await p.locator("input[type=file]").setInputFiles("public/icon-180.png");
  await p.locator("img").first().waitFor();
  await shot("photos");
  await tap("Ajustes");
  await shot("settings");
  const event = p.waitForEvent("download");
  await p.getByText("Plano padrão em PDF").click();
  assert.equal((await event).suggestedFilename(), "Treinos-12-Semanas.pdf");
  await tap("Hoje");
  const advance = async (n) => {
    await p.clock.fastForward(n * 86400000);
    await p.waitForTimeout(200);
  };
  await advance(1);
  await shot("boxing");
  await tap("Começar treino");
  await tap("Pular");
  await shot("jab");
  await p.clock.fastForward(31000);
  await p.getByText("Passos leves").waitFor();
  await tap("Voltar para Hoje");
  await advance(1);
  await shot("rest");
  await advance(1);
  await tap("Começar treino");
  await tap("Pular");
  for (let j = 0; j < 50; j++) {
    if (await p.getByText("Prancha", { exact: true }).count()) break;
    const log = (await read()).twelve.logs[3];
    await tap(log.until || log.remaining ? "Pular" : "Feito");
  }
  await p.getByLabel("Quantidade realizada").fill("9");
  await tap("Iniciar cronômetro");
  await tap("Voltar para Hoje");
  await p.reload();
  await tap("Continuar");
  await tap("Retomar");
  await p.clock.fastForward(10000);
  await p.getByText("Descanso", { exact: true }).waitFor();
  assert.equal(Object.values((await read()).twelve.logs[3].records).at(-1), 9);
  await tap("Voltar para Hoje");
  await advance(2);
  await shot("optional");
  await tap("Descansar hoje");
  await shot("skipped");
  await advance(51);
  await p.getByText("Semana 9 / 12").waitFor();
  await shot("phase3");
  for (const width of [320, 360, 412, 820]) {
    await p.setViewportSize({ width, height: 730 });
    assert.equal(await p.evaluate(() => document.body.scrollWidth), width);
  }
  await p.setViewportSize({ width: 375, height: 812 });
  await advance(28);
  await shot("end");
  await tap("Ver avaliação final");
  assert.equal(await p.getByLabel("Flexões seguidas").inputValue(), "7");
  assert.equal(errors.length, 0);
  console.log("12 semanas OK");
} finally {
  await b.close();
}
