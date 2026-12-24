import { ErreurJeu } from "./erreur.js";

// Pour chaque carte, la chance de tomber sur un mot oublié (1), recherché (2) ou prisé (3).
export const PACKS = {
  quotidien: {
    nom: "Pack du jour",
    description: "Trois mots offerts, une fois par jour.",
    prix: 0,
    bonus: 10,
    cartes: [
      { nom: "quotidien", chances: { 1: 0.9, 2: 0.09, 3: 0.01 } },
      { nom: "decouverte", chances: { 1: 0.65, 2: 0.3, 3: 0.05 } },
      { nom: "privilege", chances: { 1: 0.35, 2: 0.45, 3: 0.2 } },
    ],
  },
  // Le tout premier pack d'un joueur : sa dernière carte est toujours un mot prisé.
  bienvenue: {
    nom: "Pack de bienvenue",
    description: "Trois mots offerts pour commencer, dont un prisé.",
    prix: 0,
    bonus: 10,
    cartes: [
      { nom: "quotidien", chances: { 1: 1, 2: 0, 3: 0 } },
      { nom: "decouverte", chances: { 1: 0, 2: 1, 3: 0 } },
      { nom: "privilege", chances: { 1: 0, 2: 0, 3: 1 } },
    ],
  },
  standard: {
    nom: "Pack standard",
    description: "Trois mots, avec de meilleures chances.",
    prix: 100,
    bonus: 0,
    cartes: [
      { nom: "quotidien", chances: { 1: 0.7, 2: 0.25, 3: 0.05 } },
      { nom: "decouverte", chances: { 1: 0.45, 2: 0.4, 3: 0.15 } },
      { nom: "privilege", chances: { 1: 0.2, 2: 0.45, 3: 0.35 } },
    ],
  },
  premium: {
    nom: "Pack prisé",
    description: "Trois mots, dont souvent un mot prisé.",
    prix: 200,
    bonus: 0,
    cartes: [
      { nom: "quotidien", chances: { 1: 0.4, 2: 0.4, 3: 0.2 } },
      { nom: "decouverte", chances: { 1: 0.2, 2: 0.4, 3: 0.4 } },
      { nom: "privilege", chances: { 1: 0.05, 2: 0.35, 3: 0.6 } },
    ],
  },
};

// Le pack offert auquel un joueur a droit, selon qu'il en a déjà ouvert un ou non.
export const packOffert = (dernierPack) => (dernierPack ? PACKS.quotidien : PACKS.bienvenue);

export function tirerNiveau(chances, hasard = Math.random) {
  const tirage = hasard();
  if (tirage < chances[3]) return 3;
  if (tirage < chances[3] + chances[2]) return 2;
  return 1;
}

// `piocher(niveau, dejaPris)` rend un mot libre de ce niveau, ou null s'il n'en reste pas.
// Le serveur pioche dans PostgreSQL, la démo dans la mémoire du navigateur.
export async function composerPack(pack, piocher, hasard = Math.random) {
  const cartes = [];
  const dejaPris = [];
  for (const [i, carte] of pack.cartes.entries()) {
    const voulu = tirerNiveau(carte.chances, hasard);
    let mot = null;
    for (let niveau = voulu; niveau >= 1 && !mot; niveau--) mot = await piocher(niveau, dejaPris);
    if (!mot) continue;
    dejaPris.push(mot.id);
    cartes.push({ ...mot, slot: i + 1, slotNom: carte.nom });
  }
  if (cartes.length === 0) throw new ErreurJeu("Il ne reste plus aucun mot libre", 409);
  return cartes;
}

export function vitrineBoutique() {
  return Object.entries(PACKS)
    .filter(([, pack]) => pack.prix > 0)
    .map(([type, pack]) => ({
      type,
      nom: pack.nom,
      description: pack.description,
      prix: pack.prix,
      slots: pack.cartes.map((carte, i) => ({
        slot: i + 1,
        nom: carte.nom,
        chanceTier2: Math.round(carte.chances[2] * 100),
        chanceTier3: Math.round(carte.chances[3] * 100),
      })),
    }));
}

// La journée de jeu change à minuit, heure de Paris, où que tourne le serveur.
const DATE_PARIS = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" });
const HEURE_PARIS = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris", hour: "numeric", minute: "numeric", hourCycle: "h23",
});

export const jourDe = (date) => DATE_PARIS.format(new Date(date));

export function statutPack(dernierPack, maintenant = new Date()) {
  if (!dernierPack || jourDe(dernierPack) !== jourDe(maintenant)) {
    return { disponible: true, prochainPack: null };
  }
  const parts = Object.fromEntries(HEURE_PARIS.formatToParts(maintenant).map((p) => [p.type, Number(p.value)]));
  const reste = 24 * 60 - (parts.hour * 60 + parts.minute);
  return { disponible: false, prochainPack: `${Math.floor(reste / 60)} h ${String(reste % 60).padStart(2, "0")}` };
}
