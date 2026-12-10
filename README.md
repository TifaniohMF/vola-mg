# MadaBudget — Projet 01 de MadaKit

**Version 1.6 : prévision budgétaire indicative**

MadaBudget est une application web légère pour suivre les revenus et dépenses en ariary et définir des limites mensuelles par catégorie. Elle fonctionne localement, sans compte, serveur distant ou bibliothèque externe à l'exécution.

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
cd madabudget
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

## Tests
Les tests automatisés couvrent les règles métier des versions précédentes, la validation de sauvegarde, le refus des identifiants dupliqués, l’import CSV avec champs entre guillemets, les calculs multi-mois et la prévision (mois vides, tendance haussière, série stable et paramètres invalides).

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
└── docs/{guide-v1.1.pdf,guide-v1.2.pdf,guide-v1.3.pdf,guide-v1.4.pdf,guide-v1.5.pdf,DECISIONS.md}
```

## Architecture et limites
- `src/domain.js` : règles métier pures et fonctions testables.
- `src/app.js` : interface, événements, stockage et fichiers importés/exportés.
- `tests/domain.test.js` : tests Node intégrés.
- Les données restent dans `localStorage` sur cet appareil et ce navigateur. Il n'y a ni synchronisation, ni chiffrement applicatif, ni compte utilisateur.
- L'import CSV est conçu pour le format exporté par MadaBudget ; ce n'est pas un importeur universel de tableurs.
- La restauration remplace les deux collections après validation et confirmation.

## Publier la version sur GitHub
Dans le dépôt existant :

```bash
git status
git add .
git commit -m "feat: add CSV import and JSON backup"
git push
```

Ne committe jamais tes fichiers de sauvegarde JSON ou CSV personnels. Vérifie le contenu de `git status` avant chaque publication.

## Licence
MIT — voir `LICENSE`.

## Feuille de route
- V1.4 : tendances multi-mois et indicateurs d’évolution (livrée).
- V1.5 : prévision budgétaire indicative à partir des trois derniers mois (livrée).
- V2.0 : PWA installable avec cache hors ligne et stratégie de mise à jour.
- Plus tard : synchronisation facultative après conception de la sécurité et du modèle de confidentialité.

MadaBudget est le premier produit de MadaKit. Les versions successives privilégient la sobriété, la continuité des données, les tests et la documentation.


## V1.6 — Analyse des catégories
La V1.6 compare les dépenses du mois choisi à la médiane des cinq mois précédents. Une alerte heuristique est affichée si le montant du mois courant dépasse cette médiane d'au moins 50 % et d'au moins 5 000 Ar. Un plafond indicatif peut être calculé après au moins deux mois actifs : moyenne mensuelle sur la période de six mois, majorée de 10 % et arrondie au millier supérieur. Ces seuils sont des règles simples, non un diagnostic statistique ni un conseil financier.

### Tests
Lancer `npm test` avec Node.js 18 ou plus récent. L'application n'ajoute aucune dépendance d'exécution et continue à stocker les données localement dans le navigateur.
