import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
const url = Deno.env.get("SUPABASE_URL")!;
const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const origins = new Set([
  "https://sistema-8-semanas.vercel.app",
  "https://diario15-brit-8fc2.buddingjoy64.chatgpt.site",
]);
const devices = () => db.from("diario_devices");
async function secret(label: string, initial: string | null = null) {
  const { data, error } = await db.rpc("diario_secret", { label, initial });
  if (error) throw error;
  return data;
}
function valid(endpoint: string) {
  const dest = new URL(endpoint);
  return (
    endpoint.length < 2048 &&
    dest.protocol === "https:" &&
    !dest.port &&
    !dest.username &&
    !dest.password &&
    !dest.hash &&
    dest.href === endpoint &&
    /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|updates\.push\.services\.mozilla\.com)$/.test(
      dest.hostname,
    )
  );
}
Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  const op = new URL(req.url).pathname.split("/").pop();
  const headers = {
    "Access-Control-Allow-Origin": origins.has(origin) ? origin : "null",
    Vary: "Origin",
    "Access-Control-Allow-Headers": "content-type,authorization",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Cache-Control": "no-store",
    "Content-Type": "application/json",
  };
  const reply = (body: unknown = {}, status = 200) =>
    new Response(JSON.stringify(body), { headers, status });
  try {
    if (req.method === "OPTIONS") return reply();
    if (op === "dispatch") {
      const token = req.headers.get("x-diario-token");
      if (
        req.method !== "POST" ||
        !token ||
        token !== (await secret("diario_cron_token"))
      )
        return reply({}, 403);
    } else if (!origins.has(origin)) return reply({}, 403);
    if (op === "dispatch" || op === "key") {
      const pair = JSON.parse(
        (await secret("diario_vapid")) ||
          (await secret(
            "diario_vapid",
            JSON.stringify(webpush.generateVAPIDKeys()),
          )),
      );
      if (op === "key") return reply({ key: pair.publicKey });
      const { data, error } = await db.rpc("diario_due");
      if (error) throw error;
      let sent = 0;
      for (let i = 0; i < data.length; i += 10) {
        await Promise.all(
          data
            .slice(i, i + 10)
            .map(async ({ target, slot }: { target: string; slot: string }) => {
              if (!valid(target)) return;
              const { data: claimed } = await devices()
                .update({ last_slot: slot })
                .eq("endpoint", target)
                .or("last_slot.is.null,last_slot.neq." + slot)
                .select("last_slot");
              if (!claimed?.length) return;
              try {
                const request = webpush.generateRequestDetails(
                  { endpoint: target },
                  null,
                  { TTL: 300, vapidDetails: { subject: url, ...pair } },
                );
                const result = await fetch(target, {
                  method: "POST",
                  headers: request.headers,
                  redirect: "error",
                  signal: AbortSignal.timeout(5000),
                });
                await result.body?.cancel();
                if (result.ok) sent++;
                else if ([404, 410].includes(result.status))
                  await devices().delete().eq("endpoint", target);
              } catch {
                console.warn("Entrega indisponível");
              }
            }),
        );
      }
      return reply({ sent });
    }
    if (
      req.method !== "POST" ||
      !["schedule", "remove"].includes(op || "") ||
      req.headers.get("content-type") !== "application/json"
    )
      return reply({}, 400);
    const body = await req.text();
    if (body.length > 4096) return reply({}, 413);
    const { sub, zone, schedule } = JSON.parse(body);
    const endpoint = sub?.endpoint;
    if (
      typeof endpoint !== "string" ||
      !valid(endpoint) ||
      !/^[-\w]{22}$/.test(sub?.keys?.auth)
    )
      return reply({}, 400);
    const proof = Array.from(
      new Uint8Array(
        await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(sub.keys.auth),
        ),
      ),
    )
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("");
    if (op === "remove") {
      const { error } = await devices()
        .delete()
        .eq("endpoint", endpoint)
        .eq("proof", proof);
      return reply({}, error ? 503 : 200);
    }
    if (
      typeof zone !== "string" ||
      !/^[-A-Za-z0-9_+/]{1,80}$/.test(zone) ||
      !Array.isArray(schedule) ||
      schedule.length !== 5 ||
      !schedule.some(Boolean) ||
      !schedule.every(
        (t) =>
          t === null ||
          (typeof t === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t)),
      )
    )
      return reply({}, 400);
    try {
      new Intl.DateTimeFormat("en", { timeZone: zone });
    } catch {
      return reply({}, 400);
    }
    let owner: string | null = null;
    const authorization = req.headers.get("authorization");
    if (authorization) {
      const jwt = authorization.match(/^Bearer (.+)$/i)?.[1];
      if (!jwt) return reply({}, 401);
      const { data, error } = await db.auth.getUser(jwt);
      if (error || !data.user) return reply({}, 401);
      owner = data.user.id;
    }
    const payload = {
      owner,
      zone,
      schedule,
      expires: new Date(Date.now() + 90 * 86400000).toISOString(),
    };
    const { error } = await devices().insert({ endpoint, proof, ...payload });
    if (error?.code === "23505") {
      const result = await devices()
        .update(payload)
        .eq("endpoint", endpoint)
        .eq("proof", proof)
        .select("expires");
      if (!result.data?.length) return reply({}, 403);
    } else if (error) throw error;
    return reply({ expires: payload.expires });
  } catch (e) {
    return reply(
      {},
      e instanceof SyntaxError || e instanceof TypeError ? 400 : 503,
    );
  }
});
