import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { classer, cote, lireDictionnaire } from "../regles/rarete.js";
import { PACKS, composerPack, statutPack, tirerNiveau } from "../regles/packs.js";
import { composerDuel, gagnantDuel, motsDeDuel } from "../regles/duel.js";
import { composerDefi, numeroDefi, texteDefi } from "../regles/defi.js";
import { classerAmis, compterJustes, lireNom, semaineDe } from "../regles/groupes.js";
import { lirePrix, verifierAchat } from "../regles/marche.js";
import { TAILLE_LOT, evaluerLot, lireLot, preparerLots } from "../regles/lots.js";
import { etatMissions, missionsDuJour, verifierMission } from "../regles/missions.js";
import { construire, lireBlocage } from "../dictionnaire/construire.mjs";

const lire = (chemin) => fs.readFileSync(new URL(chemin, import.meta.url), "utf8");
const mots = classer(lireDictionnaire(lire("../dictionnaire/mots.tsv")));
const trouver = (mot) => mots.find((m) => m.mot === mot);

function hasardFixe(graine = 1) {
  let a = graine;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test("plus un mot est courant, plus il vaut cher", () => {
  assert.equal(trouver("maison").tier, 3);
  assert.equal(trouver("libellule").tier, 2);
  assert.equal(trouver("brimborion").tier, 1);
  assert.ok(trouver("maison").cote > trouver("libellule").cote);
  assert.ok(trouver("libellule").cote > trouver("brimborion").cote);
  assert.ok(cote(10) > cote(8));
});

test("un mot prisé est toujours au moins aussi courant qu'un mot recherché", () => {
  const frequences = (tier) => mots.filter((m) => m.tier === tier).map((m) => m.frequence);
  assert.ok(Math.min(...frequences(3)) >= Math.max(...frequences(2)));
  assert.ok(Math.min(...frequences(2)) >= Math.max(...frequences(1)));
});

test("à fréquence égale, l'ordre alphabétique n'avantage personne", () => {
  const exAequo = Array.from({ length: 1000 }, (_, i) => ({ mot: `mot${String(i).padStart(4, "0")}`, frequence: 1 }));
  const rangs = classer(exAequo).map((m, i) => (m.tier === 3 ? i : -1)).filter((i) => i >= 0);
  assert.equal(rangs.length, 100);
  const moyenne = rangs.reduce((a, b) => a + b, 0) / rangs.length;
  assert.ok(Math.abs(moyenne - 500) < 120, `rang moyen ${moyenne}`);
});

test("le dictionnaire ajoute le pluriel au singulier et respecte le blocage", () => {
  const tsv = [
    "ortho\tlemme\tcgram\tnombre\tfreqlivres",
    "nuage\tnuage\tNOM\ts\t30",
    "nuages\tnuage\tNOM\tp\t40.5",
    "manger\tmanger\tVER\t\t90",
    "routeur\trouteur\tNOM\ts\t0",
    "affreux\taffreux\tNOM\ts\t2",
    "affreusement\taffreusement\tNOM\ts\t2",
  ].join("\n");
  assert.deepEqual(construire(tsv, lireBlocage("# commentaire\naffreu*\n")), [{ mot: "nuage", frequence: 70.5 }]);
});

test("les chances d'un pack font bien 100 %", () => {
  for (const pack of Object.values(PACKS)) {
    for (const { chances } of pack.cartes) {
      assert.ok(Math.abs(chances[1] + chances[2] + chances[3] - 1) < 1e-9);
    }
  }
});

test("sur beaucoup de tirages, les niveaux sortent aux chances annoncées", () => {
  const hasard = hasardFixe(7);
  const chances = PACKS.quotidien.cartes[2].chances;
  const compte = { 1: 0, 2: 0, 3: 0 };
  for (let i = 0; i < 40000; i++) compte[tirerNiveau(chances, hasard)]++;
  for (const niveau of [1, 2, 3]) assert.ok(Math.abs(compte[niveau] / 40000 - chances[niveau]) < 0.01);
});

test("un pack ne contient jamais deux fois le même mot, et se rabat sur le niveau en dessous", async () => {
  const reserve = { 3: [], 2: [{ id: 1, tier: 2 }], 1: [{ id: 2, tier: 1 }, { id: 3, tier: 1 }] };
  const piocher = (niveau, pris) => reserve[niveau].find((m) => !pris.includes(m.id)) || null;
  const cartes = await composerPack(PACKS.premium, piocher, () => 0);
  assert.deepEqual(cartes.map((c) => c.id), [1, 2, 3]);
  await assert.rejects(() => composerPack(PACKS.premium, () => null), /plus aucun mot/);
});

test("acheter des packs pour les revendre ne rapporte pas d'argent", () => {
  const moyenne = (tier) => {
    const cotes = mots.filter((m) => m.tier === tier).map((m) => m.cote);
    return cotes.reduce((a, b) => a + b, 0) / cotes.length;
  };
  const parNiveau = { 1: moyenne(1), 2: moyenne(2), 3: moyenne(3) };
  for (const pack of [PACKS.standard, PACKS.premium]) {
    const valeur = pack.cartes.reduce(
      (total, { chances }) => total + [1, 2, 3].reduce((s, n) => s + chances[n] * parNiveau[n], 0), 0
    );
    assert.ok(valeur < pack.prix, `${pack.nom} : ${valeur.toFixed(0)} pièces pour ${pack.prix}`);
  }
});

test("le pack du jour revient à minuit, heure de Paris", () => {
  const soir = new Date("2026-12-24T22:30:00Z"); // 23 h 30 à Paris
  assert.equal(statutPack(null, soir).disponible, true);
  assert.deepEqual(statutPack(new Date("2026-12-24T08:00:00Z"), soir), { disponible: false, prochainPack: "0 h 30" });
  assert.equal(statutPack(soir, new Date("2026-12-24T23:01:00Z")).disponible, true);
});

test("un duel oppose deux mots connus, et le plus courant gagne", () => {
  const hasard = hasardFixe(3);
  const candidats = motsDeDuel(mots);
  for (let i = 0; i < 200; i++) {
    const duel = composerDuel(candidats, hasard);
    const gagnant = gagnantDuel(duel);
    const perdant = duel.find((m) => m !== gagnant);
    assert.ok(gagnant.frequence / perdant.frequence >= 1.6);
    assert.ok(perdant.frequence >= 4);
  }
});

test("le marché refuse les prix absurdes, l'achat à crédit et l'achat à soi-même", () => {
  assert.equal(lirePrix("50"), 50);
  for (const mauvais of ["", 0, -3, 2.5, "abc", 1_000_001, null]) assert.throws(() => lirePrix(mauvais));
  assert.throws(() => verifierAchat({ prix: 10, vendeurId: "a", acheteurId: "a", monnaie: 99 }), /ton propre mot/);
  assert.throws(() => verifierAchat({ prix: 10, vendeurId: "a", acheteurId: "b", monnaie: 9 }), /manque/);
  verifierAchat({ prix: 10, vendeurId: "a", acheteurId: "b", monnaie: 10 });
});

test("le défi du jour est le même pour tout le monde et change chaque jour", () => {
  const noms = (jour) => composerDefi(mots, jour).map((paire) => paire.map((m) => m.mot).join(" ou "));
  assert.deepEqual(noms("2026-12-25"), noms("2026-12-25"));
  assert.notDeepEqual(noms("2026-12-25"), noms("2026-12-26"));

  const debut = Date.parse("2026-12-24");
  for (let i = 0; i < 400; i++) {
    const duels = composerDefi(mots, new Date(debut + i * 24 * 3600 * 1000).toISOString().slice(0, 10));
    assert.equal(new Set(duels.flat().map((m) => m.id)).size, 10, "cinq duels, dix mots différents");
    const ecarts = duels.map(([a, b]) => Math.max(a.frequence / b.frequence, b.frequence / a.frequence));
    assert.ok(ecarts.every((e, n) => n === 0 || e <= ecarts[n - 1]), "du plus facile au plus serré");
  }
});

test("le résultat du défi se partage sans dévoiler les mots", () => {
  assert.equal(numeroDefi("2026-12-24"), 1);
  assert.equal(numeroDefi("2027-03-29"), 96, "le changement d'heure ne décale rien");
  assert.equal(
    texteDefi("2026-12-25", [true, true, false, true, true], "https://exemple.fr/defi"),
    "Glyph, défi n° 2 : 4/5\n🟩🟩⬜🟩🟩\nhttps://exemple.fr/defi"
  );
});

test("la semaine du classement va du lundi au dimanche", () => {
  const semaine = ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"];
  for (const jour of semaine) assert.deepEqual(semaineDe(jour), semaine);
  assert.equal(semaineDe("2026-12-28")[0], "2026-12-28");
  assert.equal(semaineDe("2027-01-01", 1)[0], "2026-12-21", "la semaine d'avant, à cheval sur deux années");
});

test("le classement additionne la semaine, partage les places et oublie les absents", () => {
  const { lignes, semainePassee } = classerAmis([
    { pseudo: "Zoé", arrivee: "2026-12-01", scores: { "2026-12-21": 5, "2026-12-24": 3, "2026-12-18": 5 } },
    { pseudo: "Ana", arrivee: "2026-12-01", scores: { "2026-12-22": 4, "2026-12-23": 4 } },
    { pseudo: "Bob", arrivee: "2026-12-24", scores: {} },
    { pseudo: "Zéro", arrivee: "2026-12-01", scores: { "2026-12-24": 0 }, moi: true },
    { pseudo: "Parti", arrivee: "2026-11-01", scores: { "2026-12-13": 5 } },
  ], "2026-12-24");
  assert.deepEqual(lignes.map((l) => [l.place, l.pseudo, l.points]), [[1, "Ana", 8], [1, "Zoé", 8], [3, "Bob", 0], [3, "Zéro", 0]]);
  assert.deepEqual(lignes[3].jours, [null, null, null, 0, null, null, null], "zéro n'est pas une absence");
  assert.deepEqual(semainePassee, { gagnants: ["Zoé"], points: 5 });
});

test("un prénom est nettoyé, un résultat doit être complet", () => {
  assert.equal(lireNom("  Jean \n  Paul ", "Ton prénom"), "Jean Paul");
  for (const mauvais of ["", " a ", "x".repeat(21), null, 12]) assert.throws(() => lireNom(mauvais, "Ton prénom"));
  assert.equal(compterJustes([true, false, true, true, false]), 3);
  for (const mauvais of [null, [true], [1, 1, 1, 1, 1], Array(6).fill(true)]) assert.throws(() => compterJustes(mauvais));
});

test("le jeu n'achète que cinq mots qui vont ensemble, jamais au-dessus de leur cote", () => {
  const lot = (...noms) => noms.map(trouver);
  const rime = lot("maison", "raison", "saison", "prison", "poison");
  const somme = rime.reduce((s, m) => s + m.cote, 0);
  assert.deepEqual(evaluerLot(rime), { genre: "rime", prix: somme });
  const lettre = lot("étoile", "enfant", "école", "eau", "escalier"); // é et e, c'est pareil
  assert.deepEqual(evaluerLot(lettre), { genre: "lettre", prix: Math.floor(0.75 * lettre.reduce((s, m) => s + m.cote, 0)) });
  assert.throws(() => evaluerLot(lot("maison", "raison", "saison", "prison", "eau")), /ni la même/);
  assert.throws(() => lireLot([1, 2, 3, 4, 4]), /5 mots différents/);
  assert.throws(() => lireLot("12345"), /5 mots différents/);
  const [premier] = preparerLots([...rime, ...lettre.slice(0, 3)]);
  assert.deepEqual([premier.genre, premier.cle, premier.mots.length], ["rime", "son", TAILLE_LOT]);
});

test("trois missions par jour, les mêmes pour tous, et différentes d'un jour à l'autre", () => {
  const ids = (jour) => missionsDuJour(jour).map((m) => m.id).join();
  assert.equal(ids("2026-12-25"), ids("2026-12-25"));
  const jours = Array.from({ length: 28 }, (_, i) => ids(`2027-02-${String(i + 1).padStart(2, "0")}`));
  assert.ok(new Set(jours).size > 15);
  const rien = { mots: [], duelJoues: 0, duelGagnes: 0, packOuvert: false, misEnVente: false };
  const tout = { mots: mots.map((m) => m.mot), duelJoues: 5, duelGagnes: 5, packOuvert: true, misEnVente: true };
  assert.deepEqual(etatMissions("2026-12-25", rien).map((m) => m.etat), Array(3).fill("en-cours"));
  assert.deepEqual(etatMissions("2026-12-25", tout).map((m) => m.etat), Array(3).fill("prete"));
  const [{ id }] = missionsDuJour("2026-12-25");
  assert.throws(() => verifierMission("2026-12-25", rien, id), { statut: 403 });
  assert.throws(() => verifierMission("2026-12-25", tout, "inconnue"), { statut: 404 });
});
