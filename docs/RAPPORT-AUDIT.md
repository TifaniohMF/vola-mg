# Rapport d'audit technique — MadaBudget

## Périmètre examiné

L'audit porte sur le dépôt fourni dans l'archive `vola-mg.zip` : structure HTML, application JavaScript, logique métier, styles, manifeste, documentation, licence et tests.

Le dossier fourni est nommé `vola-mg`, mais les fichiers et l'interface identifient bien l'application comme **MadaBudget**. Le nom du dossier a été conservé pour ne pas imposer de renommage du dépôt.

## Synthèse

La base du projet est saine : application sans framework, séparation entre logique métier et interface, stockage local, validations de sauvegarde, import/export et tests Node.js.

Les corrections intégrées renforcent principalement la validation des dates, l'intégrité des sauvegardes, la robustesse du stockage, le traitement CSV, l'accessibilité et le fonctionnement hors connexion.

## Corrections intégrées

### Logique métier et données
- Validation calendaire des dates : une date au format ISO mais impossible (par exemple un jour inexistant) est refusée.
- Validation plus stricte des transactions et des plafonds.
- Refus des sauvegardes contenant plusieurs plafonds pour une même catégorie et un même mois.
- Parseur CSV renforcé : guillemets, colonnes, lignes et montants sont contrôlés.
- Agrégation des dépenses par catégorie optimisée pour éviter de rescanner inutilement toutes les transactions pour chaque mois.
- Préservation des données existantes lors des imports et restauration validée avant remplacement.

### Stockage et opérations destructives
- Le stockage conserve une copie du dernier état confirmé.
- Si une écriture locale échoue, l'application revient à cet état confirmé et tente de restaurer les anciennes valeurs du stockage.
- L'action « Effacer toutes les données » n'affiche plus un message de réussite si l'enregistrement de la suppression échoue.
- La détection des doublons CSV utilise une empreinte structurée des champs, plutôt qu'une concaténation ambiguë avec un séparateur.

### Interface, accessibilité et affichage mobile
- Ajout d'un lien d'accès direct au contenu principal pour la navigation clavier.
- Ajout d'un identifiant au contenu principal.
- Renforcement des états `:focus-visible`.
- Prise en compte de la préférence de réduction des animations.
- Ajustements pour les écrans très étroits.
- Conservation des éléments `role="status"` déjà présents pour les retours de formulaire et de simulation.

### Mode hors connexion
- Ajout d'un service worker qui met en cache les ressources essentielles.
- Le cache est renouvelé lors de l'activation d'une nouvelle version du service worker.
- L'application peut être rouverte hors connexion après un premier chargement réussi, sur un navigateur compatible.
- Le service worker n'est pas disponible en ouverture directe `file://` : utiliser HTTPS ou un serveur local.

### Documentation
- README réécrit pour corriger les formulations erronées et décrire les fonctionnalités effectivement présentes.
- Les numéros de version ont été omis du README.
- La documentation précise que `localStorage` n'est pas chiffré.
- Les affirmations non vérifiées concernant un contrôle SHA-256 ont été retirées.

## Résultats des vérifications automatisées

- Tests Node.js : **31 réussis, 0 échec**.
- Syntaxe de `src/app.js` : valide.
- Syntaxe de `src/domain.js` : valide.
- Syntaxe de `sw.js` : valide.
- Correspondance des identifiants HTML appelés par `app.js` : aucun identifiant manquant.
- Références HTML vers `src/styles.css` et `src/app.js` : présentes.
- Licence : fichier MIT présent.

## Limites et risques résiduels

1. **Stockage non chiffré** — les données du navigateur ne sont pas protégées par chiffrement. Toute personne ayant accès au même profil navigateur peut potentiellement les lire. Éviter les appareils partagés et conserver les sauvegardes dans un emplacement privé.
2. **Perte du stockage** — effacer les données du navigateur, changer de profil ou désinstaller certaines applications peut supprimer les données locales. Les sauvegardes régulières restent indispensables.
3. **Compatibilité hors connexion** — le comportement du service worker dépend du navigateur et de son contexte d'exécution.
4. **Icônes PWA** — le manifeste fourni ne déclare pas encore de jeu d'icônes dédié. L'installation peut donc être moins complète selon le navigateur.
5. **Essais navigateur** — les tests automatisés valident la logique métier et la syntaxe, mais ne remplacent pas un parcours manuel dans Firefox/Chromium et sur Android.
6. **Calculs financiers** — les prévisions et alertes sont heuristiques. Elles ne doivent pas être interprétées comme des prévisions garanties.

## Essais manuels recommandés avant publication

- Ajouter un revenu et une dépense, puis vérifier le solde.
- Définir un plafond, dépasser ce plafond et supprimer ce plafond.
- Changer le mois analysé et vérifier les analyses.
- Tester le simulateur et confirmer que les données réelles ne changent pas.
- Exporter un CSV, puis le réimporter et vérifier les doublons.
- Sauvegarder en JSON, effacer les données, puis restaurer la sauvegarde.
- Refuser une restauration et vérifier que les données restent inchangées.
- Tester l'application sur une largeur mobile de 320 à 390 px.
- Charger l'application une première fois via `localhost`, couper le réseau, puis tenter de la rouvrir.
- Tester le parcours au clavier et vérifier la visibilité du focus.

## Conclusion

Le dépôt a été intégré avec les corrections décrites ci-dessus et conserve les fonctionnalités présentes dans l'archive initiale. Les tests automatisés passent. Avant une publication définitive, il reste à effectuer les essais manuels dans les navigateurs et appareils ciblés, notamment pour le mode hors connexion.
