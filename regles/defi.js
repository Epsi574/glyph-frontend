// Le défi du jour : cinq duels, les mêmes pour tout le monde.
// Tout se calcule à partir de la date, sans serveur : le même jour donne les mêmes mots partout.
import { composerDuel, motsDeDuel } from "./duel.js";
import { empreinte } from "./rarete.js";

export const DUELS_DU_DEFI = 5;
const PREMIER_JOUR = "2026-12-24";

// Un jour s'écrit « 2026-12-24 », comme le rend jourDe.
export function numeroDefi(jour) {
  return Math.round((Date.parse(jour) - Date.parse(PREMIER_JOUR)) / (24 * 3600 * 1000)) + 1;
}

// Un hasard qui donne toujours la même suite pour la même graine.
export function hasardDe(graine) {
  let tour = 0;
  return () => empreinte(`${graine}/${tour++}`) / 2 ** 32;
}

const ecart = ([a, b]) => Math.max(a.frequence, b.frequence) / Math.min(a.frequence, b.frequence);

// Du plus facile au plus serré, et jamais deux fois le même mot.
export function composerDefi(mots, jour) {
  const hasard = hasardDe(`defi/${jour}`);
  let candidats = motsDeDuel(mots);
  const duels = [];
  while (duels.length < DUELS_DU_DEFI) {
    const paire = composerDuel(candidats, hasard);
    candidats = candidats.filter((m) => !paire.includes(m));
    duels.push(paire);
  }
  return duels.sort((x, y) => ecart(y) - ecart(x));
}

// Le message à partager. Il ne dit aucun mot, pour ne pas gâcher le défi des autres.
export function texteDefi(jour, reponses, adresse) {
  const justes = reponses.filter(Boolean).length;
  return `Glyph, défi n° ${numeroDefi(jour)} : ${justes}/${reponses.length}\n${reponses.map((r) => (r ? "🟩" : "⬜")).join("")}\n${adresse}`;
}
