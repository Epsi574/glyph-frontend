import { ErreurJeu } from "./erreur.js";

export const PRIX_MAX = 1_000_000;
export const OFFRES_MAX = 10; // offres en attente, par acheteur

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

// Une offre vise un mot que son propriétaire n'a pas mis en vente. Les pièces ne partent que s'il accepte.
// `enCours` : le nombre d'offres que l'acheteur a déjà en attente sur d'autres mots.
export function verifierOffre({ prix, proprietaireId, acheteurId, monnaie, enCours }) {
  if (!proprietaireId) throw new ErreurJeu("Ce mot n'est à personne, ou il est déjà en vente", 409);
  if (proprietaireId === acheteurId) throw new ErreurJeu("Ce mot est déjà à toi");
  if (monnaie < prix) throw new ErreurJeu("Il te manque des pièces", 402, `Il te manque ${prix - monnaie} pièces`);
  if (enCours >= OFFRES_MAX) throw new ErreurJeu(`Tu as déjà ${OFFRES_MAX} offres en attente. Retires-en une d'abord.`, 429);
}
