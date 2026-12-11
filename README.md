# MadaBudget
<p align="center">
  <img src="https://img.shields.io/badge/Platform-Web-blue?style=for-the-badge" alt="Platform">
  <img src="https://img.shields.io/badge/PWA-Ready-success?style=for-the-badge" alt="PWA">
  <img src="https://img.shields.io/badge/Storage-Local-orange?style=for-the-badge" alt="Local Storage">
  <img src="https://img.shields.io/badge/License-MIT-blue?style=for-the-badge" alt="License">
</p>

---

MadaBudget est une application web légère de gestion des finances personnelles, conçue pour suivre les revenus et les dépenses en ariary (Ar), organiser des plafonds par catégorie et mieux comprendre ses habitudes budgétaires.

L'application fonctionne directement dans un navigateur. Les données sont conservées localement sur l'appareil, sans compte utilisateur ni serveur financier distant.

Le détail des contrôles et des limites connus est disponible dans le [rapport d'audit technique](docs/RAPPORT-AUDIT.md).

<p align="center">
  <img src="assets/madabudget-cover.png" alt="Aperçu de MadaBudget" width="100%">
</p>

## Fonctionnalités

### Gestion quotidienne
- Enregistrer les revenus et les dépenses.
- Organiser les opérations par catégorie.
- Consulter le solde, les revenus et les dépenses enregistrés.
- Filtrer l'historique par type d'opération.
- Définir un plafond mensuel pour chaque catégorie.
- Suivre les montants consommés, les montants restants et les dépassements.

### Analyses
- Résumer les revenus, les dépenses et le solde d'un mois.
- Comparer les dépenses au mois précédent.
- Visualiser les dépenses par catégorie.
- Observer les tendances sur six mois, y compris les mois sans opération.
- Calculer une moyenne mensuelle et un taux d'épargne cumulé.
- Repérer des hausses inhabituelles par catégorie à l'aide de règles heuristiques.

### Prévisions et simulations
- Estimer les dépenses du mois suivant à partir d'une moyenne mobile et d'une tendance linéaire.
- Simuler une réduction des dépenses d'une catégorie.
- Ajouter un revenu hypothétique à une simulation.
- Comparer le solde simulé à la situation enregistrée.

Les prévisions, alertes et simulations sont des indicateurs. Elles ne constituent ni une garantie ni un conseil financier. Le simulateur ne modifie pas les opérations enregistrées.

### Importation et sauvegarde
- Exporter les transactions au format CSV.
- Importer des transactions depuis un fichier CSV.
- Sauvegarder les transactions et les plafonds au format JSON.
- Restaurer une sauvegarde après validation de son contenu.
- Ignorer les doublons exacts lors de l'importation CSV.

## Installation

### Prérequis
- Un navigateur récent (Firefox, Chromium ou Chrome).
- Python 3 pour lancer un serveur local.
- Node.js pour exécuter les tests (facultatif).

### Ubuntu / Linux

```bash
git clone <URL_DU_DEPOT>
cd madabudget
python3 -m http.server 8000
```

Ouvre ensuite `http://localhost:8000` dans ton navigateur.

Pour arrêter le serveur, utilise `Ctrl + C`.

### Android avec Termux

Installe Python si nécessaire :

```bash
pkg update
pkg install python
```

Place-toi dans le dossier du projet, puis lance :

```bash
python -m http.server 8000
```

Ouvre `http://127.0.0.1:8000` dans le navigateur Android.

Aucun framework JavaScript ni paquet npm n'est requis pour utiliser l'application.

## Utilisation

1. Ajoute tes revenus et tes dépenses avec une description, un montant, une catégorie et une date.
2. Définis les plafonds mensuels que tu souhaites suivre.
3. Consulte le résumé et l'analyse du mois sélectionné.
4. Examine les tendances, les alertes et la prévision indicative.
5. Utilise le simulateur pour étudier un scénario sans modifier les données réelles.
6. Exporte régulièrement une sauvegarde JSON.

## Sauvegarde et restauration

La sauvegarde JSON contient les transactions, les plafonds, un identifiant de schéma et la date d'exportation.

La restauration remplace les données actuellement présentes sur l'appareil. Avant de la confirmer, conserve une sauvegarde récente si tu souhaites pouvoir revenir à l'état précédent.

L'import CSV ajoute les nouvelles transactions aux données existantes et ignore les doublons exacts. Les colonnes attendues sont :

```csv
date,description,type,categorie,montant_Ar
2026-01-15,Transport,expense,Transport,5000
2026-01-20,Salaire,income,Travail,350000
```

- `date` : date réelle au format `AAAA-MM-JJ`.
- `description` : texte non vide.
- `type` : `income` ou `expense`.
- `categorie` : catégorie non vide.
- `montant_Ar` : entier strictement positif.

Le parseur accepte les séparateurs virgule ou point-virgule et les champs CSV correctement entourés de guillemets.

## Fonctionnement hors connexion

Le service worker met en cache les ressources essentielles de l'application. Après un premier chargement réussi depuis un serveur local ou HTTPS, MadaBudget peut être rouvert hors connexion dans les navigateurs compatibles.

Le premier chargement nécessite une connexion au serveur qui héberge les fichiers. Le service worker ne fonctionne pas lorsque la page est ouverte directement avec une URL `file://`. Utilise `http://localhost` ou `http://127.0.0.1` pour les essais locaux.

## Architecture

```text
madabudget/
├── assets/
│   └── madabudget-cover.png
├── src/
│   ├── app.js
│   ├── domain.js
│   └── styles.css
├── tests/
│   └── domain.test.js
├── index.html
├── manifest.webmanifest
├── sw.js
├── package.json
├── CHANGELOG.md
├── LICENSE
└── README.md
```

| Fichier | Rôle |
|---|---|
| `index.html` | Structure et formulaires de l'application |
| `src/app.js` | Interface, événements, stockage, import et export |
| `src/domain.js` | Validations, calculs et règles métier indépendantes du DOM |
| `src/styles.css` | Présentation responsive et règles d'accessibilité |
| `sw.js` | Mise en cache des ressources essentielles |
| `manifest.webmanifest` | Métadonnées pour l'installation comme application web |
| `tests/domain.test.js` | Tests automatisés des fonctions métier |

La logique métier est séparée de l'interface afin de faciliter les tests et la maintenance.

## Tests

Avec Node.js installé, lance les tests depuis la racine du projet :

```bash
npm test
```

Ou directement :

```bash
node --test
```

Vérifie également la syntaxe des fichiers JavaScript :

```bash
node --check src/app.js
node --check src/domain.js
node --check sw.js
```

Les tests automatisés vérifient notamment les dates, les transactions, les plafonds, les sauvegardes, l'import CSV, les analyses, les prévisions et les simulations.

Les tests métier ne remplacent pas les essais manuels dans un navigateur. Après une modification de l'interface, vérifie les formulaires, les téléchargements et l'affichage sur ordinateur et téléphone.

## Confidentialité et sécurité

- Les transactions et les plafonds sont stockés dans le `localStorage` du navigateur.
- L'application ne comporte pas de compte utilisateur ni de synchronisation distante.
- Les données de `localStorage` ne sont pas chiffrées par l'application.
- Toute personne ayant accès au même profil de navigateur peut potentiellement consulter ces données.
- Une suppression des données du navigateur peut entraîner leur perte.
- Les sauvegardes JSON et les exports CSV peuvent contenir des informations financières personnelles : ne les publie pas sur un dépôt public.
- La validation des fichiers réduit le risque d'importer des données mal formées, mais ne remplace ni le chiffrement ni une authentification.

Conserve des sauvegardes dans un emplacement privé et vérifie leur contenu avant restauration.

## Compatibilité

MadaBudget utilise des technologies web natives et ne nécessite pas de framework à l'exécution. Il est conçu pour rester léger sur des ordinateurs modestes et des téléphones Android.

Le mode hors connexion dépend du support des service workers par le navigateur et nécessite un premier chargement via HTTPS ou un serveur local.

## Contribution

Les corrections, signalements de problèmes et propositions d'amélioration sont les bienvenus.

1. Fork le dépôt.
2. Crée une branche pour ton changement.
3. Effectue la modification.
4. Lance les tests.
5. Décris clairement le changement dans ta Pull Request.

## Licence

Ce projet est distribué sous licence MIT. Consulte le fichier [LICENSE](LICENSE) pour les conditions complètes.
