# Référentiel qualité produit — PFMP Mansart V0.22

Objectif interne : qualité d'expérience inspirée des Human Interface Guidelines d'Apple. Ce document ne constitue ni une validation Apple ni une preuve de conformité App Store, RGAA ou RGPD.

## Exigences de conception
- Une seule action principale par contexte, pas de demande redondante, navigation réversible sans perte de saisie.
- Interface adaptative : écran étroit, iPad en portrait/paysage, fenêtres redimensionnées. La V0.22 offre un espace latéral dès 900 pixels CSS et un accueil à deux colonnes ; ce seuil est un choix de conception à valider sur iPad réel.
- Cibles tactiles principales >=44 pixels CSS dans le prototype web (Apple recommande 44 x 44 points dans ses interfaces natives : unités distinctes). Libellés accessibles, focus clavier, état sélectionné perceptible, contraste et préférence de mouvement réduit. Vérification réelle VoiceOver, zoom, texte agrandi, contraste WCAG/RGAA, clavier externe et Pencil à effectuer.
- Apparence automatique/clair/sombre. Aucun changement de thème ne modifie les données pédagogiques. Pas d'animation décorative bloquante.
- Visite : parcours guidé et libre cohérents ; revue avant signature, signatures invalidées si le contenu change, PDF à vérifier avant partage.
- Aucun identifiant réel d'élève dans les pages publiques. Pas de nouvelle dépendance tierce, ni de persistance nominative dans la démonstration.

## Portes de validation
1. Régression statique/cryptographique, parcours Chromium étroit et large, laboratoire coffre, modèle d'habilitation et intégrité de publication. Les tests de dimensions Chromium ne sont pas des tests iPadOS.
2. Recette sur iPhone/iPad réels, Safari/WebKit, rotation et multitâche, VoiceOver, clavier, texte agrandi, contrastes, signature au doigt et Pencil, PDF lisible/accessible, comportement clavier virtuel, erreurs et reprise de session. Mesurer les temps de lancement et de réponse sur appareils cibles. Ne pas déclarer validé avant preuves.
3. Déploiement institutionnel : conditions de docs/SECURITY-V017-READINESS.md, comptes et habilitations réels, rétention, sauvegardes, sécurité et audit indépendant. Ne pas utiliser les données réelles tant que ces conditions ne sont pas satisfaites.
4. Si distribution App Store souhaitée : application iOS/iPadOS réelle, expérience et utilité au-delà d'un simple emballage de site (App Review Guidelines 4.2), intégration native pertinente, builds signés et tests TestFlight, informations et métadonnées exactes, politique de confidentialité et déclaration des données selon le comportement réel, mode de démonstration complet pour la revue, choix de distribution institutionnelle adapté. Compte Apple Developer et décisions de publication à obtenir de l'organisation. Aucune soumission réalisée. Apple seul décide de l'acceptation.

## Références officielles
- https://developer.apple.com/design/human-interface-guidelines/
- https://developer.apple.com/design/human-interface-guidelines/accessibility
- https://developer.apple.com/design/human-interface-guidelines/layout
- https://developer.apple.com/app-store/review/guidelines/
- https://developer.apple.com/help/app-review/before-submitting-for-review/complete-review/

Le référentiel ne cherche pas à copier les applications Apple ni à utiliser leurs marques. L'identité propre de PFMP Mansart et les droits sur le logo de l'établissement doivent être conservés et vérifiés avant une distribution externe.
