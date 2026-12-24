// Le duel : deux mots, lequel revient le plus souvent dans les livres ?
// C'est la règle du jeu, transformée en devinette.
import { ErreurJeu } from "./erreur.js";

export const DUELS_PAR_JOUR = 5;
export const GAIN_DUEL = 8;

// Des mots assez connus pour qu'on puisse deviner, et un écart ni évident ni invisible.
const FREQUENCE_MIN = 4;
const ECART = { min: 1.6, max: 12 };

export function motsDeDuel(mots) {
  return mots.filter((m) => m.frequence >= FREQUENCE_MIN);
}

export function composerDuel(candidats, hasard = Math.random) {
  const auSort = () => candidats[Math.floor(hasard() * candidats.length)];
  for (let essai = 0; essai < 500; essai++) {
    const [a, b] = [auSort(), auSort()];
    const ecart = Math.max(a.frequence, b.frequence) / Math.min(a.frequence, b.frequence);
    if (a.id !== b.id && ecart >= ECART.min && ecart <= ECART.max) return [a, b];
  }
  throw new ErreurJeu("Impossible de composer un duel", 500);
}

export function gagnantDuel([a, b]) {
  return a.frequence > b.frequence ? a : b;
}
