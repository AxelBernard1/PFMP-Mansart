# Recette iPhone avant présentation à la direction

Version candidate 1.0 à la présentation, publiée le 30/12/2026 (versions de travail 0.60.3-claude.N consignées dans docs/CLAUDE-LOTS.md) — données fictives uniquement. Ce document est une procédure d'essai, pas une attestation de conformité ou un relevé de tests réalisés.

## Conditions
- Ouvrir la version publiée directement dans Safari sur iPhone, jamais un dossier réel.
- Noter le commit, le modèle, la version iOS, la date et le mode d'ouverture (Safari, et éventuellement navigateur intégré séparément).
- Vérifier au minimum un iPhone compact si disponible et un iPhone standard/grand. L'iPad et l'ordinateur restent secondaires.
- Répéter en clair/sombre et avec la taille de lecture agrandie. Utiliser uniquement des identités et tracés inventés. Ne conserver ni diffuser de preuve contenant des données personnelles.

## Essai court (environ 30 minutes) — à faire en premier
Aucun essai sur iPhone physique n'est consigné à ce jour. Ces douze essais visent les nouveautés et les points que les contrôles automatiques ne peuvent pas établir. La version 1.0 est publiée : vérifier « Version 1.0 » en bas des Réglages avant de commencer.

| ID | Faire | Attendu | Résultat |
|---|---|---|---|
| E1 (M03) | Nouvelle fiche : saisir avec le clavier, choisir la date, Créer la fiche | Pas de zoom forcé, rien de caché par le clavier ou le bouton | Non testé |
| E2 (M40) | iPhone en paysage : ouvrir la fiche, puis le parcours guidé et répondre | Question et au moins trois réponses visibles sans défiler ; rien sous l’encoche | Non testé |
| E3 (M38) | En paysage : signer les trois personnes, annuler un tracé | Cadre, boutons et état visibles sans défiler | Non testé |
| E4 (M06) | Tourner l’iPhone pendant et entre deux tracés | Tracés terminés conservés, seul le tracé interrompu disparaît | Non testé |
| E5 (M24) | Pendant une signature, verrouiller l’iPhone puis revenir | Masque au retour ; « Reprendre » rouvre une signature vierge | Non testé |
| E6 (M20) | Vérifier la fiche, signatures, Préparer le PDF, ouvrir et partager, imprimer si possible | PDF lisible, cases cochées nettes, noms sous « Tuteur », « Enseignant », « Élève » ; « Retour » ramène au Document de visite | Non testé |
| E7 (M33) | Toucher des lignes, des dates, des en-têtes, fermer une fenêtre | Aucun cadre ni rond bleu qui reste | Non testé |
| E8 (M43) | Menu de Safari : texte à 150 %, puis 200 % | Aucun contenu perdu ni bouton hors d’atteinte | Non testé |
| E9 (M42) | Mes classes : ajouter un élève fictif | Message visible au-dessus de la fenêtre | Non testé |
| E10 (M27) | Fiche en cours, Safari 15 à 30 minutes en arrière-plan | Noter si la page se recharge et la fiche se perd (limite connue) | Non testé |
| E11 (M45) | Accueil, « Fixer » : élève fictif, date, entreprise et tuteur ; puis créer sa fiche par « Nouvelle fiche » | Date, entreprise, tuteur et dates de stage repris ; rien ne remplace ce qui est tapé | Non testé |
| E12 (M44) | Ouvrir et fermer des fenêtres, enchaîner cinq réponses vite ; puis activer « Réduire les animations » | Mouvement fluide, aucun appui perdu ; plus de mouvement une fois réduit | Non testé |

## Essai VoiceOver conseillé (15 minutes)
1. Réglages de l’iPhone > Accessibilité > Raccourci > VoiceOver, pour l’activer et l’arrêter par trois appuis sur le bouton latéral.
2. Balayer vers la droite pour avancer, toucher deux fois pour activer, tourner deux doigts pour ouvrir le rotor et choisir « Titres », puis balayer vers le bas.
3. Suivre M41, M42, puis M25 et M12. Noter ce qui est réellement prononcé, surtout si un bouton est lu sans nom ou deux fois.
4. La signature se trace au doigt : avec VoiceOver, arrêter la lecture par le raccourci avant de signer, puis la réactiver. Noter si cela gêne la visite.

## Recette complète (référence, avant une présentation)
| ID | Action | Critère d'acceptation | Résultat |
|---|---|---|---|
| M01 | Accueil, Nouvelle fiche, configuration Mes classes | Action évidente, aucun débordement, sélection conservée pendant la session | Non testé |
| M02 | Rechercher « 02 eleve », choisir un élève fictif et une date | Recherche accent-insensible, sélection correcte, création unique | Non testé |
| M03 | Saisir plusieurs champs, passer du clavier au sélecteur natif, atteindre la date puis Créer la fiche | Pas de zoom forcé, champs et date accessibles, aucun recouvrement par la commande de création | Non testé |
| M04 | Basculer vue d'ensemble / guide, avancer et revenir | Saisies conservées, aucune rubrique sautée, focus cohérent | Non testé |
| M05 | Double appui sur Suivant, puis vérifier avant signature | Pas de double progression involontaire ; contrôle avant signature | Non testé |
| M06 | Signer au doigt, tracer près du bord, tourner l'iPhone, annuler un tracé | Pas de fermeture involontaire, tracé stable, ancienne signature conservée si annulation | Non testé |
| M07 | Modifier un champ signé ; refuser puis accepter | Refus : ancienne valeur et signature intactes ; acceptation : signatures invalidées | Non testé |
| M08 | Préparer et télécharger le PDF fictif | PDF lisible, pagination, accents, avertissement sur chaque page ; aucune donnée réelle | Non testé |
| M09 | Masquer l'écran, passer en arrière-plan, revenir | Masque visible au retour, aucune signature ou export sensible ouvert par surprise | Non testé |
| M10 | Retrouver la visite ; tenter une création même élève/date | Historique et avertissement de doublon corrects | Non testé |
| M11 | Recharger la page ; contrôler la bibliothèque | Aucune fiche de session restante ; fichiers téléchargés à supprimer manuellement | Non testé |
| M12 | Zoom, grande taille de lecture, VoiceOver | Libellés compréhensibles, navigation possible, pas de contenu indispensable inaccessible | Non testé |
| M13 | Accueil en lecture agrandie et consultation des Réglages | Compteurs lisibles ; outils absents de l’accueil, regroupés dans Réglages ; aucun chevauchement | Non testé |
| M14 | Relecture des trois états de finalisation | Action principale après l’avertissement, avant la liste des rubriques ; actions secondaires accessibles | Non testé |
| M15 | Sur un iPhone ayant déjà ouvert l’ancienne racine Cap Stage : ouvrir la démonstration en ligne, puis en mode avion | En ligne : démonstration PFMP ; hors connexion : jamais l’ancienne application Cap Stage (0.60.3-claude.2) | Non testé |
| M16 | Fiche signée : choisir « Autre classe » puis « Autre métier », puis saisir une valeur libre | Aucune alerte au choix « Autre » ; alerte d’effacement dès la saisie (0.60.3-claude.3) | Non testé |
| M17 | Pendant une visite commencée : tirer la page vers le bas, glisser depuis le bord gauche, recharger | Aucune perte silencieuse ; noter le comportement réel de Safari (l’alerte avant de quitter n’existe pas sur iOS) (0.60.3-claude.9) | Non testé |
| M18 | Parcours guidé : répondre à un critère, puis revenir aussitôt en arrière (0.68) | Passage automatique à la question suivante après la première réponse seulement ; retour sans saut ; bilan de rubrique affiché | Non testé |
| M19 | Dates : Nouvelle fiche, Identification (guidé et vue d’ensemble), fiche élève de Mes classes (0.67–0.68c) | Dates au format français (jj/mm/aaaa ou « 7 déc. 2026 »), centrées dans des pastilles grises ; pastille facile à toucher | Non testé |
| M20 | Vérifier la fiche → Recueillir les signatures → Préparer le PDF → Relire le contenu → Retour (0.69, 0.68d) | Une action principale par écran ; « Retour » ramène au Document de visite ; PDF ouvert et partagé depuis Safari | Non testé |
| M21 | Réglages : ouvrir Préférences, Planning, Grilles, Sauvegarde, Apparence puis revenir (0.70) | Titre centré, « ‹ Réglages » ramène aux Réglages ; « Fermer » sur les feuilles ouvertes depuis l’accueil | Non testé |
| M22 | Fiche avec un nom fictif comportant Ş, Ł, ı ou un emoji, puis PDF (0.72) | Le PDF montre « S », « L », « i » au lieu de « ? » ; emoji absent | Non testé |
| M23 | Date de visite hors de la période de stage (0.72) | Message discret sous la date, création et signature toujours possibles | Non testé |
| M24 | Commencer une signature, verrouiller l’iPhone ou changer d’application, revenir et Reprendre (0.72) | Masque au retour ; « Reprendre » rouvre la signature vierge ; signature validée précédente conservée | Non testé |
| M25 | VoiceOver sur l’accueil, Nouvelle fiche, un critère du guidé et Réglages (0.73) | Chaque bouton est annoncé par son nom visible (« Retour aux Réglages », « Rubrique suivante ») ; après une réponse, la lecture reprend sur la question suivante | Non testé |
| M26 | Fiche aux textes longs, puis PDF (0.74) | Aucune rubrique courte coupée en bas de page ; « (suite) » rappelle l’intitulé d’un texte continué | Non testé |
| M27 | Fiche en cours, laisser Safari 15 à 30 minutes en arrière-plan avec d’autres applications, revenir | Noter si Safari recharge la page (perte de la fiche, limite connue de la démonstration sans stockage) | Non testé |
| M28 | Accueil (0.76, 0.79) : logo et lycée dans la barre, « Visites PFMP », date, Récentes, Organisation | Haut d’écran net en clair et en sombre ; fiches récentes avec anneau ou coche ; nombres à droite de Mes fiches et Mes classes | Non testé |
| M29 | Nouvelle fiche et recherche d’élève (0.76) | « Prête à créer » avant création ; bouton gris tant que la fiche n’est pas prête ; recherche avec « Annuler » | Non testé |
| M30 | Champs de date avec l’iPhone réglé en français, puis en anglais (Réglages > Général > Langue et région) (0.77) | Toujours « 19 déc. 2026 » ou « jj/mm/aaaa » ; jamais de texte natif visible derrière ; le calendrier s’ouvre à l’appui | Non testé |
| M31 | Appuyer longuement sur « Nouvelle fiche » et « Créer la fiche » (0.78) | Le bouton fonce à l’appui, sans devenir pâle | Non testé |
| M32 | Vue d’ensemble : parcourir les rubriques (0.82) | Pas de ligne « Brouillon » en bas ni de bouton « Replier » ; chaque rubrique se replie par son en-tête | Non testé |
| M33 | Toucher Formation, Classe, Élève, une date, un en-tête de rubrique, puis fermer une fenêtre (0.83) | Appui gris pendant le toucher ; aucun cadre ni rond bleu qui reste | Non testé |
| M34 | Sur l’iPhone le plus étroit : Nouvelle fiche, Identification, Mes classes (0.85) | Libellés sur une ligne ; textes trop longs terminés par « … », y compris dans les listes | Non testé |
| M35 | Accueil avec 0, puis 3 fiches (0.86) | Hauteur bien occupée, bouton et liens du bas accessibles avec la barre de Safari | Non testé |
| M36 | iPad en paysage et ordinateur : accueil, bilan de rubrique (0.87) | Accueil sur deux colonnes ; bilan à côté du sommaire | Non testé |
| M37 | « Relire le contenu » avant le PDF (0.87) | Dates au format français | Non testé |
| M38 | iPhone en paysage : signer les trois personnes, annuler un tracé, continuer, abandonner ; iPad en portrait (0.88) | Cadre, boutons et état visibles sans défiler, même avec l’encoche et la barre de Safari ; feuille détachée des bords sur iPad | Non testé |
| M39 | Parcours guidé : passer toutes les questions d’une rubrique, ouvrir « ••• », puis le titre pour changer de rubrique ; Réglages > Planning (0.90) | « 0/8 » au lieu de « terminé » ; fenêtres au style des Réglages, titres entiers ; texte du planning décalé du bord | Non testé |
| M40 | iPhone en paysage : ouvrir une fiche, puis le parcours guidé et répondre à un critère ; répéter en lecture agrandie (0.91) | Au moins deux rubriques visibles à l’ouverture ; question et au moins trois réponses visibles sans défiler (deux en lecture agrandie), même avec la barre de Safari ; rien sous l’encoche ; la réponse choisie ne décale pas les autres | Non testé |
| M41 | VoiceOver, vue d’ensemble : rotor sur « Titres », balayer les rubriques, puis Récentes et Mes fiches (0.92) | Rubriques atteintes par titres ; « Fiche remplie à … % » ; « 4 sur 9, à compléter » ; classe, date et action lues pour chaque fiche | Non testé |
| M42 | VoiceOver : Mes classes, ajouter un élève fictif ; appréciation : vider le texte puis « Utiliser cette proposition » (0.92) | Le message apparaît au-dessus de la fenêtre et il est annoncé | Non testé |
| M43 | Safari, menu de la page : texte à 150 %, puis 200 % ; accueil, vue d’ensemble, parcours guidé, Nouvelle fiche (0.92) | Aucun contenu perdu ni bouton hors d’atteinte ; noter les écarts | Non testé |
| M44 | Animations (1.0) : ouvrir et fermer Nouvelle fiche, enchaîner cinq questions vite, changer de filtre dans Mes fiches ; puis Réglages iOS > Accessibilité > Mouvement > Réduire les animations | Fluide, sans saccade ni appui perdu ; aucun mouvement avec le réglage iOS | Non testé |
| M45 | Suivi (1.0) : « Fixer » avec entreprise, tuteur et dates de stage, puis créer la fiche du même élève par « Nouvelle fiche » ; ouvrir et refermer le clavier dans la fenêtre | Dates, entreprise et tuteur repris ; la fenêtre ne remonte pas quand le clavier se ferme | Non testé |

## Gestion des anomalies
Consigner l'ID, le résultat observé, les étapes de reproduction, le modèle et la version iOS, sans donnée réelle. Une perte de saisie, une erreur de signature, un défaut de confidentialité ou un parcours bloqué empêche la validation. Le contrôle automatique WebKit ne remplace ni Safari sur iPhone physique, ni un audit RGAA, ni l'accord du responsable du traitement.

## État des preuves automatiques
Les preuves de chaque version (contrôles, parcours navigateur, CI WebKit) sont consignées dans [CLAUDE-LOTS.md](CLAUDE-LOTS.md). Elles ne remplacent aucun essai physique, et aucun essai physique n'est consigné à ce jour.
