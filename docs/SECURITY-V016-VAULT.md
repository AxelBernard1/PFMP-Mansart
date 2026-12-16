# V0.16 — laboratoire de coffre chiffré synthétique

Prototype indépendant de la V0.15. Aucune intégration aux visites réelles, aucun import, aucun nom, aucune photo, aucun champ libre de dossier. Le seul champ libre est une phrase secrète de test à ne jamais réutiliser ailleurs.

## Modèle de menace et garanties limitées
- Stockage d'une seule enveloppe chiffrée sous une clé dédiée du stockage navigateur ; pas de stockage de phrase secrète ni de clé de déchiffrement.
- Web Crypto : AES-256-GCM, IV aléatoire de 96 bits renouvelé à chaque écriture, sel de 128 bits par coffre, PBKDF2-SHA256 600 000 itérations. Métadonnées de format et de révision authentifiées (AAD). Clé non exportable.
- Verrouillage manuel, après 5 minutes d'inactivité, en arrière-plan, lors de la restauration de page et sur modification externe du stockage. Références de session retirées et champs vidés ; une opération déjà en cours peut encore conserver des références temporaires. Pas de garantie d'effacement physique de la mémoire.
- Web Locks sérialise les écritures des onglets coopératifs ; vérification de l'enveloppe attendue et annulation de résultats asynchrones obsolètes. Refus de fonctionnement si les API nécessaires manquent.
- Le coffre ne protège pas contre un navigateur ou appareil compromis, une extension malveillante, une injection de code de même origine, une attaque sur la chaîne de publication, un mot de passe faible, la suppression du stockage ou la restauration d'une ancienne enveloppe valide. La révision authentifiée ne constitue pas un mécanisme anti-rejeu.
- Le stockage est propre à l'origine web, pas au chemin. Le prototype public partage une origine avec d'anciens fichiers et éventuellement un ancien service worker ; il ne constitue donc pas une isolation de sécurité institutionnelle. Aucune donnée réelle ne doit être saisie.
- Suppression du seul coffre synthétique possible sans mot de passe après confirmation ; aucune récupération si phrase secrète perdue. Pas de sauvegarde ou synchronisation du laboratoire.
- Production : origine dédiée, gestion des clés et récupération approuvées, authentification académique, autorisations serveur, politique hors ligne et appareils gérés, protection des en-têtes HTTP, tests indépendants, validation DPD/DSI. Pas de fusion de la PR comme application opérationnelle.

## Vérification
`node tests/vault.mjs` : Web Crypto réel et tests simulés de cycle de session. Le workflow Security regression l'exécute en lecture seule. La compatibilité Safari/iOS, les écritures simultanées dans plusieurs navigateurs réels et l'audit indépendant ne sont pas établis par ces tests.
