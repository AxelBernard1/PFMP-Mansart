# PFMP Mansart — V0.17 : dossier de préparation institutionnelle

**STATUT : prototypes synthétiques et contrôles de développement. Pas de service de production, pas de traitement réel.**

## Livrables vérifiables

- V0.15 : démonstration temporaire, sans import de fichiers réels ni stockage des fiches ; PDF marqués.
- V0.16 : laboratoire de coffre chiffré, exclusivement valeurs synthétiques, isolé fonctionnellement mais pas par origine.
- V0.17 : `institution-lab/security.mjs`, modèle serveur sans écoute HTTP et sans comptes réels ; `tests/institution.mjs`, test du contrat d'identité, autorisations, sessions, journal.
- `tests/vault-browser.mjs` : coffre sous Chromium en temps réel, stockage et verrouillage, fenêtre étroite et libellés accessibles ; ce n'est pas Safari ni un audit RGAA.
- `release/demo-manifest.json` et `tests/release-integrity.mjs` : contrôle des 11 fichiers publics et de leurs sources, empreintes SHA-256 affichées par la CI ; pas de signature ni d'attestation de déploiement.

## Contrat d'authentification

Ne jamais remplacer une identité vérifiée par un champ fourni par le navigateur. Le laboratoire exige un adaptateur de confiance injecté au serveur ; les tests emploient un vérificateur fictif, jamais publié comme endpoint.

Intégration recommandée : authentification institutionnelle via le fournisseur autorisé (protocole OIDC ou SAML selon la DSI), avec MFA résistant au phishing si disponible. Pour WebAuthn directement, utiliser une implémentation serveur maintenue et auditée, non un vérificateur cryptographique artisanal. Vérifier la signature, le challenge à usage unique, l'origine exacte, le RP ID, la présence utilisateur, la vérification utilisateur (UV), l'association de la clé au compte et le cycle de vie des identifiants. Le domaine institutionnel détermine le RP ID ; ne pas inscrire de clés professionnelles sur GitHub Pages. Les clés d'accès ne fournissent pas, à elles seules, une clé de chiffrement des dossiers.

Le prototype invalide le challenge avant vérification asynchrone, expire après 2 minutes, exige une réponse vérifiée et UV, limite les sessions, génère des secrets aléatoires de 256 bits et conserve uniquement leurs empreintes. Expiration par inactivité de 5 minutes et durée absolue d'une heure (valeurs de test à valider). Aucun transport HTTP n'est implémenté. En production : cookies Secure, HttpOnly, SameSite selon le protocole ; anti-CSRF, TLS, rotation, révocation, limite de débit, gestion d'erreur et réauthentification sur actions sensibles ; ne pas placer de secrets dans les URL, le stockage web ou les journaux.

## Habilitations et journalisation

Enseignant : lecture et modification des seuls dossiers attribués. Coordinateur : lecture des classes attribuées, pas de modification dans ce prototype. Auditeur : journal uniquement, pas de dossier. Aucun rôle transmis par un client ne confère de privilège. La production nécessite une table d'affectations réelles, un contrôle par établissement et objet, des revues d'habilitations et une procédure de départ/changement de mission. La matrice actuelle est une proposition à valider.

Journal synthétique : identifiant fictif, date, action, référence fictive, résultat ; pas de contenu de fiche, de mot de passe, d'assertion ni de jeton. HMAC chaîné, séquence et tête vérifiée pour détecter les altérations et suppressions lorsque la tête de référence est disponible. La clé et le journal sont en mémoire : ni stockage durable ni preuve opposable. En production : service de journalisation indépendant, clé protégée et séparation des droits, horodatage, rétention approuvée, alertes, sauvegardes et ancrage externe de la tête. Une saturation du journal refuse les opérations normales, mais les révocations restent effectives. La journalisation doit être proportionnée et ne doit pas servir à une surveillance injustifiée des enseignants.

## Publication et en-têtes cibles

Origine institutionnelle dédiée, sans fichiers historiques ou scripts de démonstration ; HTTPS et configuration serveur approuvés. Politique CSP sans scripts inline, frame-ancestors 'none' (en-tête HTTP), base-uri 'none', object-src 'none', connect-src limité aux services nécessaires ; X-Content-Type-Options nosniff, Referrer-Policy no-referrer, HSTS après validation du domaine et Permissions-Policy restrictive. Cache-Control no-store pour les réponses et documents sensibles. Aucun service worker ne doit mettre en cache de données nominatives sans conception et validation spécifiques. Les réglages de GitHub Pages ne remplacent pas ces en-têtes.

La CI utilise des permissions de lecture seule et des actions épinglées. Les empreintes détectent les écarts par rapport au manifeste connu, mais une personne contrôlant à la fois le manifeste et les fichiers peut le modifier. Il faut une revue indépendante, des règles de branche obligatoires, un déploiement à partir d'un commit approuvé et une attestation ou signature vérifiée par l'infrastructure cible. Ne pas publier de secrets, noms ou captures nominatives dans le dépôt, y compris les issues et les logs.

## Matrice de décision avant production

| Exigence | Responsable / preuve attendue |
|---|---|
| Finalité, base légale, registre, information, durée de conservation, analyse d'impact | Direction et DPD ; validation documentée |
| Fournisseur d'identité, domaine, hébergement, règles de sécurité | DSI/RSSI ; configuration approuvée |
| Affectations, rôle des coordinateurs et nécessité des signatures | Direction et équipe PFMP ; matrice validée |
| Backend durable, autorisations réelles, chiffrement et clés, rétention, sauvegardes/restauration, hors-ligne | Équipe de réalisation avec DSI ; tests sur infrastructure autorisée |
| Appareils gérés, Safari/iOS, iPad, VoiceOver et RGAA | Recette réelle avec utilisateurs et audit |
| Audit indépendant, incidents, procédure de reprise et autorisation | RSSI, DPD et direction ; décision formalisée |

Si une condition n'est pas remplie : pas de traitement réel. Le laboratoire n'est ni une homologation, ni une certification RGPD, ni une implémentation institutionnelle complète.

## Références officielles

- W3C WebAuthn niveau 3 : https://www.w3.org/TR/webauthn-3/
- CNIL — gérer les habilitations : https://www.cnil.fr/fr/securite-gerer-les-habilitations
- CNIL — tracer les opérations : https://www.cnil.fr/fr/securite-tracer-les-operations
- Dossier de risques initial : SECURITY-V013.md ; coffre : SECURITY-V016-VAULT.md.
