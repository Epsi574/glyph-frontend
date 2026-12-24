// Les actions du jeu, sur PostgreSQL. Les règles viennent de regles/, comme dans la démo.
//
// Deux requêtes peuvent arriver à la même milliseconde. On ne lit donc jamais une valeur pour
// décider ensuite : on écrit avec la condition dans la requête (« retire 100 pièces s'il en a
// au moins 100 ») et on regarde si une ligne a vraiment changé.

import { Prisma } from "./genere/index.js";
import { ErreurJeu } from "../regles/erreur.js";
import { composerPack, jourDe, packOffert, PACKS, statutPack, vitrineBoutique } from "../regles/packs.js";
import { lirePrix, verifierAchat } from "../regles/marche.js";
import { annoncesUtiles, COLLECTIONS, detailler, resumer, trouverCollection, verifierPalier } from "../regles/collections.js";
import { composerDuel, DUELS_PAR_JOUR, GAIN_DUEL, gagnantDuel, motsDeDuel } from "../regles/duel.js";

const entier = (valeur, defaut, max = Infinity) => Math.min(max, Math.max(1, parseInt(valeur) || defaut));

export function creerJeu(prisma) {
  let candidatsDuel = null;

  async function payer(tx, joueurId, prix) {
    const { count } = await tx.joueur.updateMany({
      where: { id: joueurId, monnaie: { gte: prix } },
      data: { monnaie: { decrement: prix } },
    });
    if (count === 0) throw new ErreurJeu("Il te manque des pièces", 402);
  }

  async function piocher(tx, niveau, dejaPris) {
    const exclus = dejaPris.length ? Prisma.sql`AND m.id NOT IN (${Prisma.join(dejaPris)})` : Prisma.empty;
    const [mot] = await tx.$queryRaw`
      SELECT m.id, m.mot, m.tier, m.categorie, m.longueur, m.frequence, m.cote
      FROM mots m
      WHERE m.tier = ${niveau}
        AND NOT EXISTS (SELECT 1 FROM inventaire i WHERE i."motId" = m.id)
        AND NOT EXISTS (SELECT 1 FROM marche v WHERE v."motId" = m.id)
        ${exclus}
      ORDER BY RANDOM()
      LIMIT 1`;
    return mot || null;
  }

  async function ouvrirPack(joueur, type) {
    const offert = type === "quotidien";
    const pack = offert ? packOffert(joueur.dernierPack) : PACKS[type];
    if (!pack || (!offert && pack.prix === 0)) throw new ErreurJeu("Ce pack n'existe pas", 404);
    const maintenant = new Date();
    if (offert) {
      const statut = statutPack(joueur.dernierPack, maintenant);
      if (!statut.disponible) throw new ErreurJeu("Tu as déjà ouvert ton pack aujourd'hui", 429, statut.prochainPack);
    }

    return prisma.$transaction(async (tx) => {
      if (offert) {
        // Ne passe que si personne n'a ouvert le pack depuis la lecture du joueur.
        const { count } = await tx.joueur.updateMany({
          where: { id: joueur.id, dernierPack: joueur.dernierPack },
          data: { dernierPack: maintenant, monnaie: { increment: pack.bonus } },
        });
        if (count === 0) throw new ErreurJeu("Tu as déjà ouvert ton pack aujourd'hui", 429);
      } else {
        await payer(tx, joueur.id, pack.prix);
      }
      const cartes = await composerPack(pack, (niveau, pris) => piocher(tx, niveau, pris));
      await tx.inventaire.createMany({ data: cartes.map((c) => ({ motId: c.id, joueurId: joueur.id, slot: c.slot })) });
      const { monnaie } = await tx.joueur.findUniqueOrThrow({ where: { id: joueur.id }, select: { monnaie: true } });
      return { succes: true, packType: type, pack: cartes, monnaie, bonusMonnaie: pack.bonus, prixPaye: pack.prix };
    });
  }

  // ---------------------------------------------------------------- collection

  async function statistiques(joueurId) {
    const lignes = await prisma.$queryRaw`
      SELECT m.tier, COUNT(*)::int AS nombre, SUM(m.cote)::int AS valeur
      FROM inventaire i JOIN mots m ON m.id = i."motId"
      WHERE i."joueurId" = ${joueurId} GROUP BY m.tier`;
    const parTier = { tier1: 0, tier2: 0, tier3: 0 };
    for (const l of lignes) parTier[`tier${l.tier}`] = l.nombre;
    return {
      total: lignes.reduce((s, l) => s + l.nombre, 0),
      parTier,
      valeur: lignes.reduce((s, l) => s + l.valeur, 0),
    };
  }

  const filtreMot = ({ tier, recherche }) => ({
    ...(Number(tier) && { tier: Number(tier) }),
    ...(recherche?.trim() && { mot: { contains: recherche.trim().toLowerCase() } }),
  });

  const possession = (p) => ({ ...p.mot, obtenuLe: p.obtenuLe, slot: p.slot });

  async function inventaire(joueur, filtres) {
    const limite = entier(filtres.limite, 50, 200);
    const page = entier(filtres.page, 1);
    const where = { joueurId: joueur.id, mot: filtreMot(filtres) };
    const orderBy = { alphabetique: { mot: { mot: "asc" } }, cote: { mot: { cote: "desc" } } }[filtres.tri] || { obtenuLe: "desc" };
    const [total, lignes, { total: totalInventaire, ...stats }] = await Promise.all([
      prisma.inventaire.count({ where }),
      prisma.inventaire.findMany({ where, orderBy, skip: (page - 1) * limite, take: limite, include: { mot: true } }),
      statistiques(joueur.id),
    ]);
    return {
      mots: lignes.map(possession),
      pagination: { page, limite, total, totalPages: Math.ceil(total / limite) },
      stats: { totalInventaire, ...stats },
    };
  }

  // ---------------------------------------------------------------- marché

  const avecDetails = { mot: true, vendeur: { select: { id: true, pseudo: true } } };
  const annonce = (v) => ({ id: v.id, prix: v.prix, dateMiseEnVente: v.date, mot: v.mot, vendeur: v.vendeur });

  async function marche(filtres) {
    const limite = entier(filtres.limite, 30, 100);
    const page = entier(filtres.page, 1);
    const where = { mot: filtreMot(filtres) };
    const total = await prisma.vente.count({ where });
    const pagination = { page, limite, total, totalPages: Math.ceil(total / limite) };

    if (filtres.tri === "affaires") {
      // Prisma ne sait pas trier sur un rapport entre deux tables.
      const ids = (await prisma.vente.findMany({ where, select: { id: true, prix: true, mot: { select: { cote: true } } } }))
        .sort((a, b) => a.prix / a.mot.cote - b.prix / b.mot.cote)
        .slice((page - 1) * limite, page * limite)
        .map((v) => v.id);
      const lignes = await prisma.vente.findMany({ where: { id: { in: ids } }, include: avecDetails });
      return { ventes: ids.map((id) => lignes.find((v) => v.id === id)).filter(Boolean).map(annonce), pagination };
    }
    const orderBy = { prix_asc: { prix: "asc" }, prix_desc: { prix: "desc" } }[filtres.tri] || { date: "desc" };
    const lignes = await prisma.vente.findMany({ where, orderBy, skip: (page - 1) * limite, take: limite, include: avecDetails });
    return { ventes: lignes.map(annonce), pagination };
  }

  async function mesVentes(joueur) {
    const lignes = await prisma.vente.findMany({ where: { vendeurId: joueur.id }, orderBy: { date: "desc" }, include: avecDetails });
    return { ventes: lignes.map(annonce) };
  }

  async function vendre(joueur, corps) {
    const prix = lirePrix(corps?.prix);
    const motId = Number(corps?.motId);
    if (!Number.isInteger(motId)) throw new ErreurJeu("Quel mot veux-tu vendre ?");
    return prisma.$transaction(async (tx) => {
      const { count } = await tx.inventaire.deleteMany({ where: { motId, joueurId: joueur.id } });
      if (count === 0) throw new ErreurJeu("Ce mot ne t'appartient pas", 403);
      const vente = await tx.vente.create({ data: { motId, vendeurId: joueur.id, prix }, include: avecDetails });
      return { succes: true, vente: annonce(vente) };
    });
  }

  async function acheter(joueur, id) {
    return prisma.$transaction(async (tx) => {
      const vente = await tx.vente.findUnique({ where: { id: Number(id) || 0 }, include: { mot: true } });
      if (!vente) throw new ErreurJeu("Cette annonce n'existe plus", 404);
      verifierAchat({ prix: vente.prix, vendeurId: vente.vendeurId, acheteurId: joueur.id, monnaie: joueur.monnaie });

      // Si deux joueurs achètent en même temps, un seul efface l'annonce.
      const { count } = await tx.vente.deleteMany({ where: { id: vente.id } });
      if (count === 0) throw new ErreurJeu("Quelqu'un vient d'acheter ce mot", 409);

      await payer(tx, joueur.id, vente.prix);
      await tx.joueur.update({ where: { id: vente.vendeurId }, data: { monnaie: { increment: vente.prix } } });
      await tx.inventaire.create({ data: { motId: vente.motId, joueurId: joueur.id } });
      await tx.transaction.create({ data: { motId: vente.motId, acheteurId: joueur.id, vendeurId: vente.vendeurId, prix: vente.prix } });
      const { monnaie } = await tx.joueur.findUniqueOrThrow({ where: { id: joueur.id }, select: { monnaie: true } });
      return { succes: true, mot: vente.mot, prixPaye: vente.prix, monnaie };
    });
  }

  async function annuler(joueur, id) {
    return prisma.$transaction(async (tx) => {
      const vente = await tx.vente.findUnique({ where: { id: Number(id) || 0 } });
      if (!vente) throw new ErreurJeu("Cette annonce n'existe plus", 404);
      if (vente.vendeurId !== joueur.id) throw new ErreurJeu("Cette annonce ne t'appartient pas", 403);
      const { count } = await tx.vente.deleteMany({ where: { id: vente.id } });
      if (count === 0) throw new ErreurJeu("Quelqu'un vient d'acheter ce mot", 409);
      await tx.inventaire.create({ data: { motId: vente.motId, joueurId: joueur.id } });
      return { succes: true };
    });
  }

  // ---------------------------------------------------------------- collections à compléter

  const motsDe = async (client, joueurId) =>
    (await client.inventaire.findMany({ where: { joueurId }, select: { mot: true } })).map((p) => p.mot);

  async function collections(joueur) {
    const [mots, touches] = await Promise.all([
      motsDe(prisma, joueur.id),
      prisma.recompense.findMany({ where: { joueurId: joueur.id } }),
    ]);
    const objectifs = (c) => touches.filter((t) => t.collection === c.id).map((t) => t.objectif);
    return { collections: COLLECTIONS.map((c) => resumer(c, mots, objectifs(c))) };
  }

  async function collection(joueur, id) {
    const c = trouverCollection(id);
    const [mots, touches, ventes] = await Promise.all([
      motsDe(prisma, joueur.id),
      prisma.recompense.findMany({ where: { joueurId: joueur.id, collection: c.id } }),
      prisma.vente.findMany({ where: { vendeurId: { not: joueur.id } }, orderBy: { date: "desc" }, take: 1000, include: avecDetails }),
    ]);
    return { ...detailler(c, mots, touches.map((t) => t.objectif)), annonces: annoncesUtiles(c, mots, ventes).map(annonce) };
  }

  async function toucherPalier(joueur, id, objectif) {
    const c = trouverCollection(id);
    return prisma.$transaction(async (tx) => {
      const palier = verifierPalier(c, await motsDe(tx, joueur.id), objectif);
      // La clé de la table n'accepte qu'une ligne par palier : un deuxième clic n'ajoute rien.
      const { count } = await tx.recompense.createMany({
        data: [{ joueurId: joueur.id, collection: c.id, objectif: palier.objectif }], skipDuplicates: true,
      });
      if (count === 0) throw new ErreurJeu("Tu as déjà touché ces pièces", 409);
      const { monnaie } = await tx.joueur.update({ where: { id: joueur.id }, data: { monnaie: { increment: palier.gain } } });
      return { succes: true, gain: palier.gain, monnaie };
    });
  }

  // ---------------------------------------------------------------- duels

  async function etatDuel(joueurId) {
    const jour = jourDe(new Date());
    await prisma.joueur.updateMany({
      where: { id: joueurId, OR: [{ duelJour: null }, { duelJour: { not: jour } }] },
      data: { duelJour: jour, duelJoues: 0, duelGagnes: 0, duelMotA: null, duelMotB: null },
    });
    let joueur = await prisma.joueur.findUniqueOrThrow({ where: { id: joueurId } });
    if (joueur.duelMotA === null && joueur.duelJoues < DUELS_PAR_JOUR) {
      candidatsDuel ||= motsDeDuel(await prisma.mot.findMany({ select: { id: true, mot: true, frequence: true } }));
      const [a, b] = composerDuel(candidatsDuel);
      await prisma.joueur.updateMany({ where: { id: joueurId, duelMotA: null }, data: { duelMotA: a.id, duelMotB: b.id } });
      joueur = await prisma.joueur.findUniqueOrThrow({ where: { id: joueurId } });
    }
    const paire = joueur.duelMotA === null ? null : await lirePaire(joueur);
    return {
      joues: joueur.duelJoues, gagnes: joueur.duelGagnes, parJour: DUELS_PAR_JOUR, gain: GAIN_DUEL,
      mots: paire && paire.map(({ id, mot }) => ({ id, mot })),
    };
  }

  async function lirePaire({ duelMotA, duelMotB }) {
    const mots = await prisma.mot.findMany({ where: { id: { in: [duelMotA, duelMotB] } } });
    return [duelMotA, duelMotB].map((id) => mots.find((m) => m.id === id));
  }

  async function repondreDuel(joueurId, motId) {
    await etatDuel(joueurId);
    const joueur = await prisma.joueur.findUniqueOrThrow({ where: { id: joueurId } });
    if (joueur.duelMotA === null) throw new ErreurJeu("Tu as joué tous tes duels du jour", 429);
    const paire = await lirePaire(joueur);
    if (!paire.some((m) => m.id === Number(motId))) throw new ErreurJeu("Ce mot n'est pas dans le duel");
    const gagnant = gagnantDuel(paire);
    const gagne = gagnant.id === Number(motId);
    const { count } = await prisma.joueur.updateMany({
      where: { id: joueurId, duelMotA: joueur.duelMotA, duelMotB: joueur.duelMotB, duelJoues: joueur.duelJoues },
      data: {
        duelMotA: null, duelMotB: null, duelJoues: { increment: 1 },
        ...(gagne && { duelGagnes: { increment: 1 }, monnaie: { increment: GAIN_DUEL } }),
      },
    });
    if (count === 0) throw new ErreurJeu("Tu as déjà répondu à ce duel", 409);
    const apres = await prisma.joueur.findUniqueOrThrow({ where: { id: joueurId } });
    return { gagne, gagnant: gagnant.id, mots: paire, monnaie: apres.monnaie, joues: apres.duelJoues, gagnes: apres.duelGagnes };
  }

  // ---------------------------------------------------------------- recherche et profils

  async function rechercher(texte) {
    const q = (texte || "").trim().toLowerCase();
    if (q.length < 2) throw new ErreurJeu("Écris au moins deux lettres");
    const include = {
      inventaire: { include: { joueur: { select: { pseudo: true } } } },
      vente: { include: { vendeur: { select: { pseudo: true } } } },
    };
    const [exact, similaires] = await Promise.all([
      prisma.mot.findUnique({ where: { mot: q }, include }),
      prisma.mot.findMany({ where: { mot: { contains: q, not: q } }, orderBy: { cote: "desc" }, take: 10, include }),
    ]);
    const decrire = ({ inventaire: p, vente: v, ...m }) => {
      if (v) return { ...m, statut: "en vente", proprietaire: v.vendeur.pseudo, enVente: { id: v.id, prix: v.prix } };
      if (p) return { ...m, statut: "possédé", proprietaire: p.joueur.pseudo, depuisLe: p.obtenuLe };
      return { ...m, statut: "libre", proprietaire: null };
    };
    return { exact: exact && decrire(exact), similaires: similaires.map(decrire) };
  }

  async function profil(pseudo) {
    const joueur = await prisma.joueur.findUnique({ where: { pseudo }, select: { id: true, pseudo: true, dateInscription: true } });
    if (!joueur) throw new ErreurJeu("Joueur introuvable", 404);
    const lire = (orderBy, take) => prisma.inventaire.findMany({ where: { joueurId: joueur.id }, orderBy, take, include: { mot: true } });
    const [{ total, ...stats }, enVente, vitrine, recents] = await Promise.all([
      statistiques(joueur.id),
      prisma.vente.count({ where: { vendeurId: joueur.id } }),
      lire({ mot: { cote: "desc" } }, 10),
      lire({ obtenuLe: "desc" }, 5),
    ]);
    return {
      joueur: { pseudo: joueur.pseudo, dateInscription: joueur.dateInscription },
      stats: { totalMots: total, ...stats, enVente },
      vitrine: vitrine.map(possession),
      acquisitionsRecentes: recents.map(possession),
    };
  }

  return {
    ouvrirPack, inventaire, marche, mesVentes, vendre, acheter, annuler, collections, collection, toucherPalier, etatDuel, repondreDuel, rechercher, profil,
    statutPack: (joueur) => ({ ...statutPack(joueur.dernierPack), monnaie: joueur.monnaie }),
    boutique: (joueur) => ({ packs: vitrineBoutique(), monnaie: joueur.monnaie }),
  };
}
