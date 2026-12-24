# Les choix de Pierre

Ce qui est décidé, et pourquoi. Ne pas revenir dessus sans lui demander. Un nouveau choix s'ajoute ici avec sa date. S'il remplace un ancien choix, l'ancien passe dans « Essayé ou proposé, puis écarté ».

## Le jeu

- **Plus un mot est courant, plus il vaut cher** (24 décembre 2026). L'idée de Pierre : prendre les cinq livres les plus lus de chaque décennie depuis trente ans et en sortir les mots les plus courants. Il a précisé que c'est l'esprit, pas une méthode à suivre. D'où les fréquences de Lexique, tirées de textes littéraires.
- **Le défi du projet** (24 décembre) : créer de la rareté, et rendre amusant un univers strict et littéraire. Tout ajout se juge là-dessus.
- **Chaque mot est unique** (avril) : si un joueur a « libellule », personne d'autre ne l'a.
- **Trois cartes par pack, avec un suspense sur la dernière** (avril) : elle tremble avant de se retourner, plus longtemps si le mot est prisé.
- **Des collections à compléter** (24 décembre) : choisies par Pierre parmi les suites proposées par Claude, avec le défi du jour et le classement entre amis.
- **Champ libre à Claude pour la reprise** (24 décembre). Les choix qu'il a faits sont listés dans `a-faire.md` jusqu'à ce que Pierre les valide.

## La présentation

- README en français seulement (24 décembre).
- Style du README : une image de collection en couverture, un dessin façon plan d'architecte pour expliquer la règle (24 décembre).
- Le code est sous licence MIT, le dictionnaire sous CC BY-SA 4.0, imposée par Lexique.

## La technique

- **Neon pour la base, à la place de Supabase** (24 décembre) : la base Supabase gratuite s'était mise en pause toute seule, et il faut la relancer à la main. Neon s'endort aussi, mais se réveille tout seul.
- **Le serveur sur Vercel, avec le site** (24 décembre) : une seule adresse, et l'offre gratuite suffit. L'ancien serveur, chez Railway, s'était arrêté. Pierre veut un hébergement qui dure.
- **Les comptes dans la base du jeu, avec Better Auth** (24 décembre) : avec le service de comptes de Neon, les cookies viendraient d'une autre adresse que le site, ce que Safari bloque.
- **La démo en premier, le compte ensuite** (24 décembre) : on joue en un clic, même si le serveur dort.
- **Un seul dépôt** (24 décembre) : la démo et le serveur partagent les règles, donc une règle ne s'écrit qu'une fois.
- **Un défi du jour** (24 décembre) : les cinq mêmes duels pour tous, sans compte, avec un résultat à coller dans WhatsApp. Ce résultat partagé fait connaître le jeu.
- **Un classement entre amis** (24 décembre) : Pierre a demandé la suite proposée par Claude, classement entre amis et collections. Il permet de jouer à quelques-uns sans attendre la foule.
- **Notes en fichiers, règles par dossier et résumé automatique vers 200 000 tokens** (24 décembre) : Pierre veut la même organisation sur ses projets. Raisons : `docs/technique/memoire-et-tokens.md`.

## Essayé ou proposé, puis écarté

- Les mots les plus rares valent le plus cher (version du 18 avril). Plus classique et moins drôle : personne ne rêve de posséder « turlupinade ».
- Garder les mots absents des livres. Leur fréquence est de zéro, donc rien ne dit combien ils valent.
- Reprendre les anciens comptes de Supabase. Les règles et les tables ont changé, on repart d'une base vide.
