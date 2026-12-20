import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
const url = Deno.env.get("SUPABASE_URL")!;
const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Content-Type": "application/json",
};
const reply = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers });
async function secret(label: string, initial: string | null = null) {
  const { data, error } = await db.rpc("training_secret", { label, initial });
  if (error) throw error;
  return data;
}
Deno.serve(async (req) => {
  try {
    if (
      req.method !== "GET" &&
      (req.method !== "POST" ||
        !req.headers.get("x-training-token") ||
        req.headers.get("x-training-token") !==
          (await secret("training_cron_token")))
    )
      return reply({}, 403);
    const pair = JSON.parse(
      (await secret("training_vapid")) ||
        (await secret(
          "training_vapid",
          JSON.stringify(webpush.generateVAPIDKeys()),
        )),
    );
    if (req.method === "GET") return reply({ publicKey: pair.publicKey });
    const { data, error } = await db.rpc("training_due");
    if (error) throw error;
    let sent = 0;
    for (const { uid, target, day_local } of data) {
      const row = () => db.from("training_devices");
      const dest = new URL(target);
      if (
        dest.protocol !== "https:" ||
        dest.port ||
        dest.username ||
        dest.password ||
        !/^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|updates\.push\.services\.mozilla\.com)$/.test(
          dest.hostname,
        )
      )
        continue;
      const { data: claim } = await row()
        .update({ sent: day_local })
        .eq("owner", uid)
        .eq("endpoint", target)
        .or("sent.is.null,sent.neq." + day_local)
        .select("sent");
      if (!claim?.length) continue;
      try {
        // Empty Web Push payload. The device supplies the message locally.
        const details = webpush.generateRequestDetails(
          { endpoint: target },
          null,
          { TTL: 1800, vapidDetails: { subject: url, ...pair } },
        );
        const result = await fetch(target, {
          method: "POST",
          headers: details.headers,
          redirect: "error",
          signal: AbortSignal.timeout(5000),
        });
        await result.body?.cancel();
        if ([404, 410].includes(result.status))
          await row().delete().eq("owner", uid).eq("endpoint", target);
        else if (result.ok) sent++;
        else throw Error("provider");
      } catch {
        await row()
          .update({ sent: null })
          .eq("owner", uid)
          .eq("endpoint", target);
      }
    }
    return reply({ sent });
  } catch {
    return reply({ error: "Unavailable" }, 503);
  }
});
