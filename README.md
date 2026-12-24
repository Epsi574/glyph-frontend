![Glyph, un jeu où l'on collectionne les mots français](docs/images/couverture.png)

# Glyph

Un jeu de cartes à collectionner où les cartes sont des mots français. Chaque mot n'existe qu'en un seul exemplaire. Plus il est courant dans les livres, plus il vaut cher.

**[Jouer à la démo](https://glyph-frontend-beta.vercel.app)**, sans compte ni installation.

![Un pack ouvert : plumule, mot oublié, guéridon, recherché, et plaisir, prisé](docs/images/capture.png)

## Comment ça marche

- **Les livres font les prix.** « Maison » est un trésor, « brimborion » ne vaut presque rien. La cote d'un mot vient du nombre de fois où il apparaît dans des textes littéraires publiés après 1950.
- **Un pack par jour, trois mots.** La chance de tirer un mot prisé monte d'une carte à l'autre : 1 %, 5 %, puis 20 %.
- **Un marché entre joueurs.** Pour avoir un mot déjà pris, il faut l'acheter à son propriétaire.
- **Des duels.** Deux mots, une question : lequel revient le plus souvent ? C'est la règle du jeu, transformée en devinette.

![24 000 noms rangés du plus oublié au plus prisé, de turlupinade à maison](docs/images/dessin.png)

Chaque carte porte une lettrine : l'initiale du mot, remplie d'une mosaïque calculée à partir de ses lettres. Chaque mot a la sienne, et la garde.

## Sous le capot

```text
regles/          les règles, sans aucune dépendance
  ├── src/demo/  la démo : la partie tient dans le navigateur
  └── serveur/   le vrai jeu : Express, Prisma, PostgreSQL, Supabase Auth
src/             le site, en React
```

Le site appelle toujours les mêmes adresses, sans savoir qui répond. La démo et le serveur partagent les mêmes règles, donc une règle ne s'écrit et ne se teste qu'une fois.

## Ce qui m'a donné du mal

**Inventer une rareté.** J'ai d'abord eu l'idée à l'envers des autres jeux : rendre précieux les mots de tous les jours. Puis je suis revenu à une règle plus classique, où les mots les plus rares valaient le plus. C'était logique, et moins drôle : personne ne rêve de posséder « turlupinade ». La première idée était la bonne.

**Rendre amusant un univers strict et littéraire.** L'exemplaire unique change tout : si tu as « libellule », personne d'autre ne l'a. Le reste tient à de petites choses. Quand la dernière carte du pack cache mieux qu'un mot oublié, elle tremble avant de se retourner, deux fois plus longtemps si le mot est prisé.

**Deux clics à la même milliseconde.** Ma première version lisait le solde du joueur, puis le débitait. Entre les deux, une autre requête pouvait passer. Maintenant, la condition est dans l'écriture elle-même : « retire 100 pièces s'il en a au moins 100 ». Un test envoie dix achats en même temps et vérifie qu'un seul réussit.

## Lancer le projet

La démo n'a besoin de rien d'autre que Node 22.

```bash
npm install
npm run dev
npm test
```

<details>
<summary>Lancer le vrai serveur</summary>

Il faut une base PostgreSQL et un projet Supabase pour les comptes.

```bash
cp .env.example .env                 # le site parle au serveur
cd serveur
npm install
cp .env.example .env                 # puis remplir les valeurs
npm run tables                       # crée les tables
npm run import                       # charge les mots
npm run dev
```

</details>

## Qui a fait quoi

Projet personnel, commencé en avril 2026 et repris en décembre. L'idée et les règles sont de moi. Le code a été écrit avec Claude, d'Anthropic.

## Limites connues

- Dans la démo, les autres joueurs sont simulés.
- Le vrai serveur n'est pas hébergé en ce moment.
- Les fréquences viennent de livres publiés avant 2000 : « smartphone » n'existe pas dans le jeu.

## Crédits

Fréquences des mots : [Lexique 3.83](http://www.lexique.org), de Boris New et Christophe Pallier, sous licence CC BY-SA 4.0. Le code est sous licence MIT.
