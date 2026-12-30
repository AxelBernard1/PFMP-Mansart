# PFMP Mansart

Suivi des visites de périodes de formation en milieu professionnel (PFMP), Lycée François Mansart. Prototype destiné à l'iPhone des enseignants. Version 1.0 (30/12/2026).

- Suivre les visites de ses élèves : à planifier, prévues, faites.
- Remplir la fiche (vue d'ensemble ou parcours guidé), signer, télécharger le PDF et le bilan de classe.
- Essayer avec la classe d'exemple, entièrement fictive.

**Données fictives uniquement.** Aucune autorisation de traiter des données réelles d'élèves.

- Démonstration : https://axelbernard1.github.io/PFMP-Mansart/preview/
- Application : dossier `preview/` (HTML, CSS, JavaScript, sans dépendance de production ni serveur de données).
- Lancer en local : `python3 -m http.server 8000 --bind 127.0.0.1`, puis ouvrir http://127.0.0.1:8000/preview/
- Tests : `tests/pfmp-*.test.cjs`, commandes dans [CLAUDE.md](CLAUDE.md), recette de référence dans `.github/workflows/pfmp-quality.yml`.

## Documents
- [Journal des lots](docs/CLAUDE-LOTS.md)
- [Essais sur iPhone](docs/RECETTE-IPHONE.md)
- [Fiche de décision pour la direction](docs/RECETTE-DIRECTION.md)
- [Cadre de conformité](docs/CONFORMITE.md) et [sécurité](SECURITY.md)
- [Système de design](docs/DESIGN-SYSTEM.md)
