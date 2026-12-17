# PFMP Mansart — cadre de conformité et décisions de développement
Révision : 17 décembre 2026. Document de travail, non homologation et non avis du DPD.

## Références officielles
- RGPD (UE) 2016/679, notamment art. 5, 6, 12–22, 25, 28, 30, 32–36, 44 et suivants : https://eur-lex.europa.eu/eli/reg/2016/679/oj/fra
- Loi Informatique et Libertés modifiée ; Code de l'éducation L121-4-2 (registre public des traitements scolaires) : https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000037090400/2026-09-14
- Décret n° 2025-1165 du 5 décembre 2025 : https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000052993632
- Arrêté du 7 septembre 2026 : https://www.legifrance.gouv.fr/eli/arrete/2026/9/7/MENN2623554A/jo/texte
- Doctrine technique du numérique pour l'éducation, version septembre 2026 : https://www.education.gouv.fr/les-referentiels-450069
- DPD académiques : https://eduscol.education.gouv.fr/4935/delegues-la-protection-des-donnees-dpd
- CNIL, guide de sécurité : https://www.cnil.fr/fr/guide-de-la-securite-des-donnees-personnelles
- CNIL, guide développeur : https://www.cnil.fr/fr/technologies/guide-rgpd-du-developpeur
- CNIL, AIPD : https://www.cnil.fr/fr/definition/analyse-dimpact-aipd
- CNIL, journalisation : https://www.cnil.fr/fr/securite-tracer-les-operations
- CNIL, outils en milieu scolaire (recommandations pertinentes par analogie) : https://www.cnil.fr/fr/enseignement-premier-second-degres-bonnes-pratiques-outils-collaboratifs

Vérifier la version, le champ d'application, le caractère obligatoire ou recommandé et les délais de mise en conformité de chaque exigence. Ne pas assimiler l'intégralité des recommandations à des obligations légales. Examiner aussi les prescriptions académiques et les obligations d'accessibilité applicables (RGAA, selon périmètre).

## Règles immédiates, toutes priorités
- La démonstration publique est réservée aux données synthétiques ; aucune liste réelle, signature réelle, dossier ou identifiant d'élève dans Git, CI, tickets, captures ou outils d'IA non autorisés.
- Aucun nouveau stockage persistant ni collecte ou télémétrie de données saisies sur la démo ; préserver la CSP restrictive, les tests, le chiffrement des sauvegardes et la protection visuelle. Distinguer ces protections de l'authentification réelle. L'hébergeur peut néanmoins traiter des données techniques de connexion ; ne pas promettre l'absence absolue de traitement.
- Limiter les champs à la finalité du suivi des PFMP ; pas de données de santé, handicap, origines ou autres informations non nécessaires. Limiter les zones libres et rappeler de ne pas y saisir de données sensibles. Ne pas supprimer un champ pédagogiquement requis sans validation.
- Mes classes est un filtre d'ergonomie, pas une autorisation ; en production, la recherche globale ne peut retourner que les dossiers effectivement habilités.
- Pas de décision pédagogique automatisée. Les propositions d'appréciation restent soumises à l'enseignant ; aucun transfert à un service d'IA externe non autorisé.
- La signature manuscrite capturée est un élément de validation, pas une signature électronique qualifiée. Préserver son intégrité et la relier à la version du document. Un PDF exporté n'est pas nécessairement chiffré.
- Toute régression de sécurité, confidentialité ou droits des personnes est P0 et bloque la proposition de déploiement.

## Avant tout usage réel — décisions du responsable de traitement
1. Identifier précisément responsable de traitement, finalités, base légale (mission d'intérêt public à examiner), catégories de données, destinataires et sous-traitants. Pour un traitement propre à un EPLE, le chef d'établissement est en principe responsable ; associer le DPD académique et les services numériques compétents. Ne pas substituer l'accord du développeur à leur décision.
2. Préparer l'inscription au registre, l'information des élèves, responsables légaux et personnels, le traitement des demandes de droits, et les durées de conservation par finalité. Examiner les obligations d'archives publiques ; aucune durée arbitraire.
3. Préparer une AIPD en amont : l'évaluation et les personnes vulnérables (mineurs) constituent deux critères de risque. Faire déterminer l'obligation et le risque résiduel par le responsable avec avis du DPD ; consultation CNIL si nécessaire selon art. 36.
4. Choisir un hébergement et une architecture approuvés institutionnellement ; examiner contrats art. 28, localisation, accès et transferts hors EEE, sécurité et réversibilité. Pas de données réelles sur GitHub Pages dans ce projet. Une localisation européenne seule ne suffit pas à démontrer la conformité.
5. Authentification institutionnelle compatible et autorisée, MFA selon exigences et risques ; habilitations côté serveur, moindre privilège, comptes individuels, révocation et sessions sécurisées. Aucun rôle ou accès implicite.
6. Chiffrement adapté aux risques en transit et au repos, gestion des clés, sauvegardes restaurables, export/partage contrôlé, journalisation protégée et proportionnée, procédures de violation (art. 33–34), tests et audit avant ouverture. Pas de données pédagogiques en clair dans les journaux.
7. Documenter l'écart à la doctrine ministérielle, l'accessibilité et l'interopérabilité ; faire valider les usages, l'intégration et l'exploitation par les autorités compétentes. Pas d'affirmation de conformité ou d'homologation en l'absence de preuve.

## Critères d'acceptation des évolutions
- P0 : confidentialité, intégrité, disponibilité, tests de régression et contrôle des accès ; échec bloquant.
- P1 : ergonomie et accessibilité ; PDF strictement nécessaire, lisible, partage maîtrisé ; aucune dégradation de P0.
- P2 : design et performance sobres ; pas de dépendance externe ni télémétrie ajoutée sans justification et validation.
- P3 : architecture institutionnelle et dossier de conformité ; préparation uniquement tant que l'usage réel n'est pas autorisé.

Chaque pull request indique : finalité, données touchées, risques, mesures et tests effectivement exécutés, références officielles, limites, et décisions à soumettre au responsable de traitement. Conserver les preuves sans données réelles. Un test logiciel ne prouve pas la conformité juridique. Les essais physiques et l'avis institutionnel ne sont pas remplacés par des simulations.
