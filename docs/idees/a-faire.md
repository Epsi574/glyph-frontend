# Les idées de Pierre pas encore faites

Chaque idée de Pierre arrive ici le jour où il la donne, avec sa date. Quand elle est faite, elle quitte ce fichier : le résultat va dans `docs/jeu/` ou `docs/technique/`, le choix dans `decisions.md`.

Ne pas surinterpréter une idée : poser les questions à Pierre avant de coder.

## Grandes envies (premières réflexions, printemps 2026)

- **Des collections de mots.** Le jeu n'a que des noms communs. L'idée était d'ajouter des verbes, des adjectifs et des adverbes par vagues, les « drops ». Un début existait dans l'ancien serveur (`scripts/drop-collection.mjs`, commit 27992b0). Il a été retiré à la reprise de décembre, il se retrouve dans l'historique Git.
- Construire des phrases avec ses mots.
- Des duels de définitions.
- Un bingo de lettres.
- Un coffre mystère.

## Monnaie (24 décembre 2026)

- **Vendre ses mots au jeu en faisant une phrase.** Pas encore fait : le jeu n'a que des noms communs. Piste de Claude : des phrases à trous à remplir avec ses mots, ou attendre les verbes et les adjectifs.
- **Une rente sur les mots gardés.** Pierre trouve l'idée originale mais ne voit pas où elle mènerait. Rien à coder pour l'instant.

## Choix faits par Claude, à valider par Pierre (24 décembre 2026)

- Les noms des niveaux : oublié, recherché, prisé. « Prisé » vient de la première version.
- Les couleurs des niveaux : vert, orange, bleu nuit. Avant : turquoise, violet, dégradé orange vers prune.
- Le sceau 印 des cartes prisées n'est plus là, remplacé par la lettrine en mosaïque.
- Les duels, ajoutés pour gagner des pièces et apprendre la règle : 5 par jour, 8 pièces chacun.
- Le défi du jour ne rapporte pas de pièces, va du duel le plus facile au plus serré, et s'ajoute aux duels qui en rapportent.
- Le classement entre amis : une semaine du lundi au dimanche, un point par bonne réponse au défi, sans compte et sans pièces à gagner.
- Les offres entre joueurs : les pièces ne partent qu'à l'acceptation, dix offres en attente au plus.
- Les missions du jour : trois par jour, 10 pièces chacune.
- Les lots vendus au jeu : cinq mots, payés 75 % de la cote pour une même lettre, 100 % pour une même fin.
- Le pack de bienvenue, avec un mot prisé garanti.
- Le site s'ouvre sur la démo, avec un lien « Jouer en ligne ».

## Questions ouvertes

- Classement entre amis : faut-il pouvoir le relier à son compte, pour garder sa place en changeant d'appareil ?
- Le marché en ligne est vide tant que peu de gens jouent. Faut-il y mettre quelques mots vendus par la maison ?
- Un mot appartient à un seul joueur pour toujours. Que deviennent les mots d'un joueur qui ne revient pas ?

## Technique

- Retrouver un mot de passe perdu : il faut un service d'envoi de mails.
- Prisma 8 : `npm audit` signale 4 alertes dans l'outil Prisma 6 du serveur. Les corriger demande ce changement de version majeure.
- Renommer le dépôt en `glyph`, puis archiver `glyph-backend`, dont le code et l'historique sont dans `serveur/`.
