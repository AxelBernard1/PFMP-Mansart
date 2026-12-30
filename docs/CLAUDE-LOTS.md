# Version de travail Claude — journal des lots

Branche de départ : `claude-v0603` (commit `20c6291`), identique à la base publiée `5c3e66e` hormis `CLAUDE.md`. Aucune action sur `main`, aucune fusion, aucun déploiement. La version affichée dans l'application reste 0.60.3.

## 0.60.3-claude.1 — confirmation avant insertion d'une appréciation sur fiche signée (P0)

**Diagnostic.** La signature anticipée est permise avant que la fiche soit complète. Si l'appréciation générale est vide et qu'on utilise « Utiliser cette proposition », `changeData('summary', …)` invalide les signatures sans aucune confirmation ; seul un message apparaît après coup. La question n'était posée que si une appréciation existait déjà (`preview/v058-app.js`). C'était le seul chemin de modification du contenu qui contournait la protection transactionnelle de `v0603-interface.js` (qui ne surveille que la zone `#sections`) et les confirmations des réglages et des grilles.

**Reproduction avant correction** (gestionnaire réel, DOM simulé, deux signatures fictives, réponse « Annuler ») : 0 question posée, 0/2 signature restante.

**Correction.** Nouvelle fonction pure `draftConfirmation(actuel, proposition, signé)` :

| Fiche | Appréciation | Avant | Après |
|---|---|---|---|
| signée | vide | aucune question, signatures effacées | « Insérer cette appréciation effacera les signatures recueillies. Continuer ? » |
| signée | existante | question | inchangé |
| non signée | existante | question | inchangé |
| non signée | vide | aucune question | inchangé |
| toutes | proposition identique au texte | question possible | aucune question (rien ne change) |

Refus : appréciation, signatures et proposition à l'écran restent intactes.

**Fichiers.** `preview/v058-app.js` (+3 −1), `tests/pfmp-signature-draft.test.cjs` (nouveau, 19 contrôles), `.github/workflows/pfmp-quality.yml` (une étape ajoutée), ce journal.

**Tests exécutés** (Node 22.23.5) : 10 fichiers de la CI d'origine, 342 contrôles réussis, plus le nouveau test, 19 contrôles réussis. Total : 361. Ressources initiales : 296 850 octets (budget 307 200).

**CI.** Exécution [50170459783](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50170459783) du 17/12/2026 sur le commit `a9cba0e` : contrôles de qualité (361) et parcours WebKit réussis ; archive de recette `pfmp-recette-visuelle` (ID 17169734621, 33 fichiers fictifs, 7 jours).

**Limites.** Dans l'environnement de travail de Claude, le moteur WebKit ne peut pas être téléchargé : les parcours navigateur sont confiés à la CI. Aucun essai sur iPhone physique. La boîte de confirmation est la boîte native du navigateur : aucune modification visuelle, donc pas de capture.

## 0.60.3-claude.2 — racine du site : retrait de Cap Stage et de son service worker (P0/P1)

**Branche** `claude/lot2-racine-cap-stage`, commit `850d37c`.

**Diagnostic.** La racine publiait encore Cap Stage 0.5.1 (stockage `capstage.v1` non chiffré, sans CSP), qui enregistrait `./sw.js` avec une portée couvrant tout le site. Ce worker répondait aux navigations hors connexion par sa page en cache : `/preview/` affichait alors Cap Stage.

**Reproduction avant correction** (`tests/pfmp-browser-root.test.cjs`, fichiers d'origine en fixtures) : hors connexion, le titre servi pour `/preview/?v=0603` est « Cap Stage — Suivi des stages et PFMP ». Sans correctif, le worker reste inscrit.

**Correction.**
- `sw.js` : aucun gestionnaire `fetch` ; à l'activation, il supprime les caches `cap-stage-static-*` et se désinscrit. Il ne recharge aucune page ouverte, pour ne pas perdre une saisie en mémoire. La mise à jour se déclenche à la prochaine visite en ligne, racine ou `/preview/`.
- `index.html` : page de redirection vers `preview/`, sans script, avec une CSP `default-src 'none'`, un lien tactile de 44 px, le mode sombre et un focus visible.
- `manifest.webmanifest` et `LISEZ-MOI.txt` sont orientés vers la démonstration.

**Tests.** `pfmp-root` : 17 contrôles (worker exécuté dans une portée simulée). `pfmp-browser-root` : 12 contrôles, qui couvrent la reproduction, la désinscription, la suppression du cache, une page ouverte non rechargée, Cap Stage absent hors connexion, une racine neuve sans worker ni stockage, et aucune requête externe.

**CI.** [50172619767](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50172619767) : qualité, trois parcours WebKit et 12 contrôles racine WebKit réussis (archive 17171513201).

**Limites.** Effet réel seulement après une fusion dans `main`, sur décision du propriétaire. Les données Cap Stage éventuellement présentes sur un appareil (`capstage.v1`) ne sont pas effacées automatiquement : la marche à suivre est dans `LISEZ-MOI.txt`. La coupure réseau est simulée ; aucun essai sur iPhone physique (M15).

## 0.60.3-claude.3 — « Autre classe » / « Autre métier » sur fiche signée (P3)

**Branche** `claude/lot3-autre-sans-alerte`, commit `59c7822`.

**Diagnostic.** Le garde-fou de `v0603-interface.js` posait la question « Modifier cette fiche effacera les signatures » pour tout changement des menus classe ou métier. C'était aussi le cas pour « Autre… », qui ouvre seulement la saisie libre (`v058-app.js` n'appelle pas `changeData` dans ce cas). Refuser était sans effet, et accepter n'effaçait rien.

**Correction.** Le garde-fou ignore `__custom__` et `__custom_job__`. La frappe dans la saisie libre et tout choix réel restent protégés.

**Tests.** `pfmp-signature-other` : 14 contrôles sur le garde-fou réel avec un DOM simulé. Ils échouent avant la correction (scénario A).

**CI.** [50172895201](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50172895201) réussie (archive 17171282178).

## 0.60.3-claude.4 — cohérence du projet (P2)

**Branche** `claude/lot4-maintenance`, commit `9801111`.

- Constat 5 : le nom par défaut devient « Lycée François Mansart » (`v018-mansart.js`), comme l'accueil, le PDF et `CLAUDE.md`. Vérifié dans les PDF fictifs produits localement. Le choix se défait en une ligne si le propriétaire préfère l'autre libellé.
- Constat 3 : la commande de recette de `CLAUDE.md` et de ce journal exclut `pfmp-browser*.test.cjs` et le test historique `pfmp-v036`.
- Constat 4 : `RECETTE-IPHONE.md` et `V060-CONSOLIDATION.md` indiquent la version publiée 0.60.3, la CI 50164986820 (commit `da98409`) et le déploiement 50165976066 (commit `5c3e66e`). Le tableau des essais physiques est réparé, et les essais M15 et M16 sont ajoutés.
- Constat 7 : `actions/checkout` passe en v6.1.0 (Node.js 24), épinglé par empreinte. L'avertissement Node.js 20 a disparu de la CI.
- `pfmp-coherence` : 28 contrôles (nom unique, recette, chaque test présent dans le bon job de la CI, actions épinglées, documents à jour).

**CI.** [50173498652](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50173498652) réussie, sans annotation (archive 17171319819).

## 0.60.3-claude.5 — audit UX sur captures réelles (P1)

**Branche** `claude/lot5-audit-ux`, commit `43a8608`.

**Méthode et limite.** L'archive de la CI n'est pas téléchargeable depuis l'environnement de Claude (hôte de stockage bloqué). Les captures examinées sont donc celles du même parcours fictif, rendues localement par Chromium en émulation iPhone 13 (320×568, 390×844, 430×932, clair, sombre, lecture agrandie). Ce ne sont pas des captures WebKit ni iPhone.

**Constat corrigé.** En mode sombre, l'icône Réglages (cercle à rayons) et le soleil du bouton Apparence étaient presque identiques, côte à côte. L'icône devient « curseurs de réglage » pour `#settingsBtn` et `#openHomeMore` (−82 octets ; HTML à 40 678 octets sur 40 960). Ajout de 2 contrôles dans `pfmp-coherence`. Le parcours navigateur utilise désormais `fr-FR` / `Europe/Paris`.

**Observations sans correction.** Le format de date mm/jj/aaaa des captures vient de Chromium sans interface, qui ignore la langue du contexte. « Annuler le dernier trait » passe sur deux lignes à 320 px. La mention « Démonstration · mémoire temporaire » passe sur deux lignes dans le guide à 320 px. Aucun débordement, aucune cible sous 44 px relevée.

**CI.** [50173791626](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50173791626) : 422 contrôles de qualité, 3 parcours WebKit et 12 contrôles racine réussis (archive 17169929145).

## 0.60.3-claude.6 — accessibilité : audit automatique bloquant (P1)

**Branche** `claude/lot6-accessibilite`, commit `db2a4d9`. À partir de ce lot, la version ChatGPT est mise de côté.

**Méthode.** axe-core 4.14.1 (règles WCAG 2.0, 2.1 et 2.2, niveaux A et AA, plus titre de niveau 1, ordre des titres et zone principale) est intégré au parcours navigateur. Il couvre 14 états : les 9 écrans capturés, plus les boîtes Apparence, Mes fiches, Choisir mes classes, Réglages et le parcours guidé. Chaque état est audité en clair, en sombre et en sombre avec lecture agrandie, aux tailles 320, 390 et 430, soit 126 audits par exécution. axe-core n'est qu'une dépendance de test, installée par la CI. J'ai d'abord vérifié qu'il détecte bien une image sans texte alternatif ajoutée exprès.

**Constats.**
- Corrigé : l'accueil n'avait aucun titre de niveau 1. Le h1 de l'en-tête est masqué sur cet écran, donc avec VoiceOver la navigation par titres commençait au niveau 2. Le titre « PFMP Lycée François Mansart » passe au niveau 1, et « Cette session », « Activité récente » et « Organisation » au niveau 2. Tout passe par des attributs ARIA : aucun changement visuel, aucune règle CSS modifiée.
- Écarté après vérification : un contraste de 4,39:1 dans la boîte Apparence n'apparaissait qu'au milieu d'une transition, quand les animations sont actives. Les états stables et le survol sont conformes.
- Clavier : les boîtes Apparence, Réglages, Mes fiches, Mes classes et Nouvelle fiche reçoivent le focus à l'ouverture, Échap les ferme et le focus revient au bouton d'origine. Quand le focus sort d'une boîte, il passe à l'interface du navigateur, jamais au contenu masqué derrière. Quatre de ces boîtes sont contrôlées en CI.

**CI.** [50176161375](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50176161375) : 426 contrôles de qualité, 3 parcours WebKit, 0 violation axe et 12 contrôles racine. Le rapport `audit-accessibilite.json` est dans l'archive 17172322367.

**Limites.** Un audit automatique couvre une partie seulement des critères. Ce n'est ni un audit RGAA ni un essai VoiceOver : l'essai M12 sur iPhone reste à faire. Les autres écrans (signature, document, sauvegarde, planning, grilles) ne sont audités que dans les états atteints par le parcours.

## 0.60.3-claude.7 — marge sous le budget HTML (P2)

**Branche** `claude/lot7-marge-html`, commit `43256a8`. Le HTML passe de 40 753 à 39 801 octets : la marge sous le budget de 40 960 octets passe de 207 à 1 159 octets. Les 68 attributs `type="button"` retirés étaient hors formulaire, où ils n'ont aucun effet. Les 3 formulaires gardent un type explicite sur chaque bouton, et un contrôle le vérifie. Essai écarté : mutualiser les icônes répétées ne libérait que 136 octets. Captures comparées au pixel : 24 sur 27 identiques ; les 3 autres ne diffèrent que par l'anneau de focus laissé par le contrôle clavier du lot 6. CI [50177391502](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50177391502) réussie.

## 0.60.3-claude.8 — audit d'accessibilité des écrans secondaires (P1)

**Branche** `claude/lot8-audit-ecrans`, commit `3e059ef`. L'audit axe passe de 14 à 25 états. S'ajoutent : options de la visite, confidentialité, sauvegarde, choix de rubrique, proposition d'appréciation, préférences, planning, grilles, Mes classes, fiche élève et ajout d'élève. Chaque écran est ouvert par son vrai bouton, audité en clair, sombre et sombre agrandi, puis refermé par Échap. Résultat : 0 violation. CI [50177890608](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50177890608) réussie.

## 0.60.3-claude.9 — avertir avant de quitter une session (P0)

**Branche** `claude/lot9-quitter-session`, commit `cee8ade`.

**Diagnostic.** Les fiches ne vivent qu'en mémoire. Aucun gestionnaire `beforeunload` n'existait : un rechargement, une fermeture d'onglet ou une navigation accidentelle effaçait la visite et ses signatures sans avertissement.

**Correction.** L'alerte standard du navigateur s'affiche seulement si au moins une fiche est commencée (même règle `metrics().started` que l'accueil). Rien n'est enregistré, la confidentialité est inchangée.

**Tests.** `pfmp-leave-guard` : 9 contrôles, en échec avant la correction. Dans le parcours WebKit, l'alerte de type `beforeunload` doit apparaître au rechargement final. CI [50178417262](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50178417262) réussie : 440 contrôles de qualité, 0 violation axe sur 25 états, 3 parcours.

**Limite.** Safari sur iPhone et iPad n'affiche pas cette alerte : la protection est effective sur ordinateur. Sur iPhone, la protection contre un rechargement accidentel (tirer pour actualiser, glissement de retour) reste à vérifier physiquement (M17).

## V0.61 — refonte visuelle « iOS » (branche `claude/v061-refonte-visuelle`)

Version ChatGPT mise de côté depuis le 18/12/2026 ; les lots 1 à 9 sont publiés sur `main` (#30, `7fc2dc1`). Direction validée par le propriétaire sur une maquette (canvas Claude « PFMP Mansart — refonte V0.61 », 5 écrans dont le mode sombre ; haut de l'accueil retravaillé à sa demande : date, logo).

**Étape 1 — accueil, visite, allègement** (`122f65d`).
- Accueil : date du jour au-dessus du titre, logo du lycée en vignette, bouton « Nouvelle fiche » sur une ligne, statistiques regroupées en une cellule, listes groupées, anneau d'avancement sur la visite en cours.
- Visite : anneau d'avancement avec le pourcentage au centre, titres sobres sans capitales espacées, rubriques en liste groupée avec pastilles d'état (vertes une fois complètes), barre d'actions translucide, icônes d'en-tête sans fond.
- `v061-design.css` = `v0602-design.css` inchangé, puis le bloc V0.61. Le test navigateur vérifie au CSSOM que les 273 règles d'origine sont intactes et que les règles ajoutées sont exactement celles du bloc.
- `v060-base.css` : 268 déclarations toujours écrasées retirées (même contexte, même sélecteur, même propriété redéclarée plus loin, aucun repli moderne touché), soit −6,8 Ko et 881 → 846 règles. Preuve : `tools/compare-styles.cjs` donne des styles calculés identiques sur 45 états (3 tailles ; clair, sombre, agrandi ; dialogues, rubrique ouverte, guide), et le même outil détecte une modification volontaire d'une seule taille de police. Limite : les états de survol et de focus ne sont pas comparés.

**Étape 2 — signature et feuilles** (`bd020a5`). Signature : rôle centré, actions en boutons arrondis, « Annuler le trait » (constat 14 corrigé), zone de tracé aux coins arrondis ; contrôleur et géométrie inchangés. Feuilles : poignée iOS sur téléphone. Essai d'un fond gris pour les feuilles abandonné (bandes blanches incohérentes en haut et en bas).

**CI.** [50185245764](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50185245764) (étape 1) et [50186646381](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50186646381) (étape 2) réussies sur WebKit : CSSOM vérifié, 3 parcours, 0 violation axe.

**Mesures.** 446 contrôles Node ; parcours Chromium local aux 3 tailles ; 0 violation axe sur 25 états × 3 apparences × 3 tailles ; HTML 39 832 octets ; ressources initiales 297 361 octets (budget 307 200). Captures avant/après : Chromium en émulation iPhone, données fictives.

**Étape 3 — Nouvelle fiche.** Lignes groupées façon Réglages, en CSS seulement (aucun changement de comportement) : intitulé à gauche, valeur et chevron à droite, séparateurs fins, bloc arrondi, fond gris sur cette feuille. Intitulés raccourcis : « Formation », « Classe », « Élève », « Date », « Élève fictif ». Ressources initiales : 299 604 octets ; HTML : 39 770 octets.

**V0.61b — vue d'ensemble conforme à la maquette** (demande du propriétaire : retirer le bandeau). Bandeau de visite supprimé (logo, « Visite de stage », barre de progression) : le titre de niveau 1 reste lisible par VoiceOver, et la barre reste en parcours guidé. En haut : « ‹ Accueil » et les icônes. Anneau d'avancement à côté du nom (pourcentage issu de la progression réelle). Sélecteur « Vue d'ensemble / Parcours guidé » déplacé sous l'identité, en contrôle segmenté iOS. Signature : « Annuler » et « Valider » en liens texte. Test navigateur adapté : anneau à côté de l'identité, même pourcentage que la progression, bandeau absent. 446 contrôles ; 0 violation axe ; ressources initiales 303 121 octets.

**Reste à faire.** Parcours guidé, PDF, essai sur iPhone physique.

## V0.62 — dates du stage par calendrier (branche `claude/v062-dates-stage`)

Demande du propriétaire : indiquer les dates du stage dès la création, avec un bouton qui ouvre un petit calendrier.
- Nouvelle fiche : lignes « Début du stage » et « Fin du stage » (champs date natifs : calendrier iOS au toucher), facultatives ; la création est bloquée si la fin précède le début. « Date » devient « Date de visite ». Les dates sont conservées après « Modifier mes classes ».
- Fiche, rubrique Identification : « Période de stage » devient deux champs date, Début et Fin, qui passent par le circuit commun des champs (protection des signatures incluse). La donnée `period` reste la même clé attendue, remplie en « Du JJ/MM/AAAA au JJ/MM/AAAA » : décompte et PDF inchangés. Une fin antérieure au début vide la période et affiche une erreur. Une ancienne saisie texte reste affichée tant qu'aucune date n'est choisie.
- Sauvegarde chiffrée : `periodStart` et `periodEnd` acceptés, au format strict AAAA-MM-JJ (le validateur refusait tout champ inconnu, ce qui bloquait l'export).
- Tests : `pfmp-period` (15 contrôles, fonction réelle) ; parcours navigateur : fin antérieure refusée, dates enregistrées avec la fiche, aller-retour de la sauvegarde. 462 contrôles ; 0 violation axe. Ressources initiales : 305 889 octets sur 307 200, la marge est désormais faible.
- Limite : le calendrier affiché dépend du navigateur (calendrier iOS sur iPhone) ; non essayé sur iPhone physique.

## V0.63 — rubriques comme la maquette (branche `claude/v063-rubriques-maquette`)

Demande du propriétaire. Liste des rubriques : pastille verte avec coche pour une rubrique complète, cercle vide sinon ; numéros masqués visuellement mais toujours lus par VoiceOver ; intitulés en graisse normale (17 px) ; décompte gris « 8/8 » sans « ✓ » bleu redondant (`v058-app.js`). Repli en contraste forcé. 462 contrôles ; 0 violation axe. **Budget : 306 652 octets sur 307 200 ; il reste 548 octets, à libérer avant toute nouvelle évolution** (piste : retirer des règles mortes de `v0602-design.css`, prouvées par `tools/compare-styles.cjs`).

## V0.64 — allègement sans perte de fonctionnalité, budgets relevés (branche `claude/v064-allegement`, partie de V0.63)

Demande du propriétaire : alléger l'application sans perte de fonctionnalité, et relever la limite de taille.
- `tools/prune-dead-selectors.cjs` (nouveau) : retire les sélecteurs dont une classe ou un identifiant (hors `:not`, `:is`, `:where`, `:has`) n'apparaît nulle part dans le HTML ni dans les scripts actifs ; préfixes dynamiques protégés (`home-recent-state`, `record-state`). Résultat : 120 sélecteurs et 106 règles retirés, visant 24 éléments disparus (`homecard`, `profilebar`, `privacy-notice`, `quicklinks`, etc.).
- `tools/dedupe-css.cjs` sur les deux feuilles : 58 déclarations toujours écrasées retirées.
- Résultat : ressources initiales 306 652 → 296 510 octets ; base 881 → 767 règles ; feuilles réécrites en forme compacte (commentaires retirés).
- Preuve : `tools/compare-styles.cjs`, étendu à 25 états par taille (signature, confidentialité, options, planning, grilles, sauvegarde, Mes classes, fiche élève, ajout d'élève), donne des styles calculés identiques sur 75 états, comparés à V0.63. L'outil détecte une modification volontaire d'une seule taille de police. Limite : survol et focus non comparés.
- Budgets relevés à la demande du propriétaire : HTML 40 → 48 Kio, ressources initiales 300 → 350 Kio (`pfmp-assets`, `CLAUDE.md`). Marge actuelle : 9 115 octets de HTML, 61 890 octets de ressources.
- Tests de forme rendus indépendants de la mise en page du texte CSS (`@media (…)`, `:root{`, dernière déclaration sans `;`). Test navigateur : nombres de règles 767 / 390 au lieu de la comparaison règle par règle avec `v0602-design.css`.
- 462 contrôles ; 3 parcours ; 0 violation axe ; contrôle racine (Chromium) réussi.

## V0.65 — vue d'ensemble simplifiée : carte de suivi supprimée (branche `claude/v065-sans-tableau-de-bord`)

Demande du propriétaire : supprimer la carte « À compléter / rubriques, signatures / Prochaine rubrique / Continuer en parcours guidé » et son code, pour une page la plus simple possible.
- Retirés : la section `#visitDashboard` (1 044 octets de HTML), les fonctions `visitStage` et `refreshVisitDashboard`, les gestionnaires `visitDashboardNext` et `visitDashboardGuide`, et 27 règles CSS (élaguées par `tools/prune-dead-selectors.cjs`).
- Conservés autrement : l'avancement, par l'anneau (nouvelle fonction `refreshVisitRing`, deux lignes) ; le parcours guidé, par le sélecteur ; la finalisation, par « Vérifier la fiche » (même relecture, mêmes étapes).
- Tests adaptés : parcours navigateur (rubrique ouverte directement ; sélecteur ; « Vérifier la fiche » pour les étapes Signatures et Finalisation ; anneau à 100 %) ; `pfmp-workspace` (tests de `visitStage` retirés ; anneau alimenté par la progression réelle ; absence de la carte et de son code).
- 452 contrôles ; 3 parcours ; 0 violation axe. HTML 38 990 octets ; ressources initiales 290 221 octets.

## V0.66 — Nouvelle fiche : haut de feuille clarifié, appui iOS sur les lignes (branche `claude/v066-nouvelle-fiche-ios`)

Demandes du propriétaire : clarifier le haut de la feuille ; un appui sur toute la ligne (Formation, Classe…) avec un vrai rendu Apple.
- Barre iOS : « Annuler » en texte à gauche, titre « Nouvelle fiche » centré (17 px), sans trait. Le focus d'ouverture va au titre (`tabindex="-1" autofocus`), ce qui supprime l'anneau bleu autour de la croix ; VoiceOver annonce le titre.
- « Élève et classe » et « Configurer / Modifier mes classes » sur la même ligne (en-tête de section). Sélecteur « Mes classes / Toutes les classes » en contrôle segmenté iOS, masqué quand il n'offre qu'une option (aucune classe configurée : c'était l'espace vide). Recherche : champ gris arrondi avec loupe, « Rechercher un élève ». Traits de séparation entre groupes retirés.
- Lignes : appui sur toute la cellule (gris iOS `#d1d1d6`, `#3a3a3c` en sombre), effacement en 0,35 s au relâchement ; plus de cadre bleu sur la valeur. Focus clavier : contour intérieur de la ligne entière sur pointeur fin. `:active` activé sur Safari iOS par un écouteur `touchstart` passif.
- Test d'en-tête : le bouton peut être à gauche ou à droite du titre, sans chevauchement. Test de la feuille de design : toutes les règles du fichier chargées par le navigateur, au lieu d'un nombre figé.
- 452 contrôles ; 3 parcours ; 0 violation axe ; ressources initiales 294 042 octets.

## Méthode de reprise

- Chaque lot part du dernier lot validé (lots empilés) sur une branche `claude/lotN-…`, avec la numérotation `0.60.3-claude.N`. La version affichée dans l'application reste 0.60.3.
- Avant le lot : vérifier la branche et le commit, relancer les tests. Après le lot : test qui reproduit le défaut avant la correction, recette complète, envoi de la branche, CI vérifiée, mise à jour de ce journal.
- Commande de recette locale (le test historique `pfmp-v036.test.cjs` vérifie encore la version 0.36 et échoue : il n'est pas lancé par la CI) :

```sh
for f in tests/pfmp-*.test.cjs; do
  case "$f" in tests/pfmp-browser*.test.cjs|tests/pfmp-v036.test.cjs) continue;; esac
  node "$f" || exit 1
done
```

## Constats en attente (lecture du code du 17/12/2026)

| N° | Priorité | Constat | État |
|---|---|---|---|
| 1 | P0 | Insertion de la proposition dans une appréciation vide : signatures effacées sans confirmation | Corrigé, 0.60.3-claude.1 |
| 2 | P0/P1 | Racine Cap Stage 0.5.1 et son `sw.js` servant l'ancienne application à `/preview/` hors connexion | Corrigé sur branche, 0.60.3-claude.2 ; effet réel après fusion dans `main` (décision du propriétaire) |
| 3 | P2 | Commande de test de `CLAUDE.md` lançant `pfmp-v036.test.cjs` | Corrigé, 0.60.3-claude.4 |
| 4 | P2 | `RECETTE-IPHONE.md` et `V060-CONSOLIDATION.md` pas à jour | Corrigé, 0.60.3-claude.4 |
| 5 | P2 | Nom de l'établissement incohérent | Aligné sur « Lycée François Mansart », 0.60.3-claude.4 (réversible) |
| 6 | P3 | « Autre métier / classe » annonçant à tort l'effacement des signatures | Corrigé, 0.60.3-claude.3 |
| 7 | P2 | `actions/checkout` sur Node.js 20 | Corrigé, 0.60.3-claude.4 |
| 8 | P1 | Audit UX sur captures réelles | Premier passage, 0.60.3-claude.5 (captures Chromium) ; à refaire sur captures WebKit puis sur iPhone physique |
| 9 | P1 | Essais physiques M01 à M16 de `RECETTE-IPHONE.md` | À faire par le propriétaire sur iPhone |
| 10 | P3 | Fusion des lots 2 à 9 et publication | Décision du propriétaire |
| 11 | P1 | Audit axe des écrans hors parcours | Corrigé, 0.60.3-claude.8 (25 états) |
| 12 | P2 | HTML à 207 octets du budget | Corrigé, 0.60.3-claude.7 (marge 1 159 octets) |
| 13 | P0 | Perte silencieuse de la session au rechargement | Corrigé sur ordinateur, 0.60.3-claude.9 ; iPhone : M17 |
| 14 | P3 | Libellés sur deux lignes à 320 px | « Annuler le trait » corrigé en V0.61 ; « Démonstration · mémoire temporaire » à revoir |

## 0.60.3-claude.21 — V0.67 : champs de date propres (branche claude/v067-dates-propres)
- Défaut signalé sur iPhone : dans Identification, « Date de la visite » et « Période de stage » débordaient de leur case, date centrée (largeur minimale imposée par Safari iOS ; correctif auparavant limité à la feuille Nouvelle fiche).
- Inventaire : quickPeriodStart, quickPeriodEnd, quickDate, prepDate (index.html), visit, periodStart, periodEnd (fiche, v058-app.js).
- Correctif global dans v061-design.css : tous les `input[type=date]` en pleine largeur bornée, `min-width:0`, apparence native neutralisée, texte aligné à gauche ; lignes de Nouvelle fiche conservées alignées à droite.
- Test : le parcours navigateur vérifie que chaque date visible de la fiche reste dans sa case et dans la rubrique, texte à gauche.
- Recette Node, parcours Chromium 3 tailles et axe (0 violation) réussis localement ; débordement propre à Safari iOS non reproductible sous Chromium : preuve WebKit CI attendue, test iPhone physique non réalisé.

## 0.60.3-claude.22 — V0.68 : saisie guidée (branche claude/v068-saisie-guidee)
- Maquette validée par le propriétaire (canvas « PFMP Mansart — refonte V0.61 », rangée V0.68).
- Haut compact en parcours guidé : bandeau élève, pourcentage, sélecteur de mode et barre de progression masqués ; « ‹ Fiche » ramène à la vue d'ensemble ; nom de l'élève et « rubrique · critère n sur N » au centre (ouvre la liste des rubriques) ; options en icône ; huit segments (rubriques complètes, rubrique en cours).
- Évaluation en liste groupée iOS : coche à droite, « Non observé » séparé. Enchaînement automatique activé par défaut (désactivable dans Options), uniquement après une première réponse ; corriger une réponse ne fait pas avancer.
- Bilan de fin de rubrique notée : coche, nombre de critères renseignés, réponses touchables pour corriger, « Continuer ».
- Identification en lignes groupées ; pied de page « ‹ Précédent · n sur N · Passer/Suivant › ».
- Titres : #guideTitle et « Informations complémentaires » passés au niveau 2 et 3 (ordre des titres). Version affichée : 0.68.
- Remarque par critère proposée dans la maquette, non réalisée (modification des données, du PDF et de la sauvegarde).
- Tests : recette Node, parcours Chromium 3 tailles, axe 0 violation sur 26 états ; nouveaux contrôles (enchaînement, bilan, retour, correction sans saut, segments). Pas de test iPhone physique.
- Alignement strict demandé sur les maquettes « Guidé — identification » et « Guidé — rubrique terminée » : barre de navigation unique (‹ Fiche, élève et « Identification · étape 1 sur 22 » / « Savoir-être · terminé », « … ») ; masquage de l'écran et apparence déplacés dans Options pendant le parcours guidé ; identification en trois groupes Élève / Stage / Visite (aussi en vue d'ensemble), libellés courts, valeurs grises, chevrons, dates en pastilles, établissement masqué en guidé ; « Suivant » sur les étapes non notées ; bilan avec un seul bouton « Continuer : Savoir-faire », segments (rubriques faites, suivante en clair).
- Pastilles de date du parcours guidé : largeur fixe compacte (7,4 em), date centrée horizontalement et verticalement (hauteur 34 px), séparateur rétabli au-dessus d'« Enseignant référent » ; contrôle ajouté au parcours navigateur.
- Nouvelle fiche : sur iPhone (capture du propriétaire, V0.67 en ligne), les dates étaient collées en haut de la ligne. Même pastille grise compacte et centrée que le parcours guidé, ligne centrée verticalement ; contrôle ajouté au parcours navigateur.
- Format des dates vérifié : PDF (« Du 07/12/2026 au 18/12/2026 », « 17/12/2026 »), écrans Nouvelle fiche, visite, vérification, guidé, accueil, Mes fiches sans date ISO ; correction de l'historique d'un élève dans Mes classes (date de visite affichée en aaaa-mm-jj → jj/mm/aaaa). Les champs de date natifs suivent la langue de l'appareil (page en lang=fr ; capture iPhone du propriétaire : « 18 déc. 2026 »).

## 0.60.3-claude.23 — V0.68b : identification de référence partout (branche claude/v068b-identification-partout)
- Retour iPhone du propriétaire : la fiche s'ouvre en vue d'ensemble, où l'identification gardait l'ancien formulaire ; dans Nouvelle fiche, la date restait alignée à droite dans sa pastille.
- La maquette « Guidé — identification » devient la référence aussi en vue d'ensemble : groupes Élève / Stage / Visite en lignes, libellés courts, valeurs grises, chevrons, dates en pastilles, établissement masqué (règles générées depuis celles du parcours guidé, sélecteurs vérifiés par css-tree : 0 erreur).
- Dates : valeur centrée dans la pastille (display:block et ::-webkit-date-and-time-value pleine largeur, centré) dans Nouvelle fiche, le parcours guidé et la vue d'ensemble.
- Tests : recette Node, parcours Chromium 3 tailles, axe 0 violation sur 26 états ; contrôle V0.67 adapté (date centrée admise). Centrage iOS à confirmer sur iPhone physique.
- Correction demandée par le propriétaire (« garde bien la distinction du mode guidé et de l'autre mode ») : la vue d'ensemble retrouve exactement son formulaire d'avant la V0.68 (libellés longs, « Informations complémentaires », « Choisir un métier… », classe sans formation, pas d'espaces réservés, établissement visible). Seul le parcours guidé affiche l'identification de la maquette. Le bloc d'identification est reconstruit à chaque changement de mode (refreshIdentityLayout). La fiche s'ouvre toujours en vue d'ensemble. Dates centrées dans les pastilles de Nouvelle fiche et du parcours guidé.

## 0.60.3-claude.24 — V0.68c : dates centrées partout (branche claude/v068c-dates-centrees)
- Retour iPhone (V0.68b en ligne) : date de visite du parcours guidé et trois dates de Nouvelle fiche alignées à droite ; dates de stage du guidé centrées.
- Causes : `text-align-last:right` d'une règle plus spécifique sur la date de visite ; anciennes règles `text-align:right` combinées avec `::-webkit-date-and-time-value` (ignorées par Chromium, donc invisibles dans les captures locales, mais appliquées par Safari).
- Correctif : règles obsolètes retirées ; centrage imposé (text-align, text-align-last, valeur interne) dans Nouvelle fiche et l'identification guidée.
- Test : le parcours navigateur vérifie aussi text-align-last et l'alignement de la valeur interne (contrôlé par WebKit en CI).
- Demande du propriétaire : en vue d'ensemble, les rubriques dépliées reprennent le design du parcours guidé. Identification : même rendu que la maquette (groupes Élève / Stage / Visite, libellés courts, dates en pastilles, établissement masqué), fond gris dans la carte. Rubriques notées : chaque critère en liste groupée avec coche, « Non observé » séparé, fond gris. Règles générées depuis celles du guidé (css-tree : 0 erreur). Tests adaptés (une colonne, une seule coche).
- Pastilles de date : largeur calculée sur la date affichée au format français (« 19 déc. 2026 », mesure de la police réelle + marges), recalculée à l'ouverture de Nouvelle fiche, au rendu, au changement de mode et à chaque saisie. Le format suit la langue de l'appareil (page en français).
- Barre « Mes fiches / Vérifier la fiche » : bande et trait intermédiaires supprimés, deux boutons de 50 px de haut, rayon 14 px, « Mes fiches » sur fond gris avec icône dossier alignée, légende « Brouillon · … » en 12 px au-dessus.

## 0.60.3-claude.25 — V0.68d : Document de visite, retour simple (branche claude/v068d-document-retour)
- Retour iPhone : après « Relire le contenu », « Ouvrir le PDF » ou « Télécharger le PDF », la fermeture ramenait aux signatures. Cause : quitter la page (onglet PDF, aperçu Safari) déclenche le masque de confidentialité, qui ferme le Document de visite et libère le PDF.
- « Relire le contenu de la fiche » s'ouvre en sous-page : titre « Contenu de la fiche », bouton « ‹ Document de visite » en haut, les autres actions masquées ; ligne de relecture avec chevron iOS.
- Après le masquage, « Reprendre » rouvre le Document de visite avec un PDF préparé de nouveau (l'ancien reste libéré : pas de lien conservé pendant l'absence).
- Tests : sous-page et retour, réouverture après masquage, lien PDF renouvelé ; en-tête de dialogue testé sur le premier bouton visible.

## 0.60.3-claude.26 — V0.69 : fin de visite (branche claude/v069-fin-de-visite)
- Maquettes validées par le propriétaire (canvas, rangée « V0.69 — fin de visite »), réalisées à l'identique.
- Vérifier la fiche : barre « Fermer / Vérifier la fiche », carte avec anneau d'avancement, nombre d'éléments à compléter et signatures ; listes groupées Contenu (7 rubriques, coche verte ou cercle, compteur) et Signatures (3 signataires) ; barre d'action unique (« Compléter : rubrique », « Recueillir les signatures » ou « Préparer le PDF ») et lien « Préparer un PDF provisoire ». Appréciation et « Autres actions » retirées de ce dialogue.
- Feuille Signatures (nouvelle) : « ‹ Vérifier », trois signataires, état Signé avec aperçu, heure de signature de la session et « Remplacer », ou bouton « Signer » ; « Préparer le PDF » grisé tant qu'il manque des signatures (PDF provisoire toujours possible). S'appuie sur openSignature sans modifier le contrôleur de signature ; la rubrique Signatures de la vue d'ensemble reste inchangée.
- Document de visite : miniature du document, nom, « Fiche complète · n signatures · n pages », « Télécharger le PDF », lignes « Ouvrir le PDF » et « Relire le contenu », « Terminer et revenir à l'accueil ».
- PDF : en-tête logo + lycée + « Fiche de visite de stage — PFMP », date et « Page 1 sur n » ; bandeau Démonstration avec statut sur chaque page ; rubriques numérotées soulignées ; identification sur deux colonnes (libellés courts, classe avec formation) ; critères notés en tableau à une colonne par niveau avec un point bleu ; cadres de signature ; pied de page « PFMP Mansart · DÉMONSTRATION · document non chiffré » et pagination.
- CSS : règles de la vue d'ensemble fusionnées avec celles du parcours guidé puis dédoublonnées (styles calculés identiques sur 75 états) ; ressources initiales 355 204 octets / 358 400.
- Tests : PDF (79 contrôles dont tableau à points), parcours navigateur adapté (nouvelle vérification, feuille Signatures, statut du document), axe 0 violation sur 27 états. Version affichée 0.69.

## 0.60.3-claude.27 — V0.70 : écrans secondaires cohérents (branche claude/v070-coherence)
- Maquettes validées par le propriétaire (canvas, rangée « V0.70 ») : Réglages, Préférences, Mes fiches, Mes classes, fiche élève.
- Barres de navigation communes : « Fermer » ou « ‹ Retour » à gauche, titre centré, « + » ou « OK » à droite. Fonds gris système, listes groupées, champs de recherche et contrôles segmentés de type iOS.
- Réglages : groupes Visite (Préférences, Apparence) et Outils (Planning et bilan, Grilles, Importer des élèves, Sauvegarde chiffrée) avec icônes de couleur ; outils toujours absents de l'accueil. Version 0.70 en pied.
- Préférences : lignes libellé / valeur, OK enregistre, « ‹ Réglages » revient aux Réglages ; logo du lycée avec « Retirer ».
- Mes fiches : « + » crée une fiche, compteurs en une bande, lignes avec anneau d'avancement ou coche verte, « Mes classes » et « Sauvegarde chiffrée » en bas.
- Mes classes et fiche élève : « Classes suivies » en ligne avec nombre, élèves groupés par classe, formulaire de préparation en lignes, date en pastille.
- CSS : règles anciennes ciblant ces cinq écrans et sélecteurs morts retirés (base : 767 → 719 règles) ; contrôle par captures avant/après. Budget des ressources initiales relevé de 350 à 370 Kio sur décision du propriétaire (373 087 octets).
- Tests : recette Node, parcours Chromium 3 tailles, racine Chromium, axe 0 violation sur 27 états. CI WebKit 50400994887 réussie (3 parcours, axe 0 violation). Aucun test sur iPhone physique.

## 0.60.3-claude.28 — V0.70b : autres feuilles au même style (branche claude/v070b-feuilles)
- Planning et bilan, Grilles d’évaluation, Sauvegarde chiffrée, Ajouter des élèves, Apparence et choix des classes reprennent le langage des écrans V0.70 : « ‹ Réglages » (ou « ‹ Mes classes ») et titre dans la barre, lignes groupées libellé / valeur, bouton principal pleine largeur, textes d’aide courts en bas.
- Une feuille ouverte depuis Réglages y ramène à la fermeture ; depuis l’accueil (Apparence), elle affiche « Fermer ».
- Choix des classes : « Annuler / Mes classes / Valider » en liens, classes en lignes groupées par formation avec coche ronde à droite.
- Ajout d’élèves : champ de fichier désactivé (« Choose File ») masqué ; « Confirmer l’import » n’apparaît que lorsqu’une liste est prête.
- CSS : sélecteurs regroupés par classes (ios-sheet, ios-form, ios-sub, ios-x) pour tenir le budget (370 Kio) ; captures identiques au pixel avant/après, en clair et en sombre, à 320 et 390 px. Base : 715 règles.
- Tests : recette Node, parcours Chromium 3 tailles (retour vers Réglages après la sauvegarde ajouté), racine Chromium, axe 0 violation sur 27 états ; CI WebKit 50403635423 réussie. Aucun test sur iPhone physique.

## 0.60.3-claude.29 — V0.71 : allègement du code (branche claude/v071-allegement)
- Objectif choisi par le propriétaire : regagner de la marge sous la limite de 370 Kio, sans changement visible.
- Outil : `tools/compare-styles.cjs` parcourt désormais 96 états (ajouts : critère et bilan du parcours guidé, feuille Signatures, Document de visite et relecture, apparence, message bref). Nouveau mode `MODE=cascade` : pour chaque élément de chaque état, y compris masqué, il relève via le protocole DevTools les déclarations CSS qui gagnent la cascade ; `MODE=coverage` liste les règles jamais appliquées (indice seulement).
- Retirées : 547 déclarations de la base et 121 de la feuille de design jamais gagnantes, uniquement lorsqu’elles sont battues par une règle sans condition (ni :not, :has, attribut, :checked, :disabled, classe is-…) ; jamais display, visibility, pointer-events, content, opacity ni les variables. Règles vidées supprimées (base : 715 → 610 règles).
- Preuves : CI WebKit 50423682300 réussie ; styles calculés identiques sur 96 états et 3 tailles (320, 390, 1024 px) ; captures des feuilles secondaires identiques au pixel (seule la date de l’accueil change) ; recette Node ; parcours Chromium 3 tailles ; racine ; axe 0 violation sur 27 états.
- Ressources initiales : 378 624 → 362 593 octets (limite 378 880). Version affichée 0.71.
- Limite : un état jamais parcouru par l’outil pourrait dépendre d’une déclaration retirée ; d’où l’exclusion des déclarations conditionnelles et la recette WebKit. Aucun test sur iPhone physique.

## 0.60.3-claude.30 — V0.72 : fiabilité des saisies (branche claude/v072-fiabilite, partie de claude/v071-allegement)
- Sondes exploratoires (Chromium, données fictives) : double appui sur la création, retour immédiat après une réponse du parcours guidé, textes très longs à 320 px, signature puis modification, suppression de la fiche ouverte, dates incohérentes, caractères spéciaux dans le PDF, masque de confidentialité pendant une signature. Sans défaut : création unique, réponse conservée sans saut, aucun débordement horizontal, confirmation avant d’effacer les signatures, fin de stage antérieure au début signalée.
- Défaut corrigé (P0, document) : dans le PDF, les lettres hors Windows-1252 devenaient « ? » (ex. Ş, Ł, ı, ș, ț, Vietnamien) ; elles sont désormais rendues par leur lettre de base (Ştefan → Stefan), les emoji sont retirés ; « ? » ne reste que pour les écritures non latines. Mesure des largeurs alignée. Test PDF ajouté (99 contrôles).
- Amélioration : date de visite hors de la période de stage signalée sous le champ, sans bloquer (visite reportée possible). Test ajouté.
- Amélioration : après le masque de confidentialité, « Reprendre » rouvre la fenêtre de signature interrompue, vierge ; le tracé non validé reste abandonné et la signature validée précédente est conservée. Contrôleur de signature inchangé (enveloppe de `openSignature` et drapeau dans `closeSensitive`) ; parcours navigateur mis à jour.
- Limite connue, non traitée : sur iPhone, Safari peut recharger une page restée longtemps en arrière-plan ; l’état étant en mémoire (aucun stockage, exigence de la démonstration), une fiche en cours serait alors perdue. À mesurer lors des essais physiques.
- Tests : recette Node, parcours Chromium 3 tailles, racine, axe 0 violation sur 27 états ; CI WebKit 50533511537 réussie. Version affichée 0.72. Aucun test sur iPhone physique.

## 0.60.3-claude.31 — V0.73 : accessibilité (branche claude/v073-accessibilite, partie de claude/v072-fiabilite)
- Diagnostic (Chromium, arbre d’accessibilité DevTools, données fictives) : aucun contrôle sans nom ; retour du focus vers le bouton d’ouverture après fermeture des feuilles ; focus déplacé sur le titre après une réponse du parcours guidé ; groupes de notes nommés. Défauts trouvés : 14 cibles tactiles sous 44 px, introduites ou laissées par les lots V0.69–V0.70 ; focus invisible sur trois champs de Nouvelle fiche ; noms accessibles différents du texte visible (« ‹ Réglages » lu « Fermer ») ; flèche « → » lue par le lecteur d’écran.
- Corrections : recherches, contrôles segmentés, « Filtres et tri », « Configurer mes classes », bascule Vue d’ensemble / Guidé, boutons Signer, « Préparer un PDF provisoire », « Autres actions » et suppression portés à 44 px. Pastilles de date : 34 px visibles mais 44 px touchables (bordure transparente), apparence inchangée. Anneau de focus sur les champs de Nouvelle fiche. Noms : « Retour aux Réglages », « Retour à Mes classes », « OK, enregistrer les préférences » ; flèche masquée au lecteur d’écran. Segments plus lisibles en lecture agrandie.
- Nouveau contrôle automatique : dans chaque état audité, toute cible visible sous 44 × 44 px CSS fait échouer la recette (règle « cible-44px », exigence du projet plus stricte que WCAG 2.2 AA).
- Vérifié aussi : lecture agrandie à 320 px sur les huit feuilles secondaires, sans débordement.
- Limites : VoiceOver non testé (essai physique requis) ; aucun audit RGAA.
- Tests : recette Node, parcours Chromium 3 tailles, axe 0 violation et 0 cible sous 44 px sur 27 états ; CI WebKit 50535186944 réussie (WebKit : 0 cible sous 44 px également). Version affichée 0.73.

## 0.60.3-claude.32 — V0.74 : mise en page du PDF (branche claude/v074-pdf, partie de claude/v073-accessibilite)
- Audit sur trois documents fictifs (fiche complète, textes très longs, fiche vide), pages rendues en image.
- Défaut : une rubrique courte pouvait commencer en bas de page avec une seule ligne, le reste passant à la page suivante (ex. « Implication et orientation » sur une fiche vide). Correction : une rubrique de moins de 160 pt part entière sur la page suivante ; une rubrique plus longue démarre seulement s’il reste la place du titre et d’environ 80 pt de contenu.
- Amélioration : quand un texte long continue sur la page suivante, son intitulé est rappelé avec « (suite) », sous le rappel de rubrique déjà existant.
- Tests PDF : 121 contrôles (rubrique courte gardée sur une page, vérifiée en échec sans la correction ; intitulé rappelé). Recette Node, parcours Chromium 3 tailles, axe 0 violation ; CI WebKit 50536056787 réussie. Version affichée 0.74. Impression papier non testée.

## 0.60.3-claude.33 — V0.75 : consolidation avant publication (branche claude/v075-consolidation, partie de claude/v074-pdf)
- Mesure de rapidité (Chromium, profil iPhone 13, processeur ralenti ×4, médiane de 3 essais, aller-retour de l’outil inclus) : premier affichage 236 ms, page prête 470 ms ; ouvrir Nouvelle fiche 145 ms ; créer la fiche 97 ms ; vue d’ensemble 86 ms ; guidé 97 ms ; répondre à un critère 180 ms ; ouvrir Vérifier 82 ms ; préparer le PDF 328 ms ; ouvrir Mes classes 121 ms. Profil processeur : le JavaScript de l’application représente quelques millisecondes ; le reste est le rendu du navigateur. Aucun goulet justifiant une modification ; pas de mesure sur iPhone physique.
- docs/RECETTE-IPHONE.md mise à jour : essais M18 à M27 pour les évolutions 0.67 à 0.74 (parcours guidé, dates, fin de visite, Réglages, noms dans le PDF, visite hors période, signature après masque, VoiceOver, pagination, rechargement de Safari en arrière-plan) et un essai court de 20 minutes.
- Version affichée 0.75. Recette Node, parcours Chromium 3 tailles, racine, axe 0 violation et 0 cible sous 44 px ; CI WebKit 50536846030 réussie.

## 0.60.3-claude.34 — V0.76 : accueil et Nouvelle fiche (branche claude/v076-accueil, partie de main c3f0761)
- Maquettes validées par le propriétaire (canvas, rangées « V0.76 ») : Accueil, Nouvelle fiche, recherche d’élève ; haut de l’accueil selon la piste A (titre large).
- Accueil : logo et « Lycée François Mansart » dans la barre, grand titre « Visites PFMP » et date ; « Récentes » en lignes comme Mes fiches (anneau ou coche, classe · entreprise, pourcentage ou « Complète ») avec « Tout voir » ; « Organisation » avec icônes de couleur et nombre à droite (fiches, classes suivies) ; pied réduit à une ligne et deux liens (« Masquer l’écran », « Effacer la session »). Ancienne carte « Reprendre » et ses règles retirées.
- Nouvelle fiche : rubrique « Élève » avec lien « Mes classes » (nom accessible « Configurer / Modifier mes classes ») ; classe affichée seule (le nombre d’élèves reste sous la liste) ; état « Prête à créer » avec coche verte ; bouton gris tant que la fiche n’est pas prête.
- Recherche : la feuille passe en mode recherche (champ iOS, effacement dans le champ, « Annuler »), résultats en liste groupée, nombre de résultats et « 20 affichés » de part et d’autre, aide sous la liste.
- Accessibilité : repli en contraste forcé pour les anneaux ; noms accessibles conformes au texte visible ; à 320 px le nom du lycée passe sur deux lignes.
- Tests : recette Node, parcours Chromium 3 tailles, racine, axe 0 violation et 0 cible sous 44 px ; tests du titre d’accueil réécrits pour la nouvelle disposition ; CI WebKit 50541437951 réussie. Budget 377 562 / 378 880 octets. Version affichée 0.76.

## 0.60.3-claude.35 — V0.77 : dates en français garanties (branche claude/v077-dates, partie de claude/v076-accueil)
- Règle du propriétaire inscrite dans CLAUDE.md et les instructions du projet : dates toujours au format français. Limite de ressources relevée de 370 à 400 Kio sur décision du propriétaire (optimisation prévue plus tard).
- Constat : les textes de dates produits par l’application étaient déjà en français, mais les sept champs de date natifs (Nouvelle fiche, Identification en vue d’ensemble et en guidé, fiche élève) affichent le format du navigateur ou de l’appareil : « 12/19/2026 » dans un navigateur réglé en anglais (cas du moteur de test, y compris avec --lang=fr-FR).
- Correction : le texte natif de la pastille est masqué et remplacé par une image SVG du texte français (« 19 déc. 2026 », « jj/mm/aaaa » si vide), recalculée à chaque saisie, rendu, ouverture de feuille et changement de thème. Le calendrier natif s’ouvre toujours à l’appui ; aucune requête externe (image data:, autorisée par la CSP).
- Test navigateur ajouté : couche française présente, texte français, texte natif transparent (moteur en anglais).
- Limite : rendu à confirmer sur iPhone physique (masquage du texte natif de Safari iOS).
- Tests : recette Node, parcours Chromium 3 tailles, axe 0 violation ; CI WebKit 50542821183 réussie (couche française vérifiée aussi sous WebKit). Version affichée 0.77.

## 0.60.3-claude.36 — V0.78 : finitions des boutons principaux (branche claude/v078-finitions, partie de claude/v077-dates)
- Audit du bouton « Nouvelle fiche » à 320, 390, 430 et 1024 px, clair, sombre, lecture agrandie, focus et appui : libellé sur une ligne, pleine largeur, 50 px dans tous les cas. Défauts : à l’appui, le bouton devenait délavé (opacité générale des boutons à 0,7) ; en lecture agrandie, le nom du lycée de la barre était tronqué.
- Corrections : appui assombri (luminosité 0,86, opacité 1) pour tous les boutons principaux ; nom du lycée sur deux lignes si besoin en lecture agrandie.
- Harmonisation des boutons principaux mesurés sur 11 écrans : « Créer la fiche » passe de 52 px / rayon 12 / 16 px à 50 px / 14 / 17 px comme les autres ; « Vérifier la fiche » en graisse 600 comme les autres.
- Test navigateur ajouté : bouton « Nouvelle fiche » (libellé, une ligne, 50 px, pleine largeur) en clair et en lecture agrandie sombre.
- Tests : recette Node, parcours Chromium 3 tailles, axe 0 violation ; CI WebKit 50543711714 réussie. Version affichée 0.78.

## 0.60.3-claude.37 — V0.79 : haut de l’accueil ajusté (branche claude/v079-accueil, partie de claude/v078-finitions)
- Ajustement validé par le propriétaire (maquette « Haut de l’accueil — A » mise à jour) : grand titre rapproché de la barre du lycée (6 px sous la barre), date en sous-titre 15 px graisse 500 avec 4 px d’écart, bouton « Nouvelle fiche » 24 px sous la date.
- Mise en œuvre : marge haute du contenu de l’accueil supprimée, titre à 2 px sous l’en-tête (soit environ 6 px sous la rangée de 44 px), date et bouton selon la maquette ; capture comparée à la maquette.
- Tests : recette Node, parcours Chromium 3 tailles, axe 0 violation ; CI WebKit 50544924420 réussie. Version affichée 0.79.

## 0.60.3-claude.38 — V0.80 : vérification avant publication (branche claude/v080-verification, partie de claude/v079-accueil)
- Revue de 21 écrans en clair et en sombre (accueil, Nouvelle fiche, recherche, vue d’ensemble, guidé, vérification, signatures, signature, document, Mes fiches, Mes classes, fiche élève, Réglages et ses six feuilles), navigateur réglé en anglais : aucune date non française, aucune erreur.
- Défaut corrigé : avec « Autre métier », le champ « Métier à préciser » s’écrasait sur la même ligne que le choix du métier (vue d’ensemble et guidé). Il passe désormais sur sa propre ligne.
- Contrôle automatique ajouté : dans chacun des 27 états audités (3 apparences, 3 tailles), aucune date non française dans le texte visible et chaque champ de date affiché porte la couche française.
- docs/RECETTE-IPHONE.md : essais M28 à M31 (accueil, Nouvelle fiche, dates avec l’iPhone en anglais, appui des boutons) ; essai court mis à jour.
- Tests : recette Node, parcours Chromium 3 tailles, axe 0 violation, 0 cible sous 44 px, 0 date non française ; CI WebKit 50545849453 réussie. Version affichée 0.80.

## 0.60.3-claude.39 — V0.81 : allègement sans changement visible (branche claude/v081-allegement, partie de main c9ab7d7)
- Objectif fixé : regagner de la marge sous la limite de 400 Kio sans rien changer à l’écran, visé sous 350 Kio. **Résultat : 382 034 → 371 914 octets (−10 120, −2,6 %) ; objectif de 350 Kio non atteint** (voir limites).
- Outil `tools/compare-styles.cjs` : 37 états par taille au lieu de 32 (recherche d’élève, Réglages, Mes fiches, Nouvelle fiche et Mes classes en sombre), soit 111 états sur 3 tailles ; analyse `MODE=cascade` étendue à 768 px, découpable par taille (`SIZES=320x568`) et plus stricte : une déclaration n’est comptée battue que si la règle gagnante n’a ni condition de sélecteur ni requête média absente de la sienne. Nouveaux : `tools/merge-cascade.cjs` (fusion des analyses par taille) et `tools/prune-beaten.cjs` (retrait des déclarations toujours battues ; jamais display, visibility, pointer-events, content, opacity, transitions, animations ni variables). Constat en cours de route : l’outil sert les CSS sans jeu de caractères, les positions relevées sont donc en octets UTF-8 ; le retrait en tient compte (4 470 positions sur 4 470 retrouvées).
- Retraits : 81 déclarations toujours battues (38 base, 43 design) et 25 règles vidées ; regroupement des règles identiques par csso (restructuration), en rétablissant `background:none` et `outline:none` que csso réécrit autrement (rendu identique, valeurs calculées différentes) ; 4 fonctions JavaScript jamais appelées dans `v058-app.js` (`allConfigs`, `canonical`, `resumeDescription`, `startNew`, 985 octets). Base : 596 → 541 règles. La feuille de design tient désormais sur une ligne (forme compacte).
- Non retenu, par prudence : 211 déclarations battues seulement sous condition (état, thème, taille) ; 152 règles jamais appliquées dans les états parcourus, toutes liées à des états non parcourus (critère coché, fiche signée, erreur, impression, clavier affiché) ; simplification des longs sélecteurs (`html body.guide-mode …`, 24 Ko de sélecteurs), qui changerait la priorité des règles.
- Preuves : styles calculés identiques sur 111 états et 3 tailles (320, 390, 1024 px), comparés à `main` c9ab7d7 ; recette Node 517 contrôles ; parcours Chromium 3 tailles, axe 0 violation, 0 cible sous 44 px, 0 date non française sur 27 états ; racine 12 contrôles ; CI WebKit 50649828862 réussie (parcours WebKit sur 3 tailles et contrôle hors connexion). Version affichée 0.81.
- Limites : survol et focus non comparés ; un état jamais parcouru pourrait dépendre d’une déclaration retirée (d’où la règle stricte et la recette WebKit) ; aucun test sur iPhone physique. Pour descendre sous 350 Kio, il faudrait réécrire des sélecteurs écran par écran avec captures, travail plus risqué à décider séparément.

## 0.60.3-claude.40 — V0.82 : vue d’ensemble épurée (branche claude/v082-vue-epuree, partie de claude/v081-allegement 645424c)
- Diagnostic (captures Chromium 320/390 px, clair et sombre) : dans la vue d’ensemble, la ligne de pied de page « Brouillon · 11 % · 0/3 signatures » répétait le pourcentage de l’anneau et le compte de la rubrique Signatures ; le bouton « Replier » doublait le repli rubrique par rubrique et occupait une ligne de 44 px au-dessus de la liste. Pistes notées depuis la V0.65. Vérifié dans le code : la ligne n’était visible que dans la vue d’ensemble (masquée à l’accueil et dans le guide) ; sa mention « Non sauvegardé » est déjà affichée sous le nom (`#status`) et par le bandeau `#storageWarning`.
- Test d’abord : 4 contrôles ajoutés à `tests/pfmp-progress.test.cjs` (ligne et bouton absents du HTML, des scripts et des feuilles ; compteur de rubriques et compte des signatures conservés ; alerte de stockage toujours affichée). Échec constaté avant correction.
- Correction : `index.html` (élément `#footerinfo` et bloc `.overview-tools` retirés), `v058-app.js` (mise à jour de la ligne et gestionnaire de « Replier »), `v0603-interface.js` (synchronisation de l’état du bouton ; la redirection « Compléter » de la vérification est inchangée), CSS (12 sélecteurs ne visant que ces éléments, dont 9 règles entières ; les autres sélecteurs des mêmes règles sont conservés, régénération contrôlée identique hors retraits). Base : 541 → 535 règles. Version affichée 0.82.
- Effet visible : pied de page réduit aux deux boutons (93 → 69 px de haut à 390 px) ; la liste des rubriques remonte de 26 px sous « 0 / 8 rubriques complètes ». Ressources initiales : 371 914 → 370 356 octets.
- Preuves : recette Node 16 fichiers, 521 contrôles ; parcours Chromium 3 tailles, axe 0 violation sur 27 états, contrôles 44 px et dates françaises réussis ; racine 12 contrôles ; CI WebKit 50659185530 réussie ; captures avant/après (non versionnées, données fictives).
- Limites : pas d’essai sur iPhone physique ; replier toutes les rubriques d’un geste n’est plus possible (chaque rubrique se replie par son en-tête).

## 0.60.3-claude.41 — V0.83 : plus de cadre bleu après un toucher (branche claude/v083-sans-cadre-bleu, partie de claude/v082-vue-epuree 2de93e4)
- Demande du propriétaire (capture iPhone du 20/12/2026, Nouvelle fiche) : après le choix de la Formation, un rectangle bleu reste autour de la ligne ; ailleurs, un rond ou un carré bleu reste après un toucher. Garder l’effet des lignes de date (appui gris, sans cadre).
- Diagnostic (code et Chromium à écran tactile simulé) : c’est l’anneau de focus clavier (`:focus-visible`, 3 px, renforcé en V0.73). Safari et Chromium le montrent aussi après un toucher sur une liste ou un champ, et quand une feuille se ferme et rend le focus au bouton qui l’a ouverte (« Nouvelle fiche »). Les lignes de date et de liste ont déjà le même appui gris (`--cell-pressed`) ; seul le cadre les distinguait. Les champs n’ont ni ombre ni bordure de focus visibles (18 champs de la fiche et 4 des Réglages vérifiés).
- Tests d’abord : parcours navigateur (toucher sur Formation et sur une date : pas d’anneau ; Tab : anneau présent ; toucher suivant : retiré ; fermeture de la feuille : pas d’anneau sur « Nouvelle fiche ») ; 3 contrôles de code dans `pfmp-design.test.cjs`. Échec constaté avant correction.
- Correction : `v0603-interface.js` pose la classe `kbd-nav` sur `html` à la touche Tab et la retire à tout toucher ou clic ; `v061-design.css` masque les anneaux de focus hors `kbd-nav` (règle placée en fin de feuille, priorité relevée par `:not(#_)`, limitée à `forced-colors:none` pour garder le contraste élevé intact), supprime le surlignage natif d’iOS au toucher et donne aux en-têtes de rubriques l’appui gris des lignes (seuls éléments touchables sans retour d’appui propre ; les boutons gardent leur opacité à l’appui). Version affichée 0.83.
- Accessibilité : la navigation au clavier (iPad avec clavier, ordinateur) garde l’anneau de 3 px ; VoiceOver dessine son propre cadre et n’est pas concerné (à confirmer sur iPhone physique).
- Preuves : recette Node 524 contrôles ; parcours Chromium 3 tailles, axe 0 violation sur 27 états, contrôles 44 px et dates françaises ; racine 12 contrôles ; capture d’appui (Classe grisée, Formation sans cadre). CI WebKit : première exécution 50662722872 en échec sur le test lui-même (dans WebKit, Tab parcourt le jour, le mois et l’année du champ date, qui n’affiche pas l’anneau) ; test corrigé pour avancer au clavier jusqu’au premier élément au focus visible et exiger l’anneau partout où le focus clavier est actif (commit 432fe0a) ; CI WebKit 50663061407 réussie. Ressources initiales 371 116 octets.
- Limites : rendu Safari iOS non vérifié sur iPhone physique ; un utilisateur de clavier qui n’utilise jamais Tab ne verra pas l’anneau.

## 0.60.3-claude.42 — V0.84 : recette locale fiable (branche claude/v084-recette-locale, partie de claude/v083-sans-cadre-bleu 95ce240)
- Diagnostic : `pfmp-browser.test.cjs` ignorait `PFMP_BROWSER` (WebKit écrit en dur) et annonçait « PASS WebKit » même quand on le faisait tourner sous Chromium par une copie modifiée ; aucun moyen de désigner un navigateur déjà installé quand Playwright ne peut pas le télécharger (cas de l’environnement de Claude). Risque : confondre une preuve Chromium locale avec la preuve WebKit de la CI.
- Test d’abord : 6 contrôles dans `pfmp-coherence.test.cjs` (moteur choisi par `PFMP_BROWSER`, WebKit par défaut ; `PFMP_BROWSER_EXECUTABLE` pris en compte ; aucun moteur écrit en dur dans les journaux), pour les deux tests navigateur. Échec constaté avant correction.
- Correction : les deux tests lisent `PFMP_BROWSER` (défaut `webkit`, donc CI inchangée) et `PFMP_BROWSER_EXECUTABLE` ; les lignes PASS et MEASURE nomment le moteur réel. `CLAUDE.md` documente la variable. Aucun changement de l’application hormis la version affichée 0.84.
- Preuves : recette Node 530 contrôles ; tests navigateur lancés sans copie modifiée (`PFMP_BROWSER=chromium PFMP_BROWSER_EXECUTABLE=…`) : « PASS Chromium » sur 3 tailles, axe 0 violation sur 27 états ; racine 12 contrôles ; CI WebKit 50663754827 réussie.
- Modèle : lot de type Sonnet (outillage de test ciblé), réalisé avec Opus dans la même session.

## 0.60.3-claude.43 — V0.85 : libellés sur une ligne à 320 px (branche claude/v085-libelles-320, partie de claude/v084-recette-locale fc0748d)
- Constat en attente depuis le lot 9 (« libellés sur deux lignes à 320 px »). Outil : `tools/compare-styles.cjs` gagne `MODE=wrap` (morceaux de texte de 40 caractères au plus affichés sur plusieurs lignes, sur les 37 états) et `SHOTS=<dossier>` (capture de chaque état). Relevé initial à 320 px en lecture normale : 32 libellés distincts, 158 occurrences.
- Défauts retenus, vus en capture : Nouvelle fiche, « Début du stage » sur deux lignes (libellé plafonné à 45 % de la ligne, 2 px manquants) et textes des listes coupés en plein mot (« Choisir une format ») ; Identification, « Début du stage », « Fin du stage », « Date de visite » et « Enseignant référent » sur deux lignes, et « Nom de l’entrepris » coupé ; Mes classes, « Tout décocher » sur deux lignes.
- Test d’abord : parcours navigateur (libellés de Nouvelle fiche, de l’Identification et « Tout décocher » sur une ligne ; « … » pour les listes de Nouvelle fiche ; « du stage » conservé dans le texte). Échec constaté avant correction.
- Corrections (textes validés inchangés) : sous 361 px, écart de 8 px et libellé non plafonné sur les lignes de date de Nouvelle fiche ; dans l’Identification, « du stage » et « de visite » masqués à l’écran sous les en-têtes Stage et Visite mais lus par VoiceOver (classe `narrow-hide`, `v058-app.js`) ; libellés des lignes de texte et de liste plafonnés à 72 % au lieu de 60 % ; « … » en fin de liste et de champ texte trop longs ; « Tout décocher » sur une ligne. Version affichée 0.85.
- Après : 27 libellés distincts, 122 occurrences. Restent, volontairement : titres et critères longs (retour à la ligne normal), nom du lycée sur deux lignes à l’accueil à 320 px (maquette validée), titres de la vérification.
- Preuves : recette Node 530 contrôles ; parcours Chromium 3 tailles, axe 0 violation sur 27 états ; racine 12 contrôles ; captures 320 px avant/après ; captures 390 et 430 px identiques au pixel près à la V0.83 (vue d’ensemble et Identification, clair et sombre), hors quelques pixels de texte défilant derrière la barre du bas ; CI WebKit 50664807254 réussie. Ressources initiales 372 258 octets.
- Limites : rendu Safari iOS (notamment « … » dans les listes) à confirmer sur iPhone physique.

## 0.60.3-claude.44 — V0.86 : accueil mieux réparti sur la hauteur de l’écran (branche claude/v086-accueil-espace, partie de main be5a61d)
- Demande du propriétaire (capture iPhone du 20/12/2026) : le bas de l’accueil restait vide ; garder le visuel d’origine, sans rien ajouter et sans toucher au haut (logo, titre, date, bouton). Maquette « V0.86 — Accueil, plus d’espace » validée.
- Diagnostic : l’accueil était un empilement de blocs de hauteur fixe (écarts de 22 à 26 px) ; à 390 × 844 px, 106 px libres sous les liens du bas, 214 px à 430 × 932.
- Test d’abord : contrôle ajouté au parcours navigateur (écarts réguliers entre « Cette session », « Récentes » et « Organisation » d’au moins 22 px, bouton à 24 px sous la date, pied de page ancré en bas sans défilement, écarts d’au moins 40 px sur grand écran). Échec constaté avant correction.
- Correction (CSS seul, fin de `v061-design.css`) : l’accueil occupe la hauteur de l’écran (`min-height:100dvh`), écart entre blocs de `clamp(24px, 5,4 dvh, 48px)`, mention de démonstration et liens du bas poussés en bas. Tailles, polices, cartes, couleurs et haut de page inchangés. Piège rencontré : en colonne flex, `#homeView` (marges automatiques) ne s’étirait plus et un texte long élargissait la page ; corrigé par `width:100%` et `min-width:0` (détecté par les feuilles de réglages et de Nouvelle fiche, dont la hauteur dépendait de la fenêtre agrandie).
- Demande complémentaire du propriétaire (version à 56 px abandonnée) : bouton « Nouvelle fiche » agrandi vers le bas sans descendre le reste, pour un écart égal entre la date et le bouton puis entre le bouton et « Cette session » (24 px chacun) ; la hauteur du bouton absorbe l’écart qui était sous lui (`calc(26px + écart)`, 50 px au minimum). Libellé du bouton agrandi de 17 à 20 px. Contrôles ajoutés au test des écarts. Les autres boutons principaux restent à 50 px.
- Mesures (Chromium, accueil vide) : à 390 × 844, écarts de 45,6 px ; à 430 × 932, 48 px ; à 320 × 568, 30,7 px. Version affichée 0.86.
- Preuves : recette Node 16 fichiers réussie ; parcours Chromium 3 tailles réussis ; capture 390 px comparée à la maquette. CI WebKit non lancée à ce stade.
- Limites : pas d’essai sur iPhone physique (barre Safari et zone de sécurité inférieure) ; unités `dvh` ignorées par d’anciens Safari (repli sur `vh`) ; état avec plusieurs fiches récentes non capturé (le test des écarts et du défilement le couvre par construction : le contenu plus long défile).

## 0.60.3-claude.45 — V0.87 : iPad en paysage, ordinateur et date de la relecture (branche claude/v087-grands-ecrans, partie de main acff44f)
- Constat : première revue en captures à 844 × 390, 820 × 1180 et 1440 × 900 (priorités iPad et ordinateur), jamais couvertes par les parcours navigateur (320, 390, 430).
- Défauts établis : (1) à partir de 900 px, les règles d’accueil de la V0.86 remplaçaient la grille à deux colonnes par une colonne flex : blocs rétrécis à la largeur de leur texte et bouton étiré sur 992 à 1048 px (régression de la 0.86) ; (2) à partir de 900 px, le bilan de rubrique du parcours guidé n’avait pas de zone de grille : écrasé sur 237 à 298 px, sommaire repoussé en dessous ; (3) « Relire le contenu » affichait la date de visite au format 2026-12-17 (règle des dates françaises non respectée, écran non couvert par le contrôle automatique).
- Test d’abord : parcours grands écrans ajouté à `tests/pfmp-browser.test.cjs` (1024 × 768 et 1440 × 900). Échec constaté avant correction (les 3 défauts).
- Correction : règles V0.86 limitées à `max-width:899.98px` (le libellé de 20 px reste partout) ; `#guideSummary` placé dans la colonne principale (`v061-design.css`) ; dates de la relecture passées par `frDateText` (`v0603-interface.js`). Version affichée 0.87.
- Outil : `tools/compare-styles.cjs` attend le retour aux Réglages entre deux « Échap » (il s’arrêtait avant la fin sur ces formats).
- Preuves : recette Node réussie ; parcours Chromium 320, 390, 430, 1024 et 1440 ; axe 0 violation sur 27 états (tailles téléphone) ; racine 12 contrôles ; captures (données fictives, non versionnées). CI WebKit 50886984295 réussie. Ressources initiales 373 819 octets.
- Limites : pas d’essai sur iPad ni iPhone physique ; l’iPhone en paysage reste à revoir (lot suivant).

## 0.60.3-claude.46 — V0.88 : iPhone en paysage et signature sur iPad (branche claude/v088-paysage-ipad, partie de claude/v087-grands-ecrans 2c9fa22)
- Constat (captures 844 × 390, 667 × 320 et 820 × 1180, 37 états) : (1) signature en paysage : tout était empilé, le cadre n’occupait que 528 px sur 844 et « Annuler le trait », « Effacer » et l’état sortaient de l’écran, alors que l’application conseille de tourner l’appareil ; (2) « Vérifier la fiche » et « Signatures » : le pied fixe ne laissait que 64 à 137 px à la liste ; (3) Document de visite : « Télécharger le PDF » hors écran sous l’illustration ; (4) iPad en portrait : feuille de signature collée aux deux bords.
- Test d’abord : parcours `rotated` dans `tests/pfmp-browser.test.cjs` (844 × 390, 750 × 342, 667 × 331 et 820 × 1180, lecture normale et agrandie) : commandes de signature visibles sans défiler, cadre 2:1 d’au moins 68 % de la hauteur, tracé, abandon et reprise, listes d’au moins la moitié de l’écran, téléchargement visible. Échec constaté aux 4 formats.
- Correction (CSS seul, fin de `v061-design.css` ; contrôleur de signature non modifié) : en paysage tactile de 500 px de haut au plus, cadre à gauche et commandes à droite, demande d’abandon affichée sur le cadre ; feuilles à 8 px des bords ; actions de fin de visite sur une ligne ; illustration du document masquée. La phrase « tournez votre appareil » est masquée en paysage. Sur iPad en portrait, marge de 16 px autour de la feuille de signature. Aucune de ces règles ne s’applique à l’iPhone en portrait. Version affichée 0.88.
- Résultat : cadre de 640 × 320 au lieu de 528 × 264 à 844 × 390.
- Preuves : recette Node 530 contrôles ; parcours Chromium à 9 formats ; rotation simulée et tracé conservé ; axe 0 violation sur 27 états (tailles téléphone en portrait) ; racine 12 contrôles ; captures. CI WebKit 50888694077 réussie.
- Limites : pas d’essai sur iPhone ni iPad physique (barre de Safari en paysage, encoche) ; axe non lancé en paysage.

## 0.60.3-claude.47 — V0.89 : documents à jour (branche claude/v089-documents, partie de claude/v088-paysage-ipad 1e5c3d2)
- Diagnostic : `RECETTE-IPHONE.md` s’arrêtait à la version 0.80, `DESIGN-SYSTEM.md` décrivait la V0.39 et une feuille `v039-design.css` qui n’est plus chargée, `RECETTE-DIRECTION.md` citait les preuves de la V0.60.
- Test d’abord : 3 contrôles dans `pfmp-coherence.test.cjs` (version candidate et preuves alignées sur la version affichée ; feuilles actives citées). Échec constaté avant correction.
- Correction : essais M32 à M38 et ordre conseillé ; système de design réécrit d’après le code ; fiche direction avec l’état publié et candidat. Aucun changement de l’application hormis la version affichée 0.89.
- Preuves : recette Node 533 contrôles ; parcours Chromium 9 formats ; axe 0 violation sur 27 états ; racine 12 contrôles. CI WebKit 50890115745 réussie.
- Limites : aucun essai physique ; `CONFORMITE.md` inchangé (aucune vérification des textes officiels dans ce lot). Modèle : Sonnet 5.6.

## 0.60.3-claude.48 — V0.90 : revue complète des écrans (branche claude/v090-revue, partie de claude/v089-documents 0de49ab)
- Méthode : 37 états capturés à 390 × 844 et 1180 × 820 et examinés en planches (clair, sombre et lecture agrandie pour les principaux) ; relecture des changements de `preview/` depuis la V0.86.
- Défauts établis : (1) parcours guidé : une rubrique passée sans réponse était annoncée « terminé » et le segment suivant s’allumait ; (2) Planning : texte des fiches collé au bord de la carte ; (3) à partir de 900 px, barre du bas alignée à gauche et plus courte que le contenu ; (4) « Options de la visite » et « Aller à une rubrique » gardaient l’ancien style, seules fenêtres du parcours dans ce cas.
- Test d’abord : contrôles ajoutés aux parcours 1024 et 1440 px (barre, bilan, fenêtres, planning, enchaînement automatique) et 320, 390, 430 px (titres entiers, lignes homogènes, lecture normale et agrandie). La première exécution s’est arrêtée sur le contrôle d’enchaînement avant d’afficher la liste des écarts : les quatre défauts sont établis par les captures et le code ; l’échec préalable des tests n’est constaté que pour les titres coupés.
- Correction : `v058-app.js` (« 0/8 » au lieu de « terminé », segment de la rubrique courante tant qu’elle est incomplète ; une rubrique complète s’affiche comme avant ; « Enchaînement automatique » avec « Activé / Désactivé » à droite) ; `index.html` (classes des deux fenêtres) ; fin de `v061-design.css` (lignes groupées comme les Réglages, « … » dans toutes les listes des fenêtres, barre alignée). Version affichée 0.90.
- À valider par le propriétaire : aucune maquette n’existait pour « Options de la visite » et « Aller à une rubrique » ; elles reprennent le style des Réglages.
- Preuves : recette Node 533 contrôles ; parcours Chromium 9 formats ; axe 0 violation sur 27 états ; racine 12 contrôles ; HTML 43 651 octets, ressources 379918 octets (limite 409 600). CI WebKit : première exécution 50892412217 en échec (police plus large que sous Chromium : titre des deux fenêtres coupé à 320 px et touché par « Fermer ») ; barre rendue indépendante de la largeur du texte, vérifiée aussi avec une police élargie ; 50893439557 réussie (commit 7ce492d).
- Limites : aucun essai physique (M01 à M39 non testés).

## 0.60.3-claude.49 — V0.91 : visite en paysage sur iPhone (branche claude/v091-visite-paysage, partie de main bcf7c8d)
- Constat (Chromium, 932 × 370, 844 × 390, 750 × 342, 667 × 331) : (1) vue d'ensemble : aucune rubrique entièrement visible à l'ouverture ; (2) parcours guidé : une réponse sur cinq visible, aucune à 667 × 331 ; (3) à partir de 900 px (plus grands iPhone), le sommaire prévu pour l'ordinateur s'ajoutait à gauche ; (4) « Rechercher un élève » : 40 px de haut aux formats larges, sous la règle des 44 px.
- Test d'abord : contrôles ajoutés aux parcours paysage (lecture normale et agrandie : rubriques, question et réponses visibles sans défiler, cibles de 44 px, absence de débordement) et contrôle de la recherche en paysage, sur iPad et ordinateur ; format 932 × 370 ajouté. Échec constaté avant correction aux sept formats. Deux contrôles ajoutés en cours de lot : rubriques sur toute la largeur (défaut intermédiaire vu en capture) et hauteur de la réponse choisie (54 px au lieu de 44, échec constaté).
- Correction (CSS seul, fin de `v061-design.css`, plus la hauteur de la recherche) : en paysage tactile de 500 px de haut au plus, barres et marges resserrées, résumé de l'élève et sélecteur côte à côte, une seule colonne à toutes les largeurs, réponses de 44 px. Aucune de ces règles ne s'applique au portrait. Signature, PDF et scripts non modifiés. Version affichée 0.91.
- Résultat : au moins deux rubriques et trois réponses visibles (quatre réponses à 932 × 370) ; en lecture agrandie, au moins une rubrique et deux réponses.
- Preuves : recette Node 533 contrôles ; parcours Chromium à 10 formats ; axe 0 violation sur 27 états (tailles téléphone en portrait) ; racine 12 contrôles ; captures avant et après. Ressources initiales 382 574 octets (limite 409 600). CI WebKit [50899747868](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50899747868) réussie (commit a09e639).
- Limites : aucun essai sur iPhone physique (encoche, barre de Safari : M40) ; axe non lancé en paysage (prévu en 0.92) ; aucune maquette préalable, rendu à valider par le propriétaire. Modèle : Opus 5.6.

## 0.60.3-claude.50 — V0.92 : accessibilité (branche claude/v092-accessibilite, partie de claude/v091-visite-paysage 1644a7c)
- Constat : l'audit axe ne couvrait que le portrait (320, 390, 430 px). Nouveau test `pfmp-browser-a11y.test.cjs` : 32 écrans à 7 formats (iPhone en paysage, iPad, ordinateur, fenêtres de 640 × 450 et 320 × 256 qui simulent un zoom de 200 et 400 %), lecture agrandie, texte espacé (WCAG 1.4.12), cibles, textes coupés, débordements, parcours à la touche Tab, noms lus. Échec constaté avant correction (136 écarts, plusieurs fois les mêmes défauts).
- Défauts établis et corrigés : (1) Récentes et Mes fiches : le nom lu omettait la classe, l'entreprise, la date et les signatures ; (2) un message temporaire affiché pendant qu'une fenêtre est ouverte (« Élève ajouté. », « Renseignez une appréciation… ») restait derrière elle et la page y est inerte, donc muette ; (3) bilan de rubrique : la position de la question précédente était encore lue ; (4) pourcentage de la fiche non exposé, rubriques absentes de la navigation par titres, compteurs « 0/8 » lus tels quels ; (5) relecture : un en-tête masqué restait atteint au clavier ; (6) zoom de 400 % : les barres fixes prenaient plus de la moitié de la fenêtre et la liste des signatures n'avait que 19 px ; (7) texte espacé à 320 px : la date débordait de 5 px dans Nouvelle fiche.
- Correction : `v058-app.js` (noms, états en toutes lettres, message placé dans la fenêtre du dessus), `index.html` (anneau nommé), fin de `v061-design.css`. Seuls changements visibles : les messages passent devant la fenêtre ouverte, et les barres défilent dans une fenêtre de 320 px de haut au plus. Contrôleur de signature et PDF non modifiés. Version affichée 0.92.
- Trouvé par la CI WebKit (exécution 50909750886 en échec, journal lu) : au clavier, une rubrique atteinte pouvait rester cachée sous la barre du bas ; l'en-tête de signature débordait de 9 px à 320 px avec le texte espacé. Le premier défaut est reproduit localement en neutralisant `scroll-padding` dans le test, puis corrigé dans `v0603-interface.js` (défilement d'appoint, en navigation au clavier seulement) ; le second par le CSS du titre, sans toucher au contrôleur de signature.
- Écarté : une première correction du point (7) coupait « Début du stage » sur deux lignes à 320 px ; détectée par le test de la V0.85 et remplacée.
- Preuves : recette Node 538 contrôles ; parcours Chromium à 10 formats ; axe 0 violation sur 27 états en portrait ; nouvel audit 224 états sans écart ; racine 12 contrôles. Ressources initiales 385 705 octets (limite 409 600). CI WebKit [50915415355](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50915415355) réussie (commit caf58a5, 224 états sans écart sous WebKit). Deux exécutions intermédiaires en échec (50912298448, 50913669200) : le test vérifiait 60 ms après la touche, avant la fin du défilement ; il contrôle désormais l'état stable, et échoue toujours si la correction est retirée. Délai maximal du job navigateur porté de 15 à 25 minutes.
- Limites : ni audit RGAA, ni essai VoiceOver ; les noms sont relevés par l'outil de test, pas prononcés par un iPhone. Zoom simulé par la taille de la fenêtre. Agrandissement du texte par Safari non simulé (M43). Essais M41 à M43 et guide VoiceOver ajoutés à `RECETTE-IPHONE.md`. Modèle : Opus 5.6.

## 0.60.3-claude.51 — V0.93 : allègement sans changement visible (branche claude/v093-allegement, partie de claude/v092-accessibilite 9ca27db)
- Constat : 61 Ko des 127 Ko de `v061-design.css` étaient des sélecteurs, très répétitifs ; la V0.81 avait renoncé à les réécrire à cause du risque sur la priorité des règles.
- Outils nouveaux, fondés sur l'équivalence et non sur les écrans parcourus : `tools/merge-rules.cjs` réunit deux règles éloignées de même sélecteur, ou de mêmes déclarations, seulement si aucune règle de même spécificité ne touche la même famille de propriétés entre les deux ; `tools/factor-selectors.cjs` regroupe avec `:is()` seulement à spécificité égale, puis développe le résultat pour retrouver exactement les sélecteurs de départ. Cas pièges vérifiés à la main (règle concurrente entre les deux, `margin` contre `margin-top`, `@media` intermédiaire, identifiant contre élément) : aucun regroupement fautif.
- Résultat : ressources initiales **385 705 → 374 459 octets (−11 246, −2,9 %)**, soit 35 141 octets de marge sous la limite de 409 600. Base 535 → 493 règles, design 888 → 776. Les commentaires des V0.83 à V0.92 quittent la feuille (1,8 Ko) ; leur explication reste dans ce journal. HTML et scripts inchangés (hors version affichée 0.93).
- Preuves : styles calculés identiques sur 259 états (37 écrans, 7 formats : 320 × 568, 390 × 844, 1024 × 768, 667 × 331, 820 × 1180, 1440 × 900, 320 × 256), comparés à la V0.92 ; mêmes résultats avec appui, survol et focus forcés (74 états, 390 et 1024 px). Recette Node 538 contrôles ; parcours Chromium à 10 formats ; axe 0 violation sur 27 états ; audit étendu 224 états sans écart ; racine 12 contrôles. CI WebKit [50924583552](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50924583552) réussie (commit 11f3952, 224 états d'accessibilité sans écart sous WebKit). L'installation de WebKit y a pris environ 16 minutes, lenteur de GitHub sans lien avec le lot : si elle se répète, le délai de 25 minutes pourrait être dépassé et l'exécution serait à relancer.
- `tools/compare-styles.cjs` : 7 formats par défaut au lieu de 3, navigateur local possible, attente avant la saisie dans la recherche (mesure instable : l'ancienne version différait d'elle-même). Un écart à 320 px venait du passage au 22/12/2026 entre deux mesures ; refait, identique.
- Tests adaptés : nombre de règles de la base (493) et forme regroupée de la règle de focus. Aucun autre test modifié.
- Limites : gain modeste, sans effet mesuré sur la vitesse ; états non parcourus couverts par la règle d'équivalence, pas par une mesure ; aucun essai sur iPhone physique. Modèle : Opus 5.6.

## 0.60.3-claude.52 — V0.94 : documents à jour et essai iPhone court (branche claude/v094-documents, partie de claude/v093-allegement 345d52d)
- Constat : 43 essais iPhone, aucun consigné, et un « essai court » noyé sous le tableau ; `README.md` réduit au titre ; `CLAUDE.md` annonçait la V0.60.3 comme base publiée et une feuille `v0602-design.css` qui n'est pas chargée.
- `RECETTE-IPHONE.md` : essai court de dix points (E1 à E10, environ 20 minutes, durée estimée et non mesurée) placé en tête ; recette complète M01 à M43 conservée comme référence, identifiants inchangés ; historique des preuves remplacé par un renvoi à ce journal. Les critères M01 à M43 n'ont pas été revérifiés un à un.
- `CLAUDE.md` : faits mis à jour (version publiée, point de départ d'une branche de lot, nom de la feuille de design). Règles de sécurité et de publication inchangées.
- `README.md` complété ; V0.50 et V0.60 marqués « document historique » ; fiche direction et système de design à la version 0.94. `CONFORMITE.md` inchangé : les textes officiels n'ont pas été revérifiés.
- Code : version affichée 0.94 seulement. Pas de dossier de présentation (choix du propriétaire).
- Preuves : recette Node 538 contrôles ; parcours Chromium complet et axe 0 violation sur 27 états ; audit étendu 224 états. CI WebKit [50929832592](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50929832592) réussie (commit 0c8399a). Modèle : Sonnet 5.6.

## 0.60.3-claude.53 — V0.95 : revue complète avant publication (branche claude/v095-revue, partie de claude/v094-documents ee6555a)
- Méthode : relecture des changements de code depuis la version en ligne (0.90), captures de 37 écrans à 320, 390, 844 et 1440 px, puis un contrôle (`review95`, `tests/pfmp-browser.test.cjs`, six formats) écrit avant correction et en échec sur chacun des points ci-dessous.
- Défauts corrigés :
  1. deux messages rapprochés : le premier s'affichait à la place du dernier (régression de la 0.92), et un message disparaissait avec sa fenêtre ; il reste désormais visible, sauf sous le masque de confidentialité ;
  2. fiche élève, « Évolution des critères » : dates affichées « 2026-12-10 » au lieu de « 10/12/2026 » (contraire à la règle des dates françaises ; non vu jusqu'ici car il faut deux visites complètes) ;
  3. Mes classes, dès 650 px de large : ligne « Mes classes » réduite, valeur au milieu ;
  4. accueil, à partir de 768 px environ : logo et icônes décalés par rapport au titre et au contenu ;
  5. écran masqué entre 381 et 600 px de large : bande vide à droite du panneau ;
  6. en sombre, Nouvelle fiche et visite : choix actif plus foncé que le fond ; même gris que dans Mes fiches désormais (changement visible, sans maquette préalable) ;
  7. accords : « 0 fiche », « 0 classe sélectionnée », plus de « élément(s) » ni « critère(s) » à l'écran ; guillemets insécables dans l'aide CSV.
- Fichiers : `v058-app.js`, `v036-classes.js`, `v0603-interface.js` (texte seulement, contrôleur de signature inchangé), `index.html`, fin de `v061-design.css`, `pfmp-browser.test.cjs` (dont l'attente « 0 fiches » devenue « 0 fiche »). `v037-pdf.js` inchangé.
- Preuves : recette Node 538 contrôles ; parcours Chromium complet ; axe 0 violation sur 27 états ; audit étendu 224 états ; racine 12 contrôles ; PDF fictifs complet et provisoire relus en image. Ressources initiales 375 598 octets sur 409 600. CI WebKit [50933497459](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50933497459) réussie (commit ba8662d).
- Laissé tel quel : le PDF provisoire écrit encore « 28 élément(s) manquant(s) » (détail de texte, PDF non modifié dans ce lot).
- Limites : aucun essai sur iPhone physique, aucun audit RGAA, aucun essai VoiceOver. Modèle : Opus 5.6.

## 0.60.3-claude.54 — V0.96 : nouvelle identité de la fiche PDF (branche claude/v096-pdf, partie de main 3fc9790)
- Demande du propriétaire (22/12/2026) : PDF très professionnel, clair et lisible, avec une vraie identité.
- Constat sur la V0.95 : bandeau orangé, numéros bleus « 01, 02 », bleu sans lien avec le logo, gras sur toutes les réponses (pas de hiérarchie), points isolés difficiles à rattacher à leur colonne, noms absents des cadres de signature, « élément(s) manquant(s) ».
- `v037-pdf.js` : en-tête et faisceau vert tirés du logo, cartouche de plan pour l'identité, titres de rubrique en marge, cases de formulaire (« Non observé » à l'écart), appréciation globale mise en valeur, nom de chaque signataire, accords corrigés, nom trop long abrégé par « … » avec la classe conservée. Détail dans DESIGN-SYSTEM.md. « Nom, fonction, cachet ou remarque » (facultatif) n'apparaît plus s'il est vide.
- Conservés : avertissement de démonstration en haut et en bas de chaque page, dates françaises, pagination, « (suite) », aucune police ni dépendance ajoutée, contenu des réponses. Contrôleur de signature inchangé.
- Tests : `pfmp-pdf.test.cjs` adapté (cases, titre, pagination en pied de page) et complété (accords, nom abrégé, signataires).
- Preuves : recette Node 585 contrôles ; parcours Chromium complet ; trois PDF fictifs (complet, provisoire, textes longs) relus en image. Ressources initiales 376 637 octets sur 409 600. CI WebKit [51029916712](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/51029916712) réussie (commit ea45e1c).
- Retouche demandée par le propriétaire (22/12/2026) : filets entre rubriques et entre lignes supprimés, remplacés par du blanc et des points de conduite ; filet de pied de page et trait épais des cadres de signature supprimés. Comparé en image avec des lignes alternées gris clair, écartées. Après retouche : 586 contrôles Node, parcours Chromium complet, ressources initiales 376 904 octets, CI WebKit [51032719398](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/51032719398) réussie (commit 37003f4).
- Limites : rendu à valider par le propriétaire (pas de maquette préalable) ; non essayé sur iPhone ni imprimé ; logo source de 104 × 104 pixels, donc peu net à l'impression. Modèle : Opus 5.6.

## 0.60.3-claude.55 — V0.97 : revue des écrans modifiés sans maquette (branche claude/v097-ecrans, partie de claude/v096-pdf 24d0090)
- Objet : lot « écrans sans maquette » avancé, car les résultats des essais iPhone ne sont pas disponibles. Écrans relus en image à 390 (clair et sombre) et 844 px, contrôle automatique à cinq formats.
- Défauts corrigés, chacun reproduit d'abord par `review97` (`tests/pfmp-browser.test.cjs`) :
  1. en-tête transparent dans une quinzaine de fenêtres : au défilement, le texte passait sous « Retour » ou « Fermer » ; en paysage, cet en-tête était en plus rogné de 9 px ;
  2. Document de visite : miniature de l'ancien PDF bleu, redessinée d'après la V0.96 ; « Ouvrir » et « Relire » réunis en un seul groupe ; bouton détaché du texte ;
  3. « Aller à une rubrique » : numéros « 01, 02 » mal alignés remplacés par les pastilles et compteurs de la vue d'ensemble ;
  4. paysage : « 100 % » débordait sur l'anneau ; vide réduit sous le titre du guide ;
  5. « Relire le contenu » : remarque facultative vide masquée, comme dans le PDF.
- Fichiers : `index.html`, `v061-design.css`, `v058-app.js`, `v037-pdf.js` (règle déplacée dans `reportSections`, rendu inchangé). Contrôleur de signature inchangé.
- « Options de la visite » : relu, aucun changement.
- Première CI WebKit (51036474736) en échec : police de substitution plus large, « 100 % » trop grand dans l'anneau en paysage (12 px désormais). Contrôle de l'anneau limité au paysage : en portrait, la taille suit la maquette validée et la police de la CI n'est pas celle de l'iPhone. CI WebKit [51037243700](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/51037243700) réussie (commit f67a5d2).
- Preuves : recette Node 586 contrôles ; parcours Chromium complet ; audit étendu 224 états ; racine 12 contrôles ; 37 écrans relus en image. Ressources initiales 378 429 octets sur 409 600, HTML 44 850 octets.
- Limites : rendu à valider par le propriétaire ; aucun essai sur iPhone physique. Modèle : Opus 5.6.

## 0.60.3-claude.56 — V0.98 : intégrité des saisies et du PDF (branche claude/v098-integrite, partie de claude/v097-ecrans)
- Objet : les essais iPhone et VoiceOver n'étant pas disponibles, recherche de pertes de données (P0) par des essais automatiques extrêmes, sur données fictives.
- Défaut trouvé et corrigé : Entreprise, Enseignant, Tuteur et Établissement acceptaient 50 000 caractères ; à partir de quelques milliers (texte collé par erreur), le cadre d'identité sortait de la page du PDF et le contenu était perdu sans avertissement. La saisie est limitée à 160 caractères, comme le nom de l'élève, et le PDF abrège par « … » une valeur démesurée. Les textes libres gardent 50 000 caractères.
- Aucun autre défaut trouvé : 28 sessions de 70 gestes aléatoires sans réponse perdue, non enregistrée ni fiche en double ; doubles appuis sur « Créer la fiche », « Suivant » et « Préparer le PDF » sans effet en trop. Ces essais n'incluent pas le tracé des signatures, couvert par ses contrôles dédiés.
- Fichiers : `v058-app.js`, `v037-pdf.js`, `index.html` (version), `tests/pfmp-browser.test.cjs` (`review98` : 80 fiches extrêmes, 248 pages, dans la CI ; limite attendue 50 000 → 160), nouvel outil `tools/random-entry.cjs` (hors CI).
- Preuves : recette Node 586 contrôles ; parcours Chromium complet. Ressources initiales 378 772 octets sur 409 600. CI WebKit [51041426683](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/51041426683) réussie (commit 3103069). Contrôleur de signature et feuilles de style inchangés.
- Limites : aucun essai sur iPhone physique ni VoiceOver. Modèle : Opus 5.6.

## Publication de la V0.98 (22/12/2026, à la demande du propriétaire)
- Pull request de `claude/v098-integrite` vers `main` (V0.96, V0.97 et V0.98). Documents mis à jour : CLAUDE.md, RECETTE-IPHONE.md, RECETTE-DIRECTION.md. Aucun code modifié.
- Les mentions « non publiée » des entrées 0.96 à 0.98 sont dépassées.
- Limites : aucun essai sur iPhone physique ni VoiceOver.

## 0.60.3-claude.57 — Lot 1.0-B : suivi des visites (branche claude/v100b-suivi-visites, partie de main 5f41d21)
- Objet : première étape codée de la 1.0, « suivre tous ses élèves en stage ». Maquettes validées par le propriétaire le 22/12/2026 : https://claude.ai/artifact/SjqsgxvJmDLQWZfyMkU1Ve (accueil, Mes visites, Fixer une visite, Visite prévue).
- Constat : « Planning et bilan » ne liste que les fiches commencées ; un élève sans fiche n'apparaissait dans aucun suivi.
- Réalisé : accueil avec compteurs « À planifier », « Prévues », « Faites », prochaines visites et élèves à planifier (remplace « Cette session » et « Récentes ») ; fenêtres « Mes visites », « Fixer une visite » (calendrier français, jours déjà pris, alerte hors stage, flèches du clavier) et « Visite prévue » ; dates de stage saisies une fois par classe et reprises dans la fiche.
- Règles : une visite ne passe dans « Faites » que sur action de l'enseignant, même date passée ou fiche complète ; « faite » et « fiche complète » sont distincts ; une fiche liée fait foi pour la date, l'entreprise et le tuteur ; date et annulation bloquées dès qu'une fiche existe ; « Nouvelle fiche » rejoint la visite déjà prévue du même élève ; une visite faite avant le début du nouveau stage de la classe ne compte plus.
- Écarts avec les maquettes : ligne « Stage de la classe » ajoutée dans « Fixer une visite » ; classe ajoutée dans les lignes de « Prévues » et « Faites » (les noms fictifs se répètent d'une classe à l'autre) ; « élèves suivis » au lieu de « en stage » tant que les dates de stage ne couvrent pas le jour ; état « Date passée, à confirmer ».
- Fichiers : nouveau `v100-visites.js` ; `index.html`, `v058-app.js`, `v036-classes.js` (classes suivies dans `db.followed`), `v048-journey.js`, `v022-organisation.js` (sauvegarde : `visits`, `stages`, `followed`, contrôlés, anciennes sauvegardes acceptées), `v0603-interface.js` (alerte de départ étendue aux visites), `v061-design.css`, `v060-base.css` (styles de « Récentes » retirés). Signature et PDF inchangés. Données toujours en mémoire seulement.
- Tests : nouveau `tests/pfmp-visits.test.cjs` (29 contrôles, dans la CI) ; `review100` (parcours complet à 4 formats) ; audits étendus aux nouvelles fenêtres. Contrôles de l'ancien accueil adaptés au nouveau comportement.
- Preuves locales : recette Node 615 contrôles ; parcours Chromium réussi ; axe 0 violation sur 32 états ; audit étendu 252 états sans écart. CI WebKit [51103028130](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/51103028130) réussie (commit 1375682). Ressources initiales 408 323 octets sur 409 600.
- Limites : **il reste 1 277 octets de marge** : alléger ou charger le PDF à la demande avant le lot 1.0-C. Aucun essai sur iPhone physique ni VoiceOver. Version affichée inchangée (0.98) jusqu'à la publication. Modèle : Opus 5.6.

## 0.60.3-claude.58 — Lot 1.0-C, étape 1 : allègement (branche claude/v100c-bilan-classe, partie de claude/v100b-suivi-visites)
- Objet : retrouver de la marge avant le bilan de classe. Outils `prune-dead-selectors`, `merge-rules` et `factor-selectors` appliqués aux deux feuilles, sans changement visible.
- Résultat : ressources initiales 408 323 → 407 664 octets (1 936 octets de marge). Gain faible : les styles sont déjà compacts. Code inutilisé : aucun trouvé dans les scripts.
- Piste principale, à valider par le propriétaire : « Planning et bilan » (Réglages) fait double emploi avec « Mes visites » et le futur bilan ; son retrait libérerait environ 4,6 Ko.
- Preuves locales : styles calculés identiques sur 37 états à 390 × 844 et à 1024 × 768 (320 × 568 non mené à terme) ; recette Node ; parcours Chromium ; axe 0 violation.
- Maquettes du bilan (accès, fenêtre, PDF) ajoutées au canvas des maquettes 1.0, non validées à cette date. Modèle : Opus 5.6.

## 0.60.3-claude.59 — Lot 1.0-C, étape 2 : bilan de classe en PDF (branche claude/v100c-bilan-classe)
- Maquettes 5 à 7 et retrait de « Planning et bilan » validés par le propriétaire le 22/12/2026 (« Oui poursuivons »).
- Réalisé : ligne « Bilan de classe en PDF » dans « Mes visites » ; fenêtre « Bilan de classe » (classe, stage, effectif, comptes, préparation, téléchargement, ouverture) ; PDF « Bilan des visites de stage » avec l'identité de la fiche : visites faites, prévues, à planifier.
- Règles : comptes par élève (un élève vu deux fois compte une fois) ; le bilan ne reçoit ni évaluation, ni appréciation, ni signature ; changer de classe ou fermer la fenêtre oblige à préparer un nouveau PDF ; ligne masquée tant qu'aucune classe n'est suivie ; l'avertissement de démonstration figure sur chaque page.
- Retiré : « Planning et bilan » (Réglages), avec sa fenêtre, son code et ses styles.
- Écart avec les maquettes : une entreprise au nom très long est abrégée par « … » dans le PDF.
- Défaut corrigé pendant la vérification : titre « Bilan de cl… » coupé à 320 px ; contrôle ajouté. Première CI WebKit (51114182285) en échec sur ce contrôle : police de substitution plus large ; le titre peut désormais passer à la ligne au lieu d'être coupé.
- Fichiers : `v100-visites.js`, `v037-pdf.js`, `v022-organisation.js`, `v0603-interface.js`, `v061-design.css`, `index.html`. Contrôleur de signature inchangé, rendu de la fiche PDF inchangé (contrôles existants conservés).
- Preuves locales : recette Node 686 contrôles (bilans de 2, 12 et 100 élèves) ; parcours Chromium ; axe 0 violation sur 33 états ; audit étendu 259 états ; bilans de 12 et 36 élèves relus en image. Ressources initiales 409 286 octets sur 409 600. CI WebKit [51116305824](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/51116305824) réussie (commit dfa8710).
- Limites : **314 octets de marge** ; prochaine piste, charger le module PDF seulement à la demande. Aucun essai sur iPhone physique ni VoiceOver. Version affichée inchangée (0.98), rien n'est publié. Modèle : Opus 5.6.

## 0.60.3-claude.60 — Lot 1.0-D, étape 1 : module PDF chargé après l'affichage (branche claude/v100d-pdf-a-la-demande, partie de claude/v100c-bilan-classe)
- Demande validée par le propriétaire le 22/12/2026. Bilan de classe (lot 1.0-C) validé le même jour.
- Choix : un chargement seulement au moment du besoin aurait empêché de préparer le PDF sans réseau en entreprise, alors que cela fonctionnait. `v037-pdf.js` est donc chargé en arrière-plan juste après l'affichage, et redemandé au retour du réseau ou à la préparation d'un PDF s'il n'est pas encore là.
- Si le module n'a jamais pu être chargé : « Impossible de préparer le PDF : vérifiez la connexion, puis réessayez. » ; la saisie reste intacte.
- Résultat : ressources initiales 409 286 → 393 313 octets (limite 409 600, marge 16 287). Le volume total téléchargé ne baisse pas : les 16 482 octets du module arrivent après l'affichage, avec leur propre limite de 24 Kio.
- Fichiers : `index.html`, `v058-app.js` (`pdfReady`), `v0603-interface.js`, `v100-visites.js`. `v037-pdf.js`, contrôleur de signature et styles inchangés. Politique de sécurité (CSP) inchangée.
- Preuves locales : nouveau `reviewLazyPDF` (réseau coupé après ouverture, module bloqué, nouvel essai), en échec sur le code précédent ; recette Node 688 contrôles ; parcours Chromium ; axe 0 violation sur 33 états ; audit étendu 259 états ; racine 12 contrôles. CI WebKit [51120656343](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/51120656343) réussie (commit 11d59ab).
- Limites : coupure de réseau simulée, non essayée sur iPhone physique. Rien n'est publié. Modèle : Opus 5.6.

## 0.60.3-claude.61 — Lot 1.0-D, étape 2 : classe d'exemple (branche claude/v100d2-classe-exemple, partie de claude/v100d-pdf-a-la-demande)
- Maquettes 8 à 12 validées par le propriétaire le 22/12/2026. Nouveau module `v100-exemple.js`.
- Réalisé : accès depuis l'accueil vide et depuis Réglages ; fenêtre « Classe d'exemple » ; accueil rempli (2TMA, 12 élèves, 6 visites faites, 3 prévues, 3 à planifier, 5 fiches complètes) avec bandeau « tout est fictif » et « Quitter » ; dates calculées autour du jour.
- Règles : l'exemple remplace la session, jamais de mélange ; avertissement avant tout effacement de fiches ou de visites ; « Quitter » rétablit la liste d'élèves, les classes suivies et les dates de stage de l'enseignant ; question posée seulement si l'exemple a été modifié ; aucune signature imitée, uniquement le mot « SPÉCIMEN », visible aussi dans le PDF.
- Écart volontaire avec la maquette 12 : elle conseillait la sauvegarde chiffrée pour « retrouver » les fiches, or la démonstration ne sait pas relire une sauvegarde. L'écran propose de télécharger d'abord les PDF, avec un accès à « Mes fiches ».
- Fichiers : `v100-exemple.js`, `index.html`, `v036-classes.js` (`pfmpSetClasses`), `v100-visites.js` (`pfmpSheet`), `v061-design.css`. Contrôleur de signature, PDF et CSP inchangés.
- Tests : nouveau `pfmp-example.test.cjs` (dates vérifiées pour chaque jour du 01/12/2026 au 31/03/2027, dans la CI) ; `reviewExample` à 4 formats ; audit étendu à 3 états.
- Preuves locales : recette Node 1 057 contrôles ; parcours Chromium ; axe 0 violation ; audit étendu 280 états. Ressources initiales 403 974 octets sur 409 600 (5 626 de marge). CI WebKit [51128394760](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/51128394760) réussie (commit 014f5e7).
- Limites : jours fériés et vacances non pris en compte dans les dates de l'exemple ; aucun essai sur iPhone physique ni VoiceOver ; rien n'est publié, version affichée 0.98. Modèle : Opus 5.6.

## 0.60.3-claude.62 — Mouvement et interactions (branche claude/v100f-animations, partie de claude/v100d2-classe-exemple)
- Demande du propriétaire (30/12/2026) : étudier neuf bibliothèques d'interface, choisir ce qui convient, l'intégrer en restant cohérent avec le design.
- Constat : aucune fenêtre, navigation ni progression n'était animée ; seuls restaient des fondus de couleur.
- Contrainte : huit des neuf bibliothèques visent React ou une étape de compilation, l'application n'en a pas et n'accepte aucune dépendance de production. Principes repris et réécrits en CSS et JavaScript natifs, aucun code copié.

| Bibliothèque | Décision |
|---|---|
| Motion | principe retenu : animations natives, sens de navigation, appui |
| NumberFlow | retenu : sens du changement sur les compteurs, nombre de l'anneau |
| Animate UI, affectUI | retenus : pastille glissante des sélecteurs ; courbe (.22,1,.36,1), la plus fréquente des composants relevés |
| Magic UI | retenu : anneau de progression ; écartés : confettis, bordures lumineuses, particules |
| bezier-easing | utilisé hors application pour comparer les courbes ; le navigateur les calcule déjà |
| React Bits | écarté : effets décoratifs, licence MIT avec Commons Clause (comme Animate UI) |
| liquid-glass-react | écarté : la réfraction n'est pas visible sur Safari selon sa notice ; le flou existant des barres suffit |
| dnd-kit | écarté : rien à réordonner dans l'application |

- Fichiers : nouveau `v100-motion.js` ; `v058-app.js`, `v100-visites.js` (compteurs), `v061-design.css`, `v060-base.css` (deux anciennes animations retirées), `index.html`. Contrôleur de signature, PDF et CSP inchangés. Détail des durées dans DESIGN-SYSTEM.md.
- Défauts trouvés en relisant les images figées, puis corrigés : pastille des sélecteurs invisible pendant son trajet ; débordement horizontal de 4 px au premier instant.
- Tests : nouveau `reviewMotion` (320, 390, 844 et 1024 px, plus « Réduire les animations ») : aucun débordement, rien ne reste après l'animation, appuis rapides tous pris en compte, appui au bord d'un bouton, signature et masque jamais animés.
- Preuves locales : styles calculés au repos identiques à la version précédente sur 72 états (390 et 1024 px, hors déclaration de la variable de l'anneau) ; audit étendu 280 états ; racine 12 contrôles. Recette Node et parcours Chromium complets, axe 0 violation sur 33 états. CI WebKit [52780820983](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/52780820983) réussie (commit 5d42986).
- Limites : fluidité non mesurée et non essayée sur iPhone physique ; fermeture des fenêtres non animée ; sans maquette préalable, rendu à valider par le propriétaire. Ressources initiales 409 199 octets sur 409 600 : **401 octets de marge**. Rien n'est publié, version affichée 0.98. Modèle : Opus 5.6.

## 0.60.3-claude.63 — Lot 1.0-E : revue complète (branche claude/v100e-revue, partie de claude/v100f-animations)
- Méthode : relecture du code ajouté depuis la 0.98 ; 40 écrans capturés à 320, 390 (clair et sombre), 844 et 1440 px, avec la classe d'exemple ; gestes aléatoires sur le suivi des visites et sur la saisie. Chaque défaut est reproduit avant correction.
- Défauts corrigés :
  1. **perte de saisie** : l'entreprise et le tuteur saisis dans « Fixer une visite » n'arrivaient pas dans la fiche créée par « Nouvelle fiche » ou depuis la fiche de l'élève, et la date prévue était remplacée par celle du jour. Ils sont repris ; les dates de stage de la classe et la date prévue sont proposées, sans jamais remplacer une saisie manuelle ;
  2. une fenêtre ouverte remontait depuis le bas à chaque fermeture du clavier ou rotation (régression du lot précédent, non publiée) ;
  3. à 320 px : noms coupés (« ÉLÈVE F… ») dans « Mes fiches », titre « Document de … » coupé ;
  4. « Filtres et tri » : anciens champs encadrés remplacés par les lignes des autres fenêtres ; « Taille du texte » : même sélecteur que partout ; second texte des fiches moins appuyé que le nom ; lignes de visites mieux coupées.
- Taille : `v100-exemple.js` est chargé juste après l'affichage, comme le PDF (solution validée pour celui-ci le 22/12/2026) ; un appui avant son arrivée ouvre l'exemple dès qu'il est là, un échec affiche un message. Le volume total téléchargé ne baisse pas. Ressources initiales : 403 411 octets sur 409 600 ; après affichage : 24 318 sur 24 576 (**presque plein**).
- Fichiers : `v100-visites.js`, `v048-journey.js`, `v036-classes.js`, `v100-motion.js`, `v058-app.js`, `v0603-interface.js` (chargement seulement), `v100-exemple.js`, `v061-design.css`, `v060-base.css`, `index.html`. Contrôleur de signature, PDF et CSP inchangés.
- Tests : nouveau `review101` (320 et 390 px) ; contrôles de chargement adaptés aux deux modules différés.
- Preuves locales : recette Node (tous les fichiers) et parcours Chromium complets ; axe 0 violation sur 33 états ; audit étendu 280 états ; racine 12 contrôles ; gestes aléatoires sur le suivi des visites (840 avant les corrections, 600 après) sans élève disparu, fiche liée deux fois ni donnée refusée par le contrôle des sauvegardes (une partie des gestes tombe sur un bouton masqué et ne fait rien). CI WebKit [52789885886](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/52789885886) réussie (commit d00f63e).
- Limites : aucun essai sur iPhone physique ni VoiceOver ; « Filtres et tri » et « Taille du texte » changés sans maquette, à valider. Rien n'est publié, version affichée 0.98. Modèle : Opus 5.6.

## 0.60.3-claude.64 — Publication de la V1.0 (30/12/2026, à la demande du propriétaire)
- Version affichée 1.0. README, recettes iPhone (essais E11 et E12 ajoutés, non réalisés) et direction, système de design et `CLAUDE.md` mis à jour. Deux contrôles de version acceptent désormais un numéro 1.x.
- Contient les lots 1.0-B, C, D, F et E (claude.57 à claude.63). Aucun changement de comportement dans ce lot.
- Limites : aucun essai sur iPhone physique ni VoiceOver ; « Filtres et tri », « Taille du texte » et les animations sans maquette préalable.
