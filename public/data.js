window.COURSE_DATA = {
  "modules": [
    {
      "id": 1,
      "title": "Découvrir Antigravity et son écosystème",
      "duration": 60,
      "track": 0,
      "items": [
        {
          "label": "Objectif mesurable ",
          "text": "expliquer en ses propres mots la différence entre un assistant conversationnel et un agent capable d'agir sur des outils."
        },
        {
          "label": "Notions ",
          "text": "tâche, agent, modèle, outils, projet, confiance et limites; application desktop, Web, CLI, extensions et SDK."
        },
        {
          "label": "Démonstration ",
          "text": "comparer une demande de conseil avec une demande de rédaction d'un fichier dans un dossier fictif."
        },
        {
          "label": "Exercice ",
          "text": "classer trois tâches : obtenir une explication, créer un guide local, effectuer une tâche récurrente; justifier le choix d'outil."
        },
        {
          "label": "Critère de réussite ",
          "text": "nommer deux actions d'un agent et un risque associé à l'autonomie."
        }
      ],
      "sources": [
        "S01",
        "S03",
        "S05"
      ]
    },
    {
      "id": 2,
      "title": "Installer et configurer l'application",
      "duration": 60,
      "track": 0,
      "items": [
        {
          "label": "Objectif ",
          "text": "identifier le téléchargement officiel adapté, ouvrir l'application et relever sa version."
        },
        {
          "label": "Notions ",
          "text": "système d'exploitation, compte, configuration initiale, différence entre version de l'application et du modèle, choix du type d'espace."
        },
        {
          "label": "Atelier ",
          "text": "suivre le démarrage officiel adapté à l'OS; si déjà installé, relever la version et vérifier les permissions avant usage. Ne pas demander de rétrograder."
        },
        {
          "label": "Réussite ",
          "text": "apprenant capable d'indiquer son OS, sa version, son type de compte et le moyen d'accéder à l'application."
        }
      ],
      "sources": [
        "S01",
        "S02",
        "S07"
      ]
    },
    {
      "id": 3,
      "title": "Se repérer dans l'interface",
      "duration": 60,
      "track": 0,
      "items": [
        {
          "label": "Objectif ",
          "text": "retrouver le projet, la conversation, les paramètres et les outils visuels disponibles."
        },
        {
          "label": "Notions ",
          "text": "espace de travail, barre latérale, panneau de conversation, aperçu, zone de réglages. Knowledge Work et Software Engineering si proposés."
        },
        {
          "label": "Atelier ",
          "text": "repérer les commandes dans sa propre interface; créer une fiche avec les libellés visibles. Les captures sont facultatives et doivent masquer les données privées."
        },
        {
          "label": "Réussite ",
          "text": "expliquer où l'on saisit une demande, trouve ses fichiers et contrôle ses paramètres."
        }
      ],
      "sources": [
        "S01",
        "S04",
        "S07",
        "S09"
      ]
    },
    {
      "id": 4,
      "title": "Comprendre les modèles d'IA",
      "duration": 60,
      "track": 0,
      "items": [
        {
          "label": "Objectif ",
          "text": "choisir un modèle disponible en fonction d'un besoin de rapidité, de raisonnement ou d'usage de quota."
        },
        {
          "label": "Notions ",
          "text": "modèle, niveau d'effort, qualité variable, contexte et limites; les modèles accessibles dépendent du plan et du compte."
        },
        {
          "label": "Atelier ",
          "text": "comparer deux réponses à la même consigne, si deux modèles sont disponibles; sinon analyser deux sorties fictives."
        },
        {
          "label": "Réussite ",
          "text": "expliquer le compromis choisi et vérifier la réponse au lieu de faire confiance au nom du modèle."
        }
      ],
      "sources": [
        "S08",
        "S06"
      ]
    },
    {
      "id": 5,
      "title": "Créer un espace d'entraînement",
      "duration": 60,
      "track": 0,
      "items": [
        {
          "label": "Objectif ",
          "text": "créer un projet local borné à un dossier de travail contenant exclusivement des données fictives."
        },
        {
          "label": "Notions ",
          "text": "dossiers, fichiers, projet, périmètre, mode local; worktree Git seulement en extension."
        },
        {
          "label": "Atelier ",
          "text": "créer un dossier vide `atelier-antigravity`, l'ajouter comme projet, puis demander la création d'un fichier README.md avec une courte présentation."
        },
        {
          "label": "Réussite ",
          "text": "retrouver le fichier, lire son contenu et confirmer qu'aucun autre dossier n'a été modifié."
        }
      ],
      "sources": [
        "S01",
        "S10",
        "S12"
      ]
    },
    {
      "id": 6,
      "title": "Formuler une bonne consigne",
      "duration": 60,
      "track": 0,
      "items": [
        {
          "label": "Objectif ",
          "text": "transformer une demande vague en une consigne claire et vérifiable."
        },
        {
          "label": "Notions ",
          "text": "objectif, entrées et périmètre, contraintes, format de sortie, définition du résultat attendu; pertinence du contexte."
        },
        {
          "label": "Atelier ",
          "text": "remplacer « Fais-moi un document » par « Dans mon projet d'entraînement, crée une fiche de trois conseils pour accueillir des membres fictifs; format Markdown, 200 mots maximum; ne modifie aucun autre fichier; vérifie la longueur et le contenu. »"
        },
        {
          "label": "Réussite ",
          "text": "les quatre éléments (objectif, périmètre, contraintes, vérification) sont présents et la sortie est inspectable."
        }
      ],
      "sources": [
        "S05",
        "S06"
      ]
    },
    {
      "id": 7,
      "title": "Comprendre le cycle d'un agent",
      "duration": 60,
      "track": 1,
      "items": [
        {
          "label": "Objectif ",
          "text": "distinguer intention, plan, action, résultat et vérification."
        },
        {
          "label": "Notions ",
          "text": "boucle d'exécution, outils, contexte, demandes d'autorisation, limites de supervision."
        },
        {
          "label": "Atelier ",
          "text": "demander un plan de création d'un guide local, identifier chaque action susceptible de toucher un fichier."
        },
        {
          "label": "Réussite ",
          "text": "expliquer à quel moment intervenir et ce qu'il faut vérifier."
        }
      ],
      "sources": [
        "S03",
        "S11",
        "S12"
      ]
    },
    {
      "id": 8,
      "title": "Planifier une tâche",
      "duration": 60,
      "track": 1,
      "items": [
        {
          "label": "Objectif ",
          "text": "faire produire un plan, le relire et n'autoriser une action qu'après vérification du périmètre."
        },
        {
          "label": "Notions ",
          "text": "plan d'implémentation, critères d'acceptation, découpage et revue. Selon disponibilité, découvrir la commande /plan."
        },
        {
          "label": "Atelier ",
          "text": "proposer un livre de recettes fictif de trois pages; examiner le plan avant de l'exécuter."
        },
        {
          "label": "Réussite ",
          "text": "identifier un oubli du plan et demander une correction avant toute modification."
        }
      ],
      "sources": [
        "S11",
        "S12",
        "S15"
      ]
    },
    {
      "id": 9,
      "title": "Manipuler des fichiers et découvrir le terminal",
      "duration": 60,
      "track": 1,
      "items": [
        {
          "label": "Objectif ",
          "text": "reconnaître les actions de lecture, création, modification et suppression de fichiers."
        },
        {
          "label": "Notions ",
          "text": "chemin, dossier courant, aperçu, terminal, commande en lecture seule et autorisations. Le terminal n'est pas obligatoire au niveau débutant."
        },
        {
          "label": "Atelier ",
          "text": "créer deux fichiers textes dans le dossier fictif, afficher leur contenu, comparer avant/après. Avant toute commande, demander à l'agent d'en expliquer les effets."
        },
        {
          "label": "Réussite ",
          "text": "retrouver les fichiers et distinguer une lecture d'une opération destructive."
        }
      ],
      "sources": [
        "S04",
        "S12"
      ]
    },
    {
      "id": 10,
      "title": "Naviguer sur le Web",
      "duration": 60,
      "track": 1,
      "items": [
        {
          "label": "Objectif ",
          "text": "expliquer comment un agent peut consulter une page publique et comment superviser ses interactions."
        },
        {
          "label": "Notions ",
          "text": "navigateur intégré, contexte de page, autorisations, sites autorisés/interdits, protection des comptes. Démonstration seulement si disponible."
        },
        {
          "label": "Atelier ",
          "text": "demander d'ouvrir une page publique de documentation et de relever ses références, sans connexion ni soumission de formulaire."
        },
        {
          "label": "Réussite ",
          "text": "comparer les informations récupérées à la page officielle et reconnaître une demande d'action externe."
        }
      ],
      "sources": [
        "S13",
        "S12"
      ]
    },
    {
      "id": 11,
      "title": "Relire des artefacts et vérifier les résultats",
      "duration": 60,
      "track": 1,
      "items": [
        {
          "label": "Objectif ",
          "text": "inspecter un document ou aperçu HTML et signaler une correction concrète."
        },
        {
          "label": "Notions ",
          "text": "artefact, plan, walkthrough, fichier de sortie, différence entre « généré » et « vérifié ». La 2.41.3 restaure les aperçus intégrés HTML et d'artefacts."
        },
        {
          "label": "Atelier ",
          "text": "créer une page HTML simple dans le dossier fictif (aucune publication); vérifier le titre, le texte et la navigation clavier si applicable. Si l'aperçu intégré n'est pas accessible, examiner le fichier local."
        },
        {
          "label": "Réussite ",
          "text": "fournir une preuve de validation et une liste des points restant à tester."
        }
      ],
      "sources": [
        "S02",
        "S11",
        "S15"
      ]
    },
    {
      "id": 12,
      "title": "Comprendre l'historique et Git",
      "duration": 60,
      "track": 1,
      "items": [
        {
          "label": "Objectif ",
          "text": "lire un avant/après et expliquer la différence entre une sauvegarde locale, un commit et un push."
        },
        {
          "label": "Notions ",
          "text": "version, diff, dépôt Git, branche, commit, revue des changements, worktree; git est facultatif pour les non-développeurs."
        },
        {
          "label": "Atelier ",
          "text": "modifier un texte fictif, comparer les versions; si Git est installé, réaliser une revue dans un dépôt d'exercice sans envoi distant. Sinon utiliser deux copies manuelles du fichier."
        },
        {
          "label": "Réussite ",
          "text": "montrer la modification exacte et expliquer comment l'annuler sans effacer un autre travail."
        }
      ],
      "sources": [
        "S10",
        "S14",
        "S12"
      ]
    },
    {
      "id": 13,
      "title": "Rules : consignes durables",
      "duration": 60,
      "track": 2,
      "items": [
        {
          "label": "Objectif ",
          "text": "distinguer une consigne ponctuelle d'une règle persistante, globale ou liée au projet."
        },
        {
          "label": "Notions ",
          "text": "portée, cohérence, format, priorité et risque de consignes contradictoires."
        },
        {
          "label": "Atelier ",
          "text": "créer une règle dans un projet fictif demandant de répondre en français et de produire des résumés de modifications."
        },
        {
          "label": "Réussite ",
          "text": "vérifier le comportement lors d'une nouvelle demande et identifier les limites de la règle."
        }
      ],
      "sources": [
        "S16",
        "S05",
        "S24"
      ]
    },
    {
      "id": 14,
      "title": "Skills : compétences réutilisables",
      "duration": 60,
      "track": 2,
      "items": [
        {
          "label": "Objectif ",
          "text": "définir une compétence documentée, avec déclenchement et procédure."
        },
        {
          "label": "Notions ",
          "text": "dossier de skill, fichier SKILL.md, ressources facultatives, instructions spécialisées. Les chemins ne sont pas identiques sur toutes les surfaces."
        },
        {
          "label": "Atelier ",
          "text": "rédiger une compétence de contrôle de fiches Markdown comprenant quand l'utiliser, étapes, critères et vérification. N'installer que dans un espace d'exercice."
        },
        {
          "label": "Réussite ",
          "text": "expliquer le contenu du SKILL.md et tester la compétence sur une fiche donnée."
        }
      ],
      "sources": [
        "S17",
        "S24"
      ]
    },
    {
      "id": 15,
      "title": "MCP : extensions d'accès aux outils",
      "duration": 60,
      "track": 2,
      "items": [
        {
          "label": "Objectif ",
          "text": "expliquer ce que permet une connexion MCP et identifier les droits qu'elle demande."
        },
        {
          "label": "Notions ",
          "text": "serveur et client MCP, outils, autorisation, données transmises et secrets."
        },
        {
          "label": "Atelier ",
          "text": "choisir un outil de démonstration sans données sensibles; décrire entrée/sortie et permissions minimales. Si aucune connexion sûre n'est disponible, simuler sur papier."
        },
        {
          "label": "Réussite ",
          "text": "expliquer pourquoi l'API, le compte et les autorisations ne sont pas interchangeables."
        }
      ],
      "sources": [
        "S18",
        "S12"
      ]
    },
    {
      "id": 16,
      "title": "Workflows et procédures répétables",
      "duration": 60,
      "track": 2,
      "items": [
        {
          "label": "Objectif ",
          "text": "décrire une séquence de travail reproductible et savoir distinguer les anciens workflows d'IDE des mécanismes contemporains."
        },
        {
          "label": "Notions ",
          "text": "étapes, dépendances, points d'arrêt, contrôles; les workflows historiques de l'IDE sont dépréciés et peuvent être migrés vers des skills. Vérifier les workflows dynamiques /run-workflow selon version et surface."
        },
        {
          "label": "Atelier ",
          "text": "transformer une série « lire une fiche, relever les erreurs, proposer une correction, faire valider » en procédure."
        },
        {
          "label": "Réussite ",
          "text": "une deuxième personne peut exécuter la même procédure; aucun résultat n'est déclaré vérifié sans preuve."
        }
      ],
      "sources": [
        "S19",
        "S17",
        "S24"
      ]
    },
    {
      "id": 17,
      "title": "Plugins et Marketplace",
      "duration": 60,
      "track": 2,
      "items": [
        {
          "label": "Objectif ",
          "text": "évaluer un plugin avant son installation."
        },
        {
          "label": "Notions ",
          "text": "provenance, composition possible en outils/skills/règles, compatibilité, accès demandé et désinstallation."
        },
        {
          "label": "Atelier ",
          "text": "comparer deux extensions à partir de leur documentation; aucun compte tiers réel n'est nécessaire."
        },
        {
          "label": "Réussite ",
          "text": "justifier l'installation ou le refus à partir d'une liste de contrôle."
        }
      ],
      "sources": [
        "S20",
        "S12"
      ]
    },
    {
      "id": 18,
      "title": "Hooks : contrôles automatiques",
      "duration": 60,
      "track": 2,
      "items": [
        {
          "label": "Objectif ",
          "text": "expliquer quand un hook est déclenché et pourquoi sa configuration exige une revue."
        },
        {
          "label": "Notions ",
          "text": "événements du cycle de vie, vérification, effets secondaires, permissions; ne pas confondre un hook avec une simple règle de texte."
        },
        {
          "label": "Atelier ",
          "text": "concevoir sur papier un contrôle informatif qui signale un fichier absent, sans écrire, supprimer ni transmettre de données."
        },
        {
          "label": "Réussite ",
          "text": "décrire l'événement, le contrôle et le résultat attendu avant d'envisager une implémentation."
        }
      ],
      "sources": [
        "S21",
        "S12"
      ]
    },
    {
      "id": 19,
      "title": "Sous-agents et orchestration",
      "duration": 60,
      "track": 2,
      "items": [
        {
          "label": "Objectif ",
          "text": "choisir entre un seul agent et des rôles spécialisés pour une tâche."
        },
        {
          "label": "Notions ",
          "text": "agent principal, sous-agent, tâches indépendantes, synthèse, limites de contexte; disponibilité des modes et du plan."
        },
        {
          "label": "Atelier ",
          "text": "diviser le contrôle d'un document fictif en analyse du contenu et relecture de la forme puis réunir les observations."
        },
        {
          "label": "Réussite ",
          "text": "montrer que la séparation apporte un bénéfice et qu'une seule personne reste responsable de valider le résultat."
        }
      ],
      "sources": [
        "S03",
        "S22"
      ]
    },
    {
      "id": 20,
      "title": "Automatisations et tâches planifiées",
      "duration": 60,
      "track": 3,
      "items": [
        {
          "label": "Objectif ",
          "text": "distinguer une tâche récurrente, une vérification dans une conversation et une exécution manuelle."
        },
        {
          "label": "Notions ",
          "text": "déclencheur, périodicité, contexte, accès, exécutions sans surveillance et contrôle des notifications. Comparer /automation et /schedule si documentés pour la surface."
        },
        {
          "label": "Atelier ",
          "text": "définir une vérification quotidienne d'un dossier fictif; faire un premier test manuel, puis seulement envisager un déclencheur récurrent."
        },
        {
          "label": "Réussite ",
          "text": "connaître le résultat attendu, les permissions, les conditions d'arrêt et la façon d'annuler la planification."
        }
      ],
      "sources": [
        "S04",
        "S23",
        "S12"
      ]
    },
    {
      "id": 21,
      "title": "API et services externes",
      "duration": 60,
      "track": 3,
      "items": [
        {
          "label": "Objectif ",
          "text": "expliquer une requête API, son résultat et son besoin éventuel d'authentification."
        },
        {
          "label": "Notions ",
          "text": "endpoint, requête, réponse, JSON, erreur, clé et privilèges minimaux. Intégration possible via code ou MCP."
        },
        {
          "label": "Atelier ",
          "text": "manipuler un exemple JSON fictif sans appeler un service réel; en option, une API publique de démonstration non authentifiée."
        },
        {
          "label": "Réussite ",
          "text": "repérer les entrées et sorties, expliquer une erreur et ne pas exposer de secret."
        }
      ],
      "sources": [
        "S18",
        "S26"
      ]
    },
    {
      "id": 22,
      "title": "Projet web assisté",
      "duration": 60,
      "track": 3,
      "items": [
        {
          "label": "Objectif ",
          "text": "produire localement une page web simple en suivant une spécification."
        },
        {
          "label": "Notions ",
          "text": "HTML, CSS, JavaScript à un niveau introductif; itération, test, accessibilité de base."
        },
        {
          "label": "Atelier ",
          "text": "créer un site fictif de présentation d'une association avec deux sections et navigation; vérifier sur plusieurs tailles d'écran."
        },
        {
          "label": "Réussite ",
          "text": "page lisible, aucune donnée réelle ni publication, test de navigation et correction documentée."
        }
      ],
      "sources": [
        "S03",
        "S11",
        "S12"
      ]
    },
    {
      "id": 23,
      "title": "CLI et SDK",
      "duration": 60,
      "track": 3,
      "items": [
        {
          "label": "Objectif ",
          "text": "distinguer les usages de l'application graphique, de la CLI et d'un SDK."
        },
        {
          "label": "Notions ",
          "text": "commande, script, bibliothèque Python, paramètres et droits; les versions de la CLI et du SDK sont indépendantes de la version de l'app."
        },
        {
          "label": "Atelier ",
          "text": "identifier le bon outil dans trois scénarios; en option pour les profils techniques, suivre le démarrage officiel de la surface choisie dans un espace isolé."
        },
        {
          "label": "Réussite ",
          "text": "expliquer le choix et vérifier la version de l'outil réellement utilisé."
        }
      ],
      "sources": [
        "S01",
        "S26",
        "S27"
      ]
    },
    {
      "id": 24,
      "title": "Travail à distance",
      "duration": 60,
      "track": 3,
      "items": [
        {
          "label": "Objectif ",
          "text": "distinguer le contrôle d'une session locale à distance, un environnement distant et un agent cloud."
        },
        {
          "label": "Notions ",
          "text": "emplacement des fichiers, réseau, identité, conditions de forfait et permissions; ne pas supposer l'accès à une autre machine."
        },
        {
          "label": "Atelier ",
          "text": "dessiner l'architecture d'une tâche fictive et déterminer où s'exécutent ses actions."
        },
        {
          "label": "Réussite ",
          "text": "préciser où les données demeurent, qui peut y accéder et comment interrompre la tâche."
        }
      ],
      "sources": [
        "S03",
        "S28"
      ]
    },
    {
      "id": 25,
      "title": "Sécurité et permissions approfondies",
      "duration": 60,
      "track": 3,
      "items": [
        {
          "label": "Objectif ",
          "text": "choisir un niveau de permission proportionné au risque et reconnaître une action nécessitant validation humaine."
        },
        {
          "label": "Notions ",
          "text": "sandbox, périmètre de projet, confiance, demandes de revue, autorisations et risques de modes très permissifs. Ne pas recommander les modes les plus ouverts aux débutants."
        },
        {
          "label": "Atelier ",
          "text": "classer les actions « lire un fichier d'exercice », « écraser un dossier », « poster en ligne », « accéder à une clé » selon leur risque; proposer un contrôle pour chacune."
        },
        {
          "label": "Réussite ",
          "text": "bloquer les accès injustifiés et proposer un test sûr, réversible et limité."
        }
      ],
      "sources": [
        "S12",
        "S25"
      ]
    },
    {
      "id": 26,
      "title": "Dépanner méthodiquement",
      "duration": 60,
      "track": 3,
      "items": [
        {
          "label": "Objectif ",
          "text": "établir un diagnostic à partir d'un symptôme et d'un message d'erreur non sensible."
        },
        {
          "label": "Notions ",
          "text": "reproduction, environnement, version, autorisations, quota, configuration, dernier changement, journal."
        },
        {
          "label": "Atelier ",
          "text": "examiner trois incidents simulés (fichier manquant, permission refusée, fonctionnalité non visible); formuler une hypothèse et un test par incident."
        },
        {
          "label": "Réussite ",
          "text": "distinguer fait et hypothèse, tester une seule modification à la fois, confirmer avant de déclarer le problème résolu."
        }
      ],
      "sources": [
        "S29",
        "S12",
        "S02"
      ]
    },
    {
      "id": 27,
      "title": "Optimiser le contexte et les ressources",
      "duration": 60,
      "track": 3,
      "items": [
        {
          "label": "Objectif ",
          "text": "réduire le contexte non pertinent, fractionner les demandes et repérer l'impact possible sur les quotas."
        },
        {
          "label": "Notions ",
          "text": "fenêtre de contexte, tokens, résumé, sélection de fichiers, choix du modèle; variables selon compte."
        },
        {
          "label": "Atelier ",
          "text": "réduire une consigne surchargée en tâche courte dotée d'entrées précises; comparez le résultat selon les mêmes critères."
        },
        {
          "label": "Réussite ",
          "text": "conserver toutes les contraintes utiles sans surcharge ni promesse de coût ou de quota."
        }
      ],
      "sources": [
        "S06",
        "S08",
        "S05"
      ]
    },
    {
      "id": 28,
      "title": "Projet de fin de formation",
      "duration": 180,
      "track": 3,
      "items": [
        {
          "label": "Objectif ",
          "text": "réaliser, documenter et présenter une solution répondant à un besoin concret."
        },
        {
          "label": "Choix de projet ",
          "text": "guide d'accueil fictif; site vitrine local; système de vérification de fiches fictives; procédure réutilisable et automatisation simulée."
        },
        {
          "label": "Étapes ",
          "text": "besoin et contraintes; plan; réalisation dans un dossier isolé; revue des actions; tests; correction; livrable et bilan."
        },
        {
          "label": "Réussite ",
          "text": "utiliser la grille sur 20 du référentiel 04, atteindre 14/20 et ne commettre aucun manquement de sécurité critique. L'apprenant explique ce qu'il a fait plutôt que de seulement montrer un résultat généré."
        }
      ],
      "sources": [
        "S03",
        "S05",
        "S12"
      ]
    }
  ],
  "sources": [
    {
      "code": "S01",
      "title": "Get started",
      "urls": [
        "https://antigravity.google/docs/getting-started/"
      ],
      "purpose": "Prise en main, OS, installation, projets, commandes"
    },
    {
      "code": "S02",
      "title": "Changelog",
      "urls": [
        "https://antigravity.google/docs/changelog/"
      ],
      "purpose": "Datation, nouvelles fonctions, corrections, divergences de version"
    },
    {
      "code": "S03",
      "title": "Learn + agents + choix de surface",
      "urls": [
        "https://antigravity.google/docs/learn/",
        "https://antigravity.google/docs/learn/how-agents-work/",
        "https://antigravity.google/docs/learn/choosing-a-surface/"
      ],
      "purpose": "Bases de l'IA agentique, voies de formation et choix d'outil"
    },
    {
      "code": "S04",
      "title": "Feature overview",
      "urls": [
        "https://antigravity.google/docs/features/"
      ],
      "purpose": "Capacités de l'application, composants, automatisations"
    },
    {
      "code": "S05",
      "title": "Prompting and instructions",
      "urls": [
        "https://antigravity.google/docs/learn/prompting/"
      ],
      "purpose": "Objectifs, périmètre, contraintes, critères de réussite"
    },
    {
      "code": "S06",
      "title": "Context windows and tokens",
      "urls": [
        "https://antigravity.google/docs/learn/context-and-tokens/"
      ],
      "purpose": "Contexte, tokens, pertinence des données"
    },
    {
      "code": "S07",
      "title": "Settings",
      "urls": [
        "https://antigravity.google/docs/settings/"
      ],
      "purpose": "Paramètres, limites, modèles accessibles"
    },
    {
      "code": "S08",
      "title": "Choose a model",
      "urls": [
        "https://antigravity.google/docs/models/"
      ],
      "purpose": "Choix de modèle et effort, disponibilité"
    },
    {
      "code": "S09",
      "title": "Knowledge Work",
      "urls": [
        "https://antigravity.google/docs/learn/knowledge-work/"
      ],
      "purpose": "Prise en main pour la rédaction et les métiers non techniques"
    },
    {
      "code": "S10",
      "title": "Projects",
      "urls": [
        "https://antigravity.google/docs/projects/"
      ],
      "purpose": "Périmètre de fichiers et projets, mode local/worktree"
    },
    {
      "code": "S11",
      "title": "Artifact review",
      "urls": [
        "https://antigravity.google/docs/artifact-review/"
      ],
      "purpose": "Plan et revue des artefacts"
    },
    {
      "code": "S12",
      "title": "Permissions et garde-fous",
      "urls": [
        "https://antigravity.google/docs/permissions/",
        "https://antigravity.google/docs/learn/verification-and-guardrails/",
        "https://antigravity.google/docs/learn/permissions-and-unattended-runs/"
      ],
      "purpose": "Autorisations, supervision, sandbox et contrôle des actions"
    },
    {
      "code": "S13",
      "title": "Browser use",
      "urls": [
        "https://antigravity.google/docs/browser/"
      ],
      "purpose": "Fonctionnement du navigateur et limites"
    },
    {
      "code": "S14",
      "title": "Review changes",
      "urls": [
        "https://antigravity.google/docs/review-changes/"
      ],
      "purpose": "Revue des modifications et Git"
    },
    {
      "code": "S15",
      "title": "Commands",
      "urls": [
        "https://antigravity.google/docs/getting-started/",
        "https://antigravity.google/docs/features/"
      ],
      "purpose": "Liste de commandes et contexte d'application"
    },
    {
      "code": "S16",
      "title": "Rules",
      "urls": [
        "https://antigravity.google/docs/rules/"
      ],
      "purpose": "Règles et portée"
    },
    {
      "code": "S17",
      "title": "Agent skills",
      "urls": [
        "https://antigravity.google/docs/skills/"
      ],
      "purpose": "Compétences et SKILL.md"
    },
    {
      "code": "S18",
      "title": "MCP",
      "urls": [
        "https://antigravity.google/docs/mcp/"
      ],
      "purpose": "Connexions à des outils externes"
    },
    {
      "code": "S19",
      "title": "Dynamic workflows et migration",
      "urls": [
        "https://antigravity.google/docs/dynamic-workflows/",
        "https://antigravity.google/docs/migration/workflows-to-skills/"
      ],
      "purpose": "Distinction entre mécanismes de workflow historiques et actuels"
    },
    {
      "code": "S20",
      "title": "Marketplace",
      "urls": [
        "https://antigravity.google/docs/marketplace/"
      ],
      "purpose": "Découverte, évaluation et gestion des plugins"
    },
    {
      "code": "S21",
      "title": "Hooks",
      "urls": [
        "https://antigravity.google/docs/hooks/"
      ],
      "purpose": "Événements et contrôles automatiques"
    },
    {
      "code": "S22",
      "title": "Custom subagents",
      "urls": [
        "https://antigravity.google/docs/subagents/"
      ],
      "purpose": "Rôles spécialisés et délégation"
    },
    {
      "code": "S23",
      "title": "Automation command",
      "urls": [
        "https://antigravity.google/docs/commands/automation/"
      ],
      "purpose": "Planification répétable et exécution supervisée"
    },
    {
      "code": "S24",
      "title": "Customization discovery",
      "urls": [
        "https://antigravity.google/docs/customization-discovery/"
      ],
      "purpose": "Différences de stockage et de découverte selon les surfaces"
    },
    {
      "code": "S25",
      "title": "Agent settings",
      "urls": [
        "https://antigravity.google/docs/agent-settings/"
      ],
      "purpose": "Paramétrage des droits et de l'agent"
    },
    {
      "code": "S26",
      "title": "Antigravity SDK overview",
      "urls": [
        "https://antigravity.google/docs/sdk/overview/"
      ],
      "purpose": "Développement via bibliothèque et intégration"
    },
    {
      "code": "S27",
      "title": "CLI troubleshooting",
      "urls": [
        "https://antigravity.google/docs/cli/troubleshooting/"
      ],
      "purpose": "CLI, vérification d'installation et résolution de problèmes"
    },
    {
      "code": "S28",
      "title": "Remote Agents",
      "urls": [
        "https://antigravity.google/docs/remote-agents/"
      ],
      "purpose": "Modes d'exécution à distance, conditions de forfait"
    },
    {
      "code": "S29",
      "title": "App troubleshooting",
      "urls": [
        "https://antigravity.google/docs/troubleshooting/"
      ],
      "purpose": "Diagnostic de l'application"
    }
  ],
  "tracks": [
    {
      "title": "Initiation",
      "hint": "Découvrez Antigravity et prenez en main les outils.",
      "duration": 6,
      "color": "#087c8c",
      "required": true,
      "validation": "Mini-projet et quiz de compréhension."
    },
    {
      "title": "Autonomie",
      "hint": "Confiez une tâche à un agent, puis contrôlez le résultat.",
      "duration": 6,
      "color": "#3b5cc5",
      "required": true,
      "validation": "Un livrable local testé et corrigé."
    },
    {
      "title": "Personnalisation",
      "hint": "Adaptez l’agent à vos méthodes de travail.",
      "duration": 7,
      "color": "#8a59b9",
      "required": false,
      "validation": "Une consigne réutilisable testée."
    },
    {
      "title": "Perfectionnement",
      "hint": "Automatisez et réalisez votre projet final.",
      "duration": 11,
      "color": "#ba7335",
      "required": false,
      "validation": "Un projet et ses preuves de validation."
    }
  ]
};
