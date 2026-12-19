# Antigravity Academy FR

Plateforme francophone de formation à Google Antigravity (version cible : 2.41.3).
Projet pédagogique indépendant, non affilié à Google. Les logos et captures d'écran de Google Antigravity appartiennent à leurs titulaires respectifs ; les sources sont indiquées dans la plateforme. La version exacte de chaque capture n'est pas garantie.

## Structure

- `public/` : site statique complet (HTML, CSS, JavaScript, images).
- `vercel.json` : configuration de déploiement sans compilation.

## Tester en local

Depuis la racine du dépôt : `python3 -m http.server 8000 --directory public`, puis ouvrir http://localhost:8000.

## Déployer sur Vercel

1. Importer ce dépôt GitHub dans Vercel.
2. Garder la racine du projet à la racine du dépôt et le preset Other.
3. Aucun build, répertoire de sortie `public` (déjà configuré).
4. Déployer ; chaque push sur la branche de production pourra déclencher un nouveau déploiement.

Le site ne nécessite ni serveur applicatif, ni clé API. La progression est enregistrée localement dans le navigateur et n'est pas synchronisée entre domaines, appareils ou navigateurs.
