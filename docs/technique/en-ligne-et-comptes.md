# Le jeu en ligne et les comptes

À lire avant de toucher au serveur, aux comptes, à la base ou à la mise en ligne.

## Vue d'ensemble

- Tout est chez Vercel, projet `glyph-frontend`, à une seule adresse : le site en fichiers, et le serveur Express derrière `/api`.
- La base est un projet Neon nommé `glyph`, à Francfort, comme le serveur. Offre gratuite. Elle a été créée depuis Vercel (onglet Storage), qui donne tout seul les adresses de connexion au serveur.
- La base s'endort après quelques minutes sans visite et se réveille à la demande suivante, en une seconde environ.

## La mise en ligne

- `vercel.json` règle tout. À chaque envoi sur GitHub, Vercel installe, lance `serveur/preparer.mjs`, puis construit le site.
- `serveur/preparer.mjs` crée les tables manquantes et charge les mots si la base est vide. **Une préversion partage la base du vrai site : elle peut la remplir quand elle est vide, jamais la modifier.** Une migration n'arrive donc en ligne qu'à la fusion, et une nouveauté qui a besoin d'une nouvelle table répond « pas encore ouverte » dans la préversion.
- Sans base, le site n'a que la démo, et `/api` répond 503.
- Le site ne propose « Jouer en ligne » que si `DATABASE_URL` existe à la construction (`vite.config.js`). Seul ce oui ou non arrive dans la page.
- La ligne `includeFiles` de `vercel.json` embarque un fichier `.wasm` de Prisma. Sans elle, tout marche en local et le serveur répond 500 une fois en ligne.
- GitHub Actions (`.github/workflows/tests.yml`) lance tous les tests à chaque envoi, joue les migrations sur une vraie base et vérifie qu'elles donnent bien le schéma Prisma. Il prévient, il ne bloque pas Vercel.

## Les comptes

- Better Auth, réglé dans `serveur/comptes.mjs`. Un joueur est directement un utilisateur : son pseudo est son nom, dans la table `joueurs`.
- La connexion tient dans un cookie que le code de la page ne peut pas lire. Le site et le serveur doivent donc rester à la même adresse.
- Le serveur n'ouvre que trois adresses de Better Auth : inscription, connexion, déconnexion. En ouvrir une autre se décide dans `COMPTES` (`serveur/app.mjs`).
- Les essais sont comptés par adresse IP, dans la table `essais`.
- Aucun mail n'est envoyé : les adresses ne sont pas vérifiées, et un mot de passe perdu ne se retrouve pas.
- Le secret qui signe les cookies est calculé à partir de `DATABASE_URL` si `BETTER_AUTH_SECRET` est vide. Changer le mot de passe de la base déconnecte alors tout le monde.

## Le classement entre amis, sans compte

- Un participant n'est pas un joueur : c'est un navigateur, reconnu par le cookie `glyph_amis`, que le code de la page ne peut pas lire. Le serveur le pose lui-même, car Safari efface au bout de sept jours sans visite ce que la page écrit. La base n'en garde que l'empreinte.
- Un téléphone et un ordinateur sont donc deux participants. Les relier demanderait un compte.
- Créer ou rejoindre un groupe est limité par adresse IP, dans la table `essais`.

## Les adresses du site

Better Auth refuse une demande venue d'une adresse inconnue, avec une erreur 403. Sur Vercel, les adresses acceptées sont celles que Vercel donne au déploiement : l'adresse publique principale, celle de la branche et celle du déploiement. Pour en ajouter une, par exemple un nom de domaine, remplir la variable `HOTES`.

## Les tables

- Le schéma est dans `serveur/prisma/schema.prisma`, chaque changement dans un dossier de `serveur/prisma/migrations/`.
- La sécurité par ligne est activée partout, sans règle : seul le serveur, propriétaire des tables, peut lire et écrire. Une nouvelle table l'active aussi.
- Une contrainte interdit une bourse négative, et une autre qu'un mot ait deux propriétaires. Elles rattrapent un oubli dans le code.
- Dans une session sans accès à `binaries.prisma.sh`, écrire la migration à la main, dans le style de la première. GitHub Actions dira si elle colle au schéma.

## Les variables

| Variable | Où | Rôle |
|---|---|---|
| `DATABASE_URL` | Donnée par Neon | Adresse partagée, pour le jeu |
| `DATABASE_URL_UNPOOLED` | Donnée par Neon | Adresse directe, pour créer les tables |
| `BETTER_AUTH_SECRET` | Facultative | Signe les cookies |
| `HOTES` | Facultative | Autres adresses du site |

Neon ajoute d'autres variables (stockage, IA) que le jeu n'utilise pas. `VITE_API_URL`, `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` servaient à l'ancienne version : à supprimer dans Vercel après la fusion.
