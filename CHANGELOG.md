# Journal des modifications

## 1.5.0 — 2026-12-03
- Ajout d’une prévision indicative des dépenses du mois suivant.
- Combinaison d’une moyenne mobile sur trois mois et d’une tendance linéaire amortie.
- Affichage des données historiques, de la moyenne et de la tendance utilisée.
- Tests des tendances haussières, constantes, des mois sans dépense et des paramètres invalides.

# Journal des modifications

## 1.4.0 — 2026-12-03
- Ajout d’une analyse glissante sur six mois, synchronisée avec le mois de référence choisi.
- Ajout des revenus, dépenses et soldes par mois, y compris les mois sans opération.
- Ajout des dépenses moyennes mensuelles, du taux d’épargne cumulé et de la variation des dépenses.
- Ajout de tests couvrant les périodes vides, les variations et les entrées invalides.

## 1.3.0 — 2026-12-03
- Ajout d'une sauvegarde JSON complète (transactions et plafonds).
- Ajout d'une restauration JSON avec validation avant remplacement et confirmation.
- Ajout de l'import CSV compatible avec l'export de MadaBudget.
- Détection des doublons exacts lors de l'import CSV.
- Tests du format de sauvegarde et du parseur CSV.

## 1.2.0
- Synthèse mensuelle, comparaison au mois précédent et répartition des dépenses par catégorie.

## 1.1.0
- Plafonds mensuels par catégorie et suivi des dépassements.
