// Le classement entre amis. Il a besoin du vrai serveur, même quand on joue à la démo :
// il ne passe donc pas par api.js. Un cookie reconnaît le navigateur, sans compte.
import { DUELS_DU_DEFI } from "../../regles/defi.js";
import { jourDe } from "../../regles/packs.js";
import { lireReponses } from "./reponses.js";
import { requete } from "./serveur.js";

// Envoie le défi du jour s'il est fini. Le serveur ne garde que le premier résultat.
async function envoyerDefi() {
  const jour = jourDe(Date.now());
  const reponses = lireReponses(jour);
  if (reponses.length === DUELS_DU_DEFI) await requete("POST", "/api/defi", { jour, reponses });
}

export async function mesGroupes() {
  await envoyerDefi();
  return (await requete("GET", "/api/groupes")).groupes;
}

export async function voirGroupe(code) {
  await envoyerDefi();
  return requete("GET", `/api/groupes/${encodeURIComponent(code)}`);
}

export const creerGroupe = (nom, pseudo) => requete("POST", "/api/groupes", { nom, pseudo });
export const rejoindreGroupe = (code, pseudo) => requete("POST", `/api/groupes/${encodeURIComponent(code)}/rejoindre`, { pseudo });
export const quitterGroupe = (code) => requete("DELETE", `/api/groupes/${encodeURIComponent(code)}`);
