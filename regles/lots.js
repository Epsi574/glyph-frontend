// Revendre des mots au jeu, mais seulement par lots de cinq qui ont un point commun.
// Une revente mot par mot serait trop facile : ici, il faut choisir ses mots, en garder, en échanger.
// Les mots vendus redeviennent libres et peuvent ressortir dans un pack.
import { ErreurJeu } from "./erreur.js";

export const TAILLE_LOT = 5;

export const sansAccent = (mot) => mot.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// `part` : ce que le jeu paie, en part de la cote. Une rime est environ deux fois plus longue à réunir qu'une lettre.
// Ne jamais dépasser 1 : un pack payant vaut moins que son prix, et acheter pour revendre créerait des pièces à l'infini.
export const GENRES = {
  rime: { part: 1, cle: (mot) => sansAccent(mot).slice(-3), accepte: (mot) => [...mot].length > 3 },
  lettre: { part: 0.75, cle: (mot) => sansAccent(mot)[0], accepte: () => true },
};

export const prixLot = (genre, mots) => Math.floor(GENRES[genre].part * mots.reduce((s, m) => s + m.cote, 0));

// Tous les lots possibles ou bien commencés, les plus avancés d'abord, leurs mots du moins cher au plus cher.
export function preparerLots(mots) {
  return Object.entries(GENRES).flatMap(([genre, { part, cle, accepte }]) => {
    const groupes = new Map();
    for (const m of mots) if (accepte(m.mot)) groupes.set(cle(m.mot), [...(groupes.get(cle(m.mot)) || []), m]);
    return [...groupes].filter(([, g]) => g.length >= 2)
      .map(([nom, g]) => ({ genre, cle: nom, part, mots: g.sort((a, b) => a.cote - b.cote || a.id - b.id) }));
  }).sort((a, b) => b.mots.length - a.mots.length || b.part - a.part);
}

export function lireLot(motIds) {
  const ids = Array.isArray(motIds) ? [...new Set(motIds.map(Number))] : [];
  if (ids.length !== TAILLE_LOT || !ids.every(Number.isInteger)) throw new ErreurJeu(`Un lot, c'est ${TAILLE_LOT} mots différents`);
  return ids;
}

// Rend le genre le mieux payé qui convient aux cinq mots.
export function evaluerLot(mots) {
  const genre = Object.keys(GENRES).find((g) => mots.every((m) => GENRES[g].accepte(m.mot) && GENRES[g].cle(m.mot) === GENRES[g].cle(mots[0].mot)));
  if (!genre) throw new ErreurJeu("Ces mots n'ont ni la même première lettre, ni la même fin");
  return { genre, prix: prixLot(genre, mots) };
}
