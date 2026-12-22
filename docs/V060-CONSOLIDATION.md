# PFMP Mansart — V0.60, consolidation (publiée en V0.60.3)

> Document historique : budgets, fichiers et preuves sont ceux de la V0.60. Voir CLAUDE-LOTS.md.

## Périmètre
Version cumulative V0.52–0.59 : réglages simplifiés, commandes de visite réduites, finalisation contextuelle, cartes de signature compactes, évaluations lisibles, progression guidée distincte de la complétude, bibliothèque réactive, en-têtes harmonisés. La priorité est Safari sur iPhone.

## Consolidation V0.60
Les deux feuilles locales sont compactées (commentaires autonomes, lignes vides et indentation) : 113 113 → 109 892 octets bruts, soit 3 221 octets de moins. Les versions lisibles précédentes sont conservées dans le dépôt. Le premier essai de compactage a été rejeté par le contrôle CSSOM (13 règles de moins) et corrigé en limitant la suppression aux commentaires autonomes. La recette compare les listes de règles CSSOM sérialisées, dans leur ordre, avec celles de la V0.59 sur trois tailles. Aucun gain de temps physique n'est revendiqué.
Le contrôle qualité conserve le budget de 40 Kio pour le HTML et 300 Kio pour les ressources initiales, sans dépendance de production supplémentaire.

## Preuves de recette
- V0.58 : [CI 50160428048](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50160428048), qualité et trois parcours réussis.
- V0.59 : [CI 50161207697](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50161207697), qualité et trois parcours réussis.
- V0.60 : vérifier le dernier commit et ses journaux avant fusion. Les captures sont produites par le navigateur pendant les parcours fictifs, et non par une maquette. L'archive temporaire pfmp-recette-visuelle contient, après réussite seulement, les captures de l'accueil, de la création, de la vue d'ensemble, du guide, de la relecture et du document final, ainsi que deux PDF fictifs par taille d'écran (320, 390 et 430 pixels CSS). Les signatures et identités sont synthétiques ; le PDF complet utilise un état fictif préparé pour le test, non une attestation réelle. Conservation de l'archive : sept jours. Accès selon les règles de GitHub Actions.

## Avant toute publication
Vérifier le CI, relire les captures et les PDF, puis obtenir la validation explicite de la publication. La branche publique est inchangée. Aucun fichier nominatif réel, mot de passe utilisateur ou sauvegarde de visite réelle ne doit être ajouté aux preuves. La collecte, le stockage et les règles de confidentialité de la démonstration sont inchangés.

## Avant présentation institutionnelle
Suivre RECETTE-IPHONE.md sur appareil physique et RECETTE-DIRECTION.md. Vérifier notamment clavier iOS, signature au doigt, changement d'application, VoiceOver et PDF téléchargé. Présenter un pilote à étudier, pas une solution autorisée à traiter des données réelles. Aucun audit RGAA, audit de sécurité indépendant ou homologation revendiqués.

## Revue visuelle du 17 décembre 2026
La recette corrigée V0.60 a réussi : [CI 50162462196](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50162462196). 342 contrôles, 881 + 268 règles CSSOM identiques, trois parcours WebKit, 21 captures et 6 PDF fictifs (archive 17166249910). La revue des captures standard et des deux pages du PDF complet a relevé un libellé coupé en lecture agrandie, une action principale éloignée du résumé et une chaîne de test d'injection dans le PDF de présentation. La V0.60.1 corrige ces trois points : compteurs empilés sur petit écran en lecture agrandie, action de relecture placée après l'avertissement et avant les rubriques, exemple final nettoyé après les tests d'injection. L'équivalence du préfixe CSSOM d'origine reste exigée, avec deux règles de surcharge de premier niveau explicitement attendues. La recette de ce dernier commit reste à confirmer ; aucun test sur iPhone physique n'est déclaré.

## V0.60.2 et V0.60.3 — recette du formulaire et rotation
V0.60.2 : [CI 50164266722](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50164266722), qualité et trois parcours réussis. L'archive 17166439129 contient 30 fichiers de recette fictifs. La barre de création suit les champs et la date est accessible dans WebKit.
V0.60.3 : le changement de dimensions du viewport pendant un trait actif annule seulement ce trait, sans effacer les traits terminés ni fermer la session. Le test redimensionne réellement le viewport WebKit entre deux traits puis pendant un trait, compare le contenu du canvas et contrôle les commandes et le verrouillage du défilement. Recette confirmée : [CI 50164986820](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50164986820) sur le commit da98409b408b743fba7b65da637a037ef69e3959 (branche v060-consolidation), 342 contrôles et trois parcours WebKit réussis. Publication : commit 5c3e66e39509e383b03121defcbc2ec1ca6787da sur main, [déploiement 50165976066](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50165976066) réussi. Ce test utilise la souris et une rotation simulée, pas un doigt sur un iPhone physique. Aucune modification du stockage ou de la politique de confidentialité.

## Après la publication
Les corrections postérieures à la V0.60.3 sont menées sur des branches distinctes et ne modifient pas la version publiée. Version de travail Claude : voir docs/CLAUDE-LOTS.md (numérotation 0.60.3-claude.N).
