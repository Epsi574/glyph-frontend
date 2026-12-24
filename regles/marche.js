import { ErreurJeu } from "./erreur.js";

export const PRIX_MAX = 1_000_000;

export function lirePrix(valeur) {
  const prix = Number(valeur);
  if (!Number.isInteger(prix) || prix < 1 || prix > PRIX_MAX) {
    throw new ErreurJeu("Le prix doit être un nombre entier, entre 1 et 1 000 000 de pièces");
  }
  return prix;
}

export function verifierAchat({ prix, vendeurId, acheteurId, monnaie }) {
  if (vendeurId === acheteurId) throw new ErreurJeu("Tu ne peux pas acheter ton propre mot");
  if (monnaie < prix) {
    throw new ErreurJeu("Il te manque des pièces", 402, `Il te manque ${prix - monnaie} pièces`);
  }
}
