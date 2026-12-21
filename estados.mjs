import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  let p = await b.newPage({ viewport: { width: 320, height: 568 } });
  p.setDefaultTimeout(3500);
  await p.clock.install({ time: new Date("2026-02-02T12:00:00") });
  await p.goto("http://localhost:8077");
  await p.getByText("Continuar sem conta").click();
  await p.getByText("Plano clássico de 8 semanas").click();
  let click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Pular testes e usar padrões");
  await click("COMEÇAR TREINO");
  await p.locator("input").fill("3");
  await p.reload();
  await click("CONTINUAR");
  assert.equal(await p.locator("input").inputValue(), "3");
  await click("FEITO");
  await p.clock.fastForward(76000);
  await p.getByText("Série 2 de 3").waitFor();
  console.log("Automático OK");
  await click("Hoje");
  await click("Fotos");
  await p
    .locator("input")
    .setInputFiles({
      name: "teste.png",
      mimeType: "image/png",
      buffer: await p.screenshot(),
    });
  await p.locator("img").first().waitFor();
  await click("Progresso");
  await p.locator("select").selectOption({ label: "Peso (kg)" });
  await p.locator("input").fill("71,5");
  await click("Ajustes");
  await p.locator("select").last().selectOption("90");
  await p.reload();
  let v = await p.evaluate(() => JSON.parse(localStorage["sistema8-casa-v3"]));
  assert.equal(v.seconds, 90);
  assert.equal(v.measures[0][0], "71,5");
  assert.ok(v.photos[0]);
  await p.clock.fastForward(86400000 * 2);
  await p.getByText("Zona Segura").waitFor();
  await p.clock.fastForward(86400000 * 2);
  await p.getByText("Sem problema, retome hoje").waitFor();
  console.log("Fotos, medidas, ajustes, descanso e retomada OK");
} finally {
  await b.close();
}
