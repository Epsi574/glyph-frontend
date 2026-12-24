// Ces tests ont besoin d'une base PostgreSQL réservée aux tests, car ils la vident :
// DATABASE_URL_TEST=postgresql://... npm test
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { creerApp } from "../app.mjs";
import { creerComptes } from "../comptes.mjs";
import { creerPrisma } from "../prisma.mjs";
import { importer } from "../importer.mjs";
import { jourDe } from "../../regles/packs.js";

const url = process.env.DATABASE_URL_TEST;
const options = { skip: !url && "DATABASE_URL_TEST n'est pas défini" };

let prisma, serveur, adresse;

// Chaque joueur garde son cookie, comme dans un navigateur.
const cookies = {};
const ids = {};

async function appeler(joueur, methode, chemin, corps, entetes) {
  const r = await fetch(adresse + chemin, {
    method: methode,
    headers: { "Content-Type": "application/json", Origin: adresse, ...(cookies[joueur] && { Cookie: cookies[joueur] }), ...entetes },
    body: corps && JSON.stringify(corps),
  });
  const recus = r.headers.getSetCookie();
  if (joueur && recus.length) cookies[joueur] = recus.map((c) => c.split(";")[0]).join("; ");
  return { statut: r.status, recus, ...(await r.json()) };
}
const inscrire = (nom, plus) => appeler(nom, "POST", "/api/auth/sign-up/email", { email: `${nom}@test.fr`, password: "motdepasse", name: nom, ...plus });
const enMemeTemps = (n, action) => Promise.all(Array.from({ length: n }, (_, i) => action(i)));
const monnaie = async (nom) => (await prisma.joueur.findUniqueOrThrow({ where: { id: ids[nom] } })).monnaie;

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
  const comptes = creerComptes({ prisma, secret: "un secret réservé aux tests, assez long", hotes: ["127.0.0.1:*"] });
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
  await prisma.participant.deleteMany();
  await prisma.groupe.deleteMany();
  await prisma.essais.deleteMany();
  for (const nom of ["ana", "bob", "cleo"]) {
    delete cookies[nom];
    const r = await inscrire(nom);
    assert.equal(r.statut, 200);
    ids[nom] = r.user.id;
    await prisma.essais.deleteMany();
  }
});

test("un compte : inscription, déconnexion, connexion", options, async () => {
  const { joueur } = await appeler("ana", "GET", "/api/moi");
  assert.deepEqual([joueur.pseudo, joueur.monnaie], ["ana", 150]);
  assert.equal((await appeler("ana", "POST", "/api/auth/sign-out", {})).statut, 200);
  assert.equal((await appeler("ana", "GET", "/api/moi")).joueur, null);
  assert.equal((await appeler("ana", "GET", "/api/inventaire")).statut, 401);

  const essai = (password) => appeler("ana", "POST", "/api/auth/sign-in/email", { email: "ana@test.fr", password });
  assert.equal((await essai("mauvais mot de passe")).statut, 401);
  const bon = await essai("motdepasse");
  assert.equal(bon.statut, 200);
  assert.match(bon.recus.join(), /HttpOnly; SameSite=Lax/);
  assert.equal((await appeler("ana", "GET", "/api/moi")).joueur.pseudo, "ana");
});

test("une inscription ne choisit que son pseudo, son mail et son mot de passe", options, async () => {
  assert.equal((await inscrire("dan", { password: "court" })).statut, 400);
  assert.equal((await inscrire("dan", { name: "da n" })).code, "PSEUDO");
  assert.equal((await inscrire("dan", { name: "ana" })).statut, 409);
  assert.equal((await inscrire("dan", { email: "ana@test.fr" })).statut, 422);
  assert.equal((await inscrire("riche", { monnaie: 99999, id: "riche", mailVerifie: true })).statut, 200);
  const riche = await prisma.joueur.findUnique({ where: { pseudo: "riche" } });
  assert.deepEqual([riche.monnaie, riche.mailVerifie], [150, false]);
  assert.notEqual(riche.id, "riche");
});

test("trois inscriptions en même temps avec le même pseudo : un seul joueur", options, async () => {
  const reponses = await enMemeTemps(3, (i) => inscrire("eve", { email: `eve${i}@test.fr` }));
  assert.equal(reponses.filter((r) => r.statut === 200).length, 1);
  assert.equal(await prisma.joueur.count({ where: { email: { startsWith: "eve" } } }), 1);
});

test("deviner un mot de passe est vite bloqué, et un autre site ne peut pas se connecter", options, async () => {
  const essai = (entetes) => appeler(null, "POST", "/api/auth/sign-in/email", { email: "bob@test.fr", password: "au hasard" }, entetes);
  const statuts = [];
  for (let i = 0; i < 7; i++) statuts.push((await essai()).statut);
  assert.deepEqual(statuts, [401, 401, 401, 401, 401, 429, 429]);
  await prisma.essais.deleteMany();
  assert.equal((await essai({ Origin: "https://ailleurs.example", Cookie: cookies.bob })).statut, 403);
  assert.equal((await appeler("bob", "POST", "/api/auth/update-user", { name: "ana2" })).statut, 404);
});

test("sans connexion, on peut regarder mais pas jouer", options, async () => {
  assert.equal((await appeler(null, "GET", "/api/marche")).statut, 200);
  assert.equal((await appeler(null, "POST", "/api/pack/ouvrir")).statut, 401);
});

test("dix clics en même temps n'ouvrent qu'un seul pack du jour", options, async () => {
  const reponses = await enMemeTemps(10, () => appeler("ana", "POST", "/api/pack/ouvrir"));
  assert.equal(reponses.filter((r) => r.statut === 200).length, 1);
  assert.equal(await prisma.inventaire.count({ where: { joueurId: ids.ana } }), 3);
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
  const { duelJoues, duelGagnes } = await prisma.joueur.findUniqueOrThrow({ where: { id: ids.ana } });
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

const defi = (nom, justes, jour = jourDe(Date.now())) =>
  appeler(nom, "POST", "/api/defi", { jour, reponses: [0, 1, 2, 3, 4].map((i) => i < justes) });

test("un groupe d'amis : créer, inviter, jouer, se classer, quitter", options, async () => {
  for (const nom of ["lea", "max", "tom"]) delete cookies[nom]; // aucun n'a de compte
  assert.equal((await defi("lea", 5)).garde, false, "sans groupe, rien n'est gardé");
  const cree = await appeler("lea", "POST", "/api/groupes", { nom: "Les cousins", pseudo: "Léa" });
  assert.equal(cree.statut, 200);
  assert.match(cree.recus.join(), /HttpOnly; SameSite=Lax/);
  const lien = `/api/groupes/${cree.code}`;

  const invite = await appeler("max", "GET", lien);
  assert.deepEqual([invite.membre, invite.nom, invite.taille, invite.lignes], [false, "Les cousins", 1, undefined]);
  assert.equal((await appeler("max", "POST", `${lien}/rejoindre`, { pseudo: "LÉA" })).statut, 409);
  assert.equal((await appeler("max", "POST", `${lien}/rejoindre`, { pseudo: "Max" })).statut, 200);
  assert.equal((await appeler("max", "POST", `${lien}/rejoindre`, { pseudo: "Max" })).statut, 200, "revenir par le lien ne gêne pas");

  assert.equal((await defi("lea", 3)).garde, true);
  await defi("lea", 5);
  await enMemeTemps(5, () => defi("max", 4));
  const { groupes } = await appeler("lea", "GET", "/api/groupes");
  assert.deepEqual(groupes[0].lignes.map((l) => [l.place, l.pseudo, l.points, l.moi]), [[1, "Max", 4, false], [2, "Léa", 3, true]]);
  assert.equal((await defi("lea", 5, "2026-01-01")).statut, 409);
  assert.equal((await appeler("lea", "POST", "/api/defi")).statut, 400);

  await appeler("lea", "DELETE", lien);
  assert.equal((await appeler("max", "GET", lien)).lignes.length, 1);
  await appeler("tom", "DELETE", lien);
  assert.equal((await appeler("max", "GET", lien)).lignes.length, 1, "on ne quitte que pour soi");
  await appeler("max", "DELETE", lien);
  assert.equal((await appeler("max", "GET", lien)).statut, 404, "un groupe vide disparaît");
});

test("un groupe ne dépasse pas trente personnes, et les essais en rafale sont bloqués", options, async () => {
  delete cookies.lea;
  const { code } = await appeler("lea", "POST", "/api/groupes", { nom: "Foule", pseudo: "Léa" });
  const { id } = await prisma.groupe.findUniqueOrThrow({ where: { code } });
  for (let i = 0; i < 27; i++) {
    await prisma.participant.create({ data: { id: `p${i}`, cle: `c${i}`, membres: { create: { groupeId: id, pseudo: `p${i}`, pseudoCle: `p${i}` } } } });
  }
  const statuts = (await enMemeTemps(10, (i) => appeler(null, "POST", `/api/groupes/${code}/rejoindre`, { pseudo: `ami${i}` }))).map((r) => r.statut);
  assert.equal(statuts.filter((s) => s === 200).length, 2);
  assert.equal(await prisma.membre.count({ where: { groupeId: id } }), 30);
  const suite = await enMemeTemps(12, () => appeler(null, "POST", "/api/groupes", { nom: "Encore", pseudo: "Moi" }));
  assert.equal(suite.filter((r) => r.statut === 200).length, 9, "vingt essais par heure en tout");
  assert.equal(suite.filter((r) => r.statut === 429).length, 3);
});

test("une offre : proposer, changer de prix, accepter une seule fois", options, async () => {
  const { pack } = await appeler("ana", "POST", "/api/pack/ouvrir");
  const motId = pack[2].id;
  const offrir = (qui, prix) => appeler(qui, "POST", "/api/offres", { motId, prix });
  assert.equal((await offrir("ana", 10)).statut, 400, "pas sur son propre mot");
  assert.equal((await offrir("bob", 151)).statut, 402);
  const premiere = await offrir("bob", 100);
  const seconde = await offrir("bob", 40);
  assert.equal((await offrir("cleo", 30)).statut, 200);
  const accepter = (qui, id) => appeler(qui, "POST", `/api/offres/${id}/accepter`);
  assert.equal((await accepter("ana", premiere.offre.id)).statut, 404, "l'ancien prix ne vaut plus");
  assert.equal((await accepter("bob", seconde.offre.id)).statut, 403);
  assert.equal((await accepter("cleo", seconde.offre.id)).statut, 403);

  const { recues } = await appeler("ana", "GET", "/api/offres");
  assert.deepEqual(recues.map((o) => [o.acheteur, o.prix]), [["cleo", 30], ["bob", 40]]);
  // Dix clics, partagés entre les deux offres : un seul acheteur l'emporte.
  const reponses = await enMemeTemps(10, (i) => accepter("ana", recues[i % 2].id));
  const gagnees = reponses.filter((r) => r.statut === 200);
  assert.equal(gagnees.length, 1);
  assert.ok(reponses.every((r) => r.statut < 500));
  assert.equal(await monnaie("ana"), 160 + gagnees[0].prix);
  assert.equal((await monnaie("ana")) + (await monnaie("bob")) + (await monnaie("cleo")), 160 + 150 + 150);
  assert.equal(await prisma.offre.count(), 0, "les autres offres sur ce mot disparaissent");
  const { echanges } = await appeler("ana", "GET", "/api/offres");
  assert.deepEqual([echanges.length, echanges[0].achat, echanges[0].mot.id], [1, false, motId]);
});

test("une offre s'efface : refus, retrait, mise en vente, acheteur sans pièces", options, async () => {
  const { pack } = await appeler("ana", "POST", "/api/pack/ouvrir");
  const offrir = async (i, prix) => (await appeler("bob", "POST", "/api/offres", { motId: pack[i].id, prix })).offre;
  const refusee = await offrir(0, 5);
  assert.equal((await appeler("cleo", "DELETE", `/api/offres/${refusee.id}`)).statut, 404, "pas l'affaire de cleo");
  assert.equal((await appeler("ana", "DELETE", `/api/offres/${refusee.id}`)).statut, 200);
  const retiree = await offrir(0, 5);
  assert.equal((await appeler("bob", "DELETE", `/api/offres/${retiree.id}`)).statut, 200);

  const chere = await offrir(1, 150);
  await appeler("bob", "POST", "/api/pack/acheter/standard");
  assert.equal((await appeler("ana", "POST", `/api/offres/${chere.id}/accepter`)).statut, 409);
  assert.equal(await prisma.inventaire.count({ where: { motId: pack[1].id, joueurId: ids.ana } }), 1);
  assert.equal(await monnaie("ana"), 160);

  await appeler("ana", "POST", "/api/marche/vendre", { motId: pack[1].id, prix: 10 });
  assert.equal(await prisma.offre.count(), 0);
  assert.equal((await appeler("bob", "POST", "/api/offres", { motId: pack[1].id, prix: 5 })).statut, 409, "déjà en vente");
});

test("pas plus de dix offres en attente, et dix clics n'en font qu'une", options, async () => {
  const mots = await prisma.mot.findMany({ take: 11 });
  await prisma.inventaire.createMany({ data: mots.map((m) => ({ motId: m.id, joueurId: ids.ana })) });
  const offrir = (i) => appeler("bob", "POST", "/api/offres", { motId: mots[i].id, prix: 1 });
  const clics = await enMemeTemps(10, () => offrir(0));
  assert.ok(clics.every((r) => [200, 409].includes(r.statut)));
  assert.equal(await prisma.offre.count(), 1);
  for (let i = 1; i < 10; i++) assert.equal((await offrir(i)).statut, 200);
  assert.equal((await offrir(10)).statut, 429);
  assert.equal((await offrir(0)).statut, 200, "changer un prix reste possible");
});

test("vendre un lot au jeu : dix clics, un seul paiement, et les mots redeviennent libres", options, async () => {
  const mots = await prisma.mot.findMany({ where: { mot: { endsWith: "ette" } }, take: 6 });
  await prisma.inventaire.createMany({ data: mots.map((m, i) => ({ motId: m.id, joueurId: i < 5 ? ids.ana : ids.bob })) });
  const motIds = mots.slice(0, 5).map((m) => m.id);
  const { lots } = await appeler("ana", "GET", "/api/lots");
  assert.equal(lots[0].mots.length, 5);
  const vendre = (liste) => appeler("ana", "POST", "/api/lots", { motIds: liste });
  assert.equal((await vendre([...motIds.slice(0, 4), mots[5].id])).statut, 403, "pas avec le mot d'un autre");
  assert.equal(await prisma.inventaire.count({ where: { joueurId: ids.ana } }), 5, "un refus ne prend rien");
  assert.equal((await vendre(motIds.slice(0, 4))).statut, 400);
  const reponses = await enMemeTemps(10, () => vendre(motIds));
  assert.deepEqual(reponses.map((r) => r.statut).sort(), [200, ...Array(9).fill(403)]);
  assert.equal(await monnaie("ana"), 150 + mots.slice(0, 5).reduce((s, m) => s + m.cote, 0));
  assert.equal(await prisma.inventaire.count({ where: { motId: { in: motIds } } }), 0);
});

test("les missions du jour : à finir d'abord, et payées une seule fois", options, async () => {
  const lire = async () => (await appeler("ana", "GET", "/api/missions")).missions;
  const debut = await lire();
  assert.deepEqual(debut.map((m) => m.etat), Array(3).fill("en-cours"));
  assert.equal((await appeler("ana", "POST", `/api/missions/${debut[0].id}`)).statut, 403);
  await prisma.joueur.update({ where: { id: ids.ana }, data: { duelJour: jourDe(Date.now()), duelJoues: 5, duelGagnes: 5 } });
  assert.equal((await lire())[0].etat, "prete");
  const reponses = await enMemeTemps(10, () => appeler("ana", "POST", `/api/missions/${debut[0].id}`));
  assert.deepEqual(reponses.map((r) => r.statut).sort(), [200, ...Array(9).fill(409)]);
  assert.equal(await monnaie("ana"), 160);
  assert.equal((await lire())[0].etat, "touchee");
  await prisma.joueur.update({ where: { id: ids.ana }, data: { duelJour: "2020-01-01" } });
  assert.equal((await appeler("ana", "POST", `/api/missions/${debut[0].id}`)).statut, 403, "les duels d'hier ne comptent pas");
});
