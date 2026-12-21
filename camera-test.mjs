import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on("pageerror", (e) => console.log(e.message));
  p.on("console", (e) => {
    if (e.type() === "error") console.log(e.text().slice(0, 120));
  });
  p.setDefaultTimeout(12000);
  await p.clock.install({ time: new Date("2026-02-02T12:00:00") });
  await p.goto("http://localhost:8077");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Continuar sem conta");
  await p.getByText("Plano clássico de 8 semanas").click();
  await click("Pular testes e usar padrões");
  await click("Modo batalha");
  await p.clock.fastForward(3500);
  await p.screenshot({ path: "/tmp/home9.png" });
  await click("COMEÇAR TREINO");
  await p.waitForTimeout(600);
  await p.screenshot({ path: "/tmp/battle.png" });
  await click("Usar câmera");
  await p.getByText("Enquadre o corpo inteiro").waitFor();
  assert.ok(await p.locator("video").evaluate((v) => v.srcObject.active));
  await p.evaluate(
    () => (window.testStream = document.querySelector("video").srcObject),
  );
  await click("Ajustar manualmente");
  await p.waitForFunction(() => !window.testStream.active);
  await p.locator("input").fill("4");
  await click("FEITO");
  console.log("Detector, câmera, encerramento e registro OK");
} finally {
  await b.close();
}
