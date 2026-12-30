# Système de design PFMP Mansart — état V0.98

Objectif : cohérence et lisibilité de l'interface, sans modification des traitements ni des règles pédagogiques. Les maquettes validées par le propriétaire font foi et s'implémentent strictement.

## Principes
- Un seul objectif principal par contexte ; les actions secondaires restent discrètes.
- Présentation proche d'iOS : listes groupées, lignes séparées par un filet, titre de feuille centré, « Fermer » ou « ‹ Retour » à gauche.
- Palette sémantique claire et sombre, typographie système (`-apple-system`), aucune police ni ressource distante.
- Rayons de 12 px pour les commandes (`--radius-control`) et 18 px pour les panneaux (`--radius-panel`).
- Cible tactile de 44 px au moins (`--touch-min`) ; bouton principal de 50 px environ. Convention ergonomique, pas une certification.
- État sélectionné visible autrement que par la seule couleur.
- Dates toujours au format français, quel que soit le réglage de l'appareil.

## Retour au toucher et focus
- Au toucher : appui gris (`--cell-pressed`) sur les lignes et en-têtes ; les boutons s'assombrissent ou pâlissent. Aucun cadre bleu ne reste.
- Au clavier : la touche Tab active l'anneau de focus de 3 px (classe `kbd-nav`) ; un toucher ou un clic le retire. En contraste forcé, le focus natif reste intact.

## Formats d'écran
| Condition | Adaptation |
|---|---|
| jusqu'à 360 px de large | libellés raccourcis à l'écran (classe `narrow-hide`, lus par VoiceOver), « … » pour les valeurs trop longues |
| jusqu'à 899 px | accueil en une colonne occupant la hauteur de l'écran |
| à partir de 900 px | accueil sur deux colonnes ; fiche avec sommaire à gauche |
| paysage tactile, 500 px de haut au plus | signature : cadre à gauche, commandes à droite ; actions de fin de visite sur une ligne ; visite : barres resserrées, résumé et sélecteur côte à côte, une seule colonne même au-delà de 900 px, réponses de 44 px |
| fenêtre de 320 px de haut au plus (zoom 400 %) | barres, en-têtes et actions des feuilles défilent avec le contenu |
| iPad en portrait | feuille de signature avec marge de 16 px |

Préférences respectées : réduction des animations, contraste renforcé, contraste forcé, taille de lecture de l'application et zoom du navigateur.

## Lecteurs d’écran
- Rubriques accessibles par titres (niveau 3) ; compteurs « 4/9 » masqués aux lecteurs d’écran et doublés par « 4 sur 9, à compléter ».
- Un bouton dont le nom est précisé reprend tout son texte visible, dans l’ordre, puis l’action (« …, reprendre »).
- Un message temporaire s’affiche dans la fenêtre ouverte, jamais derrière.

## Contrastes
`tests/pfmp-design.test.cjs` vérifie les paires de couleurs opaques déclarées (4,5:1 pour les textes, 3:1 pour les contours interactifs testés). Cela ne couvre pas toutes les combinaisons réellement affichées et ne constitue pas un audit RGAA.

## Architecture
Deux feuilles actives, dans l'ordre : `preview/v060-base.css` (base historique) puis `preview/v061-design.css` (design actuel et corrections, ajoutées en fin de fichier avec leur numéro de version). Les autres feuilles versionnées sont conservées pour l'historique. Contrôleur de signature et masque de confidentialité : ne pas modifier leur comportement sans tests spécifiques.

## Validation
Recette Node, parcours navigateur (320 à 1440 px, paysage et iPad compris, avec axe sur les tailles de téléphone), audit `tests/pfmp-browser-a11y.test.cjs` (paysage, iPad, ordinateur, zoom 200 et 400 %, texte agrandi et espacé, clavier, noms lus) puis CI WebKit. Allègement : `tools/merge-rules.cjs` puis `tools/factor-selectors.cjs` (équivalence contrôlée règle par règle). `tools/compare-styles.cjs` compare les styles calculés (allègements) et capture tous les écrans (`SHOTS=`). Les essais sur appareil physique restent nécessaires (RECETTE-IPHONE.md).

Sources de référence : WCAG 2.2, critères 1.4.3 et 1.4.11 (https://www.w3.org/TR/WCAG22/), référentiel RGAA (https://accessibilite.numerique.gouv.fr/), cadre du projet dans CONFORMITE.md.

## Fenêtres (V0.97)
L'en-tête d'une fenêtre reste en haut au défilement, entier et opaque : son fond est hérité de la fenêtre. Une rubrique a la même pastille (cercle vide ou coche verte) et le même compteur « 4/9 » partout ; pas de numéro « 01, 02 ». La miniature du Document de visite reprend le dessin du PDF : la modifier si le PDF change.

## Fiche PDF (V0.96)
Identité tirée du logo du lycée, vocabulaire du plan et du formulaire :
- faisceau vert oblique sous l'en-tête, jusqu'au bord droit ; c'est la seule couleur, avec le brun de l'avertissement de démonstration ;
- cartouche à filets noirs : élève en premier, puis entreprise, période, métier, personnes ;
- titres de rubrique en marge, contenu sur une colonne ; les rubriques sont séparées par du blanc, jamais par un filet (décision du propriétaire, 22/12/2026) ;
- points de conduite entre chaque critère et ses cases, comme sur un formulaire imprimé ;
- cases de formulaire : noire pour la réponse, vide sinon ; « Non observé » à l'écart et en gris, car ce n'est pas un niveau. Lisible en noir et blanc ;
- gras réservé au titre, à l'élève, aux rubriques et à l'appréciation globale. Pas de fond coloré, de numéro décoratif ni d'arrondi.

## Suivi des visites (lot 1.0-B)
Trois états, toujours nommés en toutes lettres : « À planifier » (`--warning`), « Prévues » (`--primary`), « Faites » (`--success`). Une ligne d'état sous le nom précise la fiche. « Mes visites » occupe tout l'écran jusqu'à 600 px de large, puis devient une fenêtre centrée. Calendrier : jours de 44 px, point pour un jour déjà pris, gris pour le week-end et les jours hors stage.

## Bilan de classe (lot 1.0-C)
Même identité que la fiche PDF : cartouche, titres en marge, points de conduite, cases pleines ou vides, aucun trait entre les groupes. Ordre : visites faites, prévues, à planifier. Dans la fenêtre, le bouton principal passe de « Préparer le PDF » à « Télécharger le PDF ». Le bilan ne contient jamais d'évaluation, d'appréciation ni de signature.

## Classe d'exemple (lot 1.0-D)
Bandeau gris (`--track`) sous « Nouvelle fiche », toujours visible tant que l'exemple est ouvert, avec « Quitter » à droite. Le bouton qui efface des fiches est rouge sur fond blanc, jamais en bouton principal. Une signature d'exemple est le mot « SPÉCIMEN », jamais un tracé.

## Mouvement (V1.0)
Une animation explique d'où vient un écran, confirme un geste ou montre une progression ; sinon elle n'existe pas. Aucune boucle, aucun décor, aucune attente ajoutée : l'état change tout de suite, seul son affichage est accompagné.

| Geste | Mouvement | Durée |
|---|---|---|
| ouvrir une fenêtre | monte depuis le bas (iPhone) ; fondu et 10 px (au-delà de 600 px de large, ou si elle en remplace une autre) | 420 / 240 ms |
| accueil ↔ fiche, question suivante ou précédente | 12 px dans le sens de la navigation, avec fondu | 280 ms |
| choisir une réponse | la coche se trace | 240 ms |
| changer de filtre ou d'onglet | la pastille glisse jusqu'au choix | 240 ms |
| terminer une rubrique, enregistrer une signature | la pastille verte prend sa place, dépassement de 5 % | 320 ms |
| revenir à la vue d'ensemble | l'anneau et son pourcentage partent de la valeur précédente | 700 ms |
| compteurs de l'accueil | le chiffre monte ou descend selon le sens | 320 ms |
| appuyer sur un bouton principal | contraction de 2 % | 100 ms, retour 300 ms |

- Courbes : `cubic-bezier(.22,1,.36,1)` partout, `(.32,.72,0,1)` pour les fenêtres, `(.34,1.4,.64,1)` pour les pastilles vertes seulement.
- « Réduire les animations » : aucun mouvement. La fenêtre de signature et le masque de confidentialité ne sont jamais animés ; le mouvement d'une fenêtre est choisi une fois, à son ouverture : ni le clavier ni une rotation ne le relancent.
- La fermeture d'une fenêtre reste immédiate.
- Code : `preview/v100-motion.js` et la fin de `v061-design.css`. Au repos, le rendu est celui des maquettes.
