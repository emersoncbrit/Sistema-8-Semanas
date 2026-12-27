import http from "node:http";
import { DatabaseSync } from "node:sqlite";
import webpush from "web-push";
import { slot } from "./time.js";
const { CONTACT, VAPID_PUBLIC, VAPID_PRIVATE, DB_PATH, APP_ORIGIN, PORT } =
  process.env;
if (!DB_PATH || !APP_ORIGIN) throw Error("Configure DB_PATH e APP_ORIGIN");
webpush.setVapidDetails(CONTACT, VAPID_PUBLIC, VAPID_PRIVATE);
const db = new DatabaseSync(DB_PATH);
db.exec(
  "CREATE TABLE IF NOT EXISTS jobs(endpoint TEXT PRIMARY KEY, sub TEXT, zone TEXT, schedule TEXT, last TEXT, expires INTEGER)",
);
const hosts = [
  "fcm.googleapis.com",
  "updates.push.services.mozilla.com",
  "web.push.apple.com",
];
http
  .createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json");
    if (req.url === "/15/api/key" && req.method === "GET")
      return res.end(JSON.stringify({ key: VAPID_PUBLIC }));
    if (
      !["/15/api/schedule", "/15/api/remove"].includes(req.url) ||
      req.method !== "POST" ||
      req.headers.origin !== APP_ORIGIN ||
      req.headers["content-type"] !== "application/json"
    )
      return res.writeHead(403).end();
    try {
      let data = "";
      req.setEncoding("utf8");
      for await (const part of req) {
        data += part;
        if (data.length > 4096) throw Error();
      }
      const { sub, zone, schedule } = JSON.parse(data);
      const url = new URL(sub.endpoint);
      if (
        url.protocol !== "https:" ||
        url.port ||
        url.username ||
        url.password ||
        !hosts.includes(url.hostname)
      )
        throw Error();
      if (
        !/^[\w-]{87}$/.test(sub.keys.p256dh) ||
        !/^[-\w]{22}$/.test(sub.keys.auth)
      )
        throw Error();
      if (req.url === "/15/api/remove") {
        const job = db
          .prepare("SELECT sub FROM jobs WHERE endpoint=?")
          .get(url.href);
        if (job && JSON.parse(job.sub).keys.auth === sub.keys.auth)
          db.prepare("DELETE FROM jobs WHERE endpoint=?").run(url.href);
        return res.end("{}");
      }
      if (
        typeof zone !== "string" ||
        !Array.isArray(schedule) ||
        schedule.length !== 5 ||
        !schedule.every(
          (t) => t === null || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t),
        )
      )
        throw Error();
      slot(zone, schedule, new Date());
      const clean = {
        endpoint: url.href,
        keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
      };
      db.prepare("INSERT OR REPLACE INTO jobs VALUES (?,?,?,?, '',?)").run(
        url.href,
        JSON.stringify(clean),
        zone,
        JSON.stringify(schedule),
        Date.now() + 90 * 86400000,
      );
      res.end("{}");
    } catch {
      res.writeHead(400).end();
    }
  })
  .listen(Number(PORT || 8787), "127.0.0.1");
async function check() {
  const now = new Date();
  db.prepare("DELETE FROM jobs WHERE expires<=?").run(+now);
  for (const job of db.prepare("SELECT * FROM jobs").all()) {
    const due = slot(job.zone, JSON.parse(job.schedule), now);
    if (!due || due === job.last) continue;
    try {
      await webpush.sendNotification(JSON.parse(job.sub), "diario", {
        TTL: 300,
        timeout: 5000,
      });
      db.prepare("UPDATE jobs SET last=? WHERE endpoint=?").run(
        due,
        job.endpoint,
      );
    } catch (e) {
      if ([404, 410].includes(e.statusCode))
        db.prepare("DELETE FROM jobs WHERE endpoint=?").run(job.endpoint);
    }
  }
  setTimeout(check, 15000);
}
check();
