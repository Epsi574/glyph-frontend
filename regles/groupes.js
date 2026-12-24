// Le classement entre amis : on additionne les bonnes réponses au défi du jour, du lundi au dimanche.
import { DUELS_DU_DEFI } from "./defi.js";
import { ErreurJeu } from "./erreur.js";

export const AMIS_MAX = 30; // par groupe
export const GROUPES_MAX = 10; // par personne

const UN_JOUR = 24 * 3600 * 1000;
const decaler = (jour, n) => new Date(Date.parse(jour) + n * UN_JOUR).toISOString().slice(0, 10);

// Les sept jours de la semaine d'un jour donné. `recul` vaut 1 pour la semaine d'avant.
export function semaineDe(jour, recul = 0) {
  const depuisLundi = (new Date(jour).getUTCDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => decaler(jour, i - depuisLundi - 7 * recul));
}

export function lireNom(texte, quoi) {
  const nom = typeof texte === "string" ? texte.normalize("NFC").replace(/[\p{C}\s]+/gu, " ").trim() : "";
  if (nom.length < 2 || nom.length > 20) throw new ErreurJeu(`${quoi} doit faire de 2 à 20 caractères`);
  return nom;
}

export function compterJustes(reponses) {
  if (!Array.isArray(reponses) || reponses.length !== DUELS_DU_DEFI || reponses.some((r) => typeof r !== "boolean")) {
    throw new ErreurJeu("Termine le défi du jour pour envoyer ton résultat");
  }
  return reponses.filter(Boolean).length;
}

const total = (scores, jours) => jours.reduce((s, j) => s + (scores[j] ?? 0), 0);

// `membres` : [{ pseudo, arrivee, moi, scores: { "2026-12-24": 4 } }], où `arrivee` est un jour.
// À égalité de points, on partage la place. Qui n'a pas joué depuis deux semaines n'apparaît plus.
export function classerAmis(membres, jour) {
  const jours = semaineDe(jour);
  const avant = semaineDe(jour, 1);
  const lignes = membres
    .filter((m) => m.moi || m.arrivee >= avant[0] || [...avant, ...jours].some((j) => m.scores[j] !== undefined))
    .map((m) => ({ pseudo: m.pseudo, moi: !!m.moi, points: total(m.scores, jours), jours: jours.map((j) => m.scores[j] ?? null) }))
    .sort((a, b) => b.points - a.points || a.pseudo.localeCompare(b.pseudo, "fr"));
  for (const l of lignes) l.place = 1 + lignes.filter((x) => x.points > l.points).length;

  const passes = membres.map((m) => ({ pseudo: m.pseudo, points: total(m.scores, avant) }));
  const points = Math.max(0, ...passes.map((p) => p.points));
  const gagnants = points > 0 ? passes.filter((p) => p.points === points).map((p) => p.pseudo) : [];
  return { jours, lignes, semainePassee: gagnants.length ? { gagnants, points } : null };
}
