// La règle au cœur de Glyph : plus un mot est courant dans les livres, plus il vaut cher.
// Tout le monde veut « temps » ou « maison ». Personne ne se bat pour « turlupinade ».

export const NIVEAUX = { 1: "oublié", 2: "recherché", 3: "prisé" };

// Part du dictionnaire dans chaque niveau, en partant des mots les plus courants.
// Le reste, 60 %, ce sont les mots oubliés.
export const PARTS = { prise: 0.1, recherche: 0.3 };

// Prix de référence d'un mot, en pièces. La fréquence est donnée par million de mots.
export function cote(frequence) {
  return Math.round(5 + 4 * Math.pow(Math.max(0, frequence), 0.8));
}

// Beaucoup de mots ont exactement la même fréquence. Les départager par ordre
// alphabétique remplirait les mots prisés de A et de B : on utilise une empreinte.
export function empreinte(mot) {
  let h = 2166136261;
  for (let i = 0; i < mot.length; i++) {
    h ^= mot.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return (h ^ (h >>> 16)) >>> 0;
}

// Ajoute à chaque mot son niveau (1, 2 ou 3) et sa cote. L'ordre reçu est conservé.
export function classer(mots) {
  const parRang = [...mots].sort(
    (a, b) => b.frequence - a.frequence || empreinte(a.mot) - empreinte(b.mot)
  );
  const finPrises = Math.floor(mots.length * PARTS.prise);
  const finRecherches = Math.floor(mots.length * (PARTS.prise + PARTS.recherche));
  const niveaux = new Map(
    parRang.map((m, rang) => [m.mot, rang < finPrises ? 3 : rang < finRecherches ? 2 : 1])
  );
  return mots.map((m) => ({ ...m, tier: niveaux.get(m.mot), cote: cote(m.frequence) }));
}

// Lit dictionnaire/mots.tsv. L'identifiant d'un mot est son numéro de ligne.
export function lireDictionnaire(tsv) {
  return tsv
    .trim()
    .split("\n")
    .map((ligne, i) => {
      const [mot, frequence] = ligne.split("\t");
      return { id: i + 1, mot, frequence: Number(frequence), longueur: [...mot].length, categorie: "nom" };
    });
}
