# MadaBudget

<p align="center">
  <img src="assets/madabudget-cover.png" alt="MadaBudget — Personal Finance Management" width="100%">
</p><h3 align="center">Manage your money. Understand your habits. Plan your future.</h3><p align="center">
  **Une application de gestion budgétaire personnelle conçue pour rendre le suivi financier simple, accessible et intelligent.**
</p><p align="center">
  <img src="https://img.shields.io/badge/Platform-Web-blue?style=for-the-badge" alt="Platform">
  <img src="https://img.shields.io/badge/PWA-Ready-success?style=for-the-badge" alt="PWA">
  <img src="https://img.shields.io/badge/Storage-Local-orange?style=for-the-badge" alt="Local Storage">
  <img src="https://img.shields.io/badge/License-MIT-blue?style=for-the-badge" alt="License">
</p>---

## Présentation

MadaBudget est une application web légère de gestion des finances personnelles, développée dans le cadre du projet MadaKit.

Elle permet de suivre les revenus et les dépenses en ariary (Ar), de définir des limites budgétaires, d'analyser ses habitudes financières et de simuler différents scénarios pour mieux anticiper ses décisions.

L'objectif est de proposer un outil pratique, accessible et autonome, sans dépendre d'un compte utilisateur, d'un serveur distant ou de services financiers externes.

## Objectifs du projet

- Simplifier la gestion quotidienne des finances personnelles.
- Faciliter le suivi des revenus et des dépenses.
- Aider à identifier les habitudes de consommation.
- Fournir des indicateurs pour mieux comprendre sa situation financière.
- Permettre d'explorer des scénarios budgétaires sans modifier les données réelles.
- Garantir une utilisation légère et accessible, même sur des appareils modestes.

---

## Fonctionnalités

1. Gestion financière

- Enregistrement des revenus et des dépenses.
- Gestion des catégories de transactions.
- Calcul automatique du solde disponible.
- Définition de plafonds mensuels par catégorie.
- Suivi des montants consommés et des budgets restants.
- Détection des dépassements de plafonds.
- Filtrage des transactions par type.

2. Analyse et visualisation

- Synthèse financière mensuelle.
- Comparaison avec le mois précédent.
- Analyse des revenus, dépenses et soldes.
- Visualisation des tendances financières sur six mois.
- Répartition des dépenses par catégorie.
- Calcul des dépenses moyennes mensuelles.
- Estimation du taux d'épargne cumulé.
- Analyse de l'évolution des dépenses.

3. Prévisions budgétaires

MadaBudget intègre des outils d'analyse permettant d'explorer les tendances financières à partir des données historiques.

- Estimation indicative des dépenses du mois suivant.
- Utilisation d'une moyenne mobile.
- Analyse de tendance linéaire amortie.
- Comparaison avec les dépenses historiques.
- Affichage des valeurs utilisées pour construire les estimations.

Les prévisions sont indicatives et dépendent de la quantité et de la qualité des données disponibles.

4. Analyse intelligente des catégories

- Comparaison des dépenses avec la médiane historique des cinq mois précédents.
- Détection heuristique des variations inhabituelles.
- Alertes sur les catégories nécessitant une attention particulière.
- Identification des catégories dont les dépenses augmentent.

Les alertes constituent des indicateurs d'analyse et ne représentent pas une preuve d'anomalie financière.

5. Simulateur de scénarios budgétaires

Le simulateur permet d'étudier différentes possibilités d'amélioration de son budget.

Paramètres disponibles :

- Sélection d'une catégorie de dépenses.
- Réduction hypothétique comprise entre 0 et 100 %.
- Ajout facultatif d'un revenu supplémentaire.

Résultats calculés :

- Économies potentielles.
- Dépenses projetées.
- Revenus projetés.
- Solde prévisionnel du scénario.
- Amélioration du solde.
- Taux d'épargne simulé.

Principe important : le simulateur est entièrement non destructif. Il ne modifie aucune transaction, aucun plafond et aucune donnée enregistrée. Chaque résultat est recalculé à partir des données réelles du mois sélectionné.

6. Sauvegarde et gestion des données

- Exportation des transactions en CSV.
- Sauvegarde complète en JSON.
- Restauration des données précédemment sauvegardées.
- Validation des fichiers avant restauration.
- Vérification de l'intégrité des sauvegardes avec SHA-256.
- Importation de transactions CSV.
- Détection des doublons exacts.
- Conservation de l'historique existant lors d'un import CSV.
- 
---

## Installation et utilisation

MadaBudget est conçu pour fonctionner sans framework JavaScript ni dépendance externe à l'exécution.

### Prérequis

- Un navigateur moderne : Firefox, Chromium ou Chrome.
- Python 3 pour lancer un serveur local.
- Node.js 18 ou supérieur pour exécuter les tests automatisés (facultatif).

Ubuntu / Linux

Clone le dépôt :
```bash
git clone <URL_DU_DEPOT>
cd madabudget
```

Vérifie Python :
```python3
python3 --version
```

Lance le serveur local :
```python3
python3 -m http.server 8000
```

Ouvre ensuite :
```text
http://localhost:8000
```
Pour arrêter le serveur :
```text
Ctrl + C
```
Android / Termux

Installe Python :
```bash
pkg update
pkg install python
```
Place-toi dans le dossier du projet :
```bash
cd ~/madabudget
```
Lance le serveur :
```text
python -m http.server 8000
```
Ouvre ensuite dans le navigateur Android :
```text
http://127.0.0.1:8000
```
---

## Guide d'utilisation

Gestion du budget

1. Ouvre l'application.
2. Ajoute tes revenus et tes dépenses.
3. Sélectionne une catégorie pour chaque opération.
4. Définis tes plafonds mensuels.
5. Consulte ton solde et les indicateurs financiers.

Analyse financière

1. Accède à la section d'analyse mensuelle.
2. Sélectionne le mois à examiner.
3. Consulte les revenus, dépenses et soldes.
4. Explore les tendances historiques.
5. Examine les catégories nécessitant une attention particulière.

Simulation budgétaire

1. Sélectionne le mois à analyser.
2. Choisis une catégorie de dépenses.
3. Définis un pourcentage de réduction.
4. Ajoute éventuellement un revenu supplémentaire hypothétique.
5. Consulte les résultats de la simulation.

Le scénario ne modifie jamais les données financières réelles.

---

Sauvegarde et restauration

Exporter une sauvegarde

1. Ouvre MadaBudget.
2. Clique sur Sauvegarder tout (JSON).
3. Télécharge le fichier de sauvegarde.
4. Conserve-le dans un emplacement sécurisé.

Le fichier JSON contient notamment :

- "schemaVersion"
- "exportedAt"
- "transactions"
- "budgets"

Restaurer une sauvegarde

1. Clique sur Restaurer JSON.
2. Sélectionne le fichier.
3. Vérifie les informations présentées.
4. Confirme la restauration.

Attention : la restauration remplace les transactions et les plafonds actuellement enregistrés. Effectue toujours une sauvegarde préalable.

Importer un fichier CSV

Le format attendu est :

date,description,type,categorie,montant_Ar
2026-01-15,Transport,expense,Transport,5000
2026-01-20,Salaire,income,Travail,350000

Conditions :

- Date au format "AAAA-MM-JJ".
- Type égal à "income" ou "expense".
- Montant entier strictement positif.
- Les transactions existantes sont conservées.
- Les doublons exacts sont ignorés.

---

## Architecture du projet

madabudget/
│
├── index.html
├── manifest.webmanifest
├── package.json
├── README.md
├── CHANGELOG.md
├── LICENSE
│
├── assets/
│   └── madabudget-cover.png
│
├── src/
│   ├── app.js
│   ├── domain.js
│   └── styles.css
│
├── tests/
│   └── domain.test.js
│
└── docs/
    ├── DECISIONS.md
    ├── guides/
    └── test-results.txt

# Organisation technique

| Fichier| Responsabilité |
| "index.html"| Structure principale de l'application |
| "src/app.js"| Interface, événements et gestion des données |
| "src/domain.js"| Logique métier et calculs financiers |
| "src/styles.css"| Mise en forme et interface responsive |
| "manifest.webmanifest"| Configuration de l'application installable |
| "package.json"| Configuration des scripts de tests |
| "tests/domain.test.js"| Tests automatisés des règles métier |
| "docs/"| Documentation et décisions techniques |

L'architecture sépare les règles métier de l'interface afin de faciliter les tests, la maintenance et les évolutions futures.

---

## Tests et qualité

Les tests automatisés permettent de vérifier les principales règles métier et de limiter les régressions.

Exécuter les tests
```bash
npm test
```
Vérifier la syntaxe JavaScript
```bash
node --check src/app.js
node --check src/domain.js
```
Couverture fonctionnelle

Les tests portent notamment sur :

- Les calculs de revenus et de dépenses.
- Les plafonds budgétaires.
- Les simulations de scénarios.
- La validation des paramètres.
- La préservation des données réelles pendant les simulations.
- Les sauvegardes et restaurations JSON.
- L'intégrité SHA-256.
- L'importation CSV.
- La détection des doublons.
- Les analyses et calculs multi-mois.
- Les prévisions financières.

Les tests automatisés doivent être complétés par des essais manuels dans un navigateur réel, notamment sur ordinateur et téléphone.

---

## Confidentialité et sécurité

La confidentialité des données constitue un principe important de MadaBudget.

- Les données financières sont conservées localement dans le "localStorage" du navigateur.
- Aucun compte utilisateur n'est nécessaire.
- Aucune synchronisation distante n'est intégrée.
- L'application ne nécessite aucune API financière externe pour son fonctionnement courant.
- Les simulations ne modifient pas les données enregistrées.

Limitations importantes

- Les données locales ne sont pas chiffrées par l'application.
- Les données ne sont pas automatiquement synchronisées entre appareils.
- Une suppression des données du navigateur peut entraîner leur perte.
- Une empreinte SHA-256 vérifie l'intégrité d'une sauvegarde, mais ne chiffre pas son contenu.

Recommandation : conserve régulièrement des sauvegardes dans un emplacement privé. Ne publie jamais de fichiers CSV ou JSON contenant tes véritables informations financières sur GitHub.

---

## Compatibilité

Environnement| Compatibilité
Ubuntu / Linux| Oui
Windows| Oui
Android| Oui, via navigateur
Termux| Oui, avec Python
Firefox| Oui
Chromium / Chrome| Oui
Fonctionnement hors connexion| Après chargement initial et mise en cache, si le service worker est correctement configuré

L'installation PWA et le service worker nécessitent un contexte sécurisé : HTTPS en production ou "localhost" en développement.

---

## Contribution

Les suggestions, signalements de bugs et propositions d'amélioration sont les bienvenus.

Pour contribuer :

1. Fork le dépôt.
2. Crée une branche dédiée à ta modification.
3. Effectue tes changements.
4. Vérifie le fonctionnement et les tests.
5. Soumets une Pull Request avec une description claire.

---

Licence

Ce projet est distribué sous licence MIT.

Consulte le fichier ""LICENSE"" (LICENSE) pour plus d'informations.

---

<p align="center">
  MadaBudget — A clearer view of your money.
</p><p align="center">
  Part of the <strong>MadaKit</strong> project.
</p>