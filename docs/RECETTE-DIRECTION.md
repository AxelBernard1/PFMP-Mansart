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
État au 21/12/2026. La version publiée est la V0.86 (`main`, commit `acff44f`, [CI 50670181959](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50670181959)). La V0.89, candidate, n'est pas publiée ; elle reprend la V0.88, dont les parcours WebKit ont réussi ([CI 50888694077](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50888694077)).

- 533 contrôles automatisés hors navigateur, rejoués sur le poste de travail.
- Parcours navigateur à neuf formats : trois tailles d'iPhone en portrait, iPad, ordinateur et iPhone en paysage.
- Audit automatique axe sans violation sur 27 états, aux tailles de téléphone en portrait seulement. Ce n'est pas un audit RGAA.
- Parcours vérifiés : recherche, navigation, signature fictive et invalidation, PDF, sauvegarde chiffrée, masque, disparition des fiches au rechargement.

Détail lot par lot dans [CLAUDE-LOTS.md](CLAUDE-LOTS.md). Avant la présentation, figer une version et reporter ici son commit et sa CI.

## Démonstration proposée (10 minutes)
| Durée | Action | Intérêt pédagogique |
|---|---|---|
| 1 min | Accueil et Mes classes | Préparer ses visites |
| 2 min | Créer une fiche d’élève fictif | Retrouver la classe et le contexte |
| 3 min | Vue d’ensemble et parcours guidé | Renseigner les observations, sans confondre passage et complétude |
| 2 min | Relecture et signatures fictives | Vérifier les informations avant validation |
| 2 min | PDF, bibliothèque et limites de la démonstration | Montrer le document produit et les conditions du pilote |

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
