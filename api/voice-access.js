import crypto from "node:crypto";
import { metric } from "@vercel/functions";

export const maxDuration = 30;

export const VOICE_COOKIE_NAME = "ns_voice_pass";
const STRIPE_PAYMENT_LINK_5_EUR = "https://buy.stripe.com/00w3cvbwC6oDgobbT8gbm0I";
const MIN_AMOUNT_CENTS = 500;
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export function parseCookies(cookieHeader) {
  const out = Object.create(null);
  if (!cookieHeader) return out;
  for (const part of String(cookieHeader).split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

export function signVoicePass(sessionId, secret) {
  const payload = Buffer.from(
    JSON.stringify({
      sid: String(sessionId),
      iat: Math.floor(Date.now() / 1000)
    }),
    "utf8"
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyVoicePass(token, secret) {
  if (!token || !secret || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data || typeof data.sid !== "string" || !data.sid.startsWith("cs_")) return null;
    return data;
  } catch {
    return null;
  }
}

export function isVoiceCookieValid(request) {
  const secret = process.env.TTS_TOKEN_SECRET?.trim();
  if (!secret || secret.length < 32) return false;
  const cookies = parseCookies(request.headers.get("cookie"));
  return Boolean(verifyVoicePass(cookies[VOICE_COOKIE_NAME], secret));
}

function buildCookieHeader(token, request) {
  const isLocal = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?/.test(request.url || "");
  const parts = [
    `${VOICE_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    `Max-Age=${COOKIE_MAX_AGE_SECONDS}`,
    "HttpOnly",
    "SameSite=Lax"
  ];
  if (!isLocal) parts.push("Secure");
  return parts.join("; ");
}

export async function GET(request) {
  const unlocked = isVoiceCookieValid(request);
  const ttsConfigured = Boolean(
    process.env.OPENROUTER_API_KEY?.trim() &&
      process.env.TTS_TOKEN_SECRET?.trim()?.length >= 32
  );
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
  return Response.json(
    {
      ok: true,
      unlocked,
      ttsConfigured,
      stripeConfigured,
      paymentLink: STRIPE_PAYMENT_LINK_5_EUR
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request) {
  const startedAt = performance.now();
  let outcome = "error";

  try {
    const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
    const tokenSecret = process.env.TTS_TOKEN_SECRET?.trim();
    if (!stripeKey || !tokenSecret || tokenSecret.length < 32) {
      outcome = "unconfigured";
      return Response.json(
        {
          error:
            "Vérification serveur Stripe non configurée (STRIPE_SECRET_KEY ou TTS_TOKEN_SECRET manquante sur Vercel)."
        },
        { status: 503 }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      outcome = "invalid_json";
      return Response.json({ error: "Format JSON invalide." }, { status: 400 });
    }

    const sessionId = String(body?.sessionId || "").trim();
    if (!/^cs_(live|test)_[A-Za-z0-9_]{12,140}$/.test(sessionId)) {
      outcome = "invalid_session_id";
      return Response.json({ error: "Identifiant de session Stripe invalide." }, { status: 400 });
    }

    const stripeRes = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${stripeKey}`
        }
      }
    );

    if (!stripeRes.ok) {
      outcome = "stripe_lookup_failed";
      return Response.json(
        { error: "Session de paiement introuvable ou expirée auprès de Stripe." },
        { status: 404 }
      );
    }

    const session = await stripeRes.json();
    const paid = session?.payment_status === "paid";
    const rightCurrency = String(session?.currency || "").toLowerCase() === "eur";
    const rightAmount = Number(session?.amount_total || 0) >= MIN_AMOUNT_CENTS;

    if (!paid || !rightCurrency || !rightAmount) {
      outcome = "not_paid";
      return Response.json(
        { error: "Ce paiement de 5 € n'est pas encore confirmé comme réglé sur Stripe." },
        { status: 402 }
      );
    }

    const token = signVoicePass(sessionId, tokenSecret);
    outcome = "unlocked";
    return Response.json(
      { ok: true, unlocked: true },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "Set-Cookie": buildCookieHeader(token, request)
        }
      }
    );
  } catch (err) {
    outcome = "upstream_error";
    console.error("[api/voice-access] Error:", err?.name || "UnknownError");
    return Response.json({ error: "Erreur lors de la vérification du paiement." }, { status: 502 });
  } finally {
    metric("voice_access.requests", 1, { outcome });
    metric("voice_access.duration_ms", Math.round(performance.now() - startedAt), { outcome });
  }
}
