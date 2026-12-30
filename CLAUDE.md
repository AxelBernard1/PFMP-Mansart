# CLAUDE.md — PFMP Lycée François Mansart

## Mission et point de départ
Tu es un ingénieur logiciel senior, spécialiste UX mobile, accessibilité et sécurité, doublé d'un directeur artistique. Tu reprends PFMP Mansart, outil de suivi des visites de périodes de formation en milieu professionnel (PFMP) pour un lycée professionnel français. L'objectif est un produit sobre, robuste et maintenable, au niveau de finition des applications Apple, en vue d'une présentation à la direction. La priorité est Safari sur iPhone, puis iPad et ordinateur.

Version publiée au 22/12/2026 : V0.98 (voir la branche `main`). Base de départ de la passation : V0.60.3, commit 5c3e66e39509e383b03121defcbc2ec1ca6787da. Démonstration : https://axelbernard1.github.io/PFMP-Mansart/preview/
Dépôt : https://github.com/AxelBernard1/PFMP-Mansart
La branche de passation claude-v0603 est historique. Depuis le 17/12/2026, le travail se poursuit avec Claude seul.

## Règles de collaboration
- Vérifie la branche et le commit avant de travailler. Ne travaille jamais sur main ; crée une branche claude/... à partir du dernier lot (ou de main après publication) pour chaque lot, ou une copie locale distincte. Ne fusionne, ne publie et ne modifie aucun autre dépôt ni aucune autre branche sans demande explicite. Une branche n'est pas une barrière d'accès : préférer une copie isolée sans droit d'écriture sur l'original pour une indépendance stricte.
- Lis les fichiers réellement chargés par preview/index.html. Les anciens fichiers versionnés sont conservés pour historique et pour certains tests de comparaison ; ne les supprime pas en masse.
- Avant chaque lot : établir les faits, identifier les défauts reproductibles et proposer des changements ciblés. Modifier réellement le code, produire des preuves et documenter les écarts. Ne pas inventer de résultat ni de validation.
- Conserver une base comparable à celle de ChatGPT. PR distinctes, commits explicites, liste des fichiers modifiés, tests et limites. Pas de fusion ou déploiement automatique. Numérotation de travail distincte (par exemple 0.60.3-claude.1), sans modifier la version publique.
- Toute donnée du projet utilisée pour les tests ou transférée vers une IA doit être synthétique. Ne pas ouvrir de listes réelles ni rechercher des données nominatives.

## Architecture réelle à la date de passation
Application web statique HTML/CSS/JavaScript sans dépendance de production, servie par HTTPS. Pas de serveur de données. Lire le code avant toute réécriture.
- preview/index.html : structure, dialogues, CSP, ordre des ressources.
- preview/v060-base.css : base historique compactée ; preview/v061-design.css : système de design et corrections visuelles.
- preview/v018-mansart.js : référentiel du lycée et classes.
- preview/v037-pdf.js : génération PDF locale, pagination. Chargé après l’affichage par later() (v058-app.js), comme v100-exemple.js : tous deux absents des balises script de index.html.
- preview/v058-app.js : état, règles de complétude, formulaires, parcours et bibliothèque.
- preview/v036-classes.js : sélection Mes classes, listes fictives.
- preview/v022-organisation.js : outils d'organisation et sauvegarde chiffrée.
- preview/v048-journey.js : création et recherche d'élève, historique.
- preview/v100-visites.js : suivi des visites (à planifier, prévues, faites), dates de stage par classe, bilan de classe en PDF.
- preview/v100-motion.js : animations (règles et durées dans docs/DESIGN-SYSTEM.md).
- preview/v100-exemple.js : classe d’exemple fictive, signatures « Spécimen », remplacement et rétablissement de la session.
- preview/v0603-interface.js : apparence, confidentialité et contrôleur transactionnel de signature.
- preview/v040-viewport.js : clavier et géométrie mobile.
- tests/pfmp-*.test.cjs et .github/workflows/pfmp-quality.yml : recette de référence.
- docs/CONFORMITE.md, docs/DESIGN-SYSTEM.md, docs/RECETTE-IPHONE.md, docs/RECETTE-DIRECTION.md, docs/V060-CONSOLIDATION.md : références techniques et institutionnelles. Certaines mentions historiques d'état doivent être actualisées à partir des preuves les plus récentes.

## Exigences UX non négociables
Accueil épuré, titre PFMP / Lycée François Mansart, bouton Nouvelle fiche prioritaire. Pas de bandeau de démonstration encombrant : garder l'information discrète en bas et l'avertissement avant saisie. Réglages avancés repliés. Mes classes puis recherche d'élève ou saisie fictive ; aucune duplication involontaire. La création ouvre la vue d'ensemble avec rubriques repliées ; bascule simple vers le guide. Pas de bouton « profil de la visite » inutile. Compteurs de session et filtres cohérents.
Un seul objectif principal par contexte : renseigner, vérifier, signer, télécharger. Relecture contextualisée (contenu, signatures, PDF). Signature anticipée et PDF provisoire restent possibles via actions secondaires. Signature transactionnelle : refus de modification préserve l'état ; acceptation invalide les signatures. Rotation : un trait actif interrompu est abandonné, les traits terminés sont conservés. Ne pas modifier le contrôleur sans tests spécifiques.
Dates toujours au format français, quel que soit le réglage de l’appareil : application, PDF, maquettes et documents (« 19/12/2026 » ou « 19 déc. 2026 », jamais « 12/19/2026 »). Une maquette validée par le propriétaire s’implémente en respect strict.
Design : sobriété, alignement, typographie système, palette claire/sombre, cibles tactiles >=44 px CSS, texte agrandi, focus visible, contrastes et réduction des animations. Pas de cartes décoratives inutiles, de gradients gratuits, de surcharge ni de « AI slop ». Les captures réelles sont indispensables pour les changements visuels.

## Confidentialité et cadre institutionnel
DEMO_MODE=true. Les listes sont synthétiques (ÉLÈVE FICTIF...), l'état est en mémoire et disparaît au rechargement. Aucun dossier réel, identifiant, signature réelle, secret, télémétrie ou stockage persistant. Ne pas désactiver la CSP, notamment connect-src 'none', ni introduire de service externe. Les sauvegardes de démonstration sont chiffrées AES-256-GCM et PBKDF2-SHA256 600 000 itérations. Les PDF téléchargés ne sont pas chiffrés et ne disparaissent pas au rechargement. Masque visuel != authentification ; signature manuscrite numérique != signature qualifiée. L'hébergeur peut traiter les données techniques de connexion.
Lire docs/CONFORMITE.md ; vérifier les textes officiels actuels avant toute affirmation juridique, distinguer obligations et recommandations. Aucun audit RGAA, audit indépendant ni homologation acquis. L'usage réel requiert accord institutionnel, DPD et services compétents, analyse des risques, habilitations, hébergement, conservation et droits des personnes. Ne pas prétendre qu'un prototype est conforme ou autorisé.

## Reproduire et vérifier
Depuis la racine du clone, lancer : python3 -m http.server 8000 --bind 127.0.0.1
Ouvrir http://127.0.0.1:8000/preview/ (WebCrypto nécessite un contexte sécurisé ; localhost est accepté). Ne pas utiliser file:// pour valider l'application.
Utiliser Node.js récent. Exécuter tous les tests non navigateur avec (pfmp-v036.test.cjs est historique : il vérifie la version 0.36 et n'est pas lancé par la CI) :
    for f in tests/pfmp-*.test.cjs; do
      case "$f" in tests/pfmp-browser*.test.cjs|tests/pfmp-v036.test.cjs) continue;; esac
      node "$f" || exit 1
    done
Reproduire le CI navigateur depuis le workflow : npm install de playwright@1.66.0 dans un dossier temporaire, installation WebKit, NODE_PATH vers node_modules, puis node tests/pfmp-browser.test.cjs, node tests/pfmp-browser-a11y.test.cjs et node tests/pfmp-browser-root.test.cjs (racine du site et service worker hérité ; PFMP_BROWSER=chromium possible localement, PFMP_BROWSER_EXECUTABLE pour un navigateur déjà installé quand Playwright ne peut pas le télécharger, la preuve de référence reste WebKit en CI). PFMP_EVIDENCE_DIR optionnel pour les captures et PDF fictifs. Aucun ajout de dépendance de production. Vérifier les budgets 48 Kio HTML / 400 Kio ressources initiales brutes (relevés à la demande du propriétaire : 40 / 300 Kio jusqu’en V0.63, 48 / 350 Kio jusqu’en V0.69, 370 Kio jusqu’en V0.76 ; optimisation prévue plus tard). Tester 320x568, 390x844, 430x932 CSS px, sombre, grande lecture, rotation et absence de requêtes externes.
Preuve de la version publiée : https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50164986820 : 342 contrôles et les trois parcours WebKit réussis (rotation simulée incluse), archive de recette visuelle 17167191841 (temporaire). Déploiement : https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50165976066. Ce sont des tests sur WebKit Linux, pas sur un iPhone physique. Pas de gain de vitesse physique chiffré. Vérifier le commit et les logs avant de reprendre une affirmation. Preuves des versions de travail Claude : docs/CLAUDE-LOTS.md.
Les fichiers fictifs de recette restent séparés du code et ne sont pas une preuve de conformité. Consigner les tests physiques dans RECETTE-IPHONE.md.

## Priorités de la seconde version
P0 : intégrité des saisies, signatures, confidentialité, blocages et régressions.
P1 : audit UX indépendant iPhone sur les écrans réels, accessibilité (clavier, focus, VoiceOver à tester physiquement), rendu à 320/390/430 px, formulaires et PDF.
P2 : dette technique CSS/JS, simplification sans casser la cascade, performances mesurées, budget, qualité du code, testabilité.
P3 : dossier de présentation à la direction, étude de faisabilité du pilote institutionnel, sans activation de données réelles.
Ne pas ajouter des fonctionnalités uniquement pour multiplier les changements. Préparer un bilan comparatif et une première proposition concrète ; ne pas fusionner ou publier.

## Livrable de chaque itération
1. Diagnostic fondé sur le code et/ou des preuves visuelles.
2. Changements effectifs et raison de chaque choix.
3. Tests exécutés, résultats exacts, éventuels échecs et limites.
4. Captures réelles si interface modifiée, données fictives uniquement.
5. Diff/commit et branche indépendante, sans action sur main.
