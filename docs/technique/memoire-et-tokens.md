# Garder la mémoire et dépenser moins de tokens

Méthode mise au point par Pierre et Claude sur un autre projet en décembre 2026, mesures à l'appui, puis reprise ici le 24 décembre 2026.

## Pourquoi

- Toute la conversation est relue à chaque appel d'outil. Une longue session coûte donc bien plus que plusieurs courtes : une session toutes les deux demandes, c'est environ 15 % de moins sur le prix, selon une simulation faite sur l'autre projet.
- Une session neuve ne sait rien. Des notes courtes dans le dépôt, avec un sommaire, lui suffisent pour reprendre sans relire tout le code.
- Une note utile dit ce que le code ne dit pas : une raison, un refus, un piège. Décrire le code en double ne sert à rien.

## Ce qui est en place

- `CLAUDE.md` : le sommaire et les règles, lu à chaque fois, moins de 100 lignes.
- `PLAN.md` : où on en est, lu au début d'une session.
- `docs/` : un fichier par sujet, ouvert seulement quand on en a besoin.
- `.claude/rules/` : une phrase ou deux par sujet, lues seulement quand on touche aux fichiers concernés. Elles disent quelle note ouvrir.
- `.claude/settings.json` : le résumé automatique arrive vers 200 000 tokens, et les connecteurs inutiles ici sont coupés, pour ce dépôt seulement.
  **Piège : dans un projet Claude Code (coordinateur et fils), ce fichier n'est pas appliqué**, ni ses variables ni ses refus. Une session ne peut pas changer le seuil du résumé : Pierre peut ajouter `CLAUDE_CODE_AUTO_COMPACT_WINDOW` à la main dans l'environnement cloud, effet à vérifier dans un nouveau fil. `CLAUDE.md` et les règles, eux, sont bien lus. Source : https://code.claude.com/docs/en/claude-projects
- `tests/notes.test.js` : `npm test` refuse un tiret cadratin, un lien mort, un fichier cité qui n'existe pas, une note absente du sommaire, un `CLAUDE.md` trop long ou une adresse de base de données.
- `npm run test:serveur` : évite à chaque session de retrouver comment installer une base et Prisma. Il affiche moins de 1 000 caractères, contre 33 000 sans filtre. Une commande bavarde se filtre dans un script, pas à la main.

## Côté Pierre

- Une session par sujet, avec deux ou trois demandes. Dans un projet Claude Code, un fil par sujet, demandé dans la conversation du projet.
- Commencer par le sujet, par exemple « on s'occupe des duels ». Claude lit `PLAN.md`, puis la bonne note.
