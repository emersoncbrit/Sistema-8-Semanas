import { chromium } from "playwright";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (const mode of ["classic", "quarter", "oldQuarter"]) {
    const p = await browser.newPage({
      viewport: { width: 360, height: 740 },
      serviceWorkers: "block",
    });
    p.setDefaultTimeout(5000);
    const requests = [];
    p.on("request", (r) => {
      if (/\/pose\/|mediapipe/.test(r.url())) requests.push(r.url());
    });
    await p.addInitScript(() => {
      window.captureRequests = 0;
      navigator.mediaDevices.getUserMedia = async () => {
        window.captureRequests++;
        throw Error("Sem câmera");
      };
    });
    await p.clock.install({ time: new Date("2026-02-02T12:00:00") });
    const tap = (name) => p.getByRole("button", { name, exact: true }).click();
    const qty = p.getByLabel("Quantidade realizada");
    const url = "http://localhost:8077/";
    if (mode === "oldQuarter") {
      const old = execFileSync("git", ["show", "75ba207:docs/index.html"], {
        maxBuffer: 2000000,
      });
      await p.route(
        url,
        (r) => r.fulfill({ body: old, contentType: "text/html" }),
        { times: 1 },
      );
    }
    await p.goto(url);
    await tap("Continuar sem conta");
    if (mode === "classic") {
      await tap("Plano clássico de 8 semanas");
      await tap("Pular testes e usar padrões");
      await tap("Modo batalha");
      await tap("COMEÇAR TREINO");
      await p.locator(".enemy").waitFor();
    } else {
      await tap("Iniciar 12 semanas");
      await tap("Começar treino");
      await tap("Pular");
      if (mode === "oldQuarter") {
        await qty.fill("5");
        await tap("Feito");
        await p.reload();
        await tap("Continuar");
        await tap("Pular");
      }
    }
    assert.equal(
      await qty.getAttribute("placeholder"),
      mode === "oldQuarter" ? "15" : "17",
    );
    assert.equal(await p.locator("video, .lens").count(), 0);
    assert.equal(await p.getByRole("button", { name: /câmera/i }).count(), 0);
    await tap("Dicas de técnica");
    await tap("Dicas de técnica");
    await qty.fill("8");
    await tap(mode === "classic" ? "FEITO" : "Feito");
    const plan = await p.evaluate(() =>
      JSON.parse(localStorage["sistema8-casa-v3"]),
    );
    if (mode === "classic") assert.deepEqual(plan.logs[0].sets[0], [8]);
    else
      assert.deepEqual(
        Object.values(plan.twelve.logs[0].records),
        mode === "oldQuarter" ? [5, 8] : [8],
      );
    assert.equal(await p.evaluate(() => window.captureRequests), 0);
    assert.deepEqual(requests, []);
    console.log(mode, "sem ativação, permissão ou download de câmera");
    await p.close();
  }
} finally {
  await browser.close();
}
