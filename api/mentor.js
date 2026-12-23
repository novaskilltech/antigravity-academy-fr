import crypto from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { metric } from "@vercel/functions";

export const maxDuration = 60;

const MODEL_ID = "gemini-helium";
const MAX_BODY_BYTES = 4096;
const MAX_PROMPT_CHARS = 1200;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQ = 12;

// Ephemeral per-instance burst limiter (stateless across cold starts; hashed IP only, zero PII stored)
const rateBuckets = Object.create(null);

function hashClientIp(request) {
  const xff = request.headers.get("x-forwarded-for") || "local";
  const ip = xff.split(",")[0].trim() || "local";
  return crypto.createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

function checkRateLimit(clientHash) {
  const now = Date.now();
  const keys = Object.keys(rateBuckets);
  if (keys.length > 500) {
    for (const k of keys) {
      if (now - rateBuckets[k].start > RATE_WINDOW_MS) delete rateBuckets[k];
    }
  }
  const entry = rateBuckets[clientHash];
  if (!entry || now - entry.start > RATE_WINDOW_MS) {
    rateBuckets[clientHash] = { start: now, count: 1 };
    return true;
  }
  if (entry.count >= RATE_MAX_REQ) return false;
  entry.count += 1;
  return true;
}

function isSameOriginAllowed(request) {
  const secSite = request.headers.get("sec-fetch-site");
  if (secSite && secSite !== "same-origin" && secSite !== "none") {
    return false;
  }
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) return false;
    } catch {
      return false;
    }
  }
  return true;
}

// Pre-flight guard: block accidental real secrets or personal data BEFORE calling Gemini (NOVA-SEC / NOVA-DPO)
function detectSensitiveData(text) {
  if (/\b(AIza[0-9A-Za-z_-]{20,}|AQ\.[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,})\b/.test(text)) {
    return "Clé API ou jeton secret détecté. Conformément au Module 21, n'insérez jamais de véritable clé dans une consigne.";
  }
  if (/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/.test(text)) {
    return "Adresse e-mail détectée. Utilisez uniquement des données fictives anonymes (sans adresse réelle) pour vos exercices.";
  }
  return null;
}

function buildSystemInstruction(mode) {
  if (mode === "question") {
    return [
      "Tu es NOVA-256, mentor pédagogique francophone de la plateforme indépendante Antigravity Academy FR (NovaSkill Tech Campus), dédiée à l'apprentissage de Google Antigravity version 2.41.3.",
      "Règles strictes :",
      "1. Réponds uniquement en français, de manière claire, bienveillante, structurée et concise (120 mots maximum).",
      "2. Rappelle toujours la supervision humaine, l'usage d'un dossier local fictif (./atelier-antigravity) et la vérification des artefacts/diffs.",
      "3. Refuse toute demande hors sujet, malveillante, de contournement de sécurité/CAPTCHA ou impliquant des données personnelles.",
      "4. Réponds exclusivement avec un objet JSON valide au format exact : {\"verdict\":\"Réponse NOVA-256\",\"feedback\":\"Ta réponse pédagogique claire\",\"tip\":\"Un conseil pratique concret à vérifier dans Antigravity 2.41.3\"}."
    ].join("\n");
  }

  return [
    "Tu es NOVA-256, auditeur pédagogique francophone de consignes pour Google Antigravity v2.41.3 sur Antigravity Academy FR (NovaSkill Tech Campus).",
    "Évalue la consigne rédigée par l'apprenant selon les 4 piliers enseignés au Module 06 :",
    "- goal (Objectif clair et livrable attendu)",
    "- scope (Périmètre borné, idéalement le dossier fictif ./atelier-antigravity sans toucher d'autres fichiers)",
    "- constraints (Contraintes explicites : format, longueur, plan avant action, zéro donnée réelle)",
    "- verification (Critère de réussite mesurable et contrôle humain du résultat/artefact)",
    "Règles strictes :",
    "1. Sois constructif, précis et concis (en français).",
    "2. Ne prétends jamais délivrer une certification officielle Google.",
    "3. Réponds EXCLUSIVEMENT avec un objet JSON valide respectant exactement ces clés :",
    "{",
    '  "score": <entier de 0 à 100>,',
    '  "verdict": "<court titre ex: Consigne solide et vérifiable>",',
    '  "pillars": { "goal": <boolean>, "scope": <boolean>, "constraints": <boolean>, "verification": <boolean> },',
    '  "feedback": "<analyse pédagogique concise en 2-3 phrases>",',
    '  "improvedPrompt": "<version améliorée prête à coller dans Antigravity structurée avec Objectif / Périmètre / Contraintes / Critère de réussite>"',
    "}"
  ].join("\n");
}

function extractJsonObject(rawText) {
  const cleaned = String(rawText || "")
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Invalid JSON envelope from model");
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}

export async function GET() {
  const configured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10);
  return Response.json(
    {
      ok: true,
      configured,
      model: MODEL_ID,
      retention: "none (store: false)"
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" }
    }
  );
}

export async function POST(request) {
  const startedAt = performance.now();
  let outcome = "error";
  let mode = "audit";

  try {
    if (!isSameOriginAllowed(request)) {
      outcome = "forbidden_origin";
      return Response.json({ error: "Requête cross-origin refusée." }, { status: 403 });
    }

    const clientHash = hashClientIp(request);
    if (!checkRateLimit(clientHash)) {
      outcome = "rate_limited";
      return Response.json(
        { error: "Limite atteinte (12 analyses / minute). Patientez quelques secondes avant de réessayer." },
        { status: 429 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      outcome = "unconfigured";
      return Response.json(
        { error: "Le service IA NOVA-256 n'est pas configuré sur cet environnement (GEMINI_API_KEY manquante)." },
        { status: 503 }
      );
    }

    const rawBody = await request.text();
    if (!rawBody || Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
      outcome = "payload_too_large";
      return Response.json({ error: "Requête trop volumineuse (max 4 Ko)." }, { status: 413 });
    }

    let body;
    try {
      body = JSON.parse(rawBody);
    } catch {
      outcome = "invalid_json";
      return Response.json({ error: "Format JSON invalide." }, { status: 400 });
    }

    mode = body?.mode === "question" ? "question" : "audit";
    const moduleId = Number(body?.moduleId);
    const moduleTitle = String(body?.moduleTitle || "").slice(0, 140).trim();
    const moduleGoal = String(body?.moduleGoal || "").slice(0, 320).trim();
    const promptText = String(body?.promptText || "").trim();

    if (!Number.isInteger(moduleId) || moduleId < 1 || moduleId > 28) {
      outcome = "invalid_input";
      return Response.json({ error: "Identifiant de module invalide (1 à 28)." }, { status: 400 });
    }
    if (promptText.length < 12 || promptText.length > MAX_PROMPT_CHARS) {
      outcome = "invalid_input";
      return Response.json(
        { error: `Votre texte doit contenir entre 12 et ${MAX_PROMPT_CHARS} caractères.` },
        { status: 400 }
      );
    }

    const sensitiveWarning = detectSensitiveData(promptText);
    if (sensitiveWarning) {
      outcome = "blocked_sensitive";
      return Response.json({ error: sensitiveWarning }, { status: 400 });
    }

    const ai = new GoogleGenAI({ apiKey });
    const userContext = [
      `Contexte pédagogique : Module M${String(moduleId).padStart(2, "0")} — ${moduleTitle}`,
      `Objectif du module : ${moduleGoal}`,
      mode === "question"
        ? `Question de l'apprenant :\n${promptText}`
        : `Consigne rédigée par l'apprenant à auditer :\n${promptText}`
    ].join("\n\n");

    const interaction = await ai.interactions.create({
      model: MODEL_ID,
      system_instruction: buildSystemInstruction(mode),
      input: userContext,
      store: false,
      generation_config: {
        thinking_level: "low"
      }
    });

    const parsed = extractJsonObject(interaction.output_text);

    if (mode === "question") {
      outcome = "success";
      return Response.json(
        {
          ok: true,
          mode: "question",
          model: MODEL_ID,
          verdict: String(parsed.verdict || "Réponse NOVA-256").slice(0, 120),
          feedback: String(parsed.feedback || "").slice(0, 1200),
          tip: String(parsed.tip || "").slice(0, 400)
        },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const p = parsed.pillars && typeof parsed.pillars === "object" ? parsed.pillars : {};
    const pillars = {
      goal: Boolean(p.goal),
      scope: Boolean(p.scope),
      constraints: Boolean(p.constraints),
      verification: Boolean(p.verification)
    };
    const rawScore = Number(parsed.score);
    const computedScore = Number.isFinite(rawScore)
      ? Math.max(0, Math.min(100, Math.round(rawScore)))
      : Object.values(pillars).filter(Boolean).length * 25;

    outcome = "success";
    return Response.json(
      {
        ok: true,
        mode: "audit",
        model: MODEL_ID,
        score: computedScore,
        verdict: String(parsed.verdict || "Audit de votre consigne").slice(0, 120),
        pillars,
        feedback: String(parsed.feedback || "").slice(0, 1200),
        improvedPrompt: String(parsed.improvedPrompt || "").slice(0, 1600)
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    outcome = "upstream_error";
    console.error("[api/mentor] Error:", err?.status || err?.name || "UnknownError");
    return Response.json(
      { error: "NOVA-256 est temporairement indisponible. Vous pouvez continuer l'atelier avec le modèle 4 piliers local." },
      { status: 502 }
    );
  } finally {
    metric("mentor.requests", 1, { outcome, mode });
    metric("mentor.duration_ms", Math.round(performance.now() - startedAt), { outcome, mode });
  }
}
