# MadaBudget — Projet 01 de MadaKit

**Version 1.7 : simulateur de scénarios budgétaires**

MadaBudget est une application web légère pour suivre les revenus et dépenses en ariary et définir des limites mensuelles par catégorie. Elle fonctionne localement, sans compte, serveur distant ou bibliothèque externe à l'exécution.

## Nouveautés V1.7
- **Simulateur de scénarios** : choisis une catégorie, une réduction de 0 à 100 % et un revenu supplémentaire hypothétique.
- **Résultats détaillés** : économie estimée, dépenses et revenus projetés, solde projeté, amélioration du solde et taux d'épargne simulé.
- **Non destructif** : aucun scénario n'est enregistré et aucune transaction réelle n'est modifiée. Les résultats se recalculent à partir du mois sélectionné.

## Nouveautés V1.6
- **Analyse des catégories** : comparaison avec la médiane des cinq mois précédents, alertes heuristiques et plafonds indicatifs.

## Nouveautés V1.5
- **Prévision du mois suivant** : estimation à partir des trois derniers mois, avec moyenne mobile et tendance linéaire amortie.
- **Transparence** : affichage des trois valeurs historiques, de la moyenne, de la direction de tendance et de l’étendue observée.
- **Prudence** : estimation indicative, sensible à l’historique disponible et non garantie.

## Fonctionnalités V1.4 conservées
- **Tendances sur six mois** : évolution chronologique des dépenses, revenus et soldes, y compris les mois sans transaction.
- **Indicateurs de période** : dépenses moyennes mensuelles, taux d’épargne cumulé et variation des dépenses entre le premier et le dernier mois.
- **Période dynamique** : le mois de fin suit le mois choisi dans l’analyse mensuelle.

## Fonctionnalités V1.3 conservées
- **Sauvegarde JSON complète** : exporte les transactions et les plafonds mensuels dans un seul fichier.
- **Restauration JSON** : contrôle le format, les champs et les identifiants avant de proposer le remplacement des données actuelles.
- **Import CSV** : importe les transactions issues de l'export MadaBudget, sans supprimer l'historique existant.
- **Détection des doublons** : ignore les transactions CSV strictement identiques (date, description, type, catégorie et montant).

## Fonctionnalités conservées
- Revenus, dépenses, catégories, solde global et filtre par type.
- Plafonds mensuels par catégorie, suivi du reste disponible et des dépassements.
- Synthèse mensuelle, comparaison avec le mois précédent et tendances sur six mois.
- Répartition des dépenses par catégorie.
- Export CSV des transactions.
- Stockage local dans le navigateur.

## Installation sur Ubuntu (ordinateur de 4 Go RAM)
Aucune installation de framework ou de dépendance JavaScript n'est nécessaire. Python 3 suffit pour lancer l'application.

```bash
cd madabudget-v1.7
python3 --version
python3 -m http.server 8000
```
Ouvre ensuite `http://localhost:8000` dans Firefox ou Chromium. Arrête le serveur avec `Ctrl+C`.

Node.js 18+ est facultatif et sert uniquement à lancer les tests :

```bash
node --version
npm test
```

## Utiliser l'import et la sauvegarde

### Sauvegarder
1. Ouvre MadaBudget sur le navigateur où tes données sont enregistrées.
2. Clique sur **Sauvegarder tout (JSON)**.
3. Conserve le fichier `madabudget-sauvegarde.json` sur un support sûr (ordinateur, clé USB ou espace personnel).

Le JSON comprend `schemaVersion`, `exportedAt`, `transactions` et `budgets`. Il contient des données personnelles : ne le publie pas sur un dépôt GitHub public.

### Restaurer
1. Clique sur **Restaurer JSON** et sélectionne une sauvegarde MadaBudget.
2. L'application vérifie l'ensemble du fichier.
3. Après confirmation, la restauration remplace transactions et plafonds existants.

**Attention :** fais une sauvegarde des données présentes avant de restaurer. Un fichier invalide est refusé sans remplacement volontaire.

### Importer un CSV
1. Utilise **Importer CSV** et sélectionne un CSV exporté depuis MadaBudget.
2. Confirme l'import.
3. Les transactions existantes sont conservées ; les doublons exacts sont ignorés.

Le format attendu utilise les colonnes `date`, `description`, `type`, `categorie`, `montant_Ar`. Le type doit être `income` ou `expense`, la date au format `AAAA-MM-JJ` et le montant un entier strictement positif.

## Utiliser le simulateur V1.7
1. Sélectionne le mois dans « Analyse mensuelle ».
2. Dans le simulateur, choisis la catégorie dont tu envisages de réduire les dépenses.
3. Indique un pourcentage de réduction entre 0 et 100.
4. Facultativement, saisis un revenu supplémentaire hypothétique en ariary.
5. Lis le solde simulé et l'amélioration par rapport à la situation réelle.

Le calcul applique la réduction uniquement aux dépenses de la catégorie choisie durant le mois analysé. Le revenu supplémentaire est ajouté aux revenus du mois. Il s'agit d'un scénario arithmétique, pas d'une prédiction : les montants réels peuvent différer. Aucune donnée n'est sauvegardée par le simulateur.

## Tests
Les tests automatisés couvrent le simulateur de scénarios (réduction par catégorie, revenu supplémentaire, validation des bornes et absence de modification des données), les règles métier des versions précédentes, la validation de sauvegarde, le refus des identifiants dupliqués, l’import CSV avec champs entre guillemets, les calculs multi-mois et la prévision (mois vides, tendance haussière, série stable et paramètres invalides).

```bash
npm test
node --check src/app.js
node --check src/domain.js
```

Les tests Node ne simulent pas un navigateur réel. Effectue aussi les vérifications manuelles suivantes :
1. Ajoute une dépense et un plafond, puis télécharge une sauvegarde JSON.
2. Modifie ou ajoute une transaction, puis restaure la sauvegarde : l'état précédent doit revenir.
3. Tente de restaurer un JSON mal formé : l'application doit le refuser.
4. Exporte un CSV puis réimporte-le : les doublons exacts doivent être ignorés.
5. Réimporte un CSV contenant une nouvelle transaction : elle doit être ajoutée sans supprimer l'historique.
6. Recharge la page et vérifie la persistance.
7. Modifie les paramètres du simulateur : les indicateurs changent, mais les transactions et le stockage restent identiques.

## Arborescence
```text
madabudget/
├── index.html
├── manifest.webmanifest
├── package.json
├── README.md
├── CHANGELOG.md
├── LICENSE
├── src/{app.js,domain.js,styles.css}
├── tests/domain.test.js
└── docs/{guides PDF V1.1 à V1.7,DECISIONS.md,test-results-v1.7.txt}
```

## Architecture et limites
- `src/domain.js` : règles métier pures et fonctions testables.
- `src/app.js` : interface, événements, stockage et fichiers importés/exportés.
- `tests/domain.test.js` : tests Node intégrés.
- Les données restent dans `localStorage` sur cet appareil et ce navigateur. Il n'y a ni synchronisation, ni chiffrement applicatif, ni compte utilisateur.
- L'import CSV est conçu pour le format exporté par MadaBudget ; ce n'est pas un importeur universel de tableurs.
- La restauration remplace les deux collections après validation et confirmation.

## Licence
MIT — voir `LICENSE`.
