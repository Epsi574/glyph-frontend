import tsv from "../../dictionnaire/mots.tsv?raw";
import { lireDictionnaire } from "../../regles/rarete.js";
import { ApiError } from "../lib/api";
import { creerMoteur } from "./moteur.js";

const CLE = "glyph.demo.v1";

// Le stockage peut être refusé (navigation privée, page intégrée) : on joue alors sans sauvegarde.
const lire = () => { try { return localStorage.getItem(CLE); } catch { return null; } };
const ecrire = (texte) => { try { localStorage.setItem(CLE, texte); } catch { /* tant pis */ } };

const moteur = creerMoteur({ mots: lireDictionnaire(tsv), lire, ecrire });

export async function requete(methode, chemin, corps) {
  try {
    return await moteur(methode, chemin, corps);
  } catch (e) {
    throw e.statut ? new ApiError(e.message, e.statut, { detail: e.detail }) : e;
  }
}
