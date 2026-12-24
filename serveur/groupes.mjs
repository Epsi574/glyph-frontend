// Les groupes d'amis et leurs scores au défi du jour. Tout marche sans compte : un navigateur est
// reconnu par un cookie que le code de la page ne peut pas lire, et la base n'en garde que l'empreinte.
import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";
import { AMIS_MAX, classerAmis, compterJustes, GROUPES_MAX, lireNom, semaineDe } from "../regles/groupes.js";
import { ErreurJeu } from "../regles/erreur.js";
import { jourDe } from "../regles/packs.js";

const COOKIE = "glyph_amis";
const DUREE = 400 * 24 * 3600 * 1000; // le maximum accepté par les navigateurs
const LETTRES = "abcdefghjkmnpqrstuvwxyz23456789"; // sans i, l, o, 0 ni 1, qui se confondent
const ESSAIS = { max: 20, duree: 3600 * 1000 }; // groupes créés ou rejoints, par adresse IP
const RETARD = 15 * 60 * 1000; // un défi fini juste après minuit compte encore pour la veille

const hacher = (cle) => createHash("sha256").update(cle).digest("hex");
const nouveauCode = () => Array.from({ length: 8 }, () => LETTRES[randomInt(LETTRES.length)]).join("");

export function creerGroupes(prisma) {
  const cleDe = (req) => req.headers.cookie?.match(/(?:^|;\s*)glyph_amis=([\w-]{43})(?:;|$)/)?.[1];

  function poserCookie(req, res, cle) {
    res.cookie(COOKIE, cle, {
      httpOnly: true, sameSite: "lax", path: "/api", maxAge: DUREE, secure: req.headers["x-forwarded-proto"] === "https",
    });
  }

  async function trouver(req) {
    const cle = cleDe(req);
    return cle ? prisma.participant.findUnique({ where: { cle: hacher(cle) } }) : null;
  }

  async function trouverOuCreer(req, res) {
    const connu = await trouver(req);
    if (connu) return connu;
    const cle = randomBytes(32).toString("base64url");
    const participant = await prisma.participant.create({ data: { id: randomUUID(), cle: hacher(cle) } });
    poserCookie(req, res, cle);
    return participant;
  }

  async function compterEssai(req) {
    const cle = `groupes:${req.headers["x-real-ip"] || req.socket.remoteAddress}`;
    const maintenant = Date.now();
    const debut = maintenant - ESSAIS.duree;
    const [{ count }] = await prisma.$queryRaw`
      INSERT INTO essais (id, key, count, "lastRequest") VALUES (${randomUUID()}, ${cle}, 1, ${maintenant})
      ON CONFLICT (key) DO UPDATE SET
        count = CASE WHEN essais."lastRequest" < ${debut} THEN 1 ELSE essais.count + 1 END,
        "lastRequest" = CASE WHEN essais."lastRequest" < ${debut} THEN ${maintenant} ELSE essais."lastRequest" END
      RETURNING count`;
    if (count > ESSAIS.max) throw new ErreurJeu("Trop d'essais. Attends un peu avant de recommencer.", 429);
  }

  // Verrouille une ligne jusqu'à la fin de la transaction : les demandes simultanées passent une par une.
  const verrouillerGroupe = async (tx, code) => (await tx.$queryRaw`SELECT id FROM groupes WHERE code = ${code} FOR UPDATE`)[0];

  async function ajouter(tx, groupeId, participantId, pseudo) {
    await tx.$queryRaw`SELECT id FROM participants WHERE id = ${participantId} FOR UPDATE`;
    if ((await tx.membre.count({ where: { participantId } })) >= GROUPES_MAX) {
      throw new ErreurJeu(`Tu es déjà dans ${GROUPES_MAX} groupes. Quittes-en un pour continuer.`, 409);
    }
    await tx.membre.create({ data: { groupeId, participantId, pseudo, pseudoCle: pseudo.toLowerCase() } });
  }

  async function creer(req, res) {
    const nom = lireNom(req.body?.nom, "Le nom du groupe");
    const pseudo = lireNom(req.body?.pseudo, "Ton prénom");
    await compterEssai(req);
    const participant = await trouverOuCreer(req, res);
    const code = nouveauCode();
    await prisma.$transaction(async (tx) => {
      const groupe = await tx.groupe.create({ data: { code, nom } });
      await ajouter(tx, groupe.id, participant.id, pseudo);
    });
    return { code };
  }

  async function rejoindre(req, res) {
    const { code } = req.params;
    const pseudo = lireNom(req.body?.pseudo, "Ton prénom");
    await compterEssai(req);
    // Vérifié avant de donner un cookie, pour ne pas créer un participant à chaque mauvais lien.
    if (!(await prisma.groupe.findUnique({ where: { code } }))) throw introuvable();
    const participant = await trouverOuCreer(req, res);
    await prisma.$transaction(async (tx) => {
      const groupe = await verrouillerGroupe(tx, code);
      if (!groupe) throw introuvable();
      const membres = await tx.membre.findMany({ where: { groupeId: groupe.id } });
      if (membres.some((m) => m.participantId === participant.id)) return;
      if (membres.length >= AMIS_MAX) throw new ErreurJeu(`Ce groupe est complet : ${AMIS_MAX} personnes au maximum`, 409);
      if (membres.some((m) => m.pseudoCle === pseudo.toLowerCase())) {
        throw new ErreurJeu("Quelqu'un porte déjà ce prénom dans le groupe. Ajoute une initiale.", 409);
      }
      await ajouter(tx, groupe.id, participant.id, pseudo);
    });
    return { code };
  }

  async function quitter(req) {
    const participant = await trouver(req);
    await prisma.$transaction(async (tx) => {
      const groupe = await verrouillerGroupe(tx, req.params.code);
      if (!groupe || !participant) return;
      await tx.membre.deleteMany({ where: { groupeId: groupe.id, participantId: participant.id } });
      await tx.groupe.deleteMany({ where: { id: groupe.id, membres: { none: {} } } });
    });
    return { succes: true };
  }

  // Seul le premier résultat du jour compte. Sans groupe, rien n'est gardé.
  async function noterDefi(req) {
    const justes = compterJustes(req.body?.reponses);
    const { jour } = req.body;
    const maintenant = Date.now();
    if (![jourDe(maintenant), jourDe(maintenant - RETARD)].includes(jour)) throw new ErreurJeu("Ce défi est terminé", 409);
    const participant = await trouver(req);
    if (participant) await prisma.score.createMany({ data: [{ participantId: participant.id, jour, justes }], skipDuplicates: true });
    return { garde: !!participant };
  }

  function introuvable() {
    return new ErreurJeu("Ce groupe n'existe pas. Vérifie le lien avec la personne qui te l'a envoyé.", 404);
  }

  async function classements(where, participantId) {
    const jour = jourDe(Date.now());
    const depuis = semaineDe(jour, 1)[0];
    const groupes = await prisma.groupe.findMany({
      where,
      orderBy: { creeLe: "asc" },
      include: { membres: { include: { participant: { include: { scores: { where: { jour: { gte: depuis } } } } } } } },
    });
    return groupes.map(({ code, nom, membres }) => ({
      code, nom, jour,
      ...classerAmis(membres.map((m) => ({
        pseudo: m.pseudo,
        moi: m.participantId === participantId,
        arrivee: jourDe(m.arriveLe),
        scores: Object.fromEntries(m.participant.scores.map((s) => [s.jour, s.justes])),
      })), jour),
    }));
  }

  async function mesGroupes(req, res) {
    const participant = await trouver(req);
    if (!participant) return { groupes: [] };
    poserCookie(req, res, cleDe(req)); // chaque visite repousse la fin du cookie
    return { groupes: await classements({ membres: { some: { participantId: participant.id } } }, participant.id) };
  }

  // Avec le lien mais sans être du groupe, on ne voit que son nom et sa taille.
  async function voir(req) {
    const { code } = req.params;
    const groupe = await prisma.groupe.findUnique({ where: { code }, include: { membres: true } });
    if (!groupe) throw introuvable();
    const participant = await trouver(req);
    if (!participant || !groupe.membres.some((m) => m.participantId === participant.id)) {
      return { membre: false, code, nom: groupe.nom, taille: groupe.membres.length };
    }
    const [classement] = await classements({ code }, participant.id);
    return { membre: true, ...classement };
  }

  return { creer, rejoindre, quitter, noterDefi, mesGroupes, voir };
}
