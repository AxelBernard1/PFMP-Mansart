# PFMP Mansart — V0.50 : espace enseignant

> Document historique : il décrit la V0.50, pas l'état actuel. Voir CLAUDE-LOTS.md.

## Objet de cette version majeure
Transformer la démonstration en poste de travail enseignant, en privilégiant l'iPhone. La création d'une fiche demeure l'action principale, la consultation de la session et la finalisation deviennent plus directes. Cette version ne doit pas être utilisée avec des données d'élèves réels.

## Évolutions
- Accueil : identité, hiérarchie visuelle, action Nouvelle fiche, trois indicateurs de session cliquables (visites, à terminer, complètes), accès à l'activité récente.
- Bibliothèque : les trois raccourcis de l'accueil ouvrent des vues filtrées sur toutes les classes, cohérentes avec leurs compteurs. L'accès ordinaire Mes fiches conserve la préférence Mes classes. Une bibliothèque vide propose de créer une visite.
- Vue d'ensemble : tableau de suivi calculé à partir du même état que les compteurs existants, progression, rubriques, signatures, prochaine action. Aucun changement de la règle de complétude. Les signatures ne suffisent jamais à faire passer un contenu incomplet en état finalisé.
- Parcours : accès au prochain élément manquant et passage volontaire en parcours guidé. Si le contenu est prêt, l'action conduit à la relecture, jamais directement à une signature ou à un export.
- Design : hiérarchie typographique, cibles tactiles, palette claire/sombre, texte agrandi, petits écrans et disposition desktop. La confidentialité et la signature conservent leurs traitements propres.
- Architecture : reprise de l'extraction CSS V0.49, feuilles locales et budget de ressources.

## Preuves et limites
La V0.49 a réussi ses 315 contrôles et les trois parcours WebKit (run 50148752883). La V0.50 a réussi 337 contrôles de logique, de structure et de cryptographie sur le commit 9b0c282ffeaedebc53be8b2a331fab8d5b007d78. Le poids brut des onze ressources initiales est de 279 613 octets, sous le budget de 300 Kio. Les temps CI ne mesurent pas le réseau mobile ni la vitesse d'un iPhone physique. La recette WebKit V0.50 a réussi sur les trois dimensions 320×568, 390×844 et 430×932 (run 50150036905), y compris le nouvel accueil, les filtres directs, les trois états de finalisation et le changement de thème/taille de lecture à l'accueil. Les scénarios de confidentialité, signatures, PDF et sauvegarde chiffrée ont également réussi. Mesures de chargement local (loadEventEnd) : 217, 119 et 96 ms respectivement, sans extrapolation au réseau mobile ni comparaison statistique de vitesse. Aucun essai physique ni revue visuelle humaine n'est déclaré acquis.

## Recette
Voir RECETTE-IPHONE.md et RECETTE-DIRECTION.md. Vérifier en priorité l'accueil, la correspondance des compteurs et des filtres, les trois états de finalisation, la taille du texte, les thèmes, la signature au doigt et les PDF. Conserver les preuves exclusivement fictives. Pas d'audit RGAA ni d'homologation institutionnelle revendiqués.

## Publication
La V0.48 est publiée. La V0.50 est une candidate sur une branche séparée. Ne pas fusionner automatiquement ; vérifier le CI du commit exact, puis demander une validation explicite de la publication.
