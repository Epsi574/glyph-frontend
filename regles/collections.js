// Les collections à compléter : réunir des mots qui ont un point commun, et toucher des pièces à chaque palier.
//
// Un mot n'a qu'un propriétaire. Une liste fixe à réunir en entier ne serait donc finie que par une seule
// personne. Ici, on demande un nombre de mots parmi beaucoup, ou une case à remplir avec le mot de son choix.
import { ErreurJeu } from "./erreur.js";
import { THEMES } from "./themes.js";

const lettres = (mot) => [...mot].length;
const sansAccent = (mot) => mot.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const suite = (debut, fin) => Array.from({ length: fin - debut + 1 }, (_, i) => String(debut + i));
const paliers = (...liste) => liste.map(([objectif, gain]) => ({ objectif, gain }));

const theme = (id, nom, description) => {
  const mots = new Set(THEMES[id]);
  return { id, nom, description, accepte: (mot) => mots.has(mot), liste: THEMES[id], paliers: paliers([2, 20], [5, 50], [10, 120]) };
};

// `caseDe` range un mot dans une case de `cases`. `accepte` dit seulement si le mot compte.
export const COLLECTIONS = [
  {
    id: "abecedaire", nom: "L'abécédaire", description: "Un mot pour chaque lettre de l'alphabet. Les accents ne comptent pas.",
    cases: [..."abcdefghijklmnopqrstuvwxyz"], caseDe: (mot) => sansAccent(mot)[0],
    paliers: paliers([10, 20], [18, 60], [26, 200]),
  },
  {
    id: "escalier", nom: "L'escalier", description: "Un mot de 3 lettres, un de 4, et ainsi de suite jusqu'à 14.",
    cases: suite(3, 14), caseDe: (mot) => String(lettres(mot)),
    paliers: paliers([6, 20], [9, 50], [12, 120]),
  },
  {
    id: "petits", nom: "Les petits mots", description: "Quatre lettres au plus.",
    accepte: (mot) => lettres(mot) <= 4, paliers: paliers([3, 15], [8, 40], [15, 80]),
  },
  {
    id: "fleuves", nom: "Les mots-fleuves", description: "Treize lettres au moins.",
    accepte: (mot) => lettres(mot) >= 13, paliers: paliers([3, 15], [8, 40], [15, 80]),
  },
  {
    id: "chapeaux", nom: "Les mots à chapeau", description: "Avec un accent circonflexe, comme « forêt ».",
    accepte: (mot) => /[âêîôû]/.test(mot), paliers: paliers([2, 15], [5, 40], [10, 90]),
  },
  {
    id: "ettes", nom: "Les ettes", description: "Ils finissent en ette, comme « noisette ».",
    accepte: (mot) => mot.endsWith("ette"), paliers: paliers([2, 15], [5, 40], [10, 90]),
  },
  theme("bestiaire", "Le bestiaire", "Des animaux, de l'abeille au zèbre."),
  theme("table", "À table", "Ce qui se mange et ce qui se boit."),
  theme("musique", "La musique", "Des instruments, des airs et ceux qui les jouent."),
  theme("jardin", "Le jardin", "Des fleurs, des arbres et de quoi s'en occuper."),
];

export function trouverCollection(id) {
  const collection = COLLECTIONS.find((c) => c.id === id);
  if (!collection) throw new ErreurJeu("Cette collection n'existe pas", 404);
  return collection;
}

const compte = (c, { mot }) => (c.cases ? c.cases.includes(c.caseDe(mot)) : c.accepte(mot));

// Les collections qu'un mot fait vraiment avancer par lui-même. Celles à cases acceptent presque tous les mots.
export const collectionsDuMot = (mot) => COLLECTIONS.filter((c) => !c.cases && compte(c, mot));

// `mots` : ce que le joueur possède. `touches` : les objectifs dont il a déjà reçu les pièces.
export function resumer(c, mots, touches = []) {
  const miens = mots.filter((m) => compte(c, m));
  const avancee = c.cases ? new Set(miens.map((m) => c.caseDe(m.mot))).size : miens.length;
  return {
    id: c.id, nom: c.nom, description: c.description, avancee,
    paliers: c.paliers.map((p) => ({
      ...p, etat: touches.includes(p.objectif) ? "touche" : avancee >= p.objectif ? "pret" : "a-venir",
    })),
  };
}

export function detailler(c, mots, touches) {
  const miens = mots.filter((m) => compte(c, m)).sort((a, b) => b.cote - a.cote);
  return {
    ...resumer(c, mots, touches),
    mots: miens,
    cases: c.cases ? c.cases.map((nom) => ({ nom, mot: miens.find((m) => c.caseDe(m.mot) === nom) || null })) : null,
  };
}

// Les annonces qui feraient avancer la collection, de la moins chère à la plus chère.
export function annoncesUtiles(c, mots, annonces, combien = 8) {
  const pleines = new Set(c.cases && mots.map((m) => c.caseDe(m.mot)));
  return annonces
    .filter(({ mot }) => compte(c, mot) && !(c.cases && pleines.has(c.caseDe(mot.mot))))
    .sort((a, b) => a.prix - b.prix)
    .slice(0, combien);
}

export function verifierPalier(c, mots, objectif) {
  const palier = c.paliers.find((p) => p.objectif === Number(objectif));
  if (!palier) throw new ErreurJeu("Ce palier n'existe pas", 404);
  if (resumer(c, mots).avancee < palier.objectif) throw new ErreurJeu("Il te manque encore des mots pour ce palier", 403);
  return palier;
}
