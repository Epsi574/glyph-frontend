// Le défi du jour se joue sans compte et sans serveur, dans la démo comme en ligne.
import tsv from "../../dictionnaire/mots.tsv?raw";
import { composerDefi } from "../../regles/defi.js";
import { lireDictionnaire } from "../../regles/rarete.js";

const mots = lireDictionnaire(tsv);

export const duelsDu = (jour) => composerDefi(mots, jour);
