# Le code

Quel fichier fait quoi, les commandes et les pièges. Rien ici sur le jeu lui-même : voir `docs/jeu/regles.md`.

## Les dossiers

- `regles/` : `rarete.js` (cote, niveaux, lecture du dictionnaire), `packs.js`, `marche.js`, `duel.js`, `defi.js` (le défi du jour), `groupes.js` (le classement entre amis), `collections.js` et `themes.js` (les collections à compléter), `erreur.js` (une erreur à montrer au joueur, avec son code HTTP). Sans dépendance, lu par le navigateur et par Node.
- `src/` : le site.
  - `src/main.jsx` choisit le mode, `src/App.jsx` les adresses des pages, `src/pages/` un fichier par écran.
  - `src/lib/mode.js` : démo ou en ligne. `src/lib/api.js` : envoie chaque demande vers la démo ou vers `src/lib/serveur.js`.
  - `src/lib/defi.js` et `src/pages/DefiPage.jsx` : le défi du jour, sans adresse `/api`, hors de la connexion, identique en démo et en ligne.
  - `src/lib/amis.js`, `src/pages/AmisPage.jsx`, `src/components/Classement.jsx` : le classement entre amis. Il parle toujours au vrai serveur, même en démo, et n'existe pas sans base : c'est la seule exception à « une action se fait des deux côtés ».
  - `src/contexts/` : le joueur connecté, une version pour la démo et une pour le serveur.
  - `src/components/` : cadre du site, carte, lettrine, cartes à retourner, filtres.
  - `src/demo/` : la démo.
- `serveur/` : `app.mjs` (les adresses), `jeu.mjs` (les actions sur la base), `groupes.mjs` (le classement entre amis), `comptes.mjs`, `index.mjs` (démarrage), `preparer.mjs` et `importer.mjs` (tables et mots), `serveur/prisma/` (schéma et migrations).
- `api/index.mjs` : l'entrée du serveur sur Vercel.
- `tests/` : les règles, la démo et les notes. `serveur/tests/` : le serveur et les comptes, avec une vraie base.
- `outils/essai-serveur.sh` : lance les tests du serveur avec une base jetable.

## Ajouter une action

1. La règle dans `regles/`, avec son test dans `tests/regles.test.js`.
2. L'adresse dans la démo (`src/demo/moteur.js`) et dans le serveur (`serveur/app.mjs` et `serveur/jeu.mjs`), avec la même réponse.
3. Un test dans `tests/demo.test.js` et un dans `serveur/tests/serveur.test.mjs`. Si deux clics peuvent se croiser, tester dix demandes en même temps.

## Les commandes

| Commande | Effet |
|---|---|
| `npm install`, puis `npm run dev` | La démo, sur http://localhost:5173 |
| `npm test` | Règles, démo et notes, en quelques secondes |
| `npm run test:serveur` | Serveur et comptes, avec une base PostgreSQL jetable (Linux, une dizaine de secondes) |
| `npm run build` | Construit le site |

Pour lancer aussi le serveur sur son ordinateur, les étapes sont dans `README.md`.

## Les pièges

- **Installer `serveur/` dans une session Claude Code du cloud échoue**, parce que `binaries.prisma.sh` y est bloqué. `npm run test:serveur` s'en occupe. Seul `prisma migrate` ne marche pas là-bas : GitHub Actions le vérifie à chaque envoi.
- Le client Prisma est généré dans `serveur/genere/`, hors de Git. L'importer de là, jamais de `@prisma/client` : mélanger les deux casse les requêtes SQL écrites à la main.
- Dans une requête SQL écrite à la main, les colonnes ont des majuscules et des guillemets : `"motId"`, pas `mot_id`.
- `src/main.jsx` n'utilise pas `await` au premier niveau : la démo intégrée dans une seule page ne démarrait plus.
- `node --test tests/` ne trouve rien, il faut le motif `"tests/*.test.js"`.
