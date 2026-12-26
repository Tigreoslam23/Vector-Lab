# Vector Lab

Atelier interactif de géométrie vectorielle pour les élèves de seconde. Sommes, translations, multiples, combinaisons, égalités à trous et entraînement mixte.

- Sans compte, sans publicité, sans collecte de données. Le thème et les résultats des exercices résolus sont conservés dans le navigateur.
- Application web installable (PWA), accessible hors connexion après une première installation complète.
- Souris, écran tactile et stylet.

## Publication

Site statique : publier le contenu de la branche `main` à la racine via GitHub Pages.

Pour une nouvelle version, mettre à jour les fichiers de l'application, les indications de version, `version.json`, `APP_VERSION` dans `app.js` et `VERSION` dans `sw.js` dans un même commit. Le service worker télécharge toutes les ressources de la nouvelle version avant de proposer son activation.

Pour prévisualiser localement : `python -m http.server 8000` puis ouvrir `http://localhost:8000`.
