import express from "express";
import { ErreurJeu } from "../regles/erreur.js";
import { creerGroupes } from "./groupes.mjs";
import { creerJeu } from "./jeu.mjs";

// Ce que le site utilise dans Better Auth. Le reste de ses adresses n'est pas ouvert.
const COMPTES = ["sign-up/email", "sign-in/email", "sign-out"];

export function creerApp({ prisma, comptes }) {
  const app = express();
  const jeu = creerJeu(prisma);
  const groupes = creerGroupes(prisma);
  app.disable("x-powered-by");
  for (const chemin of COMPTES) app.post(`/api/auth/${chemin}`, comptes.repondre);
  app.use(express.json({ limit: "10kb" }));

  const repondre = (action) => async (req, res) => res.json(await action(req, res));

  async function trouverJoueur(req, res) {
    const utilisateur = await comptes.identifier(req, res);
    return utilisateur && prisma.joueur.findUnique({ where: { id: utilisateur.id } });
  }

  // L'action n'est lancée que pour un joueur connecté.
  const enJoueur = (action) => repondre(async (req, res) => {
    const joueur = await trouverJoueur(req, res);
    if (!joueur) throw new ErreurJeu("Connecte-toi pour jouer", 401);
    return action(joueur, req);
  });

  app.get("/api/moi", repondre(async (req, res) => {
    const joueur = await trouverJoueur(req, res);
    if (!joueur) return { joueur: null };
    const { id, pseudo, email, monnaie, dateInscription, dernierPack } = joueur;
    return { joueur: { id, pseudo, email, monnaie, dateInscription, dernierPack } };
  }));

  app.get("/api/pack/status", enJoueur((joueur) => jeu.statutPack(joueur)));
  app.get("/api/pack/boutique", enJoueur((joueur) => jeu.boutique(joueur)));
  app.post("/api/pack/ouvrir", enJoueur((joueur) => jeu.ouvrirPack(joueur, "quotidien")));
  app.post("/api/pack/acheter/:type", enJoueur((joueur, req) => {
    if (req.params.type === "quotidien") throw new ErreurJeu("Ce pack n'existe pas", 404);
    return jeu.ouvrirPack(joueur, req.params.type);
  }));
  app.get("/api/inventaire", enJoueur((joueur, req) => jeu.inventaire(joueur, req.query)));
  app.get("/api/marche/mes-ventes", enJoueur((joueur) => jeu.mesVentes(joueur)));
  app.post("/api/marche/vendre", enJoueur((joueur, req) => jeu.vendre(joueur, req.body)));
  app.post("/api/marche/acheter/:id", enJoueur((joueur, req) => jeu.acheter(joueur, req.params.id)));
  app.delete("/api/marche/annuler/:id", enJoueur((joueur, req) => jeu.annuler(joueur, req.params.id)));
  app.get("/api/offres", enJoueur((joueur) => jeu.offres(joueur)));
  app.post("/api/offres", enJoueur((joueur, req) => jeu.proposer(joueur, req.body)));
  app.post("/api/offres/:id/accepter", enJoueur((joueur, req) => jeu.accepterOffre(joueur, req.params.id)));
  app.delete("/api/offres/:id", enJoueur((joueur, req) => jeu.effacerOffre(joueur, req.params.id)));
  app.get("/api/lots", enJoueur((joueur) => jeu.lots(joueur)));
  app.post("/api/lots", enJoueur((joueur, req) => jeu.vendreLot(joueur, req.body)));
  app.get("/api/missions", enJoueur((joueur) => jeu.missions(joueur)));
  app.post("/api/missions/:id", enJoueur((joueur, req) => jeu.toucherMission(joueur, req.params.id)));
  app.get("/api/duel", enJoueur((joueur) => jeu.etatDuel(joueur.id)));
  app.post("/api/duel", enJoueur((joueur, req) => jeu.repondreDuel(joueur.id, req.body?.motId)));

  app.get("/api/marche", repondre((req) => jeu.marche(req.query)));
  app.get("/api/mots/recherche", repondre((req) => jeu.rechercher(req.query.q)));
  app.get("/api/profil/:pseudo", repondre((req) => jeu.profil(req.params.pseudo)));

  // Le classement entre amis, sans compte.
  app.get("/api/groupes", repondre(groupes.mesGroupes));
  app.post("/api/groupes", repondre(groupes.creer));
  app.get("/api/groupes/:code", repondre(groupes.voir));
  app.post("/api/groupes/:code/rejoindre", repondre(groupes.rejoindre));
  app.delete("/api/groupes/:code", repondre(groupes.quitter));
  app.post("/api/defi", repondre(groupes.noterDefi));

  app.use((req, res) => res.status(404).json({ erreur: "Adresse inconnue" }));
  app.use((err, req, res, next) => {
    if (err instanceof ErreurJeu) return res.status(err.statut).json({ erreur: err.message, detail: err.detail });
    // Deux joueurs ont visé le même mot au même instant : la contrainte d'unicité a tranché.
    if (err.code === "P2002") return res.status(409).json({ erreur: "Un autre joueur vient de prendre ce mot. Réessaie." });
    // Une préversion lit la base du vrai site, qui n'a pas encore ses nouvelles tables.
    if (err.code === "P2021") return res.status(503).json({ erreur: "Cette nouveauté n'est pas encore ouverte" });
    if (err.type === "entity.parse.failed") return res.status(400).json({ erreur: "Requête illisible" });
    console.error(err);
    res.status(500).json({ erreur: "Le serveur a eu un problème" });
  });
  return app;
}
