# PFMP Mansart — dossier de sécurité V0.13 (16 décembre 2026)

**STATUT : démonstration exclusivement fictive. Aucune mise en production autorisée.**

## Périmètre et décisions

- Le dépôt public et GitHub Pages sont réservés au code et aux données synthétiques. Ne jamais y déposer d'exports d'élèves, de signatures, de PDF réels, de clés ou d'identifiants.
- La V0.13 publique ne lit ni n'écrit le stockage persistant du navigateur. Les saisies sont temporaires. Les imports de fichiers et restaurations sont désactivés ; un jeu fictif permet de tester les menus.
- Les anciens espaces locaux ne sont ni lus ni supprimés. Les versions antérieures ne sont pas adaptées à un usage réel. Si des données réelles y ont été saisies, prévenir le DPD pour organiser leur récupération et leur suppression sécurisée.
- Sauvegardes de démonstration AES-256-GCM et PBKDF2-SHA256 (600 000 itérations), mot de passe de 12 caractères minimum ; pas d'export JSON en clair ni CSV nominatif depuis les commandes normales. Les PDF restent en clair et sont destinés aux tests fictifs.
- CSP : scripts externes de même origine, scripts inline interdits, connect-src none, worker-src none, pas de formulaire réseau, objets interdits. La CSP ne remplace ni un audit XSS ni les protections serveur ; le chargement du site et de ses ressources transmet des métadonnées techniques à l'hébergeur.
- Pas de service worker enregistré par la V0.13. Un ancien service worker de même origine peut encore exister. Ne pas utiliser cette origine pour le service réel.
- Aucun filtrage automatique ne peut garantir qu'une donnée saisie manuellement est fictive.

## Analyse de risque initiale (à valider)

| Risque | Mesure proposée pour le service réel |
|---|---|
| Perte/vol de téléphone | Appareil géré et chiffré, verrouillage système, coffre local chiffré si hors-ligne autorisé, révocation |
| Accès d'un enseignant non habilité | SSO institutionnel, MFA selon politique académique, contrôle des droits côté serveur et par dossier |
| Injection ou mise à jour compromise | CSP par en-tête, intégrité des dépendances, revue du code, CI et déploiement institutionnel signé/contrôlé |
| Fuite par export, partage ou sauvegarde | Export minimal et explicite, espace institutionnel autorisé, chiffrement et contrôle des accès |
| Perte d'évaluations | Sauvegardes chiffrées, restauration testée, contrôle de concurrence transactionnel |
| Conservation excessive | Durées définies par le responsable de traitement, archivage réglementaire, purge contrôlée |
| Incident de sécurité | Journalisation proportionnée, procédure de signalement DPD/RSSI, notification CNIL si nécessaire |
| Traitement de données de mineurs | Minimisation, information, droits, analyse d'impact avant production |

## Architecture cible non réalisée

Origine institutionnelle dédiée et HTTPS ; authentification académique à confirmer par la DSI ; backend contrôlant toutes les autorisations ; base chiffrée, clés séparées, journalisation sans contenu pédagogique, sauvegardes chiffrées ; accès hors connexion uniquement si expressément validé, chiffrement au repos et gestion de clés éprouvée. Pas de service externe d'IA, de télémétrie marketing ou de partage public. Les signatures manuscrites ne sont pas des signatures électroniques qualifiées. Leur nécessité doit être validée.

## Conditions bloquantes avant mise en production

- [ ] Responsable de traitement (chef d'établissement pour le traitement EPLE, périmètre à confirmer), DPD académique et DSI/RSSI identifiés ; accord institutionnel formalisé.
- [ ] Finalité, base légale, catégories de données, destinataires, information et droits, durée de conservation et archivage documentés au registre ; nécessité des signatures et des champs libres évaluée.
- [ ] AIPD réalisée si risque élevé ; recommandée comme condition de ce projet vu le suivi évaluatif et les mineurs.
- [ ] Hébergement, contrats et éventuels transferts validés ; politique de sécurité applicable identifiée.
- [ ] Authentification, contrôle d'accès côté serveur, chiffrement au repos/en transit, gestion des clés et révocation implémentés.
- [ ] Tests de sécurité indépendants, non-régression, Safari/VoiceOver, PDF, sauvegarde/restauration et perte réseau réussis.
- [ ] Procédure de traitement des incidents et de mise à jour validée, information des enseignants.
- [ ] Autorisation de mise en service par l'établissement. Ne pas fusionner la PR pour publier un outil opérationnel.

## Sources officielles

- RGPD, articles 5, 6, 25, 28, 30, 32 à 35 : https://www.cnil.fr/fr/reglement-europeen-protection-donnees
- Éduscol, DPD : https://eduscol.education.gouv.fr/4935/delegues-la-protection-des-donnees-dpd
- CNIL, sécurité : https://www.cnil.fr/fr/passer-laction/garantir-la-securite-des-donnees
- CNIL, habilitations : https://www.cnil.fr/fr/securite-gerer-les-habilitations
- CNIL, sauvegardes : https://www.cnil.fr/fr/securite-sauvegarder
- CNIL, AIPD : https://www.cnil.fr/fr/ce-quil-faut-savoir-sur-lanalyse-dimpact-relative-la-protection-des-donnees-aipd
- CNIL, incidents : https://www.cnil.fr/fr/securite-gerer-les-incidents-et-les-violations
- GitHub Pages HTTPS : https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https
- Apple, design : https://developer.apple.com/design/human-interface-guidelines/design-principles

Ce document est un cadrage initial, non un audit certifié ni une déclaration de conformité RGPD.
