# Recette iPhone avant présentation à la direction

Version candidate 0.43 — données fictives uniquement. Ce document est une procédure d'essai, pas une attestation de conformité ou un relevé de tests réalisés.

## Conditions
- Ouvrir la version candidate approuvée directement dans Safari sur iPhone, jamais un dossier réel.
- Noter le commit, le modèle, la version iOS, la date et le mode d'ouverture (Safari, et éventuellement navigateur intégré séparément).
- Vérifier au minimum un iPhone compact si disponible et un iPhone standard/grand. L'iPad et l'ordinateur restent secondaires.
- Répéter en clair/sombre et avec la taille de lecture agrandie. Utiliser uniquement des identités et tracés inventés. Ne conserver ni diffuser de preuve contenant des données personnelles.

## Parcours manuel
| ID | Action | Critère d'acceptation | Résultat |
|---|---|---|---|
| M01 | Accueil, Nouvelle fiche, configuration Mes classes | Action évidente, aucun débordement, sélection conservée pendant la session | Non testé |
| M02 | Rechercher « 02 eleve », choisir un élève fictif et une date | Recherche accent-insensible, sélection correcte, création unique | Non testé |
| M03 | Saisir plusieurs champs, passer du clavier au sélecteur natif | Pas de zoom forcé, champ accessible, commande de création ne masque pas les champs | Non testé |
| M04 | Basculer vue d'ensemble / guide, avancer et revenir | Saisies conservées, aucune rubrique sautée, focus cohérent | Non testé |
| M05 | Double appui sur Suivant, puis vérifier avant signature | Pas de double progression involontaire ; contrôle avant signature | Non testé |
| M06 | Signer au doigt, tracer près du bord, tourner l'iPhone, annuler un tracé | Pas de fermeture involontaire, tracé stable, ancienne signature conservée si annulation | Non testé |
| M07 | Modifier un champ signé ; refuser puis accepter | Refus : ancienne valeur et signature intactes ; acceptation : signatures invalidées | Non testé |
| M08 | Préparer et télécharger le PDF fictif | PDF lisible, pagination, accents, avertissement sur chaque page ; aucune donnée réelle | Non testé |
| M09 | Masquer l'écran, passer en arrière-plan, revenir | Masque visible au retour, aucune signature ou export sensible ouvert par surprise | Non testé |
| M10 | Retrouver la visite ; tenter une création même élève/date | Historique et avertissement de doublon corrects | Non testé |
| M11 | Recharger la page ; contrôler la bibliothèque | Aucune fiche de session restante ; fichiers téléchargés à supprimer manuellement | Non testé |
| M12 | Zoom, grande taille de lecture, VoiceOver | Libellés compréhensibles, navigation possible, pas de contenu indispensable inaccessible | Non testé |

## Gestion des anomalies
Consigner l'ID, le résultat observé, les étapes de reproduction, le modèle et la version iOS, sans donnée réelle. Une perte de saisie, une erreur de signature, un défaut de confidentialité ou un parcours bloqué empêche la validation. Le contrôle automatique WebKit ne remplace ni Safari sur iPhone physique, ni un audit RGAA, ni l'accord du responsable du traitement.

## État des preuves automatiques
Les contrôles logiques de la V0.43 sont réussis (GitHub Actions, exécution 50141937524). La première exécution WebKit a atteint la validation d'une signature, puis a échoué à l'étape de modification : le scénario n'acceptait pas la confirmation de sécurité. Le scénario corrigé vérifie désormais le refus et l'acceptation, ainsi que leurs effets. Consulter l'exécution du commit be275bd142095e79fdfb255157b7864051b3bd01 avant de conclure. Aucun résultat de recette physique n'est déclaré acquis.
