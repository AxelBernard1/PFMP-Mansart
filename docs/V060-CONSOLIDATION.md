# PFMP Mansart — V0.60, candidate de consolidation

## Périmètre
Version cumulative V0.52–0.59 : réglages simplifiés, commandes de visite réduites, finalisation contextuelle, cartes de signature compactes, évaluations lisibles, progression guidée distincte de la complétude, bibliothèque réactive, en-têtes harmonisés. La priorité est Safari sur iPhone.

## Consolidation V0.60
Les deux feuilles locales sont compactées (commentaires autonomes, lignes vides et indentation) : 113 113 → 109 892 octets bruts, soit 3 221 octets de moins. Les versions lisibles précédentes sont conservées dans le dépôt. Le premier essai de compactage a été rejeté par le contrôle CSSOM (13 règles de moins) et corrigé en limitant la suppression aux commentaires autonomes. La recette compare les listes de règles CSSOM sérialisées, dans leur ordre, avec celles de la V0.59 sur trois tailles. Aucun gain de temps physique n'est revendiqué.
Le contrôle qualité conserve le budget de 40 Kio pour le HTML et 300 Kio pour les ressources initiales, sans dépendance de production supplémentaire.

## Preuves de recette
- V0.58 : [CI 50160428048](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50160428048), qualité et trois parcours réussis.
- V0.59 : [CI 50161207697](https://github.com/AxelBernard1/PFMP-Mansart/actions/runs/50161207697), qualité et trois parcours réussis.
- V0.60 : vérifier le dernier commit et ses journaux avant fusion. Les captures sont produites par le navigateur pendant les parcours fictifs, et non par une maquette. L'archive temporaire pfmp-recette-visuelle contient, après réussite seulement, les captures de l'accueil, de la création, de la vue d'ensemble, du guide, de la relecture et du document final, ainsi que deux PDF fictifs par taille d'écran (320, 390 et 430 pixels CSS). Les signatures et identités sont synthétiques ; le PDF complet utilise un état fictif préparé pour le test, non une attestation réelle. Conservation de l'archive : sept jours. Accès selon les règles de GitHub Actions.

## Avant toute publication
Vérifier le CI, relire les captures et les PDF, puis obtenir la validation explicite de la publication. La branche publique est inchangée. Aucun fichier nominatif réel, mot de passe utilisateur ou sauvegarde de visite réelle ne doit être ajouté aux preuves. La collecte, le stockage et les règles de confidentialité de la démonstration sont inchangés.

## Avant présentation institutionnelle
Suivre RECETTE-IPHONE.md sur appareil physique et RECETTE-DIRECTION.md. Vérifier notamment clavier iOS, signature au doigt, changement d'application, VoiceOver et PDF téléchargé. Présenter un pilote à étudier, pas une solution autorisée à traiter des données réelles. Aucun audit RGAA, audit de sécurité indépendant ou homologation revendiqués.
