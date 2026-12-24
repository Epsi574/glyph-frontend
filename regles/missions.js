// Les missions du jour : trois petits objectifs, les mêmes pour tout le monde, tirés de la date.
// Une aux duels, une sur la collection, une sur le pack ou le marché. Aucune ne dépend de la présence d'autres joueurs.
import { ErreurJeu } from "./erreur.js";
import { hasardDe } from "./defi.js";
import { sansAccent } from "./lots.js";

export const GAIN_MISSION = 10;

const LETTRES = [..."cpasmbredtfg"];
const LONGUEURS = [5, 6, 7, 8, 9, 10];
const AU_CHOIX = {
  duels: [
    { id: "gagner-3", texte: "Gagne 3 duels", objectif: 3, compter: (f) => f.duelGagnes },
    { id: "gagner-4", texte: "Gagne 4 duels", objectif: 4, compter: (f) => f.duelGagnes },
    { id: "jouer-5", texte: "Joue tes 5 duels", objectif: 5, compter: (f) => f.duelJoues },
  ],
  collection: [
    ...LETTRES.map((l) => ({
      id: `lettre-${l}`, texte: `Aie dans ta collection un mot qui commence par ${l.toUpperCase()}`, objectif: 1,
      compter: (f) => f.mots.filter((m) => sansAccent(m)[0] === l).length,
    })),
    ...LONGUEURS.map((n) => ({
      id: `longueur-${n}`, texte: `Aie dans ta collection un mot de ${n} lettres`, objectif: 1,
      compter: (f) => f.mots.filter((m) => [...m].length === n).length,
    })),
  ],
  sortie: [
    { id: "pack", texte: "Ouvre ton pack du jour", objectif: 1, compter: (f) => Number(f.packOuvert) },
    { id: "vente", texte: "Mets un mot en vente", objectif: 1, compter: (f) => Number(f.misEnVente) },
  ],
};

export function missionsDuJour(jour) {
  const hasard = hasardDe(`missions/${jour}`);
  return Object.values(AU_CHOIX).map((liste) => liste[Math.floor(hasard() * liste.length)]);
}

// `faits` : { duelJoues, duelGagnes, packOuvert, misEnVente } pour aujourd'hui, et `mots`, les mots possédés.
export function etatMissions(jour, faits, touchees = []) {
  return missionsDuJour(jour).map(({ id, texte, objectif, compter }) => {
    const avancee = Math.min(objectif, compter(faits));
    return { id, texte, objectif, avancee, gain: GAIN_MISSION, etat: touchees.includes(id) ? "touchee" : avancee >= objectif ? "prete" : "en-cours" };
  });
}

export function verifierMission(jour, faits, id) {
  const mission = etatMissions(jour, faits).find((m) => m.id === id);
  if (!mission) throw new ErreurJeu("Cette mission n'est pas au programme aujourd'hui", 404);
  if (mission.etat !== "prete") throw new ErreurJeu("Cette mission n'est pas encore finie", 403);
  return mission;
}
