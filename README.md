# Antigravity Academy FR · NovaSkill Edition

Plateforme francophone indépendante de formation à **Google Antigravity** (version cible : `2.41.3`).
Projet pédagogique indépendant, non affilié et non certifié par Google. Les logos et captures d'écran de Google Antigravity appartiennent à leurs titulaires respectifs ; chaque capture renvoie vers sa documentation officielle.

## Nouveautés UI/UX (NovaSkill Tech Campus Edition)

- **Landing Page SaaS & Module de Soutien / Tips Stripe Live (`#landing`)** : vitrine produit SaaS par défaut (Hero, démo Studio IA NOVA-256, Bento 6 fonctionnalités, feuille de route des 4 parcours, FAQ accordéon) intégrant 3 paliers de pourboires sécurisés sur `buy.stripe.com` (`2 €`, `10 €`, `Montant libre`) avec retour automatique `?tip=merci#landing` — l'accès aux 28 modules demeure 100 % libre et gratuit.
- **Design System Dual-Theme (`Midnight #0a0f1a` / `Clair #f1f5f9`)** : surfaces glassmorphiques, typographies locales auto-hébergées (`Space Grotesk` + `Inter` en `.woff2`, zéro appel CDN externe) et icônes SVG vectorielles.
- **Tableau de bord Bento orienté action** : reprise directe en 1 clic, aperçu IDE interactif, compagnon pédagogique statique `NOVA-256` et progression par niveau.
- **Mode Slides zen & Vulgarisation (`#module/1..28`)** : 1 seule idée par slide (8 slides courtes en moyenne : *En bref + mini-glossaire*, *1 paragraphe par slide*, *Carrousel d'images*, *Atelier + Studio IA NOVA-256 repliable*, *Quiz*, *Validation*), vue centrée sans barres latérales, thème Midnight adouci, raccourcis `←` / `→`, bouton **Plan du parcours** et bascule **Tout lire**.
- **Constructeur de consigne Antigravity à 4 piliers & Studio IA NOVA-256 (`gemini-helium`)** :
  - Générateur local *Objectif / Périmètre / Contraintes / Critère de réussite* en modes *Guidé débutant* et *Direct IDE*.
  - **Auditeur interactif NOVA-256** propulsé par Google Gemini (`@google/genai` Interactions API sur fonction serverless Vercel `/api/mentor`, clé `GEMINI_API_KEY` stockée exclusivement en Secret serveur Vercel, `store: false` sans rétention, filtre pré-envoi anti-secrets/e-mails et métriques `@vercel/functions`).
- **Palette de commande universelle (`Ctrl+K` / `⌘K`)** : recherche instantanée au clavier à travers les 28 modules, 27 captures officielles et 29 sources documentaires Google.
- **Portabilité 100 % locale (RGPD by design)** : export du bilan en Markdown (`.md`) + sauvegarde/restauration locale JSON (`.json`) validée et assainie côté client, sans compte, sans cookie et sans serveur.
- **Partage social prêt pour la production** : métadonnées OpenGraph & Twitter Card complètes avec miniatures haute résolution `public/og-image.png` et `public/og-image.jpg` (`1200×630 px`).

## Structure

- `public/` : site statique complet (`index.html`, `styles.css`, `app.js`, `data.js`, `lessons.js`, `media-data.js`, `fonts/`, `media/`, `og-image.png`, `og-image.jpg`).
- `tests/verify.mjs` : suite automatisée de tests unitaires, d'intégration, de sécurité (anti-XSS / prototype pollution) et de conformité OpenGraph.
- `vercel.json` : configuration de déploiement statique sans étape de build (`outputDirectory: "public"`).

## Tester et vérifier en local

1. Lancer la suite de tests automatisés :
   ```bash
   node tests/verify.mjs
   ```
2. Démarrer un serveur statique local sur `public/` :
   ```bash
   npx serve public -l 8000
   # ou : python -m http.server 8000 --directory public
   ```
   Puis ouvrir `http://localhost:8000`.

## Déployer sur Vercel

1. Importer ce dépôt GitHub dans Vercel (`Preset: Other`, aucun build, répertoire de sortie `public`).
2. Vérifier la réponse `HTTP 200 OK` sur `/` ainsi que sur `/og-image.png` et `/og-image.jpg`.
