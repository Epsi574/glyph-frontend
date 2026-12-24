# Les règles du jeu

À lire avant de changer un prix, une chance, un mot ou une action. Les chiffres se règlent dans `regles/`, ce fichier dit pourquoi ils sont là.

## La rareté

- Tout vient de la **fréquence** d'un mot, en nombre d'apparitions par million de mots.
- **La cote** (`cote` dans `regles/rarete.js`) part de 5 pièces et grimpe avec la fréquence. L'exposant 0,8 tasse les écarts : sans lui, « temps » écraserait tout. Repères : brimborion 7, libellule 16, maison 651, temps 1 236.
- **Le niveau** se donne par rang, pas par seuil : les 10 % de mots les plus courants sont prisés, les 30 % suivants recherchés, le reste oublié. Les proportions tiennent donc même si le dictionnaire change.
- Beaucoup de mots ont la même fréquence. On les départage par une empreinte, pas par ordre alphabétique, sinon les mots prisés commenceraient tous par A ou B.

## Le dictionnaire

- `dictionnaire/mots.tsv` : 24 077 noms communs, un par ligne, avec leur fréquence. Construit par `dictionnaire/construire.mjs` à partir de Lexique 3.83, à télécharger soi-même.
- On garde la fréquence dans les livres, pas celle des films. Les textes datent de 1950 à 2000 : « smartphone » n'existe pas dans le jeu.
- La fréquence du pluriel s'ajoute à celle du singulier. Les mots absents des livres sont écartés.
- `dictionnaire/mots-bloques.txt` : les mots retirés. Une étoile bloque aussi tout ce qui commence pareil. On y met les insultes, le sexe, les crimes, et les mots qui désignent des gens par leur origine, leur religion, leur orientation ou leur handicap.
- **Piège : le numéro d'un mot est son numéro de ligne.** Ajouter ou retirer un mot décale tous les suivants. Dans la démo, la partie recommence à zéro si le nombre de mots change. En ligne, la base garde l'ancienne liste, car les mots ne se chargent que dans une base vide. Pour changer la liste une fois des joueurs inscrits, il faut une migration qui retrouve les mots par leur texte, pas par leur numéro.

## Les packs

- Chances et prix dans `regles/packs.js`. Trois cartes, avec des chances de mot prisé qui montent d'une carte à l'autre.
- Le tout premier pack garantit un mot prisé en dernière carte.
- **Un pack payant vaut en moyenne moins que son prix.** Sinon, acheter et revendre créerait des pièces à l'infini. Un test le vérifie.
- S'il ne reste plus de mot libre d'un niveau, on se rabat sur le niveau en dessous.
- La journée change à minuit, heure de Paris, où que tourne le serveur.
- Suspense : la dernière carte tremble 0,9 seconde pour un mot recherché et 1,8 pour un mot prisé (`src/components/Retourner.jsx`).

## Le marché

- Le vendeur choisit son prix. Un mot mis en vente quitte sa collection, et y revient si l'annonce est annulée.
- Un prix sous la cote est signalé comme une affaire, et on peut trier les annonces ainsi.

## Les duels

- Deux mots, il faut trouver le plus courant. Réglages dans `regles/duel.js`.
- On ne prend que des mots assez connus, avec un écart de fréquence ni évident ni invisible.
- La réponse ne part jamais vers le navigateur avant que le joueur ait choisi.

## Le défi du jour

- Cinq duels par jour, les mêmes pour tout le monde, à l'adresse `/defi`. Réglages dans `regles/defi.js`.
- Il se calcule dans le navigateur à partir de la date. Les réponses y sont donc cachées mais trouvables : pour cette raison, il ne rapporte pas de pièces.
- Changer le dictionnaire ou les réglages des duels change le défi du jour en cours. Le faire plutôt juste après minuit.

## Le classement entre amis

- On crée un groupe, on envoie son lien, et chacun entre avec un prénom, sans compte. Page `/amis`, réglages dans `regles/groupes.js`.
- Une bonne réponse au défi du jour vaut un point. On additionne du lundi au dimanche, heure de Paris. À égalité, on partage la place.
- Seul le premier résultat du jour compte. Il compte aussi quand on rejoint un groupe après avoir joué.
- Quelqu'un qui n'a pas joué depuis le lundi de la semaine passée n'est plus affiché. Il revient dès qu'il rejoue.
- C'est un classement de confiance : les réponses du défi sont trouvables dans le navigateur. Il ne rapporte donc pas de pièces. Qui efface ses données redevient un inconnu et doit rejoindre avec un autre prénom, ce que le groupe voit.

## Les collections à compléter

- Dix collections, réglées dans `regles/collections.js`, avec trois paliers chacune. Les mots des thèmes sont choisis à la main dans `regles/themes.js`.
- **On demande un nombre de mots parmi beaucoup, jamais une liste exacte.** Chaque mot n'ayant qu'un propriétaire, une liste exacte ne serait finie que par un seul joueur. Un test vérifie qu'il y a au moins dix fois plus de mots que le dernier palier n'en demande.
- Deux collections ont des cases à remplir avec le mot de son choix : l'abécédaire et l'escalier. Les mots en X sont six dans tout le jeu, donc six joueurs au plus peuvent finir l'abécédaire.
- Un palier se touche une seule fois, tant qu'on possède les mots. Un mot en vente ne compte pas. Revendre ensuite ne reprend pas les pièces.
- Rythme mesuré sur 60 jours de démo : avec les packs seuls, les premiers paliers des thèmes prennent un à deux mois. En achetant au marché, une semaine ou deux.

## Les pièces

- Un joueur commence avec 150 pièces. Un jour complet en rapporte 50 : 10 avec le pack, 40 avec les duels. Il faut donc deux jours pour un pack standard, sans vendre.
- Entre joueurs, une vente déplace des pièces sans en créer.

## La démo

- `src/demo/moteur.js` joue le rôle du serveur, dans le navigateur. La partie est gardée sous la clé `glyph.demo.v1`.
- Douze joueurs simulés ont une collection, mettent des mots en vente et achètent ceux du joueur s'ils sont proposés près de leur cote.
- « Passer au lendemain » avance l'horloge de la partie, pour essayer sans attendre.
- `VITE_ROUTES=memoire` à la construction sert à intégrer la démo dans une page sans barre d'adresse.
