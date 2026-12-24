# La direction artistique

À lire avant de toucher à l'allure du jeu. Tout le style tient dans `src/index.css`, les couleurs sont en haut du fichier.

## L'esprit

- « Nippon cosy », le nom donné par Pierre au printemps 2026 : papier washi, encre de Prusse, sceau orange. Calme, littéraire, avec une touche de couleur vive.
- Fond papier `#F5EFE0`, encre `#12354E`, sceau `#F37420`, matcha `#AFD472`. Validées par Pierre, ne pas les changer sans demander.
- Deux polices, hébergées avec le site : Fraunces pour les titres et les mots, Instrument Sans pour le reste.

## Les cartes

- Trois fonds : vert pâle pour un mot oublié, orange pour un mot recherché, bleu nuit pour un mot prisé. Les valeurs sont dans `.niveau-1`, `.niveau-2` et `.niveau-3`.
- **La lettrine** : l'initiale du mot, comme en tête de chapitre, remplie d'une mosaïque calculée à partir des lettres (`src/lib/mosaique.js`). Chaque mot a la sienne et la garde : ne pas changer ce calcul, il changerait toutes les cartes.
- Les mots longs rétrécissent pour tenir sur la carte (`largeur` dans `src/components/WordCard.jsx`). Les initiales accentuées sont un peu plus petites, pour ne pas couper l'accent.

## Les écrans

- Des traits d'encre fins, des coins arrondis, peu d'ombres. Les icônes ne servent qu'aux onglets du téléphone.
- Au doigt : une zone à toucher fait au moins 44 pixels de haut. Sur téléphone, les onglets sont en bas.
- Sur téléphone, les cartes d'un pack sont l'une sous l'autre, et la suivante vient d'elle-même à l'écran.
- Les mouvements se coupent si l'appareil demande moins d'animations.

## Les textes

- On tutoie. Des phrases courtes, des mots simples, sans jargon et sans point d'exclamation inutile.
- Un message d'erreur dit ce qui se passe et quoi faire.
- Jamais de tiret cadratin.

## Les images du README

`docs/images/` : `couverture.png` (la libellule en mosaïque), `dessin.png` (la courbe des mots, de turlupinade à maison) et `capture.png` (un pack ouvert). Faites le 24 décembre 2026, hors du dépôt. À refaire si les couleurs, les noms des niveaux ou les cotes changent.
