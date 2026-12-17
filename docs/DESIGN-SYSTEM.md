# Système de design PFMP Mansart — V0.39

Objectif : cohérence et lisibilité de l'interface, sans modification des traitements ni des règles pédagogiques.

## Principes
- Une action principale visible par écran ; les actions secondaires restent discrètes.
- Palette sémantique claire et sombre, typographie système et espacement sur une grille de 4 px.
- Rayons de 12 px pour les commandes, 18 px pour les panneaux.
- Cible de 44 px pour les commandes tactiles principales ; ne pas assimiler cette convention ergonomique à une certification réglementaire.
- État sélectionné identifiable par une bordure et une graisse de texte, pas uniquement par une couleur.
- Contour de focus visible, respect du zoom, de la taille de lecture, des préférences de contraste et de réduction des animations.
- Préserver les comportements spécifiques de la signature et du masque de confidentialité.

## Contrastes
Les tests de palette vérifient un rapport minimal de 4,5:1 pour les textes ordinaires et 3:1 pour les contours interactifs testés, selon la formule de luminance relative WCAG. En thème clair, la combinaison la moins contrastée parmi les 24 paires textuelles testées atteint environ 5,70:1 ; en thème sombre, environ 6,99:1. Les boutons principaux atteignent environ 6,38:1 et 6,46:1 respectivement avec le texte blanc.

Ces mesures concernent les couleurs opaques définies dans la feuille de style, pas toutes les combinaisons effectivement rendues. Les séparateurs décoratifs ne sont pas assimilés aux contours nécessaires à l'identification des champs.

## Architecture
La feuille locale preview/v039-design.css est chargée après les styles historiques. Les nouvelles règles communes sont regroupées dans ce module ; les anciens styles ne sont pas intégralement refactorisés. Ne pas dupliquer ces règles lors des prochaines évolutions. Aucun CDN ni police distante n'est ajouté.

## Validation
Exécuter node tests/pfmp-design.test.cjs puis le workflow qualité. Vérifier également sur iPhone, iPad et ordinateur, thèmes clair et sombre, navigation clavier, zoom et taille de lecture. Examiner les contrastes réels et les états focus/actifs/désactivés. Le contrôle automatisé des tokens ne constitue pas un audit RGAA.

Sources de référence : WCAG 2.2, critères 1.4.3 et 1.4.11 (https://www.w3.org/TR/WCAG22/), référentiel RGAA (https://accessibilite.numerique.gouv.fr/), cadre du projet dans CONFORMITE.md.
