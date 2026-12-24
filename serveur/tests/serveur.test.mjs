// Ces tests ont besoin d'une base PostgreSQL réservée aux tests, car ils la vident :
// DATABASE_URL_TEST=postgresql://... npm test
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { creerApp } from "../app.mjs";
import { creerPrisma } from "../prisma.mjs";
import { importer } from "../importer.mjs";

const url = process.env.DATABASE_URL_TEST;
const options = { skip: !url && "DATABASE_URL_TEST n'est pas défini" };

let prisma, serveur, adresse;

const comptes = {
  identifier: async (jeton) => ({ id: jeton }),
  inscrire: async (email) => ({ utilisateur: { id: email.split("@")[0] }, session: null }),
};

async function appeler(joueur, methode, chemin, corps) {
  const r = await fetch(adresse + chemin, {
    method: methode,
    headers: { "Content-Type": "application/json", ...(joueur && { Authorization: `Bearer ${joueur}` }) },
    body: corps && JSON.stringify(corps),
  });
  return { statut: r.status, ...(await r.json()) };
}
const enMemeTemps = (n, action) => Promise.all(Array.from({ length: n }, (_, i) => action(i)));
const monnaie = async (id) => (await prisma.joueur.findUniqueOrThrow({ where: { id } })).monnaie;

before(async () => {
  if (!url) return;
  prisma = creerPrisma(url);
  const [{ tables }] = await prisma.$queryRaw`SELECT to_regclass('public.mots') IS NOT NULL AS tables`;
  if (!tables) {
    const dossier = new URL("../prisma/migrations/", import.meta.url);
    for (const nom of fs.readdirSync(dossier).filter((n) => !n.includes(".")).sort()) {
      const sql = fs.readFileSync(new URL(`${nom}/migration.sql`, dossier), "utf8");
      for (const ordre of sql.split(/;\s*\n/).filter((o) => o.trim())) await prisma.$executeRawUnsafe(ordre);
    }
  }
  await importer(prisma);
  serveur = creerApp({ prisma, comptes }).listen(0);
  adresse = `http://127.0.0.1:${serveur.address().port}`;
});

after(async () => {
  serveur?.close();
  await prisma?.$disconnect();
});

beforeEach(async () => {
  if (!url) return;
  await prisma.joueur.deleteMany();
  for (const nom of ["ana", "bob", "cleo"]) {
    const r = await appeler(null, "POST", "/api/auth/register", { email: `${nom}@test.fr`, password: "motdepasse", pseudo: nom });
    assert.equal(r.statut, 201);
  }
});

test("sans connexion, on peut regarder mais pas jouer", options, async () => {
  assert.equal((await appeler(null, "GET", "/api/marche")).statut, 200);
  assert.equal((await appeler(null, "POST", "/api/pack/ouvrir")).statut, 401);
});

test("dix clics en même temps n'ouvrent qu'un seul pack du jour", options, async () => {
  const reponses = await enMemeTemps(10, () => appeler("ana", "POST", "/api/pack/ouvrir"));
  assert.equal(reponses.filter((r) => r.statut === 200).length, 1);
  assert.equal(await prisma.inventaire.count({ where: { joueurId: "ana" } }), 3);
  assert.equal(await monnaie("ana"), 160);
});

test("dix achats en même temps ne dépensent pas des pièces qu'on n'a pas", options, async () => {
  const reponses = await enMemeTemps(10, () => appeler("ana", "POST", "/api/pack/acheter/standard"));
  assert.equal(reponses.filter((r) => r.statut === 200).length, 1);
  assert.ok(reponses.filter((r) => r.statut !== 200).every((r) => r.statut === 402));
  assert.equal(await monnaie("ana"), 50);
});

test("deux joueurs sur la même annonce : un seul l'emporte, aucune pièce ne se perd", options, async () => {
  const { pack } = await appeler("ana", "POST", "/api/pack/ouvrir");
  const { vente } = await appeler("ana", "POST", "/api/marche/vendre", { motId: pack[0].id, prix: 60 });
  const reponses = await Promise.all(["bob", "cleo"].map((qui) => appeler(qui, "POST", `/api/marche/acheter/${vente.id}`)));
  assert.equal(reponses.filter((r) => r.statut === 200).length, 1);
  assert.equal((await monnaie("ana")) + (await monnaie("bob")) + (await monnaie("cleo")), 160 + 150 + 150);
  assert.equal(await prisma.vente.count(), 0);
  assert.equal(await prisma.inventaire.count({ where: { motId: pack[0].id } }), 1);
});

test("on ne vend pas deux fois le même mot, ni celui d'un autre", options, async () => {
  const { pack } = await appeler("ana", "POST", "/api/pack/ouvrir");
  const corps = { motId: pack[1].id, prix: 12 };
  assert.equal((await appeler("bob", "POST", "/api/marche/vendre", corps)).statut, 403);
  const reponses = await enMemeTemps(5, () => appeler("ana", "POST", "/api/marche/vendre", corps));
  assert.equal(reponses.filter((r) => r.statut === 200).length, 1);
  assert.equal((await appeler("ana", "POST", "/api/marche/vendre", { motId: pack[2].id, prix: -5 })).statut, 400);
});

test("répondre dix fois au même duel ne paie qu'une fois", options, async () => {
  const { mots } = await appeler("ana", "GET", "/api/duel");
  assert.deepEqual(Object.keys(mots[0]).sort(), ["id", "mot"], "la réponse ne doit pas fuiter");
  const vrais = await prisma.mot.findMany({ where: { id: { in: mots.map((m) => m.id) } }, orderBy: { frequence: "desc" } });
  const reponses = await enMemeTemps(10, () => appeler("ana", "POST", "/api/duel", { motId: vrais[0].id }));
  const joues = reponses.filter((r) => r.statut === 200).length;
  const { duelJoues, duelGagnes } = await prisma.joueur.findUniqueOrThrow({ where: { id: "ana" } });
  assert.ok(joues >= 1);
  assert.equal(duelJoues, joues);
  assert.equal(await monnaie("ana"), 150 + duelGagnes * 8);
});

test("les listes, la recherche et les profils répondent comme dans la démo", options, async () => {
  const { pack } = await appeler("ana", "POST", "/api/pack/ouvrir");
  const collection = await appeler("ana", "GET", "/api/inventaire?tri=cote");
  assert.equal(collection.stats.totalInventaire, 3);
  assert.equal(collection.stats.valeur, pack.reduce((s, m) => s + m.cote, 0));
  assert.equal(collection.mots[0].tier, 3);

  await appeler("ana", "POST", "/api/marche/vendre", { motId: pack[0].id, prix: 1 });
  await appeler("ana", "POST", "/api/marche/vendre", { motId: pack[2].id, prix: 90000 });
  const { ventes } = await appeler(null, "GET", "/api/marche?tri=affaires");
  assert.deepEqual(ventes.map((v) => v.prix), [1, 90000]);
  assert.equal(ventes[0].vendeur.pseudo, "ana");

  const { exact } = await appeler(null, "GET", `/api/mots/recherche?q=${encodeURIComponent(pack[2].mot)}`);
  assert.equal(exact.statut, "en vente");
  const { stats } = await appeler(null, "GET", "/api/profil/ana");
  assert.deepEqual([stats.totalMots, stats.enVente], [1, 2]);
  assert.equal((await appeler(null, "GET", "/api/profil/personne")).statut, 404);
});
