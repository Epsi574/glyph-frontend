// Le défi du jour se joue sans compte et sans serveur, dans la démo comme en ligne.
// Les réponses du jour restent dans le navigateur.
import tsv from "../../dictionnaire/mots.tsv?raw";
import { composerDefi } from "../../regles/defi.js";
import { lireDictionnaire } from "../../regles/rarete.js";

const CLE = "glyph.defi.v1";
const mots = lireDictionnaire(tsv);

export const duelsDu = (jour) => composerDefi(mots, jour);

export function lireReponses(jour) {
  try {
    const garde = JSON.parse(localStorage.getItem(CLE));
    return garde?.jour === jour ? garde.reponses : [];
  } catch {
    return [];
  }
}

export function garderReponses(jour, reponses) {
  try { localStorage.setItem(CLE, JSON.stringify({ jour, reponses })); } catch { /* navigation privée : le défi se rejoue */ }
}
