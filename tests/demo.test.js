import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { lireDictionnaire } from "../regles/rarete.js";
import { creerMoteur } from "../src/demo/moteur.js";

const mots = lireDictionnaire(fs.readFileSync(new URL("../dictionnaire/mots.tsv", import.meta.url), "utf8"));

function partie() {
  const etat = { sauvegarde: null, heure: Date.parse("2026-12-24T10:00:00Z") };
  const ouvrir = () => creerMoteur({ mots, lire: () => etat.sauvegarde, ecrire: (t) => (etat.sauvegarde = t), horloge: () => etat.heure });
  return { etat, ouvrir, requete: ouvrir() };
}

test("un seul pack par jour, et la partie survit à un rechargement", async () => {
  const { ouvrir, requete } = partie();
  const { pack, monnaie } = await requete("POST", "/api/pack/ouvrir");
  assert.deepEqual(pack.map((m) => m.tier), [1, 2, 3], "le pack de bienvenue finit par un mot prisé");
  assert.equal(monnaie, 160);
  await assert.rejects(() => requete("POST", "/api/pack/ouvrir"), { statut: 429 });

  const apres = ouvrir();
  const { mots: inventaire } = await apres("GET", "/api/inventaire");
  assert.deepEqual(inventaire.map((m) => m.mot).sort(), pack.map((m) => m.mot).sort());

  await apres("POST", "/api/demo/lendemain");
  assert.equal((await apres("GET", "/api/pack/status")).disponible, true);
});

test("un mot n'a jamais deux propriétaires", async () => {
  const { etat, requete } = partie();
  for (let jour = 0; jour < 40; jour++) {
    await requete("POST", "/api/pack/ouvrir");
    const { ventes } = await requete("GET", "/api/marche?tri=prix_asc&limite=3");
    for (const v of ventes) await requete("POST", `/api/marche/acheter/${v.id}`).catch(() => {});
    const { mots: miens } = await requete("GET", "/api/inventaire?limite=200");
    if (miens.length > 5) await requete("POST", "/api/marche/vendre", { motId: miens[0].id, prix: miens[0].cote });
    etat.heure += 5 * 60 * 1000;
    await requete("POST", "/api/demo/lendemain");
  }
  const { possessions, ventes, monnaie } = JSON.parse(etat.sauvegarde);
  const enVente = ventes.map((v) => v.motId);
  assert.equal(new Set(enVente).size, enVente.length);
  assert.ok(enVente.every((id) => !possessions[id]));
  assert.ok(monnaie >= 0);
});

test("acheter puis revendre déplace le mot et les pièces", async () => {
  const { requete } = partie();
  const { ventes } = await requete("GET", "/api/marche?tri=prix_asc");
  const vente = ventes[0];
  const achat = await requete("POST", `/api/marche/acheter/${vente.id}`);
  assert.equal(achat.monnaie, 150 - vente.prix);
  await assert.rejects(() => requete("POST", `/api/marche/acheter/${vente.id}`), { statut: 404 });

  await requete("POST", "/api/marche/vendre", { motId: vente.mot.id, prix: 999999 });
  assert.equal((await requete("GET", "/api/inventaire")).mots.length, 0);
  const { ventes: miennes } = await requete("GET", "/api/marche/mes-ventes");
  await assert.rejects(() => requete("POST", `/api/marche/acheter/${miennes[0].id}`), /ton propre mot/);
  await requete("DELETE", `/api/marche/annuler/${miennes[0].id}`);
  assert.equal((await requete("GET", "/api/inventaire")).mots[0].mot, vente.mot.mot);
});

test("un mot vendu à sa cote finit par trouver preneur", async () => {
  const { etat, requete } = partie();
  const { pack } = await requete("POST", "/api/pack/ouvrir");
  await requete("POST", "/api/marche/vendre", { motId: pack[0].id, prix: 1 });
  etat.heure += 60 * 1000;
  const { nouvelles, monnaie } = await requete("GET", "/api/demo/nouvelles");
  assert.equal(nouvelles.length, 1);
  assert.equal(monnaie, 161);
});

test("cinq duels par jour, sans jamais montrer la réponse à l'avance", async () => {
  const { requete } = partie();
  for (let i = 0; i < 5; i++) {
    const duel = await requete("GET", "/api/duel");
    assert.deepEqual(Object.keys(duel.mots[0]).sort(), ["id", "mot"]);
    assert.deepEqual((await requete("GET", "/api/duel")).mots, duel.mots);
    await requete("POST", "/api/duel", { motId: duel.mots[0].id });
  }
  assert.equal((await requete("GET", "/api/duel")).mots, null);
  await assert.rejects(() => requete("POST", "/api/duel", { motId: 1 }), { statut: 429 });
});
