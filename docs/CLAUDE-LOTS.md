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
| 2 | P0/P1 | La racine du site publie encore « Cap Stage 0.5.1 » (stockage persistant non chiffré, sans CSP) et son `sw.js` couvre `/preview/` : hors connexion, l'adresse de la démonstration pourrait servir l'ancienne application. Concerne `main` : décision du propriétaire | À diagnostiquer dans un navigateur |
| 3 | P2 | La commande de test de `CLAUDE.md` lance `pfmp-v036.test.cjs`, obsolète, et s'arrête en erreur | À proposer |
| 4 | P2 | `RECETTE-IPHONE.md` (version candidate 0.60.2) et `V060-CONSOLIDATION.md` (CI 0.60.3 « à confirmer ») ne sont pas à jour | À proposer |
| 5 | P2 | Nom de l'établissement incohérent : « Lycée professionnel Mansart » (données, réglages) / « Lycée François Mansart » (PDF, `CLAUDE.md`) | Décision du propriétaire |
| 6 | P3 | Fiche signée : choisir « Autre métier » ou « Autre classe » annonce l'effacement des signatures alors que rien ne change | À proposer |
| 7 | P2 | `actions/checkout` du workflow vise Node.js 20, déprécié sur GitHub Actions | À proposer |
| 8 | P1 | Audit UX iPhone sur captures réelles (320/390/430, sombre, lecture agrandie) non encore réalisé par Claude | À faire à partir des archives CI |
