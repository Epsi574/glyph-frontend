// Les actions du jeu, sur PostgreSQL. Les règles viennent de regles/, comme dans la démo.
//
// Deux requêtes peuvent arriver à la même milliseconde. On ne lit donc jamais une valeur pour
// décider ensuite : on écrit avec la condition dans la requête (« retire 100 pièces s'il en a
// au moins 100 ») et on regarde si une ligne a vraiment changé.

import { Prisma } from "./genere/index.js";
import { ErreurJeu } from "../regles/erreur.js";
import { composerPack, jourDe, packOffert, PACKS, statutPack, vitrineBoutique } from "../regles/packs.js";
import { lirePrix, verifierAchat, verifierOffre } from "../regles/marche.js";
import { evaluerLot, lireLot, preparerLots } from "../regles/lots.js";
import { etatMissions, verifierMission } from "../regles/missions.js";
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

  // ---------------------------------------------------------------- offres

  const detailsOffre = {
    acheteur: { select: { pseudo: true } },
    possession: { include: { mot: true, joueur: { select: { pseudo: true } } } },
  };
  const offre = (o) => ({
    id: o.id, prix: o.prix, date: o.date, mot: o.possession.mot, acheteur: o.acheteur.pseudo, vendeur: o.possession.joueur.pseudo,
  });

  async function offres(joueur) {
    const lire = (where) => prisma.offre.findMany({ where, orderBy: { date: "desc" }, take: 100, include: detailsOffre });
    const [recues, envoyees, echanges] = await Promise.all([
      lire({ possession: { joueurId: joueur.id } }),
      lire({ acheteurId: joueur.id }),
      prisma.transaction.findMany({
        where: { OR: [{ acheteurId: joueur.id }, { vendeurId: joueur.id }] }, orderBy: { date: "desc" }, take: 10,
        include: { mot: true, acheteur: { select: { pseudo: true } }, vendeur: { select: { pseudo: true } } },
      }),
    ]);
    return {
      recues: recues.map(offre),
      envoyees: envoyees.map(offre),
      echanges: echanges.map((t) => {
        const achat = t.acheteurId === joueur.id;
        return { id: t.id, prix: t.prix, date: t.date, mot: t.mot, achat, avec: (achat ? t.vendeur : t.acheteur).pseudo };
      }),
    };
  }

  // Changer son prix crée une nouvelle offre : le vendeur ne peut donc pas accepter un prix qu'il n'a pas vu.
  async function proposer(joueur, corps) {
    const prix = lirePrix(corps?.prix);
    const motId = Number(corps?.motId);
    if (!Number.isInteger(motId)) throw new ErreurJeu("Quel mot veux-tu acheter ?");
    try {
      return await prisma.$transaction(async (tx) => {
        const possession = await tx.inventaire.findUnique({ where: { motId } });
        const enCours = await tx.offre.count({ where: { acheteurId: joueur.id, motId: { not: motId } } });
        verifierOffre({ prix, proprietaireId: possession?.joueurId, acheteurId: joueur.id, monnaie: joueur.monnaie, enCours });
        await tx.offre.deleteMany({ where: { motId, acheteurId: joueur.id } });
        const creee = await tx.offre.create({ data: { motId, acheteurId: joueur.id, prix }, include: detailsOffre });
        return { succes: true, offre: offre(creee) };
      });
    } catch (e) {
      if (e.code === "P2002") throw new ErreurJeu("Ton offre est déjà partie", 409);
      if (e.code === "P2003") throw new ErreurJeu("Ce mot vient de changer de mains", 409);
      throw e;
    }
  }

  async function accepterOffre(joueur, id) {
    return prisma.$transaction(async (tx) => {
      const o = await tx.offre.findUnique({ where: { id: Number(id) || 0 }, include: detailsOffre });
      if (!o) throw new ErreurJeu("Cette offre n'existe plus", 404);
      // On bloque le mot d'abord, comme une mise en vente, puis on vérifie que l'offre n'a pas été retirée.
      const miens = await tx.$queryRaw`
        SELECT 1 FROM inventaire WHERE "motId" = ${o.motId} AND "joueurId" = ${joueur.id} FOR UPDATE`;
      if (miens.length === 0 || o.acheteurId === joueur.id) throw new ErreurJeu("Cette offre ne t'est pas destinée", 403);
      const { count } = await tx.offre.deleteMany({ where: { id: o.id } });
      if (count === 0) throw new ErreurJeu("Cette offre n'existe plus", 404);

      const paye = await tx.joueur.updateMany({
        where: { id: o.acheteurId, monnaie: { gte: o.prix } }, data: { monnaie: { decrement: o.prix } },
      });
      if (paye.count === 0) throw new ErreurJeu(`${o.acheteur.pseudo} n'a plus assez de pièces pour l'instant`, 409);
      const { monnaie } = await tx.joueur.update({ where: { id: joueur.id }, data: { monnaie: { increment: o.prix } } });
      await tx.inventaire.delete({ where: { motId: o.motId } }); // efface aussi les autres offres sur ce mot
      await tx.inventaire.create({ data: { motId: o.motId, joueurId: o.acheteurId } });
      await tx.transaction.create({ data: { motId: o.motId, acheteurId: o.acheteurId, vendeurId: joueur.id, prix: o.prix } });
      return { succes: true, mot: o.possession.mot, prix: o.prix, monnaie };
    });
  }

  // Refuser une offre reçue ou retirer la sienne : dans les deux cas, elle disparaît.
  async function effacerOffre(joueur, id) {
    const { count } = await prisma.offre.deleteMany({
      where: { id: Number(id) || 0, OR: [{ acheteurId: joueur.id }, { possession: { joueurId: joueur.id } }] },
    });
    if (count === 0) throw new ErreurJeu("Cette offre n'existe plus", 404);
    return { succes: true };
  }

  // ---------------------------------------------------------------- lots vendus au jeu

  const motsDe = async (joueurId) =>
    (await prisma.inventaire.findMany({ where: { joueurId }, include: { mot: true } })).map((p) => p.mot);

  const lots = async (joueur) => ({ lots: preparerLots(await motsDe(joueur.id)) });

  async function vendreLot(joueur, corps) {
    const ids = lireLot(corps?.motIds);
    return prisma.$transaction(async (tx) => {
      const { count } = await tx.inventaire.deleteMany({ where: { joueurId: joueur.id, motId: { in: ids } } });
      if (count !== ids.length) throw new ErreurJeu("Un de ces mots n'est plus à toi", 403);
      const { genre, prix } = evaluerLot(await tx.mot.findMany({ where: { id: { in: ids } } }));
      const { monnaie } = await tx.joueur.update({ where: { id: joueur.id }, data: { monnaie: { increment: prix } } });
      return { succes: true, genre, prix, monnaie };
    });
  }

  // ---------------------------------------------------------------- missions du jour

  async function faitsDuJour(joueur, jour) {
    const [mots, vente, vendu] = await Promise.all([
      motsDe(joueur.id),
      prisma.vente.findFirst({ where: { vendeurId: joueur.id }, orderBy: { date: "desc" } }),
      prisma.transaction.findFirst({ where: { vendeurId: joueur.id }, orderBy: { date: "desc" } }),
    ]);
    const duels = joueur.duelJour === jour;
    const aujourdhui = (date) => !!date && jourDe(date) === jour;
    return {
      mots: mots.map((m) => m.mot),
      duelJoues: duels ? joueur.duelJoues : 0, duelGagnes: duels ? joueur.duelGagnes : 0,
      packOuvert: aujourdhui(joueur.dernierPack),
      misEnVente: aujourdhui(vente?.date) || aujourdhui(vendu?.date),
    };
  }

  async function missions(joueur) {
    const jour = jourDe(new Date());
    const [faits, touchees] = await Promise.all([
      faitsDuJour(joueur, jour),
      prisma.mission.findMany({ where: { joueurId: joueur.id, jour } }),
    ]);
    return { missions: etatMissions(jour, faits, touchees.map((t) => t.mission)) };
  }

  async function toucherMission(joueur, id) {
    const jour = jourDe(new Date());
    const { gain } = verifierMission(jour, await faitsDuJour(joueur, jour), id);
    try {
      return await prisma.$transaction(async (tx) => {
        // La clé de la table n'accepte cette ligne qu'une fois : un double clic ne paie pas deux fois.
        await tx.mission.create({ data: { joueurId: joueur.id, jour, mission: id } });
        const { monnaie } = await tx.joueur.update({ where: { id: joueur.id }, data: { monnaie: { increment: gain } } });
        return { succes: true, gain, monnaie };
      });
    } catch (e) {
      if (e.code === "P2002") throw new ErreurJeu("Tu as déjà touché ces pièces", 409);
      throw e;
    }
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
    ouvrirPack, inventaire, marche, mesVentes, vendre, acheter, annuler,
    offres, proposer, accepterOffre, effacerOffre,
    lots, vendreLot, missions, toucherMission, etatDuel, repondreDuel, rechercher, profil,
    statutPack: (joueur) => ({ ...statutPack(joueur.dernierPack), monnaie: joueur.monnaie }),
    boutique: (joueur) => ({ packs: vitrineBoutique(), monnaie: joueur.monnaie }),
  };
}
