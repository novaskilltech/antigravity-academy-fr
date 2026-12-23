"use strict";

(function () {
  const visuals = window.VISUALS || [];
  const data = window.COURSE_DATA;
  const lessons = window.LESSONS || [];
  const modules = data.modules || [];
  const tracks = data.tracks || [];
  const sources = data.sources || [];

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const main = $("#main");

  const SAVE_KEY = "academy-antigravity-fr-local-v1";
  const THEME_KEY = "academy-antigravity-fr-theme";
  const VIEW_MODE_KEY = "academy-antigravity-fr-viewmode";
  const VALID_IDS = new Set(modules.map((m) => m.id));

  // Plain-French mini-glossary to demystify technical terms smoothly
  const GLOSSARY = [
    ["agent", "Agent", "Une IA capable de passer à l’action avec des outils (lire/créer un fichier) sous votre contrôle."],
    ["modèle", "Modèle d’IA", "Le « cerveau » choisi pour réfléchir ou rédiger selon la vitesse ou la précision souhaitée."],
    ["artefact", "Artefact", "Un livrable produit par l’agent pour vous permettre de relire son travail (plan, fiche, aperçu)."],
    ["diff", "Diff", "Une vue côte à côte qui surligne ce qui a été ajouté ou retiré dans un fichier."],
    ["commit", "Commit", "Une sauvegarde locale d’un état de vos fichiers, comme un point de contrôle."],
    ["push", "Push", "L’envoi de vos sauvegardes locales vers un dépôt en ligne (à éviter pour les premiers exercices)."],
    ["terminal", "Terminal", "Une fenêtre de texte pour taper des commandes directes sur votre ordinateur."],
    ["sandbox", "Sandbox", "Un « bac à sable » de sécurité qui empêche une action de toucher vos autres dossiers."],
    ["mcp", "MCP", "Un connecteur standardisé permettant à l’agent d’utiliser un outil externe autorisé."],
    ["skill", "Skill", "Une fiche de méthode réutilisable qui explique à l’agent comment réussir une tâche précise."],
    ["hook", "Hook", "Un contrôle automatique qui se déclenche à un moment clé (ex. vérifier qu’un fichier existe)."],
    ["workflow", "Workflow", "Un enchaînement clair d’étapes reproductibles avec des points de validation."],
    ["token", "Token", "Un petit morceau de mot utilisé par l’IA pour compter la taille de ce qu’elle lit et écrit."],
    ["readme", "README.md", "Un simple fichier texte qui présente un projet et explique son contenu."],
    ["markdown", "Markdown", "Un format de texte très simple (titres, listes) lisible par tous sans logiciel lourd."],
    ["sdk", "SDK", "Une boîte à outils de code pour les développeurs qui veulent intégrer l’IA dans leur app."],
    ["cli", "CLI", "La version pilotable en ligne de commande (dans le terminal), complémentaire à l’application."],
    ["api", "API", "Un guichet logiciel permettant à deux programmes d’échanger des données en toute règle."],
    ["quota", "Quota", "La limite d’utilisation incluse dans votre forfait sur une période donnée."],
    ["permission", "Permission", "L’autorisation explicite que vous donnez (ou refusez) avant qu’une action s’exécute."]
  ];

  function getModuleGlossary(m, l) {
    const haystack = norm(
      [m.title, ...m.items.map((x) => x.text), ...(l?.body || [])].join(" ")
    );
    return GLOSSARY.filter(([kw]) => haystack.includes(norm(kw))).slice(0, 4);
  }

  let lessonViewMode = "slides"; // "slides" (calm default) | "full"
  try {
    const savedMode = localStorage.getItem(VIEW_MODE_KEY);
    if (savedMode === "full" || savedMode === "slides") lessonViewMode = savedMode;
  } catch (e) { /* default slides */ }

  let activeSlideIndex = 0;
  let totalSlidesCount = 0;
  let goToSlideFn = null;

  // Official Live Stripe Payment Links (PCI SAQ-A — 100% Stripe-hosted checkout in EUR)
  const STRIPE_TIPS = {
    cafe2: "https://buy.stripe.com/dRm8wPbwC6oD7RF8GWgbm0F",
    boost10: "https://buy.stripe.com/3cIbJ18kqeV9dbZbT8gbm0G",
    custom: "https://buy.stripe.com/fZufZh44a00fgobbT8gbm0H",
    voice5: "https://buy.stripe.com/00w3cvbwC6oDgobbT8gbm0I"
  };

  // --- Studio Voice Avatar State (OpenRouter exclusive, verified server-side via Stripe) ---
  let voiceUnlocked = false;
  let voiceLoading = false;
  let voicePlaying = false;
  let currentAudioEl = null;
  const slideAudioCache = new Map(); // in-memory session cache so replaying a slide costs 0 €

  function stopAvatarAudio() {
    if (currentAudioEl) {
      currentAudioEl.pause();
      currentAudioEl.currentTime = 0;
      currentAudioEl = null;
    }
    voicePlaying = false;
    updateVoiceBarUI();
  }

  function updateVoiceBarUI() {
    const bar = $("#avatar-voice-bar");
    if (!bar) return;
    bar.classList.toggle("speaking", voicePlaying);
    const status = $("#avatar-voice-status");
    const playBtn = $("#avatar-voice-play");
    if (voiceUnlocked) {
      if (status) {
        status.textContent = voiceLoading
          ? "Préparation de la voix studio OpenRouter…"
          : voicePlaying
          ? "Lecture en cours (voix studio onyx)…"
          : "Voix studio activée · cliquez pour écouter cette slide";
      }
      if (playBtn) {
        playBtn.disabled = voiceLoading;
        playBtn.textContent = voiceLoading
          ? "Chargement…"
          : voicePlaying
          ? "⏹ Arrêter"
          : "▶ Écouter cette slide";
      }
    }
  }

  async function initVoiceAccess() {
    try {
      const params = new URLSearchParams(window.location.search);
      const sessionId = params.get("voice_session");
      if (sessionId && /^cs_(live|test)_/.test(sessionId)) {
        const verifyRes = await fetch("/api/voice-access", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ sessionId })
        });
        const verifyJson = await verifyRes.json().catch(() => ({}));
        if (verifyRes.ok && verifyJson.unlocked) {
          voiceUnlocked = true;
          toast("🎧 Pack Avatar Audio NovaSkill activé ! Bonne écoute.");
        } else {
          toast(verifyJson.error || "Paiement audio en attente de vérification serveur.");
        }
        try {
          window.history.replaceState({}, "", window.location.pathname + (window.location.hash || "#module/1"));
        } catch (e) { /* ignore */ }
      } else {
        const statusRes = await fetch("/api/voice-access", { headers: { Accept: "application/json" } });
        if (statusRes.ok) {
          const info = await statusRes.json();
          voiceUnlocked = Boolean(info.unlocked);
        }
      }
      const bar = $("#avatar-voice-bar");
      if (bar) refreshVoiceBarActions();
    } catch (e) { /* offline fallback: keep locked cleanly */ }
  }

  function refreshVoiceBarActions() {
    const actions = $("#avatar-voice-actions");
    const status = $("#avatar-voice-status");
    if (!actions) return;
    if (voiceUnlocked) {
      if (status) status.textContent = "Voix studio activée · cliquez pour écouter cette slide";
      actions.innerHTML =
        '<button type="button" class="button small" id="avatar-voice-play">▶ Écouter cette slide</button>';
      $("#avatar-voice-play")?.addEventListener("click", handlePlayCurrentSlide);
    } else {
      if (status) status.textContent = "Option voix studio IA (OpenRouter) · cours texte 100 % gratuits";
      actions.innerHTML =
        '<a class="button button-accent small" href="' +
        STRIPE_TIPS.voice5 +
        '" target="_blank" rel="noopener noreferrer">Débloquer la voix avatar · 5 € ↗</a>';
    }
    updateVoiceBarUI();
  }

  function getActiveSlideReadableText() {
    const pane = $(".slide-pane.active");
    if (!pane) return "";
    const clone = pane.cloneNode(true);
    clone.querySelectorAll("details, .prompt-builder, .exercise-btns, .nova-studio, .visual-zoom, button, svg").forEach((el) => el.remove());
    return clone.textContent.replace(/\s+/g, " ").trim().slice(0, 880);
  }

  async function handlePlayCurrentSlide() {
    if (voicePlaying) {
      stopAvatarAudio();
      return;
    }
    const text = getActiveSlideReadableText();
    if (!text || text.length < 4) {
      toast("Aucun texte à lire sur cette slide.");
      return;
    }

    try {
      let blobUrl = slideAudioCache.get(text);
      if (!blobUrl) {
        voiceLoading = true;
        updateVoiceBarUI();
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text })
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Lecture vocale indisponible.");
        }
        const blob = await res.blob();
        blobUrl = URL.createObjectURL(blob);
        slideAudioCache.set(text, blobUrl);
      }
      const audio = new Audio(blobUrl);
      currentAudioEl = audio;
      voiceLoading = false;
      voicePlaying = true;
      audio.addEventListener("ended", () => {
        voicePlaying = false;
        currentAudioEl = null;
        updateVoiceBarUI();
      });
      audio.addEventListener("error", () => {
        voicePlaying = false;
        currentAudioEl = null;
        updateVoiceBarUI();
        toast("Erreur de lecture audio.");
      });
      updateVoiceBarUI();
      await audio.play();
    } catch (err) {
      voiceLoading = false;
      voicePlaying = false;
      updateVoiceBarUI();
      toast(err?.message || "Impossible de lancer la lecture studio.");
    }
  }

  initVoiceAccess();

  // Track accent palette aligned with NovaSkill Tech Campus Design System
  const TRACK_COLORS = ["#10b981", "#3b82f6", "#8b5cf6", "#f97316"];
  const TRACK_SKILLS = [
    ["Installation", "Interface IDE", "Modèles", "Consignes 4 piliers"],
    ["Cycle Agent", "Plan & Supervision", "Terminal", "Artefacts & Git"],
    ["Rules", "Skills (SKILL.md)", "Serveurs MCP", "Hooks & Sous-agents"],
    ["Automatisations", "API & Secrets", "CLI & SDK", "Sandbox", "Projet final 3 h"]
  ];
  const NOVA_TIPS = [
    "Astuce NOVA-256 : Travaillez toujours dans un dossier local vide dédié à l’entraînement, sans données personnelles ni clés réelles.",
    "Astuce NOVA-256 : Un plan ou un fichier généré n’est qu’une proposition — inspectez toujours les diffs et les artefacts avant validation.",
    "Astuce NOVA-256 : Avant d’activer une Skill, un Hook ou un serveur MCP, contrôlez systématiquement sa provenance et son périmètre d’accès.",
    "Astuce NOVA-256 : Testez chaque procédure manuellement sur un cas fictif simple avant toute automatisation ou exécution distante."
  ];
  const CYCLE_MODULES = new Set([1, 6, 7, 8, 11, 16, 28]);

  const h = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));

  const pad = (n) => String(n).padStart(2, "0");
  const norm = (s) =>
    String(s ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  // --- Strict Sanitizer (Anti-XSS / Anti-Prototype-Pollution on LocalStorage & JSON Import) ---
  function sanitizeState(raw) {
    const clean = { done: {}, practice: {}, passed: {}, last: 1 };
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return clean;

    const srcDone = raw.done && typeof raw.done === "object" ? raw.done : {};
    const srcPractice = raw.practice && typeof raw.practice === "object" ? raw.practice : {};
    const srcPassed = raw.passed && typeof raw.passed === "object" ? raw.passed : {};

    VALID_IDS.forEach((id) => {
      const k = String(id);
      if (Object.prototype.hasOwnProperty.call(srcDone, k) && srcDone[k]) {
        const val = srcDone[k];
        clean.done[id] = typeof val === "string" && val.length <= 40 ? val : new Date().toISOString();
      }
      if (Object.prototype.hasOwnProperty.call(srcPractice, k) && Boolean(srcPractice[k])) {
        clean.practice[id] = true;
      }
      if (Object.prototype.hasOwnProperty.call(srcPassed, k) && Boolean(srcPassed[k])) {
        clean.passed[id] = true;
      }
    });

    const lastNum = Number(raw.last);
    clean.last = VALID_IDS.has(lastNum) ? lastNum : 1;
    return clean;
  }

  let state = { done: {}, practice: {}, passed: {}, last: 1 };
  let persistent = true;
  let scrollObserver = null;

  try {
    const stored = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (stored) state = sanitizeState(stored);
  } catch (e) {
    persistent = false;
  }

  function persist() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      persistent = true;
    } catch (e) {
      persistent = false;
    }
  }

  // --- Theme Management (Midnight Dark / Campus Light) ---
  const ICON_SUN = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-17.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  const ICON_MOON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';

  function applyTheme(theme) {
    const t = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", t);
    const meta = $("#meta-theme-color");
    if (meta) meta.setAttribute("content", t === "light" ? "#f1f5f9" : "#0a0f1a");
    const iconEl = $("#theme-icon");
    if (iconEl) iconEl.innerHTML = t === "dark" ? ICON_SUN : ICON_MOON;
    const btn = $("#theme-toggle");
    if (btn) {
      btn.setAttribute(
        "title",
        t === "dark" ? "Passer en thème Clair Campus" : "Passer en thème Midnight Sombre"
      );
    }
  }

  let currentTheme = "dark";
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === "light" || savedTheme === "dark") currentTheme = savedTheme;
  } catch (e) { /* fallback dark */ }
  applyTheme(currentTheme);

  $("#theme-toggle")?.addEventListener("click", () => {
    currentTheme = currentTheme === "dark" ? "light" : "dark";
    applyTheme(currentTheme);
    try { localStorage.setItem(THEME_KEY, currentTheme); } catch (e) { /* ignore */ }
    toast(currentTheme === "dark" ? "Thème Midnight activé." : "Thème Clair Campus activé.");
  });

  // --- Progress Helpers ---
  const moduleStatus = (id) =>
    state.done[id] ? "done" : state.practice[id] || state.passed[id] ? "progress" : "todo";
  const countDone = () => modules.filter((m) => state.done[m.id]).length;
  const countProgress = () => modules.filter((m) => moduleStatus(m.id) === "progress").length;
  const countCoreDone = () => modules.filter((m) => m.track < 2 && state.done[m.id]).length;
  const trackMods = (i) => modules.filter((m) => m.track === i);
  const trackDone = (i) => trackMods(i).filter((m) => state.done[m.id]).length;
  const trackInProgress = (i) => trackMods(i).filter((m) => moduleStatus(m.id) === "progress").length;
  const pct = (done, total) => Math.round((100 * done) / Math.max(total, 1));
  const nextModule = () =>
    modules.find((m) => m.id === state.last && !state.done[m.id]) ||
    modules.find((m) => moduleStatus(m.id) === "progress") ||
    modules.find((m) => !state.done[m.id]) ||
    modules[0];
  const firstInTrack = (i) =>
    trackMods(i).find((m) => moduleStatus(m.id) === "progress") ||
    trackMods(i).find((m) => !state.done[m.id]) ||
    trackMods(i)[0];
  const dur = (m) => (m.duration === 60 ? "1 h" : m.duration / 60 + " h");
  const item = (m, pattern) =>
    m.items.find((x) => new RegExp(pattern, "i").test(x.label))?.text || "";
  const trackColor = (i) => TRACK_COLORS[i] || tracks[i]?.color || "#3b82f6";

  function progressBar(val, label = "Progression") {
    return (
      '<div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
      val +
      '" aria-label="' +
      h(label) +
      '"><div style="width:' +
      val +
      '%"></div></div>'
    );
  }

  function toast(message) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = message;
    t.style.display = "block";
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => {
      t.style.display = "none";
    }, 3200);
  }

  // --- Mobile Sidebar Drawer ---
  function setSidebarOpen(open) {
    const sb = $("#sidebar");
    const bd = $("#sidebar-backdrop");
    const btn = $("#menu");
    if (!sb) return;
    sb.classList.toggle("open", open);
    if (bd) bd.hidden = !open;
    if (btn) btn.setAttribute("aria-expanded", String(open));
  }

  $("#menu")?.addEventListener("click", () => {
    setSidebarOpen(!$("#sidebar")?.classList.contains("open"));
  });
  $("#sidebar-close")?.addEventListener("click", () => setSidebarOpen(false));
  $("#sidebar-backdrop")?.addEventListener("click", () => setSidebarOpen(false));

  // --- Shell Synchronization ---
  function updateShell(page) {
    const done = countDone();
    const percent = pct(done, 28);
    const core = countCoreDone();
    const next = nextModule();

    $("#side-progress").textContent = done + " / 28";
    $("#side-pct").textContent = percent + "%";
    $("#side-fill").style.width = percent + "%";
    $("#side-track")?.setAttribute("aria-valuenow", String(percent));
    $("#side-core").textContent = "Tronc commun : " + core + "/12";
    const navBadge = $("#nav-done-badge");
    if (navBadge) navBadge.textContent = done + "/28";

    const sideResume = $("#side-resume");
    if (sideResume) {
      sideResume.href = "#module/" + next.id;
      sideResume.textContent =
        done === 28
          ? "Revoir M" + pad(next.id) + " →"
          : done > 0 || countProgress() > 0 || state.last !== 1
          ? "Reprendre M" + pad(next.id) + " →"
          : "Commencer M01 →";
    }

    const mobileBar = $("#mobile-resume-bar");
    const shell = $("#shell");
    if (shell) {
      shell.classList.toggle("is-landing", page === "landing");
      shell.classList.toggle("is-zen", page === "module" && lessonViewMode === "slides");
    }

    const topLandingCta = $("#landing-cta-top");
    if (topLandingCta) {
      topLandingCta.href = done > 0 || countProgress() > 0 ? "#accueil" : "#accueil";
      topLandingCta.textContent =
        done > 0 || countProgress() > 0
          ? "Mon espace (" + percent + "%) →"
          : "Accéder aux cours →";
    }

    if (mobileBar) {
      if (page === "module" || page === "landing") {
        mobileBar.hidden = true;
      } else {
        mobileBar.hidden = false;
        mobileBar.className = "mobile-resume-bar glass-surface";
        mobileBar.innerHTML =
          '<div class="mobile-resume-text"><span>' +
          (done === 28 ? "Formation complétée" : "Prochaine étape") +
          "</span><strong>M" +
          pad(next.id) +
          " · " +
          h(next.title) +
          '</strong></div><a class="button button-accent small" href="#module/' +
          next.id +
          '">' +
          (done || countProgress() ? "Reprendre" : "Démarrer") +
          " →</a>";
      }
    }

    const active = page === "module" ? "programme" : page;
    $$(".nav-link").forEach((el) => {
      const isAct = el.dataset.page === active;
      el.classList.toggle("active", isAct);
      if (isAct) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });

    const titles = {
      landing: "Plateforme Francophone Google Antigravity 2.41.3",
      accueil: "Tableau de bord",
      programme: "Parcours de formation (28 modules)",
      module: "Atelier & Cours interactif",
      suivi: "Mon bilan & sauvegarde locale",
      ressources: "Référentiel documentaire (29 sources)",
      captures: "Galerie des captures officielles"
    };
    $("#breadcrumb").textContent = titles[page] || titles.landing;
    setSidebarOpen(false);
    document.title = (titles[page] || titles.landing) + " · Antigravity Academy FR";
  }

  // --- Shared Export Bilan (.md) ---
  function exportMarkdownBilan() {
    const d = countDone();
    const prog = countProgress();
    const core = countCoreDone();
    const txt = [
      "# Mon bilan Antigravity Academy FR",
      "Date : " + new Date().toLocaleDateString("fr-FR"),
      "Version cible : Google Antigravity 2.41.3",
      "Modules validés : " + d + " / 28 (" + pct(d, 28) + "%)",
      "Modules en cours : " + prog,
      "Tronc commun : " + core + " / 12",
      "",
      "## Détail par module",
      ...modules.map((m) => {
        const st = moduleStatus(m.id);
        const label =
          st === "done"
            ? "Validé ✓ (auto-évaluation)"
            : st === "progress"
            ? "En cours ●"
            : "À étudier";
        return "- M" + pad(m.id) + " — " + m.title + " : " + label;
      }),
      "",
      "---",
      "Auto-évaluation pédagogique indépendante (NovaSkill Tech Campus), non affiliée et non certifiée par Google."
    ].join("\n");

    const blob = new Blob([txt], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "bilan-antigravity-academy.md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast("Bilan Markdown téléchargé.");
  }

  $("#top-export")?.addEventListener("click", exportMarkdownBilan);

  // --- Shared Components ---
  function moduleRow(m, small = false) {
    const goal = item(m, "Objectif");
    const st = moduleStatus(m.id);
    const idCls = st === "done" ? "complete" : st === "progress" ? "progress" : "";
    const idLabel = st === "done" ? "✓" : "M" + pad(m.id);
    const actionLabel =
      st === "done" ? "Revoir" : st === "progress" ? "Continuer →" : "Étudier →";

    return (
      '<a class="module-row" href="#module/' +
      m.id +
      '"><span class="module-id ' +
      idCls +
      '">' +
      idLabel +
      '</span><div class="module-name"><strong>M' +
      pad(m.id) +
      " · " +
      h(m.title) +
      "</strong>" +
      (small ? "" : "<p>" + h(goal) + "</p>") +
      '</div><span class="module-time">' +
      dur(m) +
      '</span><span class="module-action">' +
      actionLabel +
      "</span></a>"
    );
  }

  function visual(id) {
    return visuals.find((v) => v.id === id);
  }

  function imageButton(v, cls = "", lazy = true) {
    if (!v) return "";
    return (
      '<button type="button" class="visual-trigger ' +
      h(cls) +
      '" data-visual="' +
      h(v.id) +
      '" aria-label="Agrandir la capture : ' +
      h(v.title) +
      '"><img ' +
      (lazy ? 'loading="lazy" ' : 'fetchpriority="high" ') +
      'src="' +
      h(v.file) +
      '" alt="' +
      h(v.title) +
      '"><span class="visual-zoom" aria-hidden="true">🔍 Agrandir</span></button>'
    );
  }

  function imageFigure(v, cls = "") {
    if (!v) return "";
    return (
      '<figure class="visual-figure glass-surface ' +
      h(cls) +
      '">' +
      imageButton(v) +
      "<figcaption><strong>" +
      h(v.title) +
      "</strong><p>" +
      h(v.caption) +
      '</p><a class="visual-source" href="' +
      h(v.source) +
      '" target="_blank" rel="noopener noreferrer">Source officielle Google ↗</a></figcaption></figure>'
    );
  }

  function trackCard(t, i) {
    const total = trackMods(i).length;
    const d = trackDone(i);
    const prog = trackInProgress(i);
    const col = trackColor(i);
    const previewId = ["onboarding", "plan", "marketplace", "workflow-agent"][i];
    const skills = TRACK_SKILLS[i] || [];

    const statusTag =
      d === total
        ? '<span class="tag done">' + d + "/" + total + " Validé ✓</span>"
        : d > 0 || prog > 0
        ? '<span class="tag in-progress">' + d + "/" + total + " · En cours</span>"
        : '<span class="tag">' + d + "/" + total + "</span>";

    return (
      '<article class="track-card glass-surface" style="--track:' +
      col +
      '"><div class="track-top"><div class="track-top-left"><span class="tag ' +
      (t.required ? "core" : "optional") +
      '">' +
      (t.required ? "Tronc commun" : "À la carte") +
      '</span><span class="track-meta-inline">' +
      total +
      " modules · " +
      t.duration +
      " h</span></div>" +
      statusTag +
      '</div><div class="track-image">' +
      imageButton(visual(previewId)) +
      "</div><div><h3>Niveau " +
      (i + 1) +
      " : " +
      h(t.title) +
      '</h3><p class="track-desc">' +
      h(t.hint) +
      " Validation : " +
      h(t.validation) +
      '</p></div><div class="track-skills">' +
      skills.map((sk) => '<span class="skill-chip">' + h(sk) + "</span>").join("") +
      '</div><div class="track-progress">' +
      progressBar(pct(d, total), "Progression " + t.title) +
      "<span>" +
      pct(d, total) +
      '%</span></div><div class="track-bottom"><a href="#programme/' +
      i +
      '">Voir les ' +
      total +
      ' modules</a><a class="button button-outline small" href="#module/' +
      firstInTrack(i).id +
      '">' +
      (d === total ? "Revoir" : d || prog ? "Continuer →" : "Commencer →") +
      "</a></div></article>"
    );
  }

  // =========================================================================
  // VIEW 0: SaaS Marketing Landing Page & Stripe Creator Tip Jar (#landing)
  // =========================================================================
  function landingPage(scrollTargetId) {
    const complete = countDone();
    const inProg = countProgress();
    const percent = pct(complete, 28);
    const next = nextModule();
    const hasStarted = complete > 0 || inProg > 0 || state.last !== 1;
    const params = new URLSearchParams(window.location.search);
    const thanked = params.get("tip") === "merci";

    const primaryHref = hasStarted ? "#module/" + next.id : "#accueil";
    const primaryLabel = hasStarted
      ? "Reprendre ma formation (M" + pad(next.id) + " · " + percent + "%) →"
      : "Démarrer gratuitement les 28 modules →";

    const features = [
      [
        "🎯",
        "Constructeur de consignes à 4 piliers",
        "Structurez systématiquement Objectif, Périmètre (./atelier-antigravity), Contraintes et Critère de réussite en mode Guidé ou Direct IDE."
      ],
      [
        "🤖",
        "Studio IA NOVA-256 (Gemini Helium)",
        "Faites auditer vos propres consignes sur 100 avant exécution : détection des angles morts et réécriture instantanée sans conservation (store: false)."
      ],
      [
        "🖼",
        "27 Captures officielles haute définition",
        "Visualisez les vraies surfaces de Google Antigravity 2.41.3 : panneau Overview, diffs Git, artefacts Walkthrough, serveurs MCP et sandbox."
      ],
      [
        "🛡",
        "Supervision humaine & garde-fous",
        "Apprenez à contrôler les plans d’implémentation, borner les permissions, configurer Rules, Skills, Hooks et éviter toute fuite de secret."
      ],
      [
        "⚡",
        "Command Palette Ctrl+K & Dual-Theme",
        "Naviguez au clavier à travers les 28 cours, 27 captures et 29 sources officielles Google, en thème Midnight sombre ou Clair Campus."
      ],
      [
        "🔒",
        "100 % Gratuit, Local & Portable (RGPD)",
        "Aucune inscription requise, aucun cookie publicitaire : votre progression vous appartient et s’exporte en Markdown (.md) ou JSON (.json)."
      ]
    ];

    const faqs = [
      [
        "L’accès aux 28 modules et au Studio IA NOVA-256 est-il vraiment 100 % gratuit ?",
        "Oui, intégralement. Aucun module, quiz ou outil n’est verrouillé derrière un abonnement ou un compte obligatoire. La section Pourboires (Tips) permet simplement à celles et ceux qui le souhaitent d’encourager et de financer ce travail indépendant."
      ],
      [
        "Cette formation délivre-t-elle une certification officielle Google ?",
        "Non. Antigravity Academy FR est une initiative pédagogique francophone indépendante (NovaSkill Tech Campus), non affiliée et non certifiée par Google. Les validations et le bilan exportable constituent un outil structuré d’auto-évaluation pratique."
      ],
      [
        "Comment fonctionne le pourboire via Stripe et quelles données sont traitées ?",
        "Lorsque vous choisissez un palier (2 €, 10 € ou montant libre), vous êtes redirigé vers une page officielle chiffrée buy.stripe.com (CB, Apple Pay, Google Pay). Aucune coordonnée bancaire ne transite par Antigravity Academy FR."
      ],
      [
        "Puis-je transférer ma progression vers un autre ordinateur sans créer de compte ?",
        "Oui : rendez-vous dans « Mon bilan & suivi » pour exporter votre fichier de sauvegarde locale (.json) en un clic et le restaurer sur n’importe quel autre navigateur ou appareil."
      ]
    ];

    main.innerHTML =
      '<div class="saas-wrap">' +
      (thanked
        ? '<div class="tip-thanks-banner" id="tip-thanks" role="status"><div><strong>🎉 Merci infiniment pour votre pourboire et votre confiance !</strong><p>Votre soutien finance directement l’hébergement, le Studio IA NOVA-256 et les prochaines mises à jour francophones. Excellente formation !</p></div><div class="hero-actions"><a class="button button-accent small" href="' +
          primaryHref +
          '">Aller à ma formation →</a><button type="button" class="button button-outline small" id="dismiss-thanks">Fermer</button></div></div>'
        : "") +
      '<section class="saas-hero">' +
      '<div class="saas-hero-copy">' +
      '<div class="hero-lockup-row"><span class="eyebrow-badge">Plateforme SaaS ouverte · Référentiel v2.41.3</span><span class="official-lockup-chip"><img class="official-lockup" src="media/official-lockup.png" alt="Google Antigravity" fetchpriority="high"></span></div>' +
      '<h1 class="saas-display-title">Passez du simple prompt à l’orchestration <span class="text-gradient">d’agents autonomes.</span></h1>' +
      '<p class="saas-hero-sub">La plateforme francophone indépendante pour apprendre <strong>Google Antigravity 2.41.3</strong> par la pratique : 28 modules progressifs (30 h), captures officielles commentées, constructeur de consignes vérifiables et auditeur IA temps réel.</p>' +
      '<div class="saas-cta-row">' +
      '<a class="button button-hero button-lg" href="' +
      primaryHref +
      '">' +
      primaryLabel +
      "</a>" +
      '<a class="button button-outline button-lg" href="https://antigravity.google/" target="_blank" rel="noopener noreferrer">Télécharger Google Antigravity ↗</a>' +
      '<a class="button button-tip-soft button-lg" href="#tips" id="hero-tip-btn">♥ Soutenir mon travail (dès 2 €)</a>' +
      "</div>" +
      '<div class="saas-trust-pills">' +
      "<span><b>✓</b> 100 % Gratuit &amp; sans compte</span>" +
      "<span><b>✓</b> Auditeur IA Gemini intégré</span>" +
      "<span><b>✓</b> Progression 100 % locale (RGPD)</span>" +
      "</div></div>" +
      '<div class="saas-showcase glass-surface">' +
      '<div class="ide-card-head"><div class="ide-card-title"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg><span>Classroom &amp; Studio NOVA-256</span></div><span class="tag done">● Gemini Helium actif</span></div>' +
      '<div class="ide-window"><div class="ide-window-bar"><span class="traffic-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>atelier-antigravity · Overview v2.41.3</span><span style="color:var(--primary)">28 Modules</span></div>' +
      imageButton(visual("overview"), "hero-screenshot", false) +
      "</div>" +
      '<div class="saas-score-preview"><div class="saas-score-top"><strong>Audit NOVA-256 · Consigne M06</strong><span class="tag done">Score : 96 / 100</span></div>' +
      '<div class="nova-pillars-row" style="margin-bottom:6px"><span class="tag done">✓ Objectif</span><span class="tag done">✓ Périmètre</span><span class="tag done">✓ Contraintes</span><span class="tag done">✓ Vérification</span></div>' +
      '<p style="font-size:0.8rem;margin:0;color:var(--muted)">Testez vos consignes en direct dans chaque atelier pratique avant de les exécuter dans Antigravity.</p></div></div></section>' +
      '<div class="stats-row" style="margin-bottom:0">' +
      '<div class="stat stat-blue glass-surface"><div><strong>28 Modules</strong><span>30 h de cursus structuré</span></div><span class="stat-symbol" aria-hidden="true">📚</span></div>' +
      '<div class="stat stat-orange glass-surface"><div><strong>4 Parcours</strong><span>Initiation → Perfectionnement</span></div><span class="stat-symbol" aria-hidden="true">🧭</span></div>' +
      '<div class="stat stat-emerald glass-surface"><div><strong>NOVA-256 IA</strong><span>Auditeur de prompts en direct</span></div><span class="stat-symbol" aria-hidden="true">✨</span></div>' +
      '<div class="stat stat-violet glass-surface"><div><strong>0 € · Accès libre</strong><span>Financé par vos pourboires</span></div><span class="stat-symbol" aria-hidden="true">♥</span></div>' +
      "</div>" +
      '<section id="landing-features">' +
      '<div class="saas-sec-head"><span class="eyebrow-badge">Expérience d’apprentissage nouvelle génération</span><h2>Conçue comme un véritable SaaS pour apprendre vite, sans casser.</h2><p>Chaque module associe explication claire, captures officielles de Google Antigravity, exercice guidé dans un dossier isolé et quiz de validation.</p></div>' +
      '<div class="saas-features-grid">' +
      features
        .map(
          ([ic, title, desc]) =>
            '<article class="saas-feat-card glass-surface"><span class="saas-feat-icon" aria-hidden="true">' +
            ic +
            "</span><h3>" +
            h(title) +
            "</h3><p>" +
            h(desc) +
            "</p></article>"
        )
        .join("") +
      "</div></section>" +
      '<section id="landing-parcours">' +
      '<div class="saas-sec-head"><span class="eyebrow-badge">Programme complet · 30 heures</span><h2>4 niveaux progressifs pour passer de débutant à autonome</h2><p>Commencez par les 12 heures du tronc commun, puis piochez à la carte dans la personnalisation avancée (Rules, Skills, MCP, Hooks, CLI &amp; SDK).</p></div>' +
      '<div class="track-grid">' +
      tracks.map(trackCard).join("") +
      "</div></section>" +
      '<section class="tips-container glass-surface" id="tips-section" aria-labelledby="tips-heading">' +
      '<div class="saas-sec-head" style="margin-bottom:28px"><span class="eyebrow-badge" style="background:var(--accent-soft);border-color:var(--accent-border);color:var(--accent)">♥ Soutenir le créateur · Financement participatif</span><h2 id="tips-heading">Encourager mon travail avec un pourboire (Tips)</h2><p>Antigravity Academy FR est développée et maintenue en toute indépendance, gratuitement et sans publicité. Si cette plateforme vous aide au quotidien, vous pouvez soutenir son évolution et ses frais d’infrastructure IA via Stripe.</p></div>' +
      '<div class="tips-grid">' +
      '<article class="tip-card">' +
      '<div><span class="tag">☕ Coup de pouce</span><div class="tip-price-row"><span class="tip-amount">2 €</span><span class="tip-period">pourboire unique</span></div><p class="tip-desc">Un café virtuel pour dire merci et encourager la veille continue sur Google Antigravity.</p>' +
      '<ul class="tip-perks"><li><b>✓</b><span>Soutien direct au créateur</span></li><li><b>✓</b><span>CB, Apple Pay &amp; Google Pay</span></li><li><b>✓</b><span>Aucun compte ni abonnement</span></li></ul></div>' +
      '<a class="button button-outline button-block" href="' +
      STRIPE_TIPS.cafe2 +
      '" target="_blank" rel="noopener noreferrer">Offrir un café (2 €) ↗</a></article>' +
      '<article class="tip-card featured">' +
      '<div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="tag in-progress">🚀 Boost Créateur</span><span class="tag done">★ Populaire</span></div><div class="tip-price-row"><span class="tip-amount">10 €</span><span class="tip-period">pourboire unique</span></div><p class="tip-desc">Contribue directement à l’hébergement cloud, aux appels Gemini de NOVA-256 et aux nouveaux ateliers.</p>' +
      '<ul class="tip-perks"><li><b>✓</b><span>Finance le quota IA NOVA-256</span></li><li><b>✓</b><span>Accélère les prochains modules</span></li><li><b>✓</b><span>Garde l’académie 100 % gratuite</span></li></ul></div>' +
      '<a class="button button-hero button-block" href="' +
      STRIPE_TIPS.boost10 +
      '" target="_blank" rel="noopener noreferrer">Soutenir mon travail (10 €) ↗</a></article>' +
      '<article class="tip-card">' +
      '<div><span class="tag optional">💎 Contribution libre</span><div class="tip-price-row"><span class="tip-amount">Libre</span><span class="tip-period">au choix (dès 2 €)</span></div><p class="tip-desc">Choisissez librement le montant de votre soutien sur Stripe (particuliers, équipes ou formateurs).</p>' +
      '<ul class="tip-perks"><li><b>✓</b><span>Montant libre saisi sur Stripe</span></li><li><b>✓</b><span>Paiement unique sans engagement</span></li><li><b>✓</b><span>Retour automatique vers vos cours</span></li></ul></div>' +
      '<a class="button button-outline button-block" href="' +
      STRIPE_TIPS.custom +
      '" target="_blank" rel="noopener noreferrer">Choisir mon montant ↗</a></article>' +
      "</div>" +
      '<div class="tips-legal-box">' +
      "<div><strong>🔒 Paiement 100 % sécurisé par Stripe (PCI-DSS) :</strong> la transaction est intégralement traitée sur <code>buy.stripe.com</code>. Antigravity Academy FR ne collecte ni ne stocke aucune coordonnée bancaire.</div>" +
      "<div><strong>⚖️ Mentions &amp; transparence :</strong> pourboire commercial volontaire sans contrepartie verrouillée au profit de l’éditeur indépendant NovaSkill (libellé bancaire : <code>NOVASKILL TIP</code> — n’ouvre pas droit à réduction fiscale). L’ensemble des 28 modules demeure libre et gratuit ; projet indépendant non affilié à Google.</div>" +
      "</div></section>" +
      '<section id="landing-faq">' +
      '<div class="saas-sec-head"><span class="eyebrow-badge">Questions fréquentes</span><h2>Tout savoir avant de démarrer</h2></div>' +
      '<div class="faq-list">' +
      faqs
        .map(
          ([q, a], idx) =>
            '<details class="faq-item glass-surface" ' +
            (idx === 0 ? "open" : "") +
            "><summary>" +
            h(q) +
            "</summary><p>" +
            h(a) +
            "</p></details>"
        )
        .join("") +
      "</div></section>" +
      '<section class="saas-final-cta glass-surface">' +
      '<span class="eyebrow-badge">Prêt à pratiquer en sécurité ?</span>' +
      "<h2>Lancez votre premier atelier Google Antigravity dès maintenant</h2>" +
      '<p style="max-width:580px;color:var(--muted)">Accédez immédiatement au tableau de bord, suivez votre progression en local et testez vos consignes avec NOVA-256.</p>' +
      '<div class="saas-cta-row"><a class="button button-hero button-lg" href="#accueil">Ouvrir le Tableau de bord →</a><a class="button button-outline button-lg" href="#module/1">Commencer par le Module 01</a></div>' +
      "</section></div>";

    $("#dismiss-thanks")?.addEventListener("click", () => {
      $("#tip-thanks")?.remove();
      try {
        const cleanUrl = window.location.pathname + (window.location.hash || "#landing");
        window.history.replaceState({}, "", cleanUrl);
      } catch (e) { /* ignore */ }
    });

    $("#hero-tip-btn")?.addEventListener("click", (e) => {
      e.preventDefault();
      document.getElementById("tips-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    if (scrollTargetId) {
      requestAnimationFrame(() => {
        document.getElementById(scrollTargetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  // Smooth anchor scrolling for topbar SaaS links when already on #landing
  $$("[data-lscroll]").forEach((link) =>
    link.addEventListener("click", (e) => {
      const targetId = link.dataset.lscroll;
      const curHash = location.hash.slice(1) || "landing";
      if (curHash === "landing" || curHash === "tips") {
        e.preventDefault();
        document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    })
  );

  // =========================================================================
  // VIEW 1: Accueil (Bento Dashboard — Stitch Screen 1)
  // =========================================================================
  function home() {
    const next = nextModule();
    const complete = countDone();
    const inProg = countProgress();
    const percent = pct(complete, 28);
    const nextVisual =
      visuals.find((v) => v.modules.includes(next.id)) || visual("overview");
    const nextGoal = item(next, "Objectif");
    const nextStatus = moduleStatus(next.id);

    const ctaText =
      complete === 28
        ? "Revoir : M" + pad(next.id) + " — " + h(next.title)
        : complete > 0 || inProg > 0 || state.last !== 1
        ? "Reprendre : M" + pad(next.id) + " — " + h(next.title)
        : "Commencer : M01 — " + h(next.title);

    main.innerHTML =
      '<section class="bento-hero">' +
      '<div class="hero-pitch glass-surface">' +
      '<div><div class="hero-lockup-row"><span class="eyebrow-badge">Formation francophone indépendante · v2.41.3</span><span class="official-lockup-chip"><img class="official-lockup" src="media/official-lockup.png" alt="Google Antigravity" fetchpriority="high"></span></div>' +
      "<h1>Maîtrisez Google Antigravity, du premier projet aux agents autonomes.</h1>" +
      '<p class="hero-lead">28 modules structurés, captures officielles commentées, constructeur de consignes vérifiables à 4 piliers et quiz d’auto-évaluation — à votre rythme, sans compte et 100 % stocké en local.</p></div>' +
      '<div class="hero-actions"><a class="button button-hero" href="#module/' +
      next.id +
      '">' +
      ctaText +
      ' →</a><a class="button button-outline" href="#captures">Explorer la galerie (' +
      visuals.length +
      " captures)</a></div></div>" +
      '<div class="hero-ide-card glass-surface">' +
      '<div class="ide-card-head"><div class="ide-card-title"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg><span>Reprise rapide &amp; Aperçu IDE</span></div>' +
      '<span class="tag ' +
      (nextStatus === "done" ? "done" : nextStatus === "progress" ? "in-progress" : "core") +
      '">M' +
      pad(next.id) +
      " · " +
      (nextStatus === "done" ? "Validé" : nextStatus === "progress" ? "En cours" : "Prêt") +
      "</span></div>" +
      '<div class="ide-window"><div class="ide-window-bar"><span class="traffic-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>atelier-antigravity · M' +
      pad(next.id) +
      '</span><span style="color:var(--primary)">Artifacts</span></div>' +
      imageButton(nextVisual, "hero-screenshot", false) +
      "</div>" +
      '<div class="nova-widget"><div class="nova-avatar" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4M8 16h.01M16 16h.01"/></svg></div>' +
      '<div class="nova-body"><div class="nova-head"><strong>NOVA-256</strong><span class="nova-badge">Compagnon pédagogique</span></div><p>Prochain objectif (' +
      dur(next) +
      ") : " +
      h(nextGoal) +
      "</p></div></div></div></section>" +
      '<div class="stats-row">' +
      '<div class="stat stat-blue glass-surface"><div><strong>28 Modules</strong><span>4 parcours progressifs</span></div><span class="stat-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg></span></div>' +
      '<div class="stat stat-orange glass-surface"><div><strong>30 h indicatives</strong><span>À votre rythme, sans limite</span></div><span class="stat-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></span></div>' +
      '<div class="stat stat-emerald glass-surface"><div><strong>' +
      percent +
      "% complété</strong><span>" +
      complete +
      " validés · " +
      inProg +
      ' en cours</span></div><span class="stat-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg></span></div>' +
      '<div class="stat stat-violet glass-surface"><div><strong>' +
      visuals.length +
      ' Captures</strong><span>29 sources Google vérifiées</span></div><span class="stat-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg></span></div>' +
      "</div>" +
      '<section><div class="section-header"><div><h2>Parcours de formation</h2><p>Deux niveaux essentiels (tronc commun de 12 h) suivis de deux niveaux avancés à la carte.</p></div><a href="#programme" class="heading-note">Catalogue complet des 28 modules →</a></div><div class="track-grid">' +
      tracks.map(trackCard).join("") +
      "</div></section>" +
      '<section><div class="section-header"><div><h2>Observer le vrai logiciel en situation</h2><p>Captures officielles extraites de la documentation Google Antigravity et reliées aux leçons.</p></div><a href="#captures" class="heading-note">Ouvrir toute la galerie (' +
      visuals.length +
      ') →</a></div><div class="visual-grid home-gallery">' +
      ["side-panel", "diff", "workflow-agent"].map((id) => imageFigure(visual(id))).join("") +
      "</div></section>" +
      '<div class="note"><strong>Pratique sûre, locale et vérifiable</strong><p>Travaillez exclusivement avec des données fictives dans un dossier d’entraînement dédié (<code>./atelier-antigravity</code>). Les captures proviennent de la documentation officielle de Google ; les menus peuvent évoluer selon votre version et votre offre. Antigravity Academy FR est un projet pédagogique indépendant, non affilié à Google.</p></div>';
  }

  // =========================================================================
  // VIEW 2: Programme (28 Modules with Track + Ternary Status Filters)
  // =========================================================================
  let programFilter = "all";
  let statusFilter = "all";
  let programSearch = "";

  function includesSearch(m, search) {
    const q = norm(search.trim());
    if (!q) return true;
    return norm(["M" + pad(m.id), m.title, ...m.items.map((i) => i.text)].join(" ")).includes(q);
  }

  function program(group) {
    programFilter = group !== undefined && /^[0-3]$/.test(group) ? group : "all";
    programSearch = "";
    main.innerHTML =
      '<div class="page-heading"><div><span class="eyebrow-badge">Référentiel v2.41.3 · 30 heures</span><h1>Parcours de formation</h1><p>28 modules d’une heure (et un projet final de 3 h). Filtrez par niveau ou par état d’avancement.</p></div><button type="button" class="button button-outline small" id="prog-open-cmd">Recherche globale Ctrl+K</button></div>' +
      '<label class="sr-only" for="module-search">Filtrer les modules du programme</label><input id="module-search" class="search-input" placeholder="Filtrer par sujet, outil (ex. MCP, Git, Skills, Sandbox) ou numéro M01…">' +
      '<div class="filters-bar"><div class="course-filters" aria-label="Filtrer par niveau" id="course-filters"></div><div class="course-filters" aria-label="Filtrer par statut" id="status-filters"></div></div>' +
      '<div id="module-groups"></div>';

    $("#module-search").addEventListener("input", (e) => {
      programSearch = e.target.value;
      renderProgram();
    });
    $("#prog-open-cmd")?.addEventListener("click", openSearchDialog);
    renderProgram();
  }

  function renderProgram() {
    const levelOptions = [
      ["all", "Tous les niveaux (28)"],
      ...tracks.map((t, i) => [String(i), "N" + (i + 1) + " · " + t.title])
    ];
    $("#course-filters").innerHTML = levelOptions
      .map(
        ([key, title]) =>
          '<button type="button" class="filter ' +
          (key === programFilter ? "active" : "") +
          '" data-filter="' +
          key +
          '" aria-pressed="' +
          (key === programFilter) +
          '">' +
          h(title) +
          "</button>"
      )
      .join("");
    $$("#course-filters button").forEach((b) =>
      b.addEventListener("click", () => {
        programFilter = b.dataset.filter;
        renderProgram();
      })
    );

    const statusOptions = [
      ["all", "Tous statuts"],
      ["todo", "À étudier"],
      ["progress", "En cours (" + countProgress() + ")"],
      ["done", "Validés (" + countDone() + ")"]
    ];
    $("#status-filters").innerHTML = statusOptions
      .map(
        ([key, title]) =>
          '<button type="button" class="filter ' +
          (key === statusFilter ? "active" : "") +
          '" data-sfilter="' +
          key +
          '" aria-pressed="' +
          (key === statusFilter) +
          '">' +
          h(title) +
          "</button>"
      )
      .join("");
    $$("#status-filters button").forEach((b) =>
      b.addEventListener("click", () => {
        statusFilter = b.dataset.sfilter;
        renderProgram();
      })
    );

    const groups = tracks
      .map((t, i) => {
        if (programFilter !== "all" && programFilter !== String(i)) return "";
        const ms = trackMods(i).filter(
          (m) =>
            includesSearch(m, programSearch) &&
            (statusFilter === "all" || moduleStatus(m.id) === statusFilter)
        );
        if (!ms.length) return "";
        const d = trackDone(i);
        const tot = trackMods(i).length;
        return (
          '<section class="course-group" style="--track:' +
          trackColor(i) +
          '"><div class="group-head"><div class="group-title"><span></span><div><h2>Niveau ' +
          (i + 1) +
          " : " +
          h(t.title) +
          "</h2><p>" +
          tot +
          " modules · " +
          t.duration +
          " h · " +
          (t.required ? "Tronc commun essentiel" : "Spécialisation à la carte") +
          '</p></div></div><span class="tag ' +
          (d === tot ? "done" : d > 0 ? "in-progress" : "") +
          '">' +
          d +
          " / " +
          tot +
          ' validés</span></div><div class="module-list glass-surface">' +
          ms.map((m) => moduleRow(m)).join("") +
          "</div></section>"
        );
      })
      .join("");

    $("#module-groups").innerHTML =
      groups ||
      '<div class="empty"><strong>Aucun module ne correspond à ces filtres.</strong><p>Réinitialisez le statut ou élargissez votre recherche.</p><button type="button" class="button button-outline small" id="reset-filters">Tout afficher</button></div>';

    $("#reset-filters")?.addEventListener("click", () => {
      programFilter = "all";
      statusFilter = "all";
      programSearch = "";
      const inp = $("#module-search");
      if (inp) inp.value = "";
      renderProgram();
    });
  }

  // =========================================================================
  // VIEW 3: 3-Column Classroom Lesson Page (Stitch Screen 2 Architecture)
  // =========================================================================
  let activeQuiz = null;
  let promptMode = "guided"; // "guided" | "direct"
  let novaMode = "audit"; // "audit" | "question"
  let geminiOnline = null; // null | boolean

  // Non-blocking capability check on /api/mentor
  fetch("/api/mentor", { method: "GET", headers: { Accept: "application/json" } })
    .then((r) => (r.ok ? r.json() : null))
    .then((info) => {
      geminiOnline = Boolean(info && info.configured);
      const badge = $("#nova-live-badge");
      if (badge) {
        badge.className = "tag " + (geminiOnline ? "done" : "");
        badge.textContent = geminiOnline
          ? "● Gemini actif · Sans rétention"
          : "Mode local hors-ligne";
      }
    })
    .catch(() => {
      geminiOnline = false;
    });

  function buildPromptPillars(m, goal, practice, criterion) {
    const practiceSummary = practice.map((i) => i.text).join(" ");
    if (promptMode === "direct") {
      return {
        goal: "Module M" + pad(m.id) + " (" + m.title + ") — " + goal,
        scope: "Dossier local isolé ./atelier-antigravity (données 100 % fictives, aucun fichier externe).",
        rules:
          "Respecter Google Antigravity v2.41.3. Proposer d'abord un plan explicite des fichiers touchés avant toute écriture : " +
          practiceSummary,
        check: criterion || "Vérifier le livrable produit et confirmer qu'aucun fichier hors périmètre n'a changé."
      };
    }
    return {
      goal:
        "M'accompagner pas à pas sur le module M" +
        pad(m.id) +
        " (« " +
        m.title +
        " ») : " +
        goal,
      scope:
        "Espace d'entraînement fictif ./atelier-antigravity uniquement (zéro donnée personnelle ou secret).",
      rules:
        "Référence App 2.41.3. Expliquer chaque étape, demander mon OS si pertinent, ne lancer aucune action irréversible et attendre ma tentative avant correction. Atelier : " +
        practiceSummary,
      check: criterion || "Valider le résultat final selon l'objectif mesurable du module."
    };
  }

  function formatPromptForClipboard(p) {
    return [
      "Objectif : " + p.goal,
      "Périmètre : " + p.scope,
      "Contraintes : " + p.rules,
      "Critère de réussite : " + p.check
    ].join("\n");
  }

  function renderCycleDiagram() {
    const steps = [
      ["1", "Intention", "Formuler le besoin et le périmètre."],
      ["2", "Plan", "Relire les étapes et fichiers visés."],
      ["3", "Action outillée", "Exécution bornée aux outils permis."],
      ["4", "Artefact", "Livrable ou diff produit localement."],
      ["5", "Vérification", "Contrôle humain selon vos critères."]
    ];
    return (
      '<div class="cycle-diagram" aria-label="Synthèse en 5 étapes du cycle agentique">' +
      steps
        .map(
          ([num, title, desc], idx) =>
            '<div class="cycle-step ' +
            (idx === 4 ? "highlight" : "") +
            '"><span class="cycle-num">' +
            num +
            "</span><strong>" +
            h(title) +
            "</strong><span>" +
            h(desc) +
            "</span></div>"
        )
        .join("") +
      "</div>"
    );
  }

  function lessonVisualsSection(id) {
    const images = visuals.filter((v) => v.modules.includes(id));
    if (!images.length) return "";
    return (
      '<section class="lesson-panel glass-surface visuals-panel" id="illustrations">' +
      '<div class="visual-head"><div><h2>2. Captures officielles (' +
      images.length +
      ")</h2><p>Observez les écrans réels publiés dans la documentation Google. Cliquez sur une image pour l’inspecter en haute définition.</p></div>" +
      '<span class="tag core">Google Antigravity</span></div>' +
      '<div class="lesson-visuals">' +
      images.map((v) => imageFigure(v)).join("") +
      "</div>" +
      '<p class="visual-credit">Captures issues de la documentation officielle Google, susceptibles d’illustrer une autre surface ou sous-version. Comparez toujours avec votre App 2.41.3.</p></section>'
    );
  }

  function lessonPage(id, preserveSlide = false) {
    if (scrollObserver) {
      scrollObserver.disconnect();
      scrollObserver = null;
    }
    goToSlideFn = null;

    const m = modules.find((x) => x.id === id);
    if (!m) {
      location.hash = "#programme";
      return;
    }

    const l = lessons[id - 1];
    const t = tracks[m.track];
    const siblings = trackMods(m.track);
    const trackD = trackDone(m.track);
    const modImages = visuals.filter((v) => v.modules.includes(id));

    state.last = id;
    persist();
    activeQuiz = state.passed[id] ? l.correct : null;

    const goal = item(m, "Objectif");
    const notionsRaw = item(m, "Notions");
    const notionsChips = notionsRaw
      ? notionsRaw
          .split(/[;,]/)
          .map((x) => x.trim().replace(/\.$/, ""))
          .filter((x) => x.length > 1 && x.length <= 54)
      : [];
    const practice = m.items.filter(
      (i) => !/Objectif|Notions|Réussite|Validation|Critère|Sources?/i.test(i.label)
    );
    const criterion = item(m, "Réussite|Validation|Critère");
    const st = moduleStatus(id);
    const glossItems = getModuleGlossary(m, l);

    const sourceHTML = m.sources
      .map((code) => {
        const r = sources.find((s) => s.code === code);
        return r
          ? '<a class="source-link" href="' +
              h(r.urls[0]) +
              '" target="_blank" rel="noopener noreferrer"><span>' +
              h(r.code + " · " + r.title) +
              '</span><span aria-hidden="true">↗</span></a>'
          : "";
      })
      .join("");

    // Populate On-Demand Lesson Drawer Dialog (used in Zen Slide Mode)
    const drawerTitle = $("#lesson-drawer-title");
    const drawerSub = $("#lesson-drawer-sub");
    const drawerBody = $("#lesson-drawer-body");
    if (drawerTitle) drawerTitle.textContent = "Niveau " + (m.track + 1) + " · " + t.title;
    if (drawerSub) drawerSub.textContent = trackD + " / " + siblings.length + " modules validés dans ce niveau";
    if (drawerBody) {
      drawerBody.innerHTML =
        '<div><div class="drawer-section-label">Modules de ce niveau</div><div class="drawer-mod-list">' +
        siblings
          .map((sib) => {
            const sibSt = moduleStatus(sib.id);
            const isCur = sib.id === id;
            const badge = sibSt === "done" ? "✓ Validé" : sibSt === "progress" ? "● En cours" : dur(sib);
            return (
              '<a class="rail-mod-link ' +
              (isCur ? "current" : "") +
              '" href="#module/' +
              sib.id +
              '" data-close-drawer="1"><span class="rail-mod-top"><span>M' +
              pad(sib.id) +
              " · " +
              h(sib.title) +
              '</span></span><span class="rail-mod-status">' +
              badge +
              "</span></a>"
            );
          })
          .join("") +
        "</div></div>" +
        '<div><div class="drawer-section-label">Sources officielles Google</div>' +
        sourceHTML +
        '<a class="source-link" href="#ressources" data-close-drawer="1"><span>Référentiel complet (29)</span><span aria-hidden="true">→</span></a></div>';
      $$("[data-close-drawer]", drawerBody).forEach((a) =>
        a.addEventListener("click", () => $("#lesson-drawer-dialog")?.close())
      );
    }

    const shell = $("#shell");
    if (shell) shell.classList.toggle("is-zen", lessonViewMode === "slides");

    // Shared Practice & NOVA-256 HTML fragments
    const promptBuilderHTML =
      '<div class="prompt-builder" id="prompt-builder">' +
      '<div class="prompt-builder-head"><span class="prompt-builder-title">Consigne prête à copier (4 piliers)</span>' +
      '<div class="prompt-mode-switch" role="group" aria-label="Format de la consigne">' +
      '<button type="button" class="prompt-mode-btn ' +
      (promptMode === "guided" ? "active" : "") +
      '" data-pmode="guided">Guidé</button>' +
      '<button type="button" class="prompt-mode-btn ' +
      (promptMode === "direct" ? "active" : "") +
      '" data-pmode="direct">Direct IDE</button></div></div>' +
      '<div class="prompt-pillars" id="prompt-pillars"></div></div>' +
      '<div class="exercise-btns">' +
      '<button type="button" class="button button-accent small" id="copy-prompt">📋 Copier la consigne</button>' +
      (modImages.length
        ? '<button type="button" class="button button-outline small" id="open-first-visual">🖼 Voir la capture</button>'
        : "") +
      "</div>";

    const novaStudioInnerHTML =
      '<div class="nova-studio" id="nova-studio">' +
      '<div class="nova-studio-head"><div class="nova-studio-title"><span class="nova-avatar" style="width:28px;height:28px;border-radius:8px" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/></svg></span><span>NOVA-256 · Auditeur &amp; Mentor Gemini</span></div>' +
      '<span class="tag ' +
      (geminiOnline ? "done" : geminiOnline === false ? "" : "core") +
      '" id="nova-live-badge">' +
      (geminiOnline
        ? "● Gemini actif"
        : geminiOnline === false
        ? "Mode local"
        : "Vérification…") +
      "</span></div>" +
      '<div class="nova-mode-tabs" role="tablist" aria-label="Mode de l’assistant NOVA-256">' +
      '<button type="button" class="filter ' +
      (novaMode === "audit" ? "active" : "") +
      '" data-nmode="audit">Auditer ma consigne</button>' +
      '<button type="button" class="filter ' +
      (novaMode === "question" ? "active" : "") +
      '" data-nmode="question">Poser une question</button></div>' +
      '<label class="sr-only" for="nova-input">Texte à soumettre à NOVA-256</label>' +
      '<textarea id="nova-input" class="nova-textarea" maxlength="1200" placeholder="' +
      (novaMode === "question"
        ? "Posez une question simple sur ce module…"
        : "Écrivez votre propre consigne pour Antigravity (données fictives uniquement)…") +
      '"></textarea>' +
      '<p class="nova-privacy-note">🔒 Données fictives uniquement (aucune clé API ni e-mail réel). Requête traitée à la demande sans conservation (<code>store: false</code>).</p>' +
      '<div class="nova-studio-actions"><div class="nova-studio-btns">' +
      '<button type="button" class="button small" id="nova-submit">' +
      (novaMode === "question" ? "Envoyer à NOVA-256 →" : "Auditer ma consigne") +
      "</button>" +
      '<button type="button" class="button button-outline small" id="nova-prefill">' +
      (novaMode === "question" ? "Exemple" : "Tester un brouillon") +
      '</button></div><span class="nova-char-count" id="nova-char-count">0 / 1200</span></div>' +
      '<div id="nova-result" aria-live="polite"></div></div>';

    const statusBadge =
      st === "done"
        ? '<span class="tag done">Validé ✓</span>'
        : st === "progress"
        ? '<span class="tag in-progress">En cours ●</span>'
        : '<span class="tag">À étudier</span>';

    if (lessonViewMode === "slides") {
      // =====================================================================
      // CALM ZEN SLIDE DECK MODE (Default — 1 focused idea per slide)
      // =====================================================================
      const slides = [];

      // Slide 1: En bref (Vulgarized intro + Mini Glossary)
      slides.push({
        label: "En bref",
        html:
          '<span class="slide-eyebrow">Module ' +
          pad(id) +
          " / 28 · " +
          h(t.title) +
          " · " +
          dur(m) +
          "</span>" +
          '<h1 class="slide-title">' +
          h(m.title) +
          "</h1>" +
          '<p class="slide-lead"><strong>À la fin de ce module, vous saurez :</strong> ' +
          h(goal) +
          "</p>" +
          '<div class="slide-simple-note"><strong>💡 En pratique :</strong> ' +
          h(NOVA_TIPS[m.track] || NOVA_TIPS[0]) +
          "</div>" +
          (glossItems.length
            ? '<div class="slide-glossary"><div class="slide-glossary-title">Mots simples à connaître</div><div class="gloss-grid">' +
              glossItems
                .map(
                  ([, term, def]) =>
                    '<div class="gloss-item"><strong>' +
                    h(term) +
                    "</strong><span>" +
                    h(def) +
                    "</span></div>"
                )
                .join("") +
              "</div></div>"
            : "")
      });

      // Slides 2..K: One calm paragraph per slide
      l.body.forEach((para, idx) => {
        slides.push({
          label: "Idée " + (idx + 1) + "/" + l.body.length,
          html:
            '<span class="slide-eyebrow">Comprendre · Étape ' +
            (idx + 1) +
            " sur " +
            l.body.length +
            "</span>" +
            '<h2 class="slide-title">' +
            (idx === 0
              ? "L’idée essentielle"
              : idx === 1
              ? "Comment ça fonctionne simplement"
              : "Le bon réflexe à adopter") +
            "</h2>" +
            (idx === 0 && CYCLE_MODULES.has(id) ? renderCycleDiagram() : "") +
            '<p class="slide-body-text">' +
            h(para) +
            "</p>" +
            (idx === l.body.length - 1 && notionsChips.length
              ? '<div class="concept-chips" style="margin-top:6px">' +
                notionsChips.map((c) => '<span class="skill-chip">' + h(c) + "</span>").join("") +
                "</div>"
              : "")
        });
      });

      // Slide Images (Single-image calm carousel if screenshots exist)
      if (modImages.length) {
        slides.push({
          label: "Captures (" + modImages.length + ")",
          html:
            '<span class="slide-eyebrow">Voir en image · Documentation officielle</span>' +
            '<h2 class="slide-title">À quoi cela ressemble dans Antigravity</h2>' +
            (modImages.length > 1
              ? '<div class="slide-media-controls"><span id="media-counter">Image 1 / ' +
                modImages.length +
                '</span><div class="deck-topbar-right"><button type="button" class="button button-outline small" id="media-prev">← Préc.</button><button type="button" class="button button-outline small" id="media-next">Suiv. →</button></div></div>'
              : "") +
            '<div class="slide-media-card" id="slide-media-card"></div>'
        });
      }

      // Slide Atelier pratique (with collapsible NOVA-256)
      slides.push({
        label: "Atelier",
        html:
          '<span class="slide-eyebrow">À vous de jouer · Sans risque</span>' +
          '<h2 class="slide-title">Un petit exercice dans un dossier fictif</h2>' +
          practice
            .map(
              (i) =>
                '<div class="practice-card"><h3>' +
                h(i.label.trim()) +
                "</h3><p>" +
                h(i.text) +
                "</p></div>"
            )
            .join("") +
          (criterion
            ? '<div class="criterion"><strong>Objectif atteint si :</strong> ' + h(criterion) + "</div>"
            : "") +
          promptBuilderHTML +
          '<details class="nova-collapsible"><summary>✨ Besoin d’un coup de main IA ? (Auditeur NOVA-256)</summary>' +
          novaStudioInnerHTML +
          "</details>" +
          '<label class="exercise-check ' +
          (state.practice[id] ? "checked" : "") +
          '" id="practice-check-label"><input type="checkbox" id="practice-done" ' +
          (state.practice[id] ? "checked" : "") +
          "> <span>J’ai testé l’exercice (ou sa simulation) et vérifié le résultat.</span></label>"
      });

      // Slide Quiz
      slides.push({
        label: "Quiz",
        html:
          '<span class="slide-eyebrow">Vérifier en 1 question</span>' +
          '<h2 class="slide-title">Mini-quiz rapide</h2>' +
          '<p class="quiz-title">' +
          h(l.q) +
          '</p><div id="quiz-inner"></div>'
      });

      // Final Slide: Bravo & Suite
      slides.push({
        label: "Validation",
        html:
          '<span class="slide-eyebrow">Dernière étape · Module ' +
          pad(id) +
          "</span>" +
          '<h2 class="slide-title">Valider ce module et avancer sereinement</h2>' +
          '<div class="bravo-card">' +
          '<div class="ring-svg-wrap"><svg class="ring-svg" viewBox="0 0 64 64" aria-hidden="true"><circle class="ring-bg" cx="32" cy="32" r="26" fill="none" stroke-width="5.5"/><circle class="ring-fg" id="aside-ring-fg" cx="32" cy="32" r="26" fill="none" stroke-width="5.5" stroke-dasharray="163.36" stroke-dashoffset="163.36" stroke-linecap="round"/></svg><span class="ring-label" id="aside-ring-pct">0%</span></div>' +
          '<div class="bravo-checklist"><span id="bravo-prac">○ Atelier pratique vérifié</span><span id="bravo-quiz">○ Mini-quiz réussi</span></div>' +
          "</div>" +
          '<div class="completion-card glass-surface" id="completion"></div>'
      });

      totalSlidesCount = slides.length;
      if (!preserveSlide || activeSlideIndex >= totalSlidesCount) activeSlideIndex = 0;

      main.innerHTML =
        '<div class="slide-deck">' +
        '<div class="deck-topbar">' +
        '<div class="deck-topbar-left">' +
        '<a class="button button-outline small" href="#programme/' +
        m.track +
        '">← Parcours</a>' +
        '<button type="button" class="button button-outline small" id="open-lesson-drawer">Plan du parcours (' +
        trackD +
        "/" +
        siblings.length +
        ")</button>" +
        statusBadge +
        "</div>" +
        '<div class="deck-topbar-right">' +
        '<button type="button" class="button button-outline small" id="toggle-view-mode" title="Afficher toute la leçon sur une seule page">Tout lire</button>' +
        "</div></div>" +
        '<div class="avatar-voice-bar glass-surface" id="avatar-voice-bar">' +
        '<div class="avatar-voice-left">' +
        '<div class="avatar-face" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="4" y="10" width="16" height="10" rx="3"/><circle cx="12" cy="5" r="2"/><path d="M12 7v3M9 14.5h.01M15 14.5h.01M9.5 17.5h5"/></svg></div>' +
        '<div class="avatar-info"><strong>Avatar vocal NovaSkill <span class="avatar-waves" aria-hidden="true"><i></i><i></i><i></i><i></i></span></strong><span id="avatar-voice-status">Option voix studio IA (OpenRouter) · cours texte 100 % gratuits</span></div></div>' +
        '<div class="avatar-voice-actions" id="avatar-voice-actions"></div></div>' +
        '<div class="deck-progress-strip">' +
        '<div class="deck-progress-meta"><span id="deck-slide-label">En bref</span><strong id="deck-slide-count">Slide 1 / ' +
        slides.length +
        "</strong></div>" +
        '<div class="deck-dots" role="tablist" aria-label="Slides du module">' +
        slides
          .map(
            (sl, idx) =>
              '<button type="button" class="deck-dot" role="tab" data-slide-idx="' +
              idx +
              '" aria-label="Slide ' +
              (idx + 1) +
              " : " +
              h(sl.label) +
              '" title="' +
              h(sl.label) +
              '"></button>'
          )
          .join("") +
        "</div></div>" +
        '<div class="slide-stage glass-surface">' +
        slides
          .map(
            (sl, idx) =>
              '<article class="slide-pane" data-slide-pane="' +
              idx +
              '" data-slide-name="' +
              h(sl.label) +
              '">' +
              sl.html +
              "</article>"
          )
          .join("") +
        "</div>" +
        '<div class="slide-nav-bar glass-surface">' +
        '<button type="button" class="button button-outline" id="slide-prev">← Précédent</button>' +
        '<span class="slide-nav-hint">Flèches clavier ← / →</span>' +
        '<button type="button" class="button" id="slide-next">Suivant →</button>' +
        "</div></div>";

      // Single-screenshot carousel inside Slides mode
      let mediaIdx = 0;
      function renderSlideMedia() {
        const card = $("#slide-media-card");
        if (!card || !modImages.length) return;
        const v = modImages[mediaIdx];
        card.innerHTML =
          imageButton(v, "", false) +
          '<div class="slide-media-caption"><strong>' +
          h(v.title) +
          "</strong><p>" +
          h(v.caption) +
          '</p><a class="visual-source" href="' +
          h(v.source) +
          '" target="_blank" rel="noopener noreferrer">Source officielle Google ↗</a></div>';
        const ctr = $("#media-counter");
        if (ctr) ctr.textContent = "Image " + (mediaIdx + 1) + " / " + modImages.length;
      }
      renderSlideMedia();
      $("#media-prev")?.addEventListener("click", () => {
        mediaIdx = (mediaIdx - 1 + modImages.length) % modImages.length;
        renderSlideMedia();
      });
      $("#media-next")?.addEventListener("click", () => {
        mediaIdx = (mediaIdx + 1) % modImages.length;
        renderSlideMedia();
      });

      function goToSlide(idx) {
        stopAvatarAudio();
        const clamped = Math.max(0, Math.min(totalSlidesCount - 1, idx));
        activeSlideIndex = clamped;
        $$(".slide-pane").forEach((el, i) => el.classList.toggle("active", i === clamped));
        $$(".deck-dot").forEach((dot, i) => {
          dot.classList.toggle("active", i === clamped);
          dot.classList.toggle("done", i < clamped);
          dot.setAttribute("aria-selected", String(i === clamped));
        });
        const curPane = $('.slide-pane[data-slide-pane="' + clamped + '"]');
        const lbl = $("#deck-slide-label");
        if (lbl && curPane) lbl.textContent = curPane.dataset.slideName || "";
        const cnt = $("#deck-slide-count");
        if (cnt) cnt.textContent = "Slide " + (clamped + 1) + " / " + totalSlidesCount;

        const prevBtn = $("#slide-prev");
        const nextBtn = $("#slide-next");
        if (prevBtn) prevBtn.disabled = clamped === 0;
        if (nextBtn) {
          if (clamped === totalSlidesCount - 1) {
            nextBtn.disabled = true;
            nextBtn.textContent = "Fin du module";
          } else {
            nextBtn.disabled = false;
            nextBtn.textContent = "Suivant →";
          }
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      goToSlideFn = goToSlide;

      $$("[data-slide-idx]").forEach((dot) =>
        dot.addEventListener("click", () => goToSlide(Number(dot.dataset.slideIdx)))
      );
      $("#slide-prev")?.addEventListener("click", () => goToSlide(activeSlideIndex - 1));
      $("#slide-next")?.addEventListener("click", () => goToSlide(activeSlideIndex + 1));

      goToSlide(activeSlideIndex);
      refreshVoiceBarActions();
    } else {
      // =====================================================================
      // FULL CONTINUOUS READING MODE (Opt-in toggle "Tout lire")
      // =====================================================================
      const leftRailHTML =
        '<aside class="classroom-rail glass-surface" aria-label="Modules du parcours ' +
        h(t.title) +
        '">' +
        '<a class="back-link" href="#programme/' +
        m.track +
        '">← Niveau ' +
        (m.track + 1) +
        " : " +
        h(t.title) +
        "</a>" +
        '<div class="rail-track-box"><div class="rail-track-row"><span>' +
        h(t.title) +
        " · " +
        trackD +
        "/" +
        siblings.length +
        "</span><strong>" +
        pct(trackD, siblings.length) +
        "%</strong></div>" +
        progressBar(pct(trackD, siblings.length), "Avancement du niveau") +
        "</div>" +
        '<nav class="rail-modules" aria-label="Navigation rapide du niveau">' +
        siblings
          .map((sib) => {
            const sibSt = moduleStatus(sib.id);
            const isCur = sib.id === id;
            const badge =
              sibSt === "done" ? "✓ Validé" : sibSt === "progress" ? "● En cours" : dur(sib);
            return (
              '<a class="rail-mod-link ' +
              (isCur ? "current" : "") +
              '" href="#module/' +
              sib.id +
              '" ' +
              (isCur ? 'aria-current="page"' : "") +
              '><span class="rail-mod-top"><span>M' +
              pad(sib.id) +
              " · " +
              h(sib.title) +
              '</span></span><span class="rail-mod-status">' +
              badge +
              "</span></a>"
            );
          })
          .join("") +
        "</nav></aside>";

      const centerHTML =
        '<div class="classroom-center">' +
        '<header class="lesson-header-card glass-surface">' +
        '<div class="lesson-meta"><span class="tag core">MODULE ' +
        pad(id) +
        ' / 28</span><span class="tag">Niveau ' +
        (m.track + 1) +
        " : " +
        h(t.title) +
        '</span><span class="tag">Durée : ' +
        dur(m) +
        "</span>" +
        statusBadge +
        '<button type="button" class="button button-outline small" id="toggle-view-mode" style="margin-left:auto">Mode slides zen</button></div>' +
        "<h1>" +
        h(m.title) +
        "</h1>" +
        '<div class="goal-callout"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg><div><strong>Objectif mesurable :</strong> ' +
        h(goal) +
        "</div></div></header>" +
        '<nav class="step-tabs glass-surface" id="step-tabs" aria-label="Étapes du module">' +
        '<button type="button" class="step-tab active" data-scroll="comprendre">1. Comprendre</button>' +
        (modImages.length
          ? '<button type="button" class="step-tab" data-scroll="illustrations">2. Captures (' +
            modImages.length +
            ")</button>"
          : "") +
        '<button type="button" class="step-tab" data-scroll="pratique" id="tab-pratique">3. Atelier &amp; Consigne</button>' +
        '<button type="button" class="step-tab" data-scroll="quiz" id="tab-quiz">4. Quiz</button>' +
        "</nav>" +
        '<section class="lesson-panel glass-surface" id="comprendre">' +
        '<div class="panel-head"><h2>1. Comprendre l’essentiel</h2><span class="tag">Théorie &amp; repères</span></div>' +
        (CYCLE_MODULES.has(id) ? renderCycleDiagram() : "") +
        l.body.map((p) => "<p>" + h(p) + "</p>").join("") +
        (notionsRaw
          ? '<div class="concepts"><b>Notions clés à retenir</b><p style="margin:0;font-size:0.88rem">' +
            h(notionsRaw) +
            "</p>" +
            (notionsChips.length
              ? '<div class="concept-chips">' +
                notionsChips.map((c) => '<span class="skill-chip">' + h(c) + "</span>").join("") +
                "</div>"
              : "") +
            "</div>"
          : "") +
        "</section>" +
        lessonVisualsSection(id) +
        '<section class="lesson-panel lab-panel glass-surface" id="pratique">' +
        '<div class="panel-head"><h2>3. Atelier pratique &amp; Constructeur de consigne</h2><span class="tag done">Dossier fictif uniquement</span></div>' +
        "<p>Réalisez cet atelier dans votre dossier local d’entraînement (<code>./atelier-antigravity</code>).</p>" +
        practice
          .map(
            (i) =>
              '<div class="practice-card"><h3>' +
              h(i.label.trim()) +
              "</h3><p>" +
              h(i.text) +
              "</p></div>"
          )
          .join("") +
        (criterion
          ? '<div class="criterion"><strong>Critère de réussite :</strong> ' + h(criterion) + "</div>"
          : "") +
        promptBuilderHTML +
        '<details class="nova-collapsible" style="margin-top:16px"><summary>✨ Besoin d’un coup de main IA ? (Auditeur NOVA-256)</summary>' +
        novaStudioInnerHTML +
        "</details>" +
        '<label class="exercise-check ' +
        (state.practice[id] ? "checked" : "") +
        '" id="practice-check-label"><input type="checkbox" id="practice-done" ' +
        (state.practice[id] ? "checked" : "") +
        "> <span>J’ai réalisé l’atelier dans mon dossier fictif et contrôlé le résultat.</span></label></section>" +
        '<section class="lesson-panel glass-surface" id="quiz">' +
        '<div class="panel-head"><h2>4. Vérifier mes acquis</h2><span class="tag">Quiz 1 question</span></div>' +
        '<p class="quiz-title">' +
        h(l.q) +
        '</p><div id="quiz-inner"></div></section>' +
        '<div class="completion-card glass-surface" id="completion"></div>' +
        '<div class="lesson-nav">' +
        (id > 1
          ? '<a class="button button-outline" href="#module/' + (id - 1) + '">← Module ' + pad(id - 1) + "</a>"
          : '<a class="button button-outline" href="#programme">← Retour au parcours</a>') +
        (id < 28
          ? '<a class="button" href="#module/' + (id + 1) + '">Module ' + pad(id + 1) + " →</a>"
          : '<a class="button" href="#suivi">Voir mon bilan final →</a>') +
        "</div></div>";

      const rightAsideHTML =
        '<aside class="lesson-aside" aria-label="Progression et références du module">' +
        '<section class="aside-card glass-surface"><h3>Progression du module</h3>' +
        '<div class="ring-row"><div class="ring-svg-wrap"><svg class="ring-svg" viewBox="0 0 64 64" aria-hidden="true"><circle class="ring-bg" cx="32" cy="32" r="26" fill="none" stroke-width="5.5"/><circle class="ring-fg" id="aside-ring-fg" cx="32" cy="32" r="26" fill="none" stroke-width="5.5" stroke-dasharray="163.36" stroke-dashoffset="163.36" stroke-linecap="round"/></svg><span class="ring-label" id="aside-ring-pct">0%</span></div>' +
        '<div class="ring-meta"><strong id="aside-ring-title">En préparation</strong><span id="aside-ring-sub">0 / 2 étapes validées</span></div></div>' +
        '<div class="mini-nav" id="mini-nav">' +
        '<a href="#comprendre" data-scroll="comprendre" class="active"><span><span class="mini-nav-num">1</span>Comprendre</span><span id="chk-read">●</span></a>' +
        (modImages.length
          ? '<a href="#illustrations" data-scroll="illustrations"><span><span class="mini-nav-num">2</span>Captures (' +
            modImages.length +
            ")</span><span>🖼</span></a>"
          : "") +
        '<a href="#pratique" data-scroll="pratique"><span><span class="mini-nav-num">3</span>Atelier pratique</span><span id="chk-prac">○</span></a>' +
        '<a href="#quiz" data-scroll="quiz"><span><span class="mini-nav-num">4</span>Quiz</span><span id="chk-quiz">○</span></a>' +
        "</div></section>" +
        '<section class="aside-card glass-surface"><h3>Sources Google vérifiées</h3>' +
        sourceHTML +
        '<a class="source-link" href="#ressources"><span>Référentiel complet (29)</span><span aria-hidden="true">→</span></a></section></aside>';

      main.innerHTML =
        '<div class="classroom-grid">' + leftRailHTML + centerHTML + rightAsideHTML + "</div>";
    }

    // Shared Controls: Open Drawer & Toggle Slides / Full reading mode
    $("#open-lesson-drawer")?.addEventListener("click", () => {
      const dlg = $("#lesson-drawer-dialog");
      if (dlg && !dlg.open) dlg.showModal();
    });
    $("#toggle-view-mode")?.addEventListener("click", () => {
      lessonViewMode = lessonViewMode === "slides" ? "full" : "slides";
      try { localStorage.setItem(VIEW_MODE_KEY, lessonViewMode); } catch (e) { /* ignore */ }
      lessonPage(id, false);
      toast(lessonViewMode === "slides" ? "Mode Slides zen activé." : "Mode lecture continue activé.");
    });

    // Render 4-Pillar Prompt Preview
    function refreshPromptBuilder() {
      const p = buildPromptPillars(m, goal, practice, criterion);
      const box = $("#prompt-pillars");
      if (!box) return;
      box.innerHTML =
        '<div class="pillar-row"><span class="pillar-key k-goal">Objectif :</span> ' +
        h(p.goal) +
        "</div>" +
        '<div class="pillar-row"><span class="pillar-key k-scope">Périmètre :</span> ' +
        h(p.scope) +
        "</div>" +
        '<div class="pillar-row"><span class="pillar-key k-rules">Contraintes :</span> ' +
        h(p.rules) +
        "</div>" +
        '<div class="pillar-row"><span class="pillar-key k-check">Critère de réussite :</span> ' +
        h(p.check) +
        "</div>";
      $$(".prompt-mode-btn").forEach((b) =>
        b.classList.toggle("active", b.dataset.pmode === promptMode)
      );
    }
    refreshPromptBuilder();

    $$(".prompt-mode-btn").forEach((b) =>
      b.addEventListener("click", () => {
        promptMode = b.dataset.pmode;
        refreshPromptBuilder();
      })
    );

    $("#copy-prompt")?.addEventListener("click", () => {
      const p = buildPromptPillars(m, goal, practice, criterion);
      copyText(formatPromptForClipboard(p));
    });

    $("#open-first-visual")?.addEventListener("click", () => {
      if (modImages[0]) openVisual(modImages[0]);
    });

    // --- Interactive NOVA-256 Gemini Studio Wiring ---
    const novaInput = $("#nova-input");
    const novaCount = $("#nova-char-count");
    const novaSubmit = $("#nova-submit");
    const novaPrefill = $("#nova-prefill");
    const novaResult = $("#nova-result");

    function updateNovaCounter() {
      if (novaInput && novaCount) {
        novaCount.textContent = novaInput.value.length + " / 1200";
      }
    }
    novaInput?.addEventListener("input", updateNovaCounter);

    $$("[data-nmode]").forEach((btn) =>
      btn.addEventListener("click", () => {
        novaMode = btn.dataset.nmode;
        $$("[data-nmode]").forEach((b) => b.classList.toggle("active", b === btn));
        if (novaInput) {
          novaInput.value = "";
          novaInput.placeholder =
            novaMode === "question"
              ? "Posez une question courte sur ce module (ex. pourquoi faut-il vérifier les artefacts après l’action d’un agent ?)…"
              : "Rédigez votre propre consigne pour Antigravity (Objectif, Périmètre ./atelier-antigravity, Contraintes, Vérification) afin que NOVA-256 évalue vos 4 piliers…";
          updateNovaCounter();
        }
        if (novaSubmit) {
          novaSubmit.textContent =
            novaMode === "question"
              ? "Demander à NOVA-256 →"
              : "✨ Auditer ma consigne avec NOVA-256";
        }
        if (novaPrefill) {
          novaPrefill.textContent =
            novaMode === "question" ? "Exemple de question" : "Charger un brouillon à tester";
        }
        if (novaResult) novaResult.innerHTML = "";
      })
    );

    novaPrefill?.addEventListener("click", () => {
      if (!novaInput) return;
      if (novaMode === "question") {
        novaInput.value =
          "Sur ce module M" +
          pad(id) +
          ", quel est le point de contrôle essentiel avant d'approuver l'action d'un agent dans Antigravity 2.41.3 ?";
      } else {
        const p = buildPromptPillars(m, goal, practice, criterion);
        novaInput.value = formatPromptForClipboard(p);
      }
      updateNovaCounter();
      novaInput.focus();
    });

    novaSubmit?.addEventListener("click", async () => {
      if (!novaInput || !novaResult || !novaSubmit) return;
      const text = novaInput.value.trim();
      if (text.length < 12) {
        novaResult.innerHTML =
          '<div class="nova-result error">Veuillez saisir au moins 12 caractères avant de lancer l’analyse NOVA-256.</div>';
        novaInput.focus();
        return;
      }

      const prevLabel = novaSubmit.textContent;
      novaSubmit.disabled = true;
      novaSubmit.textContent = "Analyse Gemini en cours…";
      novaResult.innerHTML =
        '<div class="nova-result"><p style="margin:0;font-size:0.86rem">⏳ NOVA-256 analyse votre saisie avec <strong>Gemini Helium</strong>…</p></div>';

      try {
        const res = await fetch("/api/mentor", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            mode: novaMode,
            moduleId: id,
            moduleTitle: m.title,
            moduleGoal: goal,
            promptText: text
          })
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok || !payload.ok) {
          throw new Error(
            payload.error || "Service IA indisponible en mode statique pur. Utilisez le modèle 4 piliers ci-dessus."
          );
        }

        if (payload.mode === "question") {
          novaResult.innerHTML =
            '<div class="nova-result">' +
            '<div class="nova-score-head"><strong>' +
            h(payload.verdict || "Réponse NOVA-256") +
            '</strong><span class="tag core">Gemini Helium</span></div>' +
            '<p style="font-size:0.89rem;margin-bottom:10px">' +
            h(payload.feedback) +
            "</p>" +
            (payload.tip
              ? '<div class="criterion" style="margin:0"><strong>À vérifier dans Antigravity :</strong> ' +
                h(payload.tip) +
                "</div>"
              : "") +
            "</div>";
        } else {
          const pil = payload.pillars || {};
          const scoreCls = payload.score >= 75 ? "done" : "in-progress";
          const pilLabels = [
            ["goal", "Objectif"],
            ["scope", "Périmètre"],
            ["constraints", "Contraintes"],
            ["verification", "Vérification"]
          ];
          novaResult.innerHTML =
            '<div class="nova-result">' +
            '<div class="nova-score-head"><strong>' +
            h(payload.verdict || "Résultat de l’audit") +
            '</strong><span class="tag ' +
            scoreCls +
            '">Score : ' +
            Number(payload.score || 0) +
            " / 100</span></div>" +
            '<div class="nova-pillars-row">' +
            pilLabels
              .map(
                ([k, lbl]) =>
                  '<span class="tag ' +
                  (pil[k] ? "done" : "in-progress") +
                  '">' +
                  (pil[k] ? "✓ " : "⚠ ") +
                  h(lbl) +
                  "</span>"
              )
              .join("") +
            "</div>" +
            '<p style="font-size:0.88rem;margin-bottom:8px">' +
            h(payload.feedback) +
            "</p>" +
            (payload.improvedPrompt
              ? '<div class="nova-improved-box" id="nova-improved-text">' +
                h(payload.improvedPrompt) +
                '</div><div class="exercise-btns" style="margin-top:10px"><button type="button" class="button button-outline small" id="copy-improved">📋 Copier la consigne améliorée</button></div>'
              : "") +
            "</div>";

          $("#copy-improved")?.addEventListener("click", () => {
            copyText(payload.improvedPrompt);
          });
        }
      } catch (err) {
        novaResult.innerHTML =
          '<div class="nova-result error"><strong>Analyse interrompue :</strong> ' +
          h(err?.message || "Erreur réseau.") +
          "</div>";
      } finally {
        novaSubmit.disabled = false;
        novaSubmit.textContent = prevLabel;
      }
    });

    $("#practice-done")?.addEventListener("change", (e) => {
      if (e.target.checked) state.practice[id] = true;
      else {
        delete state.practice[id];
        delete state.done[id];
      }
      $("#practice-check-label")?.classList.toggle("checked", e.target.checked);
      persist();
      renderCompletion(m);
      updateShell("module");
    });

    // Smooth Scroll & Active Step Highlight (ScrollSpy via IntersectionObserver)
    function setActiveSection(secId) {
      $$("#step-tabs .step-tab").forEach((btn) =>
        btn.classList.toggle("active", btn.dataset.scroll === secId)
      );
      $$("#mini-nav a").forEach((a) =>
        a.classList.toggle("active", a.dataset.scroll === secId)
      );
    }

    $$("[data-scroll]").forEach((el) =>
      el.addEventListener("click", (e) => {
        e.preventDefault();
        const target = document.getElementById(el.dataset.scroll);
        if (target) {
          setActiveSection(el.dataset.scroll);
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      })
    );

    if ("IntersectionObserver" in window) {
      const secIds = ["comprendre", "illustrations", "pratique", "quiz"];
      scrollObserver = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((en) => en.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
          if (visible[0]?.target?.id) setActiveSection(visible[0].target.id);
        },
        { rootMargin: "-130px 0px -55% 0px", threshold: [0.1, 0.35, 0.6] }
      );
      secIds.forEach((sid) => {
        const sec = document.getElementById(sid);
        if (sec) scrollObserver.observe(sec);
      });
    }

    renderQuiz(m, l);
    renderCompletion(m);
  }

  async function copyText(str) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(str);
      } else {
        const ta = document.createElement("textarea");
        ta.value = str;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        if (!document.execCommand("copy")) throw new Error("execCommand failed");
        ta.remove();
      }
      toast("Consigne 4 piliers copiée ! Collez-la dans Google Antigravity.");
    } catch (e) {
      const dialog = document.createElement("dialog");
      dialog.innerHTML =
        '<div class="dialog-head"><h2>Consigne Antigravity à copier</h2><button type="button" class="button button-outline small">Fermer</button></div><textarea style="width:100%;min-height:180px;margin:8px 0;padding:12px;border-radius:8px;background:var(--surface-lowest);color:var(--ink);border:1px solid var(--line-strong)"></textarea>';
      document.body.appendChild(dialog);
      dialog.querySelector("textarea").value = str;
      dialog.querySelector("button").onclick = () => {
        dialog.close();
        dialog.remove();
      };
      dialog.showModal();
      dialog.querySelector("textarea").select();
    }
  }

  function renderQuiz(m, l, feedback) {
    const passed = !!state.passed[m.id];
    const wrong = feedback === "wrong";
    const box = $("#quiz-inner");
    if (!box) return;

    box.innerHTML =
      '<div class="quiz-choices" role="group" aria-label="Choix de réponse">' +
      l.choices
        .map((c, i) => {
          const cls =
            passed && i === l.correct
              ? "correct"
              : wrong && i === activeQuiz
              ? "wrong"
              : !passed && i === activeQuiz
              ? "selected"
              : "";
          return (
            '<button type="button" class="choice ' +
            cls +
            '" data-index="' +
            i +
            '" aria-pressed="' +
            (i === activeQuiz) +
            '" ' +
            (passed ? "disabled" : "") +
            '><span class="choice-letter">' +
            String.fromCharCode(65 + i) +
            "</span><span>" +
            h(c) +
            "</span></button>"
          );
        })
        .join("") +
      "</div>" +
      (passed
        ? '<div class="quiz-feedback ok" role="status"><strong>✓ Bonne réponse !</strong> ' +
          h(l.why) +
          "</div>"
        : wrong
        ? '<div class="quiz-feedback bad" role="status"><strong>Pas tout à fait.</strong> Relisez l’encadré des notions clés ci-dessus et testez une autre option.</div>'
        : "") +
      '<div class="quiz-actions">' +
      (passed
        ? '<button type="button" class="button button-outline small" id="retry-quiz">Refaire le quiz</button>'
        : '<button type="button" class="button small" id="validate-answer" ' +
          (activeQuiz === null ? "disabled" : "") +
          ">Vérifier ma réponse</button>") +
      "</div>";

    $$("#quiz-inner [data-index]").forEach((btn) =>
      btn.addEventListener("click", () => {
        activeQuiz = Number(btn.dataset.index);
        renderQuiz(m, l);
      })
    );
    $("#validate-answer")?.addEventListener("click", () => {
      if (activeQuiz === l.correct) {
        state.passed[m.id] = true;
        persist();
        renderQuiz(m, l);
        renderCompletion(m);
        updateShell("module");
      } else {
        renderQuiz(m, l, "wrong");
      }
    });
    $("#retry-quiz")?.addEventListener("click", () => {
      delete state.passed[m.id];
      delete state.done[m.id];
      activeQuiz = null;
      persist();
      renderQuiz(m, l);
      renderCompletion(m);
      updateShell("module");
    });
  }

  function renderCompletion(m) {
    const passed = !!state.passed[m.id];
    const practiced = !!state.practice[m.id];
    const done = !!state.done[m.id];
    const stepScore = Number(passed) + Number(practiced);
    const stepPct = pct(stepScore, 2);

    const comp = $("#completion");
    if (comp) {
      comp.classList.toggle("is-done", done);
      comp.innerHTML =
        "<div><h3>" +
        (done ? "Module " + pad(m.id) + " validé ✓" : "Valider le Module " + pad(m.id)) +
        "</h3><p>" +
        (done
          ? "Votre progression a été enregistrée localement dans ce navigateur."
          : (passed ? "Quiz réussi ✓" : "Quiz à réussir") +
            " · " +
            (practiced ? "Atelier déclaré vérifié ✓" : "Atelier pratique à cocher")) +
        "</p></div>" +
        (done
          ? m.id < 28
            ? '<a class="button button-accent" href="#module/' +
              (m.id + 1) +
              '">Passer au Module ' +
              pad(m.id + 1) +
              " →</a>"
            : '<a class="button button-accent" href="#suivi">Consulter mon bilan final →</a>'
          : '<button type="button" class="button button-accent" id="mark-done" ' +
            (practiced && passed ? "" : "disabled") +
            ">Marquer le Module " +
            pad(m.id) +
            " comme validé ✓</button>");

      $("#mark-done")?.addEventListener("click", () => {
        state.done[m.id] = new Date().toISOString();
        persist();
        renderCompletion(m);
        updateShell("module");
        // Update current status pill in left rail & header without full page jump
        const curRail = $(".rail-mod-link.current .rail-mod-status");
        if (curRail) curRail.textContent = "✓ Validé";
        const hdrTag = $(".lesson-header-card .lesson-meta .tag:last-child");
        if (hdrTag) {
          hdrTag.className = "tag done";
          hdrTag.textContent = "Validé ✓";
        }
        toast("Module " + pad(m.id) + " validé ! Bravo pour votre progression.");
        if (m.id >= 4) {
          openTipDialog(m);
        }
      });
    }

    // Update SVG Circular Ring & Checklist in Right Aside + Tabs
    const circumference = 163.36;
    const offset = circumference - (circumference * stepPct) / 100;
    const ringFg = $("#aside-ring-fg");
    if (ringFg) ringFg.style.strokeDashoffset = String(offset.toFixed(2));
    const ringPct = $("#aside-ring-pct");
    if (ringPct) ringPct.textContent = stepPct + "%";
    const ringTitle = $("#aside-ring-title");
    if (ringTitle) {
      ringTitle.textContent = done
        ? "Module validé ✓"
        : stepScore === 2
        ? "Prêt à valider !"
        : stepScore === 1
        ? "En cours"
        : "À compléter";
    }
    const ringSub = $("#aside-ring-sub");
    if (ringSub) ringSub.textContent = stepScore + " / 2 étapes validées";

    const chkPrac = $("#chk-prac");
    if (chkPrac) chkPrac.textContent = practiced ? "✓" : "○";
    const chkQuiz = $("#chk-quiz");
    if (chkQuiz) chkQuiz.textContent = passed ? "✓" : "○";
    const bravoPrac = $("#bravo-prac");
    if (bravoPrac) {
      bravoPrac.textContent = (practiced ? "✓ " : "○ ") + "Atelier pratique vérifié";
      bravoPrac.classList.toggle("ok", practiced);
    }
    const bravoQuiz = $("#bravo-quiz");
    if (bravoQuiz) {
      bravoQuiz.textContent = (passed ? "✓ " : "○ ") + "Mini-quiz réussi";
      bravoQuiz.classList.toggle("ok", passed);
    }
    $("#tab-pratique")?.classList.toggle("done-step", practiced);
    $("#tab-quiz")?.classList.toggle("done-step", passed);
  }

  // =========================================================================
  // VIEW 4: Documentation Officielle (29 Sources)
  // =========================================================================
  function resources() {
    main.innerHTML =
      '<div class="page-heading"><div><span class="eyebrow-badge">Sources primaires vérifiées</span><h1>Documentation officielle Google</h1><p>29 rubriques de référence reliées aux 28 modules. Consultez toujours la source officielle en cas d’évolution d’interface.</p></div><a class="button button-outline" target="_blank" rel="noopener noreferrer" href="https://antigravity.google/docs/">Ouvrir antigravity.google/docs ↗</a></div>' +
      '<div class="note" style="margin-top:0"><strong>Repère de version (App 2.41.3)</strong><p>Ce cursus cible Google Antigravity 2.41.3. La documentation publique évoluant en continu, certaines pages peuvent présenter des fonctions plus récentes. Formation indépendante non affiliée à Google.</p></div>' +
      '<label class="sr-only" for="resource-search">Rechercher une source documentaire</label><input id="resource-search" class="search-input resource-search" placeholder="Filtrer par code (S01…S29) ou sujet : Skills, MCP, Sandbox, Remote Agents…"><div id="sources-list" class="resource-grid"></div>';

    function list(q) {
      const nq = norm(q);
      const rs = sources.filter((r) => norm(r.title + " " + r.purpose + " " + r.code).includes(nq));
      $("#sources-list").innerHTML =
        rs
          .map(
            (r) =>
              '<article class="resource-card glass-surface"><div class="resource-card-head"><h3>' +
              h(r.title) +
              '</h3><span class="tag core">' +
              h(r.code) +
              "</span></div><p>" +
              h(r.purpose) +
              "</p>" +
              r.urls
                .map(
                  (url) =>
                    '<a href="' +
                    h(url) +
                    '" target="_blank" rel="noopener noreferrer">' +
                    h(url.replace("https://antigravity.google/docs/", "docs/")) +
                    " ↗</a>"
                )
                .join("") +
              "</article>"
          )
          .join("") || '<div class="empty">Aucune source officielle ne correspond à cette requête.</div>';
    }
    $("#resource-search").addEventListener("input", (e) => list(e.target.value));
    list("");
  }

  // =========================================================================
  // VIEW 5: Mon Bilan & Suivi (Markdown + JSON Local Backup/Import)
  // =========================================================================
  function follow() {
    const complete = modules.filter((m) => state.done[m.id]);
    const inProgressList = modules.filter((m) => moduleStatus(m.id) === "progress");
    const d = complete.length;
    const core = countCoreDone();
    const mins = complete.reduce((sum, m) => sum + m.duration, 0);

    main.innerHTML =
      '<div class="page-heading"><div><span class="eyebrow-badge">100 % Local · Sans compte ni serveur</span><h1>Mon bilan &amp; suivi</h1><p>Votre progression reste stockée uniquement dans ce navigateur. La validation constitue une auto-évaluation pédagogique, non une certification Google.</p></div><a class="button button-accent" href="#module/' +
      nextModule().id +
      '">Reprendre M' +
      pad(nextModule().id) +
      " →</a></div>" +
      '<div class="progress-overview">' +
      '<section class="progress-panel glass-surface"><h2>Progression globale</h2><div class="progress-value">' +
      pct(d, 28) +
      "%</div>" +
      progressBar(pct(d, 28), "Progression globale") +
      "<p>" +
      d +
      " module" +
      (d > 1 ? "s validés" : " validé") +
      " sur 28 · " +
      inProgressList.length +
      " en cours · " +
      mins / 60 +
      " h indicatives validées</p>" +
      '<h3 style="margin-top:20px;margin-bottom:8px">Tronc commun (Niveaux 1 &amp; 2)</h3>' +
      progressBar(pct(core, 12), "Progression tronc commun") +
      '<p style="margin-top:8px;font-size:0.86rem">' +
      core +
      " / 12 modules essentiels validés</p></section>" +
      '<section class="progress-panel glass-surface"><h2>Avancement par niveau</h2>' +
      tracks
        .map(
          (t, i) =>
            '<div class="track-summary"><div class="row-label"><span>Niveau ' +
            (i + 1) +
            " · " +
            h(t.title) +
            "</span><span>" +
            trackDone(i) +
            " / " +
            trackMods(i).length +
            "</span></div>" +
            progressBar(pct(trackDone(i), trackMods(i).length), t.title) +
            "</div>"
        )
        .join("") +
      "</section></div>" +
      (inProgressList.length
        ? '<section class="lesson-panel glass-surface" style="margin-bottom:18px"><h2>Modules en cours (' +
          inProgressList.length +
          ')</h2><div class="history">' +
          inProgressList
            .map(
              (m) =>
                '<div class="history-row"><a href="#module/' +
                m.id +
                '">M' +
                pad(m.id) +
                " · " +
                h(m.title) +
                '</a><span class="tag in-progress">' +
                (state.passed[m.id] ? "Quiz réussi · Atelier à cocher" : "Atelier coché · Quiz à passer") +
                "</span></div>"
            )
            .join("") +
          "</div></section>"
        : "") +
      '<section class="lesson-panel glass-surface"><h2>Modules validés (' +
      d +
      ") &amp; Portabilité des données</h2>" +
      (complete.length
        ? '<div class="history">' +
          complete
            .map(
              (m) =>
                '<div class="history-row"><a href="#module/' +
                m.id +
                '">M' +
                pad(m.id) +
                " · " +
                h(m.title) +
                '</a><span class="tag done">Validé ✓</span></div>'
            )
            .join("") +
          "</div>"
        : '<div class="empty"><strong>Aucun module validé pour le moment.</strong><p>Ouvrez le premier module, testez l’atelier dans un dossier fictif et validez le quiz à votre rythme.</p><a class="button button-outline small" href="#module/1">Démarrer M01 →</a></div>') +
      '<div class="exercise-btns" style="margin-top:20px">' +
      '<button type="button" class="button small" id="export-progress">📄 Télécharger mon bilan (.md)</button>' +
      '<button type="button" class="button button-outline small" id="export-json">💾 Exporter ma sauvegarde (.json)</button>' +
      '<button type="button" class="button button-outline small" id="import-json-btn">📂 Restaurer une sauvegarde (.json)</button>' +
      '<input type="file" id="import-json-file" accept=".json,application/json" hidden>' +
      '<button type="button" class="button button-danger small" id="reset-progress">Réinitialiser ma progression</button>' +
      "</div></section>" +
      '<div class="note"><strong>Confidentialité &amp; Stockage (RGPD)</strong><p>' +
      (persistent
        ? "Vos réponses et validations sont enregistrées exclusivement dans le stockage local de votre navigateur (aucun serveur, aucun cookie tiers, aucun pistage)."
        : "Attention : le stockage local du navigateur est restreint dans cette session. Exportez votre sauvegarde JSON avant de fermer l’onglet.") +
      " Utilisez l’export JSON pour transférer votre progression vers un autre appareil.</p></div>";

    $("#export-progress")?.addEventListener("click", exportMarkdownBilan);

    $("#export-json")?.addEventListener("click", () => {
      const payload = {
        schema: "antigravity-academy-fr-backup-v1",
        targetVersion: "2.41.3",
        exportedAt: new Date().toISOString(),
        state
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json;charset=utf-8"
      });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "sauvegarde-antigravity-academy.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast("Sauvegarde JSON exportée.");
    });

    $("#import-json-btn")?.addEventListener("click", () => {
      $("#import-json-file")?.click();
    });

    $("#import-json-file")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        if (file.size > 256 * 1024) throw new Error("Fichier trop volumineux");
        const text = await file.text();
        const parsed = JSON.parse(text);
        const candidate = parsed && typeof parsed === "object" && parsed.state ? parsed.state : parsed;
        if (!candidate || typeof candidate !== "object" || (!candidate.done && !candidate.passed && !candidate.practice)) {
          throw new Error("Format JSON non reconnu");
        }
        state = sanitizeState(candidate);
        persist();
        updateShell("suivi");
        follow();
        toast("Sauvegarde restaurée (" + countDone() + "/28 modules validés).");
      } catch (err) {
        toast("Fichier de sauvegarde invalide. Aucune donnée modifiée.");
      } finally {
        e.target.value = "";
      }
    });

    $("#reset-progress")?.addEventListener("click", () => {
      if (
        confirm(
          "Effacer tous les quiz et ateliers enregistrés dans ce navigateur ? Cette action est irréversible (pensez à exporter votre sauvegarde JSON si besoin)."
        )
      ) {
        state = { done: {}, practice: {}, passed: {}, last: 1 };
        persist();
        updateShell("suivi");
        follow();
        toast("Progression locale réinitialisée.");
      }
    });
  }

  // =========================================================================
  // VIEW 6: Galerie des Captures Officielles (27 Captures)
  // =========================================================================
  function gallery() {
    main.innerHTML =
      '<div class="page-heading"><div><span class="eyebrow-badge">' +
      visuals.length +
      ' illustrations vérifiées</span><h1>Captures d’écran officielles</h1><p>Explorez les interfaces réelles de Google Antigravity, agrandissez chaque vue et accédez directement aux modules associés.</p></div><a class="button button-outline" href="https://antigravity.google/docs/" target="_blank" rel="noopener noreferrer">Documentation Google ↗</a></div>' +
      '<div class="note" style="margin-top:0;margin-bottom:16px"><strong>Version et sources</strong><p>Ces captures proviennent de la documentation publique de Google. Certains libellés peuvent différer de votre version 2.41.3 ; chaque carte renvoie à sa page officielle.</p></div>' +
      '<label class="sr-only" for="visual-search">Rechercher une capture officielle</label><input id="visual-search" class="search-input resource-search" placeholder="Filtrer par fonction : Overview, Diff Git, MCP, Marketplace, Sandbox, CLI…">' +
      '<div id="visual-filter" class="course-filters" style="margin-bottom:18px"><button type="button" class="filter active" data-vtrack="all" aria-pressed="true">Toutes (' +
      visuals.length +
      ")</button>" +
      tracks
        .map(
          (t, i) =>
            '<button type="button" class="filter" data-vtrack="' +
            i +
            '" aria-pressed="false">N' +
            (i + 1) +
            " · " +
            h(t.title) +
            "</button>"
        )
        .join("") +
      '</div><div class="visual-grid" id="gallery-grid"></div>';

    let term = "";
    let track = "all";
    const redraw = () => {
      const nq = norm(term);
      const results = visuals.filter(
        (v) =>
          (track === "all" ||
            v.modules.some((id) => modules[id - 1]?.track === Number(track))) &&
          norm(
            v.title +
              " " +
              v.caption +
              " " +
              v.modules.map((id) => "M" + pad(id) + " " + modules[id - 1]?.title).join(" ")
          ).includes(nq)
      );
      $("#gallery-grid").innerHTML =
        results
          .map(
            (v) =>
              '<article class="gallery-card glass-surface">' +
              imageFigure(v) +
              '<div class="related-modules"><span>Modules :</span>' +
              v.modules
                .map((id) => '<a class="tag" href="#module/' + id + '">M' + pad(id) + "</a>")
                .join("") +
              "</div></article>"
          )
          .join("") || '<div class="empty">Aucune capture ne correspond à ce filtre.</div>';
    };

    $("#visual-search").addEventListener("input", (e) => {
      term = e.target.value;
      redraw();
    });
    $$("#visual-filter button").forEach((b) =>
      b.addEventListener("click", () => {
        track = b.dataset.vtrack;
        $$("#visual-filter button").forEach((x) => {
          x.classList.toggle("active", x === b);
          x.setAttribute("aria-pressed", String(x === b));
        });
        redraw();
      })
    );
    redraw();
  }

  // =========================================================================
  // Official Screenshot Lightbox Dialog
  // =========================================================================
  const visualDialog = $("#visual-dialog");

  function openVisual(v) {
    if (!v || !visualDialog) return;
    $("#visual-title").textContent = v.title;
    $("#visual-full").src = v.file;
    $("#visual-full").alt = v.title;
    $("#visual-caption").textContent = v.caption;
    $("#visual-source").href = v.source;
    $("#visual-original").href = v.original;
    const rel = $("#visual-modules");
    if (rel) {
      rel.innerHTML =
        "<span>Étudié dans :</span>" +
        (v.modules || [])
          .map(
            (id) =>
              '<a class="tag core" href="#module/' +
              id +
              '" data-close-visual="1">M' +
              pad(id) +
              " · " +
              h(modules[id - 1]?.title || "") +
              "</a>"
          )
          .join("");
      $$("[data-close-visual]", rel).forEach((a) =>
        a.addEventListener("click", () => visualDialog.close())
      );
    }
    if (!visualDialog.open) visualDialog.showModal();
  }

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-visual]");
    if (trigger) openVisual(visual(trigger.dataset.visual));
  });
  $("#visual-close")?.addEventListener("click", () => visualDialog?.close());
  visualDialog?.addEventListener("click", (e) => {
    if (e.target === visualDialog) visualDialog.close();
  });

  // =========================================================================
  // Post-Validation Tip Modal (M04..M28 — Closeable anytime in 1 click)
  // =========================================================================
  const tipDialog = $("#tip-dialog");

  function openTipDialog(m) {
    if (!tipDialog || !m || m.id < 4) return;
    const badge = $("#tip-dialog-badge");
    if (badge) {
      badge.textContent =
        "🎉 Module " + pad(m.id) + " / 28 validé (" + pct(countDone(), 28) + "% complété)";
    }
    const cont = $("#tip-dialog-continue");
    if (cont) {
      if (m.id < 28) {
        cont.href = "#module/" + (m.id + 1);
        cont.textContent = "Continuer gratuitement vers M" + pad(m.id + 1) + " →";
      } else {
        cont.href = "#suivi";
        cont.textContent = "Consulter mon bilan final →";
      }
    }
    if (!tipDialog.open) tipDialog.showModal();
  }

  $("#tip-dialog-close")?.addEventListener("click", () => tipDialog?.close());
  $("#tip-dialog-continue")?.addEventListener("click", () => tipDialog?.close());
  $$(".tip-modal-option", tipDialog || document).forEach((a) =>
    a.addEventListener("click", () => tipDialog?.close())
  );
  tipDialog?.addEventListener("click", (e) => {
    if (e.target === tipDialog) tipDialog.close();
  });

  const lessonDrawerDialog = $("#lesson-drawer-dialog");
  $("#lesson-drawer-close")?.addEventListener("click", () => lessonDrawerDialog?.close());
  lessonDrawerDialog?.addEventListener("click", (e) => {
    if (e.target === lessonDrawerDialog) lessonDrawerDialog.close();
  });

  // =========================================================================
  // Universal Command Palette (Ctrl+K / Cmd+K — Modules + Captures + Sources)
  // =========================================================================
  const searchDialog = $("#search-dialog");
  let searchScope = "all";
  let selectedIdx = 0;
  let currentCmdResults = [];

  function buildSearchItems(q) {
    const nq = norm(q.trim());
    const items = [];

    if (searchScope === "all" || searchScope === "modules") {
      modules
        .filter((m) => includesSearch(m, q))
        .slice(0, searchScope === "modules" ? 28 : 8)
        .forEach((m) => {
          const st = moduleStatus(m.id);
          items.push({
            kind: "module",
            badge: st === "done" ? "Validé ✓" : st === "progress" ? "En cours ●" : dur(m),
            badgeCls: st === "done" ? "done" : st === "progress" ? "in-progress" : "",
            code: "M" + pad(m.id),
            title: m.title,
            sub: item(m, "Objectif"),
            href: "#module/" + m.id
          });
        });
    }

    if (searchScope === "all" || searchScope === "captures") {
      visuals
        .filter((v) => !nq || norm(v.title + " " + v.caption).includes(nq))
        .slice(0, searchScope === "captures" ? 27 : 4)
        .forEach((v) => {
          items.push({
            kind: "capture",
            badge: "Capture",
            badgeCls: "core",
            code: "🖼",
            title: v.title,
            sub: v.caption,
            visualId: v.id
          });
        });
    }

    if (searchScope === "all" || searchScope === "sources") {
      sources
        .filter((s) => !nq || norm(s.code + " " + s.title + " " + s.purpose).includes(nq))
        .slice(0, searchScope === "sources" ? 29 : 4)
        .forEach((s) => {
          items.push({
            kind: "source",
            badge: "Doc Google ↗",
            badgeCls: "optional",
            code: s.code,
            title: s.title,
            sub: s.purpose,
            extUrl: s.urls[0]
          });
        });
    }

    return items;
  }

  function activateCmdItem(it) {
    if (!it) return;
    searchDialog?.close();
    if (it.kind === "module" && it.href) {
      location.hash = it.href;
    } else if (it.kind === "capture" && it.visualId) {
      openVisual(visual(it.visualId));
    } else if (it.kind === "source" && it.extUrl) {
      window.open(it.extUrl, "_blank", "noopener,noreferrer");
    }
  }

  function renderSearchList(q) {
    currentCmdResults = buildSearchItems(q);
    selectedIdx = 0;
    const container = $("#search-results");
    if (!container) return;

    if (!currentCmdResults.length) {
      container.innerHTML = '<div class="empty">Aucun résultat pour « ' + h(q) + " ».</div>";
      return;
    }

    container.innerHTML = currentCmdResults
      .map(
        (it, idx) =>
          '<button type="button" class="cmd-item ' +
          (idx === selectedIdx ? "selected" : "") +
          '" role="option" aria-selected="' +
          (idx === selectedIdx) +
          '" data-cmd-idx="' +
          idx +
          '"><span class="cmd-item-left"><span class="module-id ' +
          (it.badgeCls === "done" ? "complete" : it.badgeCls === "in-progress" ? "progress" : "") +
          '" style="width:38px;height:38px;font-size:0.76rem">' +
          h(it.code) +
          '</span><span><span class="cmd-item-title">' +
          h(it.title) +
          '</span><span class="cmd-item-sub">' +
          h(it.sub) +
          '</span></span></span><span class="tag ' +
          it.badgeCls +
          '">' +
          h(it.badge) +
          "</span></button>"
      )
      .join("");

    $$("[data-cmd-idx]", container).forEach((btn) =>
      btn.addEventListener("click", () => {
        activateCmdItem(currentCmdResults[Number(btn.dataset.cmdIdx)]);
      })
    );
  }

  function updateCmdSelection(newIdx) {
    if (!currentCmdResults.length) return;
    selectedIdx = (newIdx + currentCmdResults.length) % currentCmdResults.length;
    $$("#search-results .cmd-item").forEach((el, i) => {
      const sel = i === selectedIdx;
      el.classList.toggle("selected", sel);
      el.setAttribute("aria-selected", String(sel));
      if (sel) el.scrollIntoView({ block: "nearest" });
    });
  }

  function openSearchDialog() {
    if (!searchDialog) return;
    if (!searchDialog.open) searchDialog.showModal();
    const inp = $("#global-search");
    if (inp) {
      inp.value = "";
      renderSearchList("");
      inp.focus();
    }
  }

  $("#search-open")?.addEventListener("click", openSearchDialog);
  $("#search-close")?.addEventListener("click", () => searchDialog?.close());
  searchDialog?.addEventListener("click", (e) => {
    if (e.target === searchDialog) searchDialog.close();
  });

  $("#global-search")?.addEventListener("input", (e) => renderSearchList(e.target.value));
  $("#global-search")?.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      updateCmdSelection(selectedIdx + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      updateCmdSelection(selectedIdx - 1);
    } else if (e.key === "Enter" && currentCmdResults[selectedIdx]) {
      e.preventDefault();
      activateCmdItem(currentCmdResults[selectedIdx]);
    }
  });

  $$("#search-scopes button").forEach((btn) =>
    btn.addEventListener("click", () => {
      searchScope = btn.dataset.scope;
      $$("#search-scopes button").forEach((b) => b.classList.toggle("active", b === btn));
      renderSearchList($("#global-search")?.value || "");
      $("#global-search")?.focus();
    })
  );

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (searchDialog?.open) searchDialog.close();
      else openSearchDialog();
    } else if (e.key === "Escape" && $("#sidebar")?.classList.contains("open")) {
      setSidebarOpen(false);
    } else if (goToSlideFn && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
      const tag = document.activeElement?.tagName;
      const anyDialogOpen = Boolean(document.querySelector("dialog[open]"));
      if (anyDialogOpen || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight" && activeSlideIndex < totalSlidesCount - 1) {
        goToSlideFn(activeSlideIndex + 1);
      } else if (e.key === "ArrowLeft" && activeSlideIndex > 0) {
        goToSlideFn(activeSlideIndex - 1);
      }
    }
  });

  // =========================================================================
  // Router
  // =========================================================================
  function route() {
    const rawHash = location.hash.slice(1) || "landing";
    const parts = rawHash.split("/");
    const page = parts[0] === "tips" ? "landing" : parts[0];
    const scrollToTips = parts[0] === "tips";

    if (!["landing", "accueil", "programme", "module", "suivi", "ressources", "captures"].includes(page)) {
      location.hash = "#landing";
      return;
    }

    updateShell(page);
    if (page === "landing") landingPage(scrollToTips ? "tips-section" : null);
    else if (page === "accueil") home();
    else if (page === "programme") program(parts[1]);
    else if (page === "module") lessonPage(Number(parts[1]));
    else if (page === "suivi") follow();
    else if (page === "captures") gallery();
    else resources();

    if (!scrollToTips) {
      window.scrollTo(0, 0);
    }
    main.focus({ preventScroll: true });
  }

  $(".skip")?.addEventListener("click", (e) => {
    e.preventDefault();
    main.focus();
    main.scrollIntoView({ block: "start" });
  });

  window.addEventListener("hashchange", route);
  route();
})();
