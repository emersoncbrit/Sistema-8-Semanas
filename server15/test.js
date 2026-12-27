import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import webpush from "web-push";
const { publicKey, privateKey } = webpush.generateVAPIDKeys();
const origin = "http://127.0.0.1:8799";
const child = spawn(process.execPath, ["index.js"], {
  cwd: import.meta.dirname,
  env: {
    ...process.env,
    APP_ORIGIN: origin,
    DB_PATH: ":memory:",
    PORT: "8799",
    VAPID_PUBLIC: publicKey,
    VAPID_PRIVATE: privateKey,
    CONTACT: "mailto:test@example.org",
  },
});
try {
  let response;
  for (let i = 0; i < 40 && !response; i++) {
    await new Promise((r) => setTimeout(r, 75));
    response = await fetch(origin + "/15/api/key").catch(() => null);
  }
  assert.equal((await response.json()).key, publicKey);
  const sub = {
    endpoint: "https://fcm.googleapis.com/example",
    keys: { p256dh: publicKey, auth: "a".repeat(22) },
  };
  const post = (path, zone) =>
    fetch(origin + "/15/api/" + path, {
      method: "POST",
      headers: { origin, "Content-Type": "application/json" },
      body: JSON.stringify({
        sub,
        zone,
        schedule: [null, null, null, null, null],
      }),
    });
  assert.equal((await post("schedule", "America/Sao_Paulo")).status, 200);
  assert.equal((await post("schedule", "invalid")).status, 400);
  assert.equal((await post("remove")).status, 200);
  console.log("API local OK");
} finally {
  child.kill();
}
