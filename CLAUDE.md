# Glyph

Jeu de cartes à collectionner où les cartes sont des mots français. Chaque mot n'existe qu'en un seul exemplaire, et plus il est courant dans les livres, plus il vaut cher. Il tourne dans le navigateur, ordinateur et téléphone, avec une démo sans compte et un jeu en ligne. Projet perso de Pierre.

Ce fichier est relu à chaque échange : il reste court (moins de 100 lignes). Les détails sont dans `docs/`, à ouvrir seulement quand le sujet en a besoin.

**Ce dépôt est public et sert de vitrine.** Rien de personnel ni de secret dans le code, les notes ou les messages de commit.

## Quel document lire

Au début d'une session : `PLAN.md`, puis seulement la ligne qui correspond au sujet.

| Sujet | Fichier |
|---|---|
| Où on en est, la suite | `PLAN.md` |
| Idées de Pierre pas encore faites, questions ouvertes | `docs/idees/a-faire.md` |
| Ses choix, leur raison, ce qui a été écarté | `docs/idees/decisions.md` |
| Ce qu'il a ressenti en jouant | `docs/idees/retours-de-jeu.md` |
| Rareté, dictionnaire, packs, marché, duels, pièces, démo | `docs/jeu/regles.md` |
| Couleurs, polices, cartes, lettrines, ton des textes | `docs/jeu/direction-artistique.md` |
| Quel fichier fait quoi, commandes, tests, pièges | `docs/technique/code.md` |
| Vercel, Neon, comptes, tables, mise en ligne | `docs/technique/en-ligne-et-comptes.md` |
| Pourquoi des notes en fichiers, économies de tokens | `docs/technique/memoire-et-tokens.md` |
| Ce qui a été fait, dans l'ordre | `docs/historique.md` |

## Tenir les notes à jour

Pierre ouvre une nouvelle session par sujet : elle ne connaît que ce qui est dans le dépôt. C'est à Claude de tout noter, sans qu'il le demande, dans le même commit que le travail.

- Une idée, même en passant : `a-faire.md`, avec la date. Un choix ou un refus : `decisions.md`, avec la raison. Un ressenti de jeu : `retours-de-jeu.md`.
- Une règle ou un réglage qui change : corriger la ligne dans `docs/jeu/` ou `docs/technique/`, ne pas en ajouter une deuxième.
- N'écrire que ce que le code ne dit pas. Pour un chiffre, citer le fichier où il se règle.
- Avant de finir une tâche : relire les messages de Pierre et vérifier que rien ne manque, puis actualiser `PLAN.md`.
- Une information n'a qu'une place. Un nouveau fichier s'ajoute au tableau ci-dessus.
- Une nouvelle session lit la branche où elle démarre, `main` le plus souvent : des notes restées sur une autre branche ne servent pas. Proposer la fusion à Pierre.

## Le projet en bref

- `regles/` : toutes les règles et tous les chiffres du jeu, sans dépendance. La démo (`src/demo/`, dans le navigateur) et le serveur (`serveur/`, Express, Prisma, PostgreSQL) les partagent. `src/` : le site, en React avec Vite. `api/index.mjs` : l'entrée du serveur sur Vercel. `dictionnaire/` : les mots.
- La démo et le serveur répondent aux mêmes adresses `/api/...`. Les pages ne savent pas qui répond. Une nouvelle action se fait donc des deux côtés.
- Dans le code, `tier` 1, 2 et 3 sont les mots oubliés, recherchés et prisés.
- `npm run dev` pour la démo. `npm test` avant chaque envoi, et `npm run test:serveur` si `serveur/` ou `regles/` a changé. Vérifier la coche des tests sur GitHub avant de proposer une fusion.
- Site public : https://glyph-frontend-beta.vercel.app. Chaque fusion sur `main` le remplace, chaque branche a sa préversion.

## Règles à ne jamais casser

- Plus un mot est courant dans les livres, plus il vaut cher. C'est l'idée du jeu, elle ne se renverse pas.
- Un mot a un seul propriétaire, ou une seule annonce, ou personne.
- Les achats résistent aux clics simultanés : on ne lit pas une valeur pour décider ensuite, on écrit avec la condition dans la requête (voir le début de `serveur/jeu.mjs`).
- Une table change par une nouvelle migration. Une fois des joueurs inscrits, on ajoute des colonnes, on n'en supprime pas, et on ne renumérote pas les mots.
- Pas d'insulte dans le jeu, ni de mot qui désigne des gens par leur origine, leur religion, leur orientation ou leur handicap : ces mots s'achètent et se vendent.
- Jamais de clé ni d'adresse de base dans le dépôt : variables d'environnement uniquement.

## Façon de travailler

- À la fin de chaque tâche, explique en quelques phrases simples ce qui a changé et comment le tester.
- Redonne le lien de préversion à la fin : `https://glyph-frontend-git-NOM-DE-LA-BRANCHE-pillots-projects.vercel.app`, avec des tirets à la place des `/`.
- Fusion sur `main` seulement avec l'accord de Pierre. Si GitHub, Vercel ou Neon refuse un réglage, donne-lui les étapes à faire, une par une, dans un fichier .md hors du dépôt.
- Pose une question à Pierre quand un choix de jeu ou de design est ouvert, plutôt que de deviner.
- Tout le texte du jeu est en français. N'utilise jamais le tiret cadratin, ni dans le jeu, ni dans les notes, ni dans tes messages : seulement des virgules et des points.
- Le jeu doit rester jouable au doigt sur téléphone et au clavier sur ordinateur.
- Pierre est sous Windows avec PowerShell : lui donner des commandes qui y marchent.
- Demande avant d'ajouter un service payant, une dépendance lourde, ou de changer d'hébergeur.

## Économiser les tokens

Toute la conversation est relue à chaque appel d'outil. Ce qui coûte, c'est donc la longueur de la conversation multipliée par le nombre d'appels.

- Un sujet, une session. Quand un sujet est fini, proposer à Pierre d'en ouvrir une neuve.
- Regrouper les commandes indépendantes dans un même tour. Écrire, tester et vérifier en un seul appel quand c'est possible.
- Chercher (`grep`) et lire un extrait plutôt qu'un fichier entier. Couper les longues sorties (`tail`, `cut`).
- Ne jamais ouvrir en entier `dictionnaire/mots.tsv` ni les `package-lock.json`.
- Peu de captures d'écran, et petites. Une planche qui regroupe plusieurs vues vaut mieux que dix images.
- Garder ce fichier court : un nouveau détail va dans `docs/`, en une phrase.
