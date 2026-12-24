import express from "express";
import cors from "cors";
import { ErreurJeu } from "../regles/erreur.js";
import { creerJeu } from "./jeu.mjs";

// `comptes` sait inscrire quelqu'un et retrouver un utilisateur à partir de son jeton.
// Le vrai serveur branche Supabase, les tests branchent un remplaçant.
export function creerApp({ prisma, comptes, origine }) {
  const app = express();
  const jeu = creerJeu(prisma);
  app.use(cors(origine ? { origin: origine } : undefined));
  app.use(express.json({ limit: "10kb" }));

  const repondre = (action) => async (req, res) => res.json(await action(req));

  // Retrouve le joueur derrière la requête, puis lance l'action.
  const enJoueur = (action) => repondre(async (req) => {
    const jeton = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    const utilisateur = jeton && (await comptes.identifier(jeton));
    if (!utilisateur) throw new ErreurJeu("Connecte-toi pour jouer", 401);
    const joueur = await prisma.joueur.findUnique({ where: { id: utilisateur.id } });
    if (!joueur) throw new ErreurJeu("Ce compte n'a pas de profil de joueur", 404);
    return action(joueur, req);
  });

  app.post("/api/auth/register", async (req, res) => {
    const { email, password, pseudo } = req.body || {};
    if (!email || !password) throw new ErreurJeu("Il faut une adresse mail et un mot de passe");
    if (password.length < 8) throw new ErreurJeu("Le mot de passe doit faire au moins 8 caractères");
    if (!/^[a-zA-Z0-9_-]{3,20}$/.test(pseudo || "")) {
      throw new ErreurJeu("Le pseudo doit faire de 3 à 20 caractères : lettres sans accent, chiffres, tiret et tiret bas");
    }
    if (pseudo === "toi" || (await prisma.joueur.findUnique({ where: { pseudo } }))) throw new ErreurJeu("Ce pseudo est déjà pris", 409);
    const { utilisateur, session } = await comptes.inscrire(email, password);
    await prisma.joueur.create({ data: { id: utilisateur.id, email, pseudo } });
    res.status(201).json({
      succes: true, session,
      message: session ? "Bienvenue !" : "Compte créé. Ouvre le mail que tu viens de recevoir pour le confirmer.",
    });
  });

  app.get("/api/auth/me", enJoueur(({ id, pseudo, email, monnaie, dateInscription, dernierPack }) => ({
    joueur: { id, pseudo, email, monnaie, dateInscription, dernierPack },
  })));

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
  app.get("/api/duel", enJoueur((joueur) => jeu.etatDuel(joueur.id)));
  app.post("/api/duel", enJoueur((joueur, req) => jeu.repondreDuel(joueur.id, req.body?.motId)));

  app.get("/api/marche", repondre((req) => jeu.marche(req.query)));
  app.get("/api/mots/recherche", repondre((req) => jeu.rechercher(req.query.q)));
  app.get("/api/profil/:pseudo", repondre((req) => jeu.profil(req.params.pseudo)));

  app.use((req, res) => res.status(404).json({ erreur: "Adresse inconnue" }));
  app.use((err, req, res, next) => {
    if (err instanceof ErreurJeu) return res.status(err.statut).json({ erreur: err.message, detail: err.detail });
    // Deux joueurs ont visé le même mot au même instant : la contrainte d'unicité a tranché.
    if (err.code === "P2002") return res.status(409).json({ erreur: "Un autre joueur vient de prendre ce mot. Réessaie." });
    if (err.type === "entity.parse.failed") return res.status(400).json({ erreur: "Requête illisible" });
    console.error(err);
    res.status(500).json({ erreur: "Le serveur a eu un problème" });
  });
  return app;
}
