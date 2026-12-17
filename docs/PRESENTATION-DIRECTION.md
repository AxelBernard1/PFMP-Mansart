# PFMP Mansart — préparation de la présentation à la direction

Document de travail — 17 décembre 2026. Démonstration avec données fictives uniquement ; ni homologation, ni autorisation de traitement réel. Le cadre applicable est décrit dans [CONFORMITE.md](CONFORMITE.md).

## Objectif de la présentation
Montrer un outil conçu pour le travail quotidien des enseignants et demander l'autorisation d'engager une étude institutionnelle de faisabilité, avec la direction, le DPD et les services numériques compétents. Ne pas demander une mise en production immédiate. Les gains de temps, la satisfaction et les effets sur la qualité du suivi restent des hypothèses à mesurer.

## Démonstration proposée (10 minutes)
| Temps | Action | Valeur à démontrer |
| --- | --- | --- |
| 0–1 min | Accueil, titre de l'établissement et avertissement de démonstration | Finalité claire et absence de données réelles |
| 1–3 min | Sélectionner des classes fictives dans Mes classes, puis Nouvelle fiche ; choisir un élève fictif | Personnalisation et création rapide |
| 3–5 min | Montrer la vue d'ensemble repliée, compléter des rubriques et passer au parcours guidé | Adaptation aux usages sur le terrain |
| 5–7 min | Vérifier les éléments manquants, effectuer un tracé fictif dans la fenêtre de signature | Prévention des erreurs et intégrité des documents |
| 7–8 min | Préparer et consulter le PDF ; utiliser exclusivement des données et signatures de test | Document lisible et partage maîtrisé |
| 8–9 min | Revenir aux fiches, retrouver le même élève et montrer l'avertissement de doublon | Continuité du suivi |
| 9–10 min | Expliquer les limites de la démo, présenter les conditions institutionnelles et la demande de faisabilité | Responsabilité et sécurité |

Préparer une session complète avec données synthétiques. Ne pas recharger en cours de démonstration : les données de session sont temporaires. Prévoir un PDF fictif et quelques captures de secours après vérification sur appareil réel. Ne pas faire signer un tiers réellement. La recherche et les menus de la démo ne constituent pas une habilitation.

## Critères d'acceptation avant présentation
- [ ] Déploiement GitHub Pages effectivement vérifié ; numéro de version affiché conforme au commit choisi.
- [ ] Tests de non-régression et contrôle qualité GitHub Actions réussis pour le commit de référence, aucune anomalie P0 connue.
- [ ] Relecture visuelle iPhone (Safari), iPad (portrait/paysage) et ordinateur ; contrôler thème clair/sombre et agrandissement du texte.
- [ ] Accueil compréhensible, action Nouvelle fiche immédiatement identifiable, libellés homogènes, absence de débordements horizontaux.
- [ ] Parcours complet : classes suivies, recherche, création, saisie, annulation, retour, doublon et historique ; vérifier conservation des valeurs et comportement clavier.
- [ ] Signature fictive : stabilité du tracé, annulation et conservation de l'ancienne signature, validation, invalidation après modification.
- [ ] PDF fictif : lisibilité, pagination, accents, rubriques, signature, absence de troncature ; vérifier la cohérence avec la fiche.
- [ ] Accessibilité : navigation clavier, focus visible, noms accessibles, contrastes et réduction des animations. Ces vérifications ciblées ne constituent pas un audit RGAA.
- [ ] Confidentialité : aucun nom réel ni signature réelle, aucun transfert des saisies, aucune régression des restrictions réseau, masquage et fin de session vérifiés.
- [ ] Scénario répété au moins une fois avec chronométrage réel. Les gains éventuels ne sont communiqués qu'après mesure.
- [ ] Documentation de conformité disponible, limites clairement annoncées, demande institutionnelle formulée.

## Présentation orale : messages essentiels
1. Le besoin : centraliser les étapes de la visite PFMP, limiter les ressaisies et simplifier la rédaction du compte rendu.
2. La réponse : interface centrée sur les enseignants, classes suivies, parcours d'évaluation, historique et génération de PDF.
3. La confiance : approche de protection des données dès la conception, démonstration fictive, contrôles et limitations documentés.
4. La décision attendue : désigner les interlocuteurs compétents pour examiner l'opportunité d'un pilote institutionnel, les exigences techniques et juridiques, et les critères de réussite.

## État de départ constaté
- Version du code sur main : 0.36.
- Suite automatisée : tests/pfmp-current.test.cjs (25 vérifications de logique et cohérence, compilation syntaxique de 8 scripts actifs).
- Workflow PFMP — contrôle qualité : exécution push du commit 2d6cef2f1e21a79bf3687c2404f9c72ba0b680e2 terminée avec succès (run 50134206594).
- Restent à établir : vérification du déploiement, tests de parcours dans un navigateur et sur appareils physiques, audit d'accessibilité/sécurité et évaluation institutionnelle.
- La version est un prototype avancé, pas un service institutionnel prêt à exploiter des données personnelles.

## Règle de publication
Privilégier des correctifs ciblés sur branches dédiées, revue des PR et validation du commit de démonstration. Geler les fonctionnalités nouvelles avant la répétition finale. Ne pas fusionner automatiquement, ne pas introduire de données réelles et ne pas annoncer une conformité officielle non démontrée.
