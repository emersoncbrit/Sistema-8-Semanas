import { createClient } from "npm:@supabase/supabase-js@2";
const url = Deno.env.get("SUPABASE_URL")!;
const options = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};
const origins = [
  "https://sistema-8-semanas.vercel.app",
  "https://diario15-brit-8fc2.buddingjoy64.chatgpt.site",
];
Deno.serve(async (req) => {
  const origin = req.headers.get("Origin") || "";
  if (!origins.includes(origin)) return new Response(null, { status: 403 });
  const headers = {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "authorization, apikey, x-client-info, content-type",
    "Cache-Control": "no-store",
    Vary: "Origin",
  };
  const reply = (status: number) => new Response(null, { status, headers });
  if (req.method === "OPTIONS") return reply(204);
  if (req.method !== "POST") return reply(405);
  try {
    const token = req.headers
      .get("authorization")
      ?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) return reply(401);
    const client = createClient(
      url,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      options,
    );
    const {
      data: { user },
      error,
    } = await client.auth.getUser(token);
    if (error || !user?.email) return reply(401);
    const { password, confirm } = await req.json();
    if (
      confirm !== "EXCLUIR" ||
      typeof password !== "string" ||
      !password.length
    )
      return reply(400);
    const check = await client.auth.signInWithPassword({
      email: user.email,
      password,
    });
    if (check.error || check.data.user?.id !== user.id) return reply(403);
    const admin = createClient(
      url,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      options,
    );
    const result = await admin.auth.admin.deleteUser(user.id);
    return reply(result.error ? 503 : 204);
  } catch {
    return reply(503);
  }
});
