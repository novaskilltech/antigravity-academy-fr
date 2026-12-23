import crypto from "node:crypto";
import { metric } from "@vercel/functions";
import { isVoiceCookieValid } from "./voice-access.js";

export const maxDuration = 60;

const OPENROUTER_MODEL = "openai/gpt-audio";
const OPENROUTER_VOICE = "onyx";
const MAX_TEXT_CHARS = 900;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQ = 20;

const rateBuckets = Object.create(null);

function hashIp(request) {
  const ip = (request.headers.get("x-forwarded-for") || "local").split(",")[0].trim() || "local";
  return crypto.createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

function checkRateLimit(key) {
  const now = Date.now();
  const entry = rateBuckets[key];
  if (!entry || now - entry.start > RATE_WINDOW_MS) {
    rateBuckets[key] = { start: now, count: 1 };
    return true;
  }
  if (entry.count >= RATE_MAX_REQ) return false;
  entry.count += 1;
  return true;
}

function buildWavFromPcm16(pcmBuffer, sampleRate = 24000, channels = 1) {
  const byteRate = sampleRate * channels * 2;
  const blockAlign = channels * 2;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34); // bits per sample
  header.write("data", 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

export async function POST(request) {
  const startedAt = performance.now();
  let outcome = "error";

  try {
    // Strictly fail closed: require valid HMAC-signed cookie minted by /api/voice-access after paid Stripe check
    if (!isVoiceCookieValid(request)) {
      outcome = "unauthorized";
      return Response.json(
        { error: "Lecture audio réservée aux utilisateurs ayant débloqué le Pack Avatar NovaSkill (5 €)." },
        { status: 401 }
      );
    }

    if (!checkRateLimit(hashIp(request))) {
      outcome = "rate_limited";
      return Response.json(
        { error: "Trop de demandes de lecture audio rapprochées. Patientez quelques secondes." },
        { status: 429 }
      );
    }

    const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
    if (!openRouterKey) {
      outcome = "unconfigured";
      return Response.json(
        { error: "Service audio OpenRouter non configuré sur cet environnement." },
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

    const text = String(body?.text || "").replace(/\s+/g, " ").trim();
    if (text.length < 4 || text.length > MAX_TEXT_CHARS) {
      outcome = "invalid_input";
      return Response.json(
        { error: `Le texte à lire doit contenir entre 4 et ${MAX_TEXT_CHARS} caractères.` },
        { status: 400 }
      );
    }

    // Strict rule: exclusively use OpenRouter studio audio model (no local OS/third-party free TTS)
    const orRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openRouterKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://antigravity-academy-fr.vercel.app",
        "X-Title": "Antigravity Academy FR"
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        modalities: ["text", "audio"],
        audio: { voice: OPENROUTER_VOICE, format: "pcm16" },
        stream: true,
        messages: [
          {
            role: "system",
            content:
              "Tu es l'avatar narrateur studio de NovaSkill Tech Campus. Lis exactement le texte français fourni à voix haute avec une diction posée, claire, calme et chaleureuse. Ne commente pas et n'ajoute aucun mot."
          },
          { role: "user", content: text }
        ]
      })
    });

    if (!orRes.ok) {
      outcome = orRes.status === 403 || orRes.status === 429 ? "quota_exceeded" : "upstream_error";
      console.error("[api/tts] OpenRouter status:", orRes.status);
      return Response.json(
        {
          error:
            orRes.status === 403 || orRes.status === 429
              ? "Le quota mensuel OpenRouter de l'avatar vocal est temporairement atteint. Réessayez plus tard."
              : "Impossible de générer la voix studio OpenRouter pour le moment."
        },
        { status: 502 }
      );
    }

    const sseText = await orRes.text();
    const pcmChunks = [];
    for (const line of sseText.split("\n")) {
      if (!line.startsWith("data: ") || line === "data: [DONE]") continue;
      try {
        const parsed = JSON.parse(line.slice(6));
        const b64 = parsed?.choices?.[0]?.delta?.audio?.data;
        if (b64) pcmChunks.push(Buffer.from(b64, "base64"));
      } catch {
        // Ignore malformed SSE keep-alive lines
      }
    }

    if (!pcmChunks.length) {
      outcome = "empty_audio";
      return Response.json(
        { error: "OpenRouter n'a retourné aucun flux audio exploitable." },
        { status: 502 }
      );
    }

    const wavBuffer = buildWavFromPcm16(Buffer.concat(pcmChunks), 24000, 1);
    outcome = "success";
    return new Response(wavBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Content-Length": String(wavBuffer.length),
        "Cache-Control": "private, max-age=3600"
      }
    });
  } catch (err) {
    outcome = "upstream_error";
    console.error("[api/tts] Error:", err?.name || "UnknownError");
    return Response.json({ error: "Erreur serveur lors de la lecture vocale." }, { status: 502 });
  } finally {
    metric("tts.requests", 1, { outcome });
    metric("tts.duration_ms", Math.round(performance.now() - startedAt), { outcome });
  }
}
