import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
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
  await p.evaluate(() => {
    const real = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    let first = true;
    navigator.mediaDevices.getUserMedia = (c) => {
      if (first) {
        first = false;
        return Promise.reject(new DOMException("deny", "NotAllowedError"));
      }
      return real(c);
    };
  });
  await tap("Usar câmera");
  await p.getByText("Libere a câmera", { exact: false }).waitFor();
  await tap("Tentar novamente");
  await p.getByText("Enquadre o corpo inteiro").waitFor();
  await p.locator("video").evaluate((v) => {
    window.stream = v.srcObject;
    v.pause();
  });
  await p.clock.fastForward(6500);
  await p.getByText("Vídeo interrompido.", { exact: false }).waitFor();
  assert.equal(await p.evaluate(() => window.stream.active), false);
  await tap("Tentar novamente");
  await p.getByText("Enquadre o corpo inteiro").waitFor();
  await p
    .locator("video")
    .evaluate((v) =>
      v.srcObject.getVideoTracks()[0].dispatchEvent(new Event("ended")),
    );
  await p.getByText("A câmera foi interrompida.").waitFor();
  await tap("Ajustar manualmente");
  assert.deepEqual((await data()).logs[0].sets, before.logs[0].sets);
  console.log(
    "Permissão, vídeo congelado, retomada, interrupção e modo manual OK",
  );
} finally {
  await b.close();
}
