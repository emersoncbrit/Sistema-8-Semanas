import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({ colorScheme: "light" });
  p.setDefaultTimeout(3000);
  await p.goto("http://localhost:8077");
  await p.getByText("Continuar sem conta").click();
  await p.getByText("Plano clássico de 8 semanas").click();
  await p.getByText("Pular testes e usar padrões").click();
  await p.getByText("Progresso", { exact: true }).click();
  for (const width of [1366, 760, 759, 390, 320, 280, 820]) {
    await p.setViewportSize({ width, height: width < 350 ? 568 : 800 });
    const result = await p.evaluate(() => [
      document.body.scrollWidth,
      ...["html", "body", "#root", "main"].map(
        (s) => getComputedStyle(document.querySelector(s)).backgroundColor,
      ),
    ]);
    console.log(width, ...result);
    if (!process.argv[2]) {
      assert.equal(result[0], width);
      assert.ok(result.slice(1).every((x) => x === "rgb(5, 7, 15)"));
      assert.equal(await p.locator(".chart").count(), 1);
    }
    if (width === 320) await p.screenshot({ path: "/tmp/radar.png" });
  }
} finally {
  await b.close();
}
