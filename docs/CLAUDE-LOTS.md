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

**Limites.** Les parcours WebKit (`pfmp-browser.test.cjs`) n'ont pas pu être lancés : le téléchargement du moteur est bloqué dans l'environnement de travail. Ils restent à exécuter par la CI. Aucun essai sur iPhone physique. La boîte de confirmation est la boîte native du navigateur : aucune modification visuelle, donc pas de capture.
