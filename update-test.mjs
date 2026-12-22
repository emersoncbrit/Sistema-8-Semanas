import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({
    serviceWorkers: "block",
    viewport: { width: 390, height: 844 },
  });
  p.setDefaultTimeout(16000);
  await p.clock.install({ time: new Date("2026-02-02T12:00:00") });
  const url = "http://localhost:8077/";
  const old = execFileSync("git", ["show", "aad26d4:docs/index.html"], {
    maxBuffer: 2000000,
  });
  await p.route(
    url,
    (r) => r.fulfill({ body: old, contentType: "text/html" }),
    { times: 1 },
  );
  await p.goto(url);
  const tap = (name) => p.getByRole("button", { name, exact: true }).click();
  const data = () =>
    p.evaluate(() => JSON.parse(localStorage["sistema8-casa-v3"]));
  await tap("Continuar sem conta");
  await tap("Pular testes e usar padrões");
  await tap("Fotos");
  await p.locator("input[type=file]").setInputFiles("public/icon-180.png");
  await p.locator("img").first().waitFor();
  await tap("Progresso");
  await p.locator("select").selectOption({ label: "Peso (kg)" });
  await p.locator("input").fill("71,5");
  await tap("Hoje");
  await tap("COMEÇAR TREINO");
  await p.locator("input").fill("3");
  await tap("FEITO");
  await tap("Pular");
  const before = await data();
  assert.ok(before.photos[0] && before.logs[0].sets[0][0] === 3);
  await p.addInitScript(() => {
    window.sounds = 0;
    const fn = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      window.sounds++;
      return fn.call(this);
    };
  });
  await p.reload();
  await tap("Ajustes");
  await p.getByText("Sons", { exact: true }).waitFor();
  assert.deepEqual(await data(), before);
  await tap("Silenciar sons");
  await p.reload();
  await tap("Ajustes");
  await tap("Ativar sons");
  assert.equal(await p.evaluate(() => window.sounds), 2);
  assert.deepEqual(await data(), before);
  console.log("V9 → V10: registros, foto, medidas, volume e áudio OK");
  await tap("Hoje");
  await tap("CONTINUAR");
  const qty = p.getByLabel("Quantidade realizada");
  assert.equal(await p.getByRole("button", { name: /câmera/i }).count(), 0);
  assert.equal(await qty.getAttribute("placeholder"), "4");
  await qty.fill("2");
  await tap("FEITO");
  assert.deepEqual((await data()).logs[0].sets[0], [3, 2]);
  console.log("Sessão antiga preservada com registro manual");
} finally {
  await b.close();
}
