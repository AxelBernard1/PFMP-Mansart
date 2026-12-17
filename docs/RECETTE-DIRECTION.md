# PFMP Mansart — fiche de décision avant présentation

## Objet
Démonstration du suivi pédagogique des périodes de formation en milieu professionnel (PFMP). La priorité d'usage est l'iPhone de l'enseignant sur le terrain. Le projet reste un prototype à données fictives, sans autorisation d'exploitation de données d'élèves réels.

## Ce que la direction pourra constater
- Préparation de la visite à partir des classes suivies, création et recherche d'une fiche.
- Saisie en vue d'ensemble ou en parcours guidé, contrôle des informations attendues.
- Signature manuscrite numérique avec confirmation avant invalidation lors d'une modification.
- PDF de démonstration et consultation des visites dans la session.
- Masquage visuel de l'écran, sauvegarde de démonstration chiffrée et absence de conservation volontaire des fiches au rechargement.

## Preuves techniques disponibles
La V0.43 a passé les contrôles de logique et les trois parcours WebKit (320×568, 390×844, 430×932 pixels CSS) : [exécution 50142517647](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50142517647). Les journaux attestent la création, la recherche, la navigation, la signature fictive, le refus et l'acceptation de son invalidation, le PDF, le masque, l'historique et le rechargement. La V0.44 a réussi les interruptions simulées pendant signature, PDF et saisie des mots de passe sur les trois dimensions : [exécution 50143188657](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50143188657). La V0.45 ajoute 21 contrôles cryptographiques réels WebCrypto, tous réussis, et un contrôle de téléchargement/déchiffrement de sauvegarde dans WebKit : [exécution 50143979675](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50143979675). Le parcours WebKit V0.45 a réussi sur les trois dimensions, y compris le téléchargement et le déchiffrement de la sauvegarde fictive. La V0.46 ajoute les limites de saisie natives et les tests de texte littéral et de dix états invalides : [exécution 50144856853](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50144856853), résultat à vérifier avant intégration. Les 305 contrôles logiques, structurels et cryptographiques de ce commit sont réussis. Aucun audit indépendant ou test sur appareil physique n'est déclaré acquis.

## Conditions avant présentation
1. Contrôles GitHub Actions réussis pour le commit de référence, aucune anomalie P0 connue.
2. Recette physique documentée selon [RECETTE-IPHONE.md](RECETTE-IPHONE.md), en priorité clavier, signature au doigt et changement réel d'application.
3. Vérification du PDF, du rendu et du lien de démonstration effectivement déployé ; prévoir un PDF fictif de secours.
4. Version figée pour la répétition finale, sans fusion ou publication automatique.

## Limites à annoncer clairement
Le moteur WebKit de CI n'est pas Safari sur un iPhone physique. Le filtre Mes classes n'est pas une habilitation. Le masque n'est pas une authentification, la signature n'est pas qualifiée, le PDF n'est pas chiffré par l'application et les fichiers téléchargés ne disparaissent pas au rechargement. Aucun audit RGAA, audit de sécurité indépendant ou homologation institutionnelle n'est acquis. Aucun gain de temps chiffré n'est établi.

## Décision proposée
Demander une étude de faisabilité d'un pilote institutionnel avec le chef d'établissement, le DPD académique et les services numériques compétents. Déterminer le responsable du traitement, la base légale, les habilitations, l'hébergement, la conservation, les droits des personnes, l'AIPD et les modalités d'accessibilité selon [CONFORMITE.md](CONFORMITE.md). Ne pas demander une ouverture immédiate avec des données réelles.

Sources de référence : RGPD (UE 2016/679, art. 5, 25, 32, 35), [CNIL](https://www.cnil.fr/), [RGAA](https://accessibilite.numerique.gouv.fr/), référentiel ministériel et textes officiels recensés dans CONFORMITE.md.
