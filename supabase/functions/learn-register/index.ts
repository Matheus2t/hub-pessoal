import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.115.0";

const projectUrl = Deno.env.get("SUPABASE_URL") ?? "";

function keyFromEnvironment(name: string, legacyName: string): string {
  const encoded = Deno.env.get(name);
  if (encoded) {
    try {
      const keys = JSON.parse(encoded) as Record<string, string>;
      if (keys.default) return keys.default;
    } catch {
      // Fall through to the legacy key while projects migrate API key formats.
    }
  }
  return Deno.env.get(legacyName) ?? "";
}

const publishableKey = keyFromEnvironment("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");
const secretKey = keyFromEnvironment("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
const admin = createClient(projectUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
const authClient = createClient(projectUrl, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
const encoder = new TextEncoder();

function reply(status: number, body: Record<string, unknown> | null, origin: string | null) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
  if (origin && allowedOrigin(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return new Response(body === null ? null : JSON.stringify(body), { status, headers });
}

function allowedOrigin(origin: string): boolean {
  try {
    const host = new URL(origin).hostname;
    return host === "matheus2t.com.br" || host === "localhost" || host === "127.0.0.1" || host.endsWith(".vercel.app");
  } catch {
    return false;
  }
}

async function digestIp(ip: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secretKey), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(ip));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");
  if (request.method === "OPTIONS") return reply(204, null, origin);
  if (request.method !== "POST") return reply(405, { error: "Método não permitido." }, origin);
  if (!projectUrl || !publishableKey || !secretKey) return reply(503, { error: "Cadastro do Learn indisponível." }, origin);
  if (request.headers.get("apikey") !== publishableKey) return reply(401, { error: "Acesso não autorizado." }, origin);
  if (Number(request.headers.get("content-length") ?? 0) > 4096) return reply(413, { error: "Pedido muito grande." }, origin);

  let body: { username?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return reply(400, { error: "Pedido inválido." }, origin);
  }

  const displayUsername = typeof body.username === "string" ? body.username.trim() : "";
  const normalizedUsername = displayUsername.toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  if (!/^[a-z0-9_-]{3,32}$/.test(normalizedUsername)) {
    return reply(422, { error: "Username: use de 3 a 32 letras, números, hífen ou sublinhado." }, origin);
  }
  if (displayUsername.length > 32 || password.length < 8 || password.length > 128) {
    return reply(422, { error: "A senha deve ter entre 8 e 128 caracteres." }, origin);
  }

  const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!ip) return reply(503, { error: "Não foi possível validar a origem do cadastro. Tente novamente." }, origin);
  const fingerprint = await digestIp(ip);
  const { data: attempts, error: limitError } = await admin.rpc("consume_learn_signup_attempt", { p_fingerprint: fingerprint });
  if (limitError) {
    console.error("learn signup rate limit unavailable");
    return reply(503, { error: "Cadastro temporariamente indisponível." }, origin);
  }
  if (Number(attempts) > 5) return reply(429, { error: "Muitas tentativas de cadastro. Tente novamente em uma hora." }, origin);

  const { error: reservationError } = await admin.from("learn_usernames").insert({
    normalized_username: normalizedUsername,
    display_username: displayUsername,
  });
  if (reservationError?.code === "23505") return reply(409, { error: "Esse username já está em uso." }, origin);
  if (reservationError) {
    console.error("learn username reservation failed");
    return reply(503, { error: "Não foi possível criar a conta agora." }, origin);
  }

  const email = `${normalizedUsername}@learn.matheus2t.com.br`;
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { learn_username: normalizedUsername, learn_display_username: displayUsername },
  });
  if (createError || !created.user) {
    await admin.from("learn_usernames").delete().eq("normalized_username", normalizedUsername);
    if (createError?.status === 422 || createError?.status === 409) return reply(409, { error: "Esse username já está em uso." }, origin);
    console.error("learn auth user creation failed");
    return reply(503, { error: "Não foi possível criar a conta agora." }, origin);
  }

  const { data: linked, error: linkError } = await admin.from("learn_usernames").update({ user_id: created.user.id }).eq("normalized_username", normalizedUsername).select("user_id").maybeSingle();
  if (linkError || !linked) {
    await admin.auth.admin.deleteUser(created.user.id);
    await admin.from("learn_usernames").delete().eq("normalized_username", normalizedUsername);
    console.error("learn username link failed");
    return reply(503, { error: "Não foi possível finalizar o cadastro." }, origin);
  }

  return reply(201, { username: displayUsername }, origin);
});
