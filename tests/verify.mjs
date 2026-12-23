import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");
const PUB = path.join(ROOT, "public");
const API_FILE = path.join(ROOT, "api", "mentor.js");

console.log("=== NOVA-QA / NOVA-SEC : Verification Suite ===");

// 1. Static Assets & Zero External CDN Leak Check (RGPD / NOVA-DPO)
const indexHtml = fs.readFileSync(path.join(PUB, "index.html"), "utf8");
const stylesCss = fs.readFileSync(path.join(PUB, "styles.css"), "utf8");
const appJs = fs.readFileSync(path.join(PUB, "app.js"), "utf8");
const mentorApiJs = fs.readFileSync(API_FILE, "utf8");

assert(!indexHtml.includes("fonts.googleapis.com"), "RGPD KO: Google Fonts CDN found in index.html");
assert(!indexHtml.includes("cdn.tailwindcss.com"), "RGPD/Perf KO: Tailwind CDN found in index.html");
assert(!stylesCss.includes("fonts.googleapis.com"), "RGPD KO: Google Fonts CDN found in styles.css");
assert(!appJs.includes("chatgpt.com"), "UX KO: Legacy ChatGPT link still present in app.js");
assert(!appJs.includes("speechSynthesis"), "AUDIO RULE KO: Browser speechSynthesis forbidden — must use OpenRouter exclusively");
const ttsApiJs = fs.readFileSync(path.join(ROOT, "api", "tts.js"), "utf8");
const voiceAccessJs = fs.readFileSync(path.join(ROOT, "api", "voice-access.js"), "utf8");
assert(ttsApiJs.includes("https://openrouter.ai/api/v1/chat/completions") && ttsApiJs.includes('"openai/gpt-audio"'), "AUDIO RULE KO: OpenRouter openai/gpt-audio missing in api/tts.js");
assert(!/pyttsx3|edge-tts|System\.Speech|SAPI/i.test(ttsApiJs + appJs), "AUDIO RULE KO: Forbidden local TTS engine found");
console.log("[OK] 1. Zero third-party CDN leak, legacy ChatGPT removed & OpenRouter-exclusive audio verified");

// 2. Secret Leak & Serverless Security Guard Check (NOVA-SEC P0)
for (const [name, content] of [
  ["public/index.html", indexHtml],
  ["public/styles.css", stylesCss],
  ["public/app.js", appJs],
  ["api/mentor.js", mentorApiJs],
  ["api/tts.js", ttsApiJs],
  ["api/voice-access.js", voiceAccessJs]
]) {
  assert(!/AQ\.Ab8RN6/i.test(content), `SEC KO: Hardcoded API key found in ${name}`);
  assert(!/sk-or-v1-/i.test(content), `SEC KO: Hardcoded OpenRouter key found in ${name}`);
  assert(!/AIzaSy[0-9A-Za-z_-]{20,}/.test(content), `SEC KO: Hardcoded Google key found in ${name}`);
  assert(!/(sk|rk)_(live|test)_[A-Za-z0-9]{16,}/.test(content), `SEC KO: Hardcoded Stripe secret key found in ${name}`);
}
assert(appJs.includes("https://buy.stripe.com/00w3cvbwC6oDgobbT8gbm0I"), "Stripe 5 EUR live audio link missing");
assert(appJs.includes("https://buy.stripe.com/dRm8wPbwC6oD7RF8GWgbm0F"), "Stripe 2 EUR live link missing");
assert(appJs.includes("https://buy.stripe.com/3cIbJ18kqeV9dbZbT8gbm0G"), "Stripe 10 EUR live link missing");
assert(appJs.includes("https://buy.stripe.com/fZufZh44a00fgobbT8gbm0H"), "Stripe Custom EUR live link missing");
assert(indexHtml.includes('id="tip-dialog"'), "Post-validation tip modal #tip-dialog missing in index.html");
assert(indexHtml.includes("Soutenir mon travail / Offrir un pourboire"), "Approved legal title missing in #tip-dialog");
assert(indexHtml.includes('id="lesson-drawer-dialog"'), "On-demand lesson drawer #lesson-drawer-dialog missing in index.html");
assert(appJs.includes("if (m.id >= 4)") && appJs.includes("openTipDialog(m)"), "M04+ completion trigger missing in app.js");
assert(appJs.includes("const GLOSSARY") && appJs.includes("slide-deck") && appJs.includes("toggle-view-mode"), "Zen Slide Deck mode or plain-French glossary missing in app.js");
assert(mentorApiJs.includes('model: MODEL_ID') && mentorApiJs.includes('"gemini-helium"'), "Gemini Helium model missing");
assert(mentorApiJs.includes("store: false"), "RGPD KO: store: false retention opt-out missing in api/mentor.js");
assert(mentorApiJs.includes('metric("mentor.requests"'), "Observability KO: @vercel/functions metric() missing");
console.log("[OK] 2. Zero hardcoded secrets, store:false RGPD opt-out & Vercel Custom Metrics verified");

// 3. OpenGraph & Twitter Card Compliance + 1200x630 Image Header Verification (NOVA-DEVOPS P0)
const requiredMeta = [
  'property="og:title"',
  'property="og:description"',
  'property="og:image" content="/og-image.png"',
  'property="og:url"',
  'property="og:type" content="website"',
  'property="og:site_name"',
  'property="og:locale" content="fr_FR"',
  'name="twitter:card" content="summary_large_image"',
  'name="twitter:title"',
  'name="twitter:description"',
  'name="twitter:image" content="/og-image.jpg"'
];
for (const tag of requiredMeta) {
  assert(indexHtml.includes(tag), `Missing mandatory social meta tag: ${tag}`);
}

const ogPng = fs.readFileSync(path.join(PUB, "og-image.png"));
const ogJpg = fs.readFileSync(path.join(PUB, "og-image.jpg"));
const pngWidth = ogPng.readUInt32BE(16);
const pngHeight = ogPng.readUInt32BE(20);
assert.equal(pngWidth, 1200, `Expected og-image.png width 1200, got ${pngWidth}`);
assert.equal(pngHeight, 630, `Expected og-image.png height 630, got ${pngHeight}`);
assert(ogJpg.length > 20000, "og-image.jpg too small");
console.log(`[OK] 3. OpenGraph + Twitter Card tags & og-image.png/jpg (${pngWidth}x${pngHeight}) verified`);

// 4. Self-hosted WOFF2 Fonts Verification
const fontFiles = [
  "space-grotesk-600.woff2",
  "space-grotesk-700.woff2",
  "inter-400.woff2",
  "inter-500.woff2",
  "inter-600.woff2",
  "inter-700.woff2"
];
for (const f of fontFiles) {
  const fp = path.join(PUB, "fonts", f);
  assert(fs.existsSync(fp) && fs.statSync(fp).size > 5000, `Missing or invalid font: ${f}`);
}
console.log("[OK] 4. Self-hosted .woff2 fonts present and valid");

// 5. Data Integrity & Unit Tests on /api/mentor Security Guards
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(PUB, "data.js"), "utf8"), ctx);
vm.runInContext(fs.readFileSync(path.join(PUB, "lessons.js"), "utf8"), ctx);
vm.runInContext(fs.readFileSync(path.join(PUB, "media-data.js"), "utf8"), ctx);
assert.equal(ctx.window.COURSE_DATA.modules.length, 28, "Expected 28 modules");
assert.equal(ctx.window.LESSONS.length, 28, "Expected 28 lessons");
assert.equal(ctx.window.VISUALS.length, 27, "Expected 27 official visuals");
new vm.Script(appJs, { filename: "public/app.js" });

// Functional unit checks on api/mentor.js handlers (without exposing or consuming real key)
const { GET, POST } = await import("../api/mentor.js");
const healthResp = await GET();
assert.equal(healthResp.status, 200, "GET /api/mentor should return 200");

// Test cross-origin rejection
const crossOriginReq = new Request("http://localhost:8413/api/mentor", {
  method: "POST",
  headers: { host: "localhost:8413", origin: "https://evil.example.com", "content-type": "application/json" },
  body: JSON.stringify({ moduleId: 6, promptText: "Test prompt suffisamment long" })
});
const crossResp = await POST(crossOriginReq);
assert.equal(crossResp.status, 403, "Cross-origin POST must be blocked with 403");

// Test PII / API key pre-flight rejection before any upstream call
const prevKey = process.env.GEMINI_API_KEY;
process.env.GEMINI_API_KEY = "dummy_configured_key_for_guard_test";
const piiReq = new Request("http://localhost:8413/api/mentor", {
  method: "POST",
  headers: { host: "localhost:8413", origin: "http://localhost:8413", "content-type": "application/json" },
  body: JSON.stringify({
    moduleId: 21,
    promptText: "Voici mon email jean.dupont@example.org dans ma consigne"
  })
});
const piiResp = await POST(piiReq);
assert.equal(piiResp.status, 400, "PII email in prompt must be blocked with 400 before calling Gemini");
if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
else process.env.GEMINI_API_KEY = prevKey;

// Test /api/tts strictly returns 401 without valid HMAC-signed paid cookie
const { POST: ttsPOST } = await import("../api/tts.js");
const unauthTtsReq = new Request("http://localhost:8413/api/tts", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ text: "Test audio non autorisé" })
});
const unauthTtsResp = await ttsPOST(unauthTtsReq);
assert.equal(unauthTtsResp.status, 401, "POST /api/tts MUST return 401 without paid HMAC cookie");

console.log("[OK] 5. JS syntax, 28 modules data model, /api/mentor guards & /api/tts 401 paywall validated");
console.log("=== ALL CHECKS PASSED ===");
