import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { COLLECTIONS, annoncesUtiles, collectionsDuMot, detailler, resumer, trouverCollection, verifierPalier } from "../regles/collections.js";
import { lireDictionnaire } from "../regles/rarete.js";
import { creerMoteur } from "../src/demo/moteur.js";

const mots = lireDictionnaire(fs.readFileSync(new URL("../dictionnaire/mots.tsv", import.meta.url), "utf8"));
const parMot = new Map(mots.map((m) => [m.mot, m]));
const prendre = (...noms) => noms.map((n) => ({ ...parMot.get(n), cote: 1 }));

test("les mots des collections à thème existent tous dans le jeu, une seule fois", () => {
  for (const { id, liste } of COLLECTIONS.filter((c) => c.liste)) {
    assert.deepEqual(liste.filter((m) => !parMot.has(m)), [], id);
    assert.equal(new Set(liste).size, liste.length, id);
  }
});

test("chaque collection peut être finie par plusieurs joueurs", () => {
  for (const c of COLLECTIONS) {
    const dernier = c.paliers.at(-1).objectif;
    if (c.cases) {
      assert.equal(dernier, c.cases.length);
      for (const nom of c.cases) assert.ok(mots.filter((m) => c.caseDe(m.mot) === nom).length >= 5, `${c.id} ${nom}`);
    } else {
      assert.ok(resumer(c, mots).avancee >= dernier * 10, c.id);
    }
  }
});

test("une case ne compte qu'une fois, et ignore les accents", () => {
  const c = trouverCollection("abecedaire");
  const miens = prendre("école", "eau", "zèbre");
  assert.equal(resumer(c, miens).avancee, 2);
  assert.equal(detailler(c, miens).cases.filter((x) => x.mot).map((x) => x.nom).join(""), "ez");
  const annonces = prendre("étoile", "maison").map((mot, i) => ({ mot, prix: i }));
  assert.deepEqual(annoncesUtiles(c, miens, annonces).map((v) => v.mot.mot), ["maison"]);
});

test("un palier s'ouvre au bon nombre de mots", () => {
  const c = trouverCollection("bestiaire");
  assert.throws(() => verifierPalier(c, prendre("abeille", "maison"), 2), { statut: 403 });
  assert.throws(() => verifierPalier(c, prendre("abeille", "zèbre"), 3), { statut: 404 });
  assert.equal(verifierPalier(c, prendre("abeille", "zèbre"), 2).gain, 20);
  assert.throws(() => trouverCollection("rien"), { statut: 404 });
  assert.deepEqual(collectionsDuMot(parMot.get("belette")).map((x) => x.id), ["ettes", "bestiaire"]);
});

test("dans la démo, un palier se touche une seule fois, même après une vente ou dans une ancienne partie", async () => {
  let sauvegarde = null;
  const ouvrir = () => creerMoteur({ mots, lire: () => sauvegarde, ecrire: (t) => (sauvegarde = t), horloge: () => Date.parse("2026-12-24T10:00:00Z") });
  await ouvrir()("POST", "/api/demo/recommencer");
  const partie = JSON.parse(sauvegarde);
  delete partie.recompenses;
  for (const m of prendre("abeille", "zèbre")) {
    partie.ventes = partie.ventes.filter((v) => v.motId !== m.id);
    partie.possessions[m.id] = ["moi", 0];
  }
  sauvegarde = JSON.stringify(partie);

  const requete = ouvrir();
  const toucher = (objectif) => requete("POST", "/api/collections/bestiaire/toucher", { objectif });
  assert.equal((await requete("GET", "/api/collections/bestiaire")).paliers[0].etat, "pret");
  await assert.rejects(() => toucher(5), { statut: 403 });
  assert.equal((await toucher(2)).monnaie, 170);
  await assert.rejects(() => toucher(2), { statut: 409 });
  await requete("POST", "/api/marche/vendre", { motId: parMot.get("zèbre").id, prix: 5 });
  const { collections } = await requete("GET", "/api/collections");
  const bestiaire = collections.find((c) => c.id === "bestiaire");
  assert.deepEqual([bestiaire.avancee, bestiaire.paliers[0].etat], [1, "touche"]);
});
