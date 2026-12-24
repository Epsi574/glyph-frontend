// Construit dictionnaire/mots.tsv à partir de Lexique 3.83.
//
//   1. Télécharger Lexique383.tsv sur http://www.lexique.org
//   2. node dictionnaire/construire.mjs chemin/vers/Lexique383.tsv
//
// On garde les noms communs qui apparaissent au moins une fois dans les livres,
// et on ajoute la fréquence du pluriel à celle du singulier.

import fs from "node:fs";
import { fileURLToPath } from "node:url";

const LETTRES = /^[a-zàâäéèêëîïôöùûüÿçœæ]{3,}$/;

export function lireBlocage(texte) {
  const exacts = new Set();
  const debuts = [];
  for (const ligne of texte.split("\n")) {
    const mot = ligne.trim().toLowerCase();
    if (!mot || mot.startsWith("#")) continue;
    if (mot.endsWith("*")) debuts.push(mot.slice(0, -1));
    else exacts.add(mot);
  }
  return (mot) => exacts.has(mot) || debuts.some((debut) => mot.startsWith(debut));
}

export function construire(tsv, estBloque = () => false) {
  const [entete, ...lignes] = tsv.split("\n");
  const colonnes = entete.trim().split("\t");
  const i = Object.fromEntries(
    ["ortho", "lemme", "cgram", "nombre", "freqlivres"].map((nom) => [nom, colonnes.indexOf(nom)])
  );

  const frequences = new Map();
  for (const ligne of lignes) {
    const c = ligne.split("\t");
    if (c[i.cgram] !== "NOM") continue;
    const mot = (c[i.nombre] === "p" ? c[i.lemme] : c[i.ortho])?.trim().toLowerCase();
    if (!LETTRES.test(mot) || estBloque(mot)) continue;
    frequences.set(mot, (frequences.get(mot) || 0) + (parseFloat(c[i.freqlivres]) || 0));
  }

  return [...frequences]
    .map(([mot, frequence]) => ({ mot, frequence: Math.round(frequence * 100) / 100 }))
    .filter((m) => m.frequence > 0)
    .sort((a, b) => a.mot.localeCompare(b.mot, "fr"));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const source = process.argv[2];
  if (!source) {
    console.error("Usage : node dictionnaire/construire.mjs chemin/vers/Lexique383.tsv");
    process.exit(1);
  }
  const ici = new URL("./", import.meta.url);
  const estBloque = lireBlocage(fs.readFileSync(new URL("mots-bloques.txt", ici), "utf8"));
  const mots = construire(fs.readFileSync(source, "utf8"), estBloque);
  fs.writeFileSync(new URL("mots.tsv", ici), mots.map((m) => `${m.mot}\t${m.frequence}`).join("\n") + "\n");
  console.log(`${mots.length} mots écrits dans dictionnaire/mots.tsv`);
}
