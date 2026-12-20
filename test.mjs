import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  let p = await b.newPage({
    viewport: { width: 360, height: 740 },
    hasTouch: true,
  });
  p.setDefaultTimeout(3000);
  let err = [];
  p.on("pageerror", (e) => {
    err.push(e);
    console.log(e);
  });
  await p.goto("http://localhost:8077");
  await p.getByText("Continuar sem conta").click();
  let tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  async function shot(x) {
    await p.waitForTimeout(180);
    console.log(
      x,
      await p.evaluate(() => [
        document.body.scrollWidth,
        document.body.scrollHeight,
      ]),
    );
    await p.screenshot({ path: "/tmp/" + x + ".png" });
  }
  await shot("setup");
  let today = await p.evaluate(() => new Date().getDay());
  if ([0, 3].includes(today))
    await p
      .locator("select")
      .nth(today === 3 ? 0 : 1)
      .selectOption("1");
  await tap("Próximo");
  await shot("teste");
  for (let j = 0; j < 4; j++) await tap("Pular (usar valor padrão)");
  await shot("hoje");
  await tap("COMEÇAR TREINO");
  await shot("treino");
  await tap("Dicas de técnica");
  await tap("Dicas de técnica");
  for (let j = 0; j < 12; j++) {
    if (j === 9) {
      await shot("prancha");
      await tap("Iniciar cronômetro");
      await p.waitForTimeout(1100);
    }
    await tap("FEITO");
    if (!j) {
      await p.reload();
      await tap("CONTINUAR");
      await shot("pausa");
    }
    if (j === 2) await shot("nota");
    if (j < 11) await tap("Pular");
  }
  await shot("fim");
  await tap("Fechar");
  for (let x of ["Progresso", "Fotos", "Ajustes"]) {
    await tap(x);
    await shot(x);
  }
  await tap("Refazer teste");
  await tap("Voltar");
  await p.reload();
  assert.equal(await p.locator("nav button").count(), 4);
  assert.equal(
    await p.evaluate(
      () =>
        JSON.parse(localStorage["sistema8-casa-v3"]).logs[0].sets.flat().length,
    ),
    12,
  );
  assert.deepEqual(err, []);
} finally {
  await b.close();
}
