import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(5000);
  let plan = null, backup = null;
  let errs = [];
  p.on("pageerror", (e) => errs.push(e));
  const user = {
    id: "00000000-0000-4000-8000-000000000003",
    email: "demo@example.invalid",
  };
  await p.route("https://*.supabase.co/**", async (r) => {
    const req = r.request(),
      uri = new URL(req.url()).pathname;
    let json = {};
    if (uri.endsWith("/signup")) json = user;
    if (uri.endsWith("/token"))
      json = {
        access_token: "mock.access.only",
        refresh_token: "mock",
        expires_in: 3600,
        token_type: "bearer",
        user,
      };
    if (uri.endsWith("/user")) json = user;
    if (uri.endsWith("/private_progress")) {
      if (req.method() === "GET") json = backup ? [backup] : [];
      else {
        backup = req.postDataJSON();
        json = {revision:backup.revision};
      }
    }
    if (uri.endsWith("/workouts")) {
      if (req.method() === "POST") plan = req.postDataJSON().plan;
      else json = plan ? [{ plan }] : [];
    }
    await r.fulfill({ json });
  });
  await p.goto("http://localhost:8077");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.waitForTimeout(600);
  await p.screenshot({ path: "/workspace/Login-V7.png" });
  await click("Criar conta");
  await p.locator("[name=email]").fill(user.email);
  await p.locator("[name=password]").fill("demo-local-test");
  await click("Criar conta");
  await p.getByText("Confirme seu e-mail e volte para entrar.").waitFor();
  await click("Entrar");
  await p.getByText("Plano clássico de 8 semanas").click();
  await click("Pular testes e usar padrões");
  await click("Ajustes");
  await p.locator("select").last().selectOption("90");
  await click("Fotos");
  await p.locator("input[type=file]").setInputFiles({
    name:"sample.png",mimeType:"image/png",buffer:await p.screenshot()
  });
  await p.locator("img").first().waitFor();
  await click("Progresso");
  await p.getByLabel("Gráfico").selectOption({label:"Cintura (cm)"});
  await p.locator(".history input").fill("80,1");
  await click("Ajustes");
  assert.equal(backup,null);
  p.on("dialog",d=>d.accept());
  await click("Sincronizar fotos e medidas");
  const done = () => p.getByText("Fotos e medidas sincronizadas").waitFor();
  await done();
  assert.equal(backup.payload.measures[0][1],"80,1");
  assert.match(Object.values(backup.payload.photos)[0],/^data:image\/jpeg/);
  await p.evaluate(id => {
    const key = "sistema8-casa-v3:"+id;
    localStorage.removeItem(key);
    localStorage.removeItem(key+":private");
  },user.id);
  await p.reload();
  await click("Ajustes");
  await click("Sincronizar fotos e medidas");
  await done();
  await click("Fotos");
  await p.locator("img").first().waitFor();
  await click("Progresso");
  await p.getByLabel("Gráfico").selectOption({label:"Cintura (cm)"});
  assert.equal(await p.locator(".history input").inputValue(),"80,1");
  await p.locator(".history input").fill("81");
  await click("Ajustes");
  await done();
  assert.equal(backup.payload.measures[0][1],"81");
  await click("Fotos");
  await click("Excluir");
  await click("Ajustes");
  await done();
  assert.deepEqual(backup.payload.photos,{});
  assert.equal(backup.payload.measures[0][1],"81");
  const classic=structuredClone(plan);
  await click("Plano de 12 semanas");
  await click("Iniciar 12 semanas");
  await click("Progresso");
  await click("Ver avaliações");
  await p.getByLabel("Flexões seguidas").fill("5");
  await p.getByText("Medidas atuais (opcional)").click();
  await p.getByLabel("Altura (cm)").fill("170");
  await click("Ajustes");
  await done();
  assert.equal(plan.active12,true);
  assert.equal(plan.twelve.checks[0][0],"5");
  assert.ok(!("checkpoints" in plan || "measures" in plan.twelve));
  assert.equal(backup.payload.checkpoints["q"+plan.twelve.start+"-0"][2],"170");
  await p.reload();
  await click("Ajustes");
  await click("Voltar ao plano de 8 semanas");
  await click("Progresso");
  await p.getByLabel("Gráfico").selectOption({label:"Cintura (cm)"});
  assert.equal(await p.locator(".history input").inputValue(),"81");
  await click("Ajustes");
  assert.deepEqual(plan.tests,classic.tests);
  assert.deepEqual(plan.logs,classic.logs);
  await click("Continuar plano de 12 semanas");
  await click("Progresso");
  await click("Ver avaliações");
  assert.equal(await p.getByLabel("Flexões seguidas").inputValue(),"5");
  await click("Ajustes");
  await click("Sair da conta");
  await p.getByText("Criar conta").waitFor();
  assert.equal(plan.seconds, 90);
  assert.ok(!("photos" in plan || "measures" in plan));
  assert.equal(errs.length, 0);
  console.log("mock auth, logout and cloud payload OK");
} finally {
  await b.close();
}
