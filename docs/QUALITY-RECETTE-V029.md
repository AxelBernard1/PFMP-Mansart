# Recette V0.29 — PFMP Lycée François Mansart

## Comportement attendu
- Nouvelle fiche : huit rubriques repliées, vue d’ensemble par défaut, aucune évaluation présélectionnée.
- Une fiche sans marqueur de parcours guidé s’ouvre en vue d’ensemble. Une fiche incomplète déjà parcourue en guidé peut reprendre le dernier critère ; une fiche complète s’ouvre en vue d’ensemble.
- Le passage volontaire du guidé à la vue d’ensemble conserve la rubrique de travail. Le bouton Replier referme toutes les rubriques.
- Le document est construit à partir d’un instantané du dossier et des rubriques. Le moteur pdf.js ne lit pas le dossier actif ; il reçoit les données de l’instantané. Le marquage de démonstration demeure obligatoire sur toutes les pages.

## Contrôles automatisés
- Tests de parcours mobile et tablette, de cryptographie, de coffre, de droits et de journalisation.
- tests/quality-browser.mjs : dimensions CSS 320×568, 390×844, 820×1180 et 1180×820 via Chromium CDP ; ouverture/repli de rubrique au clavier avec vérification du focus ; contrôle des débordements horizontaux avec lecture agrandie.
- PDF synthétique : contrôle de lisibilité et pagination A4 via Poppler, extraction de texte, accents et avertissements sur toutes les pages, rasterisation. Les images rasterisées sont des fichiers temporaires de test, pas une inspection humaine de leur qualité visuelle.
- Poppler est un outil de CI uniquement ; aucune dépendance nouvelle pour le logiciel web. Le manifeste couvre explicitement le nouveau module.

## Recette réelle non effectuée
Sur iPhone et iPad réels, vérifier Safari, orientation, multitâche, clavier virtuel, VoiceOver (ordre et noms des commandes, lecture de l’état replié/déplié), zoom et réglages de texte, mode sombre, signature au doigt et Pencil, reprise après masquage, puis qualité des PDF à l’écran et à l’impression. Vérifier les libellés, les marges, les coupures de page et les signatures. Ne pas utiliser de données réelles : ces essais se font avec des fiches de démonstration.

## Conditions de mise en service
L'approbation institutionnelle, l'authentification réelle et les habilitations, l'hébergement autorisé, la gestion des sauvegardes et de la rétention, l'audit indépendant de sécurité et d'accessibilité restent nécessaires. Se référer à SECURITY-V017-READINESS.md et PRODUCT-QUALITY-V022.md. Aucune certification RGAA/RGPD ou acceptation Apple n'est revendiquée.
