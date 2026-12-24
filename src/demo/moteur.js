// La démo : le même jeu que le serveur, avec les mêmes règles (dossier regles/),
// mais la partie est gardée dans le navigateur et les autres joueurs sont simulés.
//
// `requete(methode, chemin, corps)` répond aux mêmes adresses que l'API Express,
// donc aucune page du site ne sait si elle parle au serveur ou à la démo.

import { ErreurJeu } from "../../regles/erreur.js";
import { classer } from "../../regles/rarete.js";
import { PACKS, composerPack, jourDe, packOffert, statutPack, vitrineBoutique } from "../../regles/packs.js";
import { lirePrix, verifierAchat, verifierOffre } from "../../regles/marche.js";
import { evaluerLot, lireLot, preparerLots } from "../../regles/lots.js";
import { etatMissions, verifierMission } from "../../regles/missions.js";
import { DUELS_PAR_JOUR, GAIN_DUEL, composerDuel, gagnantDuel, motsDeDuel } from "../../regles/duel.js";

const VERSION = 1;
const MOI = "moi";
const JOUR = 24 * 3600 * 1000;
const RYTHME = 20 * 1000; // un joueur simulé agit environ toutes les 20 secondes

const AUTRES = [
  "mlle_virgule", "point_final", "archi_duchesse", "le_mot_juste", "plume_de_paon", "oulipotame",
  "chat_pitre", "guillemette", "dico_dingue", "anne_acoluthe", "jean_registre", "zeugma_et_fils",
];

export function creerMoteur({ mots, lire = () => null, ecrire = () => {}, horloge = Date.now, hasard = Math.random }) {
  const dictionnaire = classer(mots);
  const parId = new Map(dictionnaire.map((m) => [m.id, m]));
  const parNiveau = { 1: [], 2: [], 3: [] };
  for (const m of dictionnaire) parNiveau[m.tier].push(m);
  const candidatsDuel = motsDeDuel(dictionnaire);

  const auSort = (liste) => liste[Math.floor(hasard() * liste.length)];
  const entre = (min, max) => min + hasard() * (max - min);
  const prixDemande = (mot) => Math.max(1, Math.round(mot.cote * entre(0.75, 1.5)));

  let partie = charger() || nouvellePartie();
  let occupes = recenser();

  // ---------------------------------------------------------------- partie

  function charger() {
    try {
      const lue = JSON.parse(lire());
      if (lue?.version !== VERSION || lue.taille !== dictionnaire.length) return null;
      return { offres: [], echanges: [], missions: { jour: null, touchees: [] }, derniereMiseEnVente: null, ...lue }; // une partie plus ancienne
    } catch {
      return null;
    }
  }

  function nouvellePartie() {
    const maintenant = horloge();
    const nouvelle = {
      version: VERSION,
      taille: dictionnaire.length,
      decalage: 0, // « passer au lendemain » avance cette horloge
      monnaie: 150,
      inscription: maintenant,
      dernierPack: null,
      duel: { jour: null, joues: 0, gagnes: 0, enCours: null },
      possessions: {}, // identifiant du mot : [propriétaire, date]
      ventes: [],
      prochaineVente: 1,
      offres: [], // { id, motId, acheteur, prix, date }
      missions: { jour: null, touchees: [] },
      derniereMiseEnVente: null,
      echanges: [], // les dix derniers achats et ventes du joueur
      derniereVie: maintenant,
      nouvelles: [],
    };
    const prendre = (niveau) => {
      let mot;
      do mot = auSort(parNiveau[niveau]);
      while (nouvelle.possessions[mot.id] || nouvelle.ventes.some((v) => v.motId === mot.id));
      return mot;
    };
    for (const pseudo of AUTRES) {
      for (let i = 0; i < 40; i++) {
        nouvelle.possessions[prendre(i < 6 ? 3 : i < 18 ? 2 : 1).id] = [pseudo, maintenant - entre(1, 90) * JOUR];
      }
    }
    for (let i = 0; i < 48; i++) {
      const mot = prendre(i % 4 === 0 ? 3 : i % 4 === 1 ? 1 : 2);
      nouvelle.ventes.push({
        id: nouvelle.prochaineVente++, motId: mot.id, vendeur: auSort(AUTRES),
        prix: prixDemande(mot), date: maintenant - entre(0.01, 6) * JOUR,
      });
    }
    return nouvelle;
  }

  function recenser() {
    return new Set([...Object.keys(partie.possessions).map(Number), ...partie.ventes.map((v) => v.motId)]);
  }

  const sauver = () => ecrire(JSON.stringify(partie));
  const maintenant = () => horloge() + partie.decalage;

  function piocher(niveau, dejaPris = []) {
    const liste = parNiveau[niveau];
    const depart = Math.floor(hasard() * liste.length);
    for (let i = 0; i < liste.length; i++) {
      const mot = liste[(depart + i) % liste.length];
      if (!occupes.has(mot.id) && !dejaPris.includes(mot.id)) return mot;
    }
    return null;
  }

  // Un mot qui change de mains, ou qui part en vente, perd ses offres.
  const oublierOffres = (motId) => { partie.offres = partie.offres.filter((o) => o.motId !== motId); };

  function noterEchange(motId, prix, avec, achat) {
    partie.echanges = [{ id: partie.prochaineVente++, motId, prix, avec, achat, date: maintenant() }, ...partie.echanges].slice(0, 10);
  }

  function donner(motId, proprietaire, slot) {
    oublierOffres(motId);
    partie.possessions[motId] = [proprietaire, maintenant(), slot];
    occupes.add(motId);
  }

  // ---------------------------------------------------------------- autres joueurs

  function vivre() {
    const passe = horloge() - partie.derniereVie;
    const actions = Math.min(12, Math.floor(passe / RYTHME));
    if (actions < 1) return;
    partie.derniereVie = horloge();
    for (let i = 0; i < actions; i++) agir();
    sauver();
  }

  // Un joueur simulé répond à une offre du joueur, ou lui en fait une. Rend vrai s'il l'a fait.
  function agirSurOffres() {
    const envoyee = partie.offres.find((o) => o.acheteur === MOI);
    if (envoyee) {
      const mot = parId.get(envoyee.motId);
      const [proprietaire] = partie.possessions[mot.id];
      const accepte = envoyee.prix >= mot.cote * entre(0.9, 1.5) && partie.monnaie >= envoyee.prix;
      oublierOffres(mot.id);
      if (accepte) {
        partie.monnaie -= envoyee.prix;
        donner(mot.id, MOI);
        noterEchange(mot.id, envoyee.prix, proprietaire, true);
      }
      partie.nouvelles.push(accepte
        ? `${proprietaire} accepte ton offre : « ${mot.mot} » est à toi pour ${envoyee.prix} pièces`
        : `${proprietaire} refuse ton offre pour « ${mot.mot} »`);
      return true;
    }
    if (partie.offres.length >= 3 || hasard() > 0.08) return false;
    const libres = collection(MOI).filter((m) => !partie.offres.some((o) => o.motId === m.id));
    if (libres.length === 0) return false;
    const mot = auSort(libres);
    const recue = { id: partie.prochaineVente++, motId: mot.id, acheteur: auSort(AUTRES), prix: Math.max(1, Math.round(mot.cote * entre(0.7, 1.3))), date: maintenant() };
    partie.offres.push(recue);
    partie.nouvelles.push(`${recue.acheteur} te propose ${recue.prix} pièces pour « ${mot.mot} »`);
    return true;
  }

  function agir() {
    if (agirSurOffres()) return;
    const miennes = partie.ventes.filter((v) => v.vendeur === MOI);
    const vente = miennes.length ? auSort(miennes) : null;
    if (vente && vente.prix <= parId.get(vente.motId).cote * entre(0.9, 1.4)) {
      const acheteur = auSort(AUTRES);
      partie.ventes = partie.ventes.filter((v) => v !== vente);
      donner(vente.motId, acheteur);
      partie.monnaie += vente.prix;
      noterEchange(vente.motId, vente.prix, acheteur, false);
      partie.nouvelles.push(`${acheteur} t'a acheté « ${parId.get(vente.motId).mot} » pour ${vente.prix} pièces`);
      return;
    }
    const autres = partie.ventes.filter((v) => v.vendeur !== MOI);
    if (autres.length > 40) {
      const partante = auSort(autres);
      partie.ventes = partie.ventes.filter((v) => v !== partante);
      donner(partante.motId, auSort(AUTRES));
    } else {
      const mot = piocher(hasard() < 0.25 ? 3 : hasard() < 0.6 ? 2 : 1);
      if (!mot) return;
      partie.ventes.push({ id: partie.prochaineVente++, motId: mot.id, vendeur: auSort(AUTRES), prix: prixDemande(mot), date: maintenant() });
      occupes.add(mot.id);
    }
  }

  // ---------------------------------------------------------------- réponses

  const moi = () => ({
    id: MOI, pseudo: "toi", monnaie: partie.monnaie,
    dateInscription: new Date(partie.inscription).toISOString(),
    dernierPack: partie.dernierPack && new Date(partie.dernierPack).toISOString(),
  });

  const nomDe = (proprietaire) => (proprietaire === MOI ? "toi" : proprietaire);

  function collection(proprietaire) {
    return Object.entries(partie.possessions)
      .filter(([, [qui]]) => qui === proprietaire)
      .map(([id, [, date, slot]]) => ({ ...parId.get(Number(id)), obtenuLe: new Date(date).toISOString(), slot }));
  }

  function statistiques(liste) {
    const parTier = { tier1: 0, tier2: 0, tier3: 0 };
    for (const m of liste) parTier[`tier${m.tier}`]++;
    return { parTier, valeur: liste.reduce((s, m) => s + m.cote, 0) };
  }

  function paginer(liste, params, defaut) {
    const limite = Math.min(200, Math.max(1, Number(params.get("limite")) || defaut));
    const page = Math.max(1, Number(params.get("page")) || 1);
    return {
      tranche: liste.slice((page - 1) * limite, page * limite),
      pagination: { page, limite, total: liste.length, totalPages: Math.ceil(liste.length / limite) },
    };
  }

  function filtrer(liste, params, versMot = (x) => x) {
    const tier = Number(params.get("tier")) || null;
    const recherche = (params.get("recherche") || "").trim().toLowerCase();
    return liste.filter((x) => (!tier || versMot(x).tier === tier) && versMot(x).mot.includes(recherche));
  }

  const decrireVente = (v) => ({
    id: v.id, prix: v.prix, dateMiseEnVente: new Date(v.date).toISOString(),
    mot: parId.get(v.motId), vendeur: { id: v.vendeur, pseudo: nomDe(v.vendeur) },
  });

  const decrireOffre = (o) => ({
    id: o.id, prix: o.prix, date: new Date(o.date).toISOString(), mot: parId.get(o.motId),
    acheteur: nomDe(o.acheteur), vendeur: nomDe(partie.possessions[o.motId][0]),
  });

  function trouverOffre(id) {
    const offre = partie.offres.find((o) => o.id === Number(id));
    if (!offre) throw new ErreurJeu("Cette offre n'existe plus", 404);
    return offre;
  }

  function trouverVente(id) {
    const vente = partie.ventes.find((v) => v.id === Number(id));
    if (!vente) throw new ErreurJeu("Cette annonce n'existe plus", 404);
    return vente;
  }

  async function ouvrir(type) {
    const pack = type === "quotidien" ? packOffert(partie.dernierPack) : PACKS[type];
    if (type === "quotidien") {
      const statut = statutPack(partie.dernierPack, new Date(maintenant()));
      if (!statut.disponible) throw new ErreurJeu("Tu as déjà ouvert ton pack aujourd'hui", 429, statut.prochainPack);
    } else if (partie.monnaie < pack.prix) {
      throw new ErreurJeu("Il te manque des pièces", 402, `Il te manque ${pack.prix - partie.monnaie} pièces`);
    }
    const cartes = await composerPack(pack, piocher, hasard);
    for (const carte of cartes) donner(carte.id, MOI, carte.slot);
    partie.monnaie += pack.bonus - pack.prix;
    if (type === "quotidien") partie.dernierPack = maintenant();
    return { succes: true, packType: type, pack: cartes, monnaie: partie.monnaie, bonusMonnaie: pack.bonus, prixPaye: pack.prix };
  }

  function etatDuel() {
    const jour = jourDe(maintenant());
    if (partie.duel.jour !== jour) partie.duel = { jour, joues: 0, gagnes: 0, enCours: null };
    if (!partie.duel.enCours && partie.duel.joues < DUELS_PAR_JOUR) {
      partie.duel.enCours = composerDuel(candidatsDuel, hasard).map((m) => m.id);
    }
    return {
      joues: partie.duel.joues, gagnes: partie.duel.gagnes, parJour: DUELS_PAR_JOUR, gain: GAIN_DUEL,
      mots: partie.duel.enCours?.map((id) => ({ id, mot: parId.get(id).mot })) || null,
    };
  }

  function repondreDuel(motId) {
    etatDuel();
    const paire = partie.duel.enCours?.map((id) => parId.get(id));
    if (!paire) throw new ErreurJeu("Tu as joué tous tes duels du jour", 429);
    if (!paire.some((m) => m.id === Number(motId))) throw new ErreurJeu("Ce mot n'est pas dans le duel");
    const gagnant = gagnantDuel(paire);
    const gagne = gagnant.id === Number(motId);
    partie.duel.joues++;
    partie.duel.enCours = null;
    if (gagne) {
      partie.duel.gagnes++;
      partie.monnaie += GAIN_DUEL;
    }
    return { gagne, gagnant: gagnant.id, mots: paire, monnaie: partie.monnaie, joues: partie.duel.joues, gagnes: partie.duel.gagnes };
  }

  function faitsDuJour(jour) {
    const duels = partie.duel.jour === jour;
    const aujourdhui = (date) => !!date && jourDe(date) === jour;
    return {
      mots: collection(MOI).map((m) => m.mot),
      duelJoues: duels ? partie.duel.joues : 0, duelGagnes: duels ? partie.duel.gagnes : 0,
      packOuvert: aujourdhui(partie.dernierPack), misEnVente: aujourdhui(partie.derniereMiseEnVente),
    };
  }

  const missionsTouchees = (jour) => (partie.missions.jour === jour ? partie.missions.touchees : []);

  function profil(pseudo) {
    const qui = pseudo === "toi" ? MOI : pseudo;
    if (qui !== MOI && !AUTRES.includes(qui)) throw new ErreurJeu("Joueur introuvable", 404);
    const liste = collection(qui);
    const parDate = [...liste].sort((a, b) => b.obtenuLe.localeCompare(a.obtenuLe));
    const inscription = qui === MOI ? partie.inscription : Math.min(...parDate.map((m) => Date.parse(m.obtenuLe)));
    return {
      joueur: { pseudo: nomDe(qui), dateInscription: new Date(inscription).toISOString() },
      stats: { totalMots: liste.length, ...statistiques(liste), enVente: partie.ventes.filter((v) => v.vendeur === qui).length },
      vitrine: [...liste].sort((a, b) => b.cote - a.cote).slice(0, 10),
      acquisitionsRecentes: parDate.slice(0, 5),
    };
  }

  function decrireMot(m) {
    const possession = partie.possessions[m.id];
    const vente = partie.ventes.find((v) => v.motId === m.id);
    if (vente) return { ...m, statut: "en vente", proprietaire: nomDe(vente.vendeur), enVente: { id: vente.id, prix: vente.prix } };
    if (possession) return { ...m, statut: "possédé", proprietaire: nomDe(possession[0]), depuisLe: new Date(possession[1]).toISOString() };
    return { ...m, statut: "libre", proprietaire: null };
  }

  const TRIS_INVENTAIRE = {
    recent: (a, b) => b.obtenuLe.localeCompare(a.obtenuLe),
    alphabetique: (a, b) => a.mot.localeCompare(b.mot, "fr"),
    cote: (a, b) => b.cote - a.cote,
  };
  const TRIS_MARCHE = {
    recent: (a, b) => b.date - a.date,
    prix_asc: (a, b) => a.prix - b.prix,
    prix_desc: (a, b) => b.prix - a.prix,
    affaires: (a, b) => a.prix / parId.get(a.motId).cote - b.prix / parId.get(b.motId).cote,
  };

  const routes = {
    "GET /api/moi": () => ({ joueur: moi() }),
    "GET /api/pack/status": () => ({ ...statutPack(partie.dernierPack, new Date(maintenant())), monnaie: partie.monnaie }),
    "GET /api/pack/boutique": () => ({ packs: vitrineBoutique(), monnaie: partie.monnaie }),
    "POST /api/pack/ouvrir": () => ouvrir("quotidien"),
    "POST /api/pack/acheter/:type": ({ type }) => {
      if (!PACKS[type]?.prix) throw new ErreurJeu("Ce pack n'existe pas", 404);
      return ouvrir(type);
    },
    "GET /api/inventaire": (_, params) => {
      const tout = collection(MOI);
      const tries = filtrer(tout, params).sort(TRIS_INVENTAIRE[params.get("tri")] || TRIS_INVENTAIRE.recent);
      const { tranche, pagination } = paginer(tries, params, 50);
      return { mots: tranche, pagination, stats: { totalInventaire: tout.length, ...statistiques(tout) } };
    },
    "GET /api/marche": (_, params) => {
      const tries = filtrer(partie.ventes, params, (v) => parId.get(v.motId)).sort(TRIS_MARCHE[params.get("tri")] || TRIS_MARCHE.recent);
      const { tranche, pagination } = paginer(tries, params, 30);
      return { ventes: tranche.map(decrireVente), pagination };
    },
    "GET /api/marche/mes-ventes": () => ({ ventes: partie.ventes.filter((v) => v.vendeur === MOI).sort(TRIS_MARCHE.recent).map(decrireVente) }),
    "POST /api/marche/vendre": (_, __, corps) => {
      const prix = lirePrix(corps?.prix);
      const motId = Number(corps?.motId);
      if (partie.possessions[motId]?.[0] !== MOI) throw new ErreurJeu("Ce mot ne t'appartient pas", 403);
      delete partie.possessions[motId];
      oublierOffres(motId);
      const vente = { id: partie.prochaineVente++, motId, vendeur: MOI, prix, date: maintenant() };
      partie.ventes.push(vente);
      partie.derniereMiseEnVente = maintenant();
      return { succes: true, vente: decrireVente(vente) };
    },
    "POST /api/marche/acheter/:id": ({ id }) => {
      const vente = trouverVente(id);
      verifierAchat({ prix: vente.prix, vendeurId: vente.vendeur, acheteurId: MOI, monnaie: partie.monnaie });
      partie.ventes = partie.ventes.filter((v) => v !== vente);
      partie.monnaie -= vente.prix;
      donner(vente.motId, MOI);
      noterEchange(vente.motId, vente.prix, vente.vendeur, true);
      return { succes: true, mot: parId.get(vente.motId), prixPaye: vente.prix, monnaie: partie.monnaie };
    },
    "DELETE /api/marche/annuler/:id": ({ id }) => {
      const vente = trouverVente(id);
      if (vente.vendeur !== MOI) throw new ErreurJeu("Cette annonce ne t'appartient pas", 403);
      partie.ventes = partie.ventes.filter((v) => v !== vente);
      donner(vente.motId, MOI);
      return { succes: true };
    },
    "GET /api/offres": () => {
      const recentes = [...partie.offres].reverse();
      return {
        recues: recentes.filter((o) => o.acheteur !== MOI).map(decrireOffre),
        envoyees: recentes.filter((o) => o.acheteur === MOI).map(decrireOffre),
        echanges: partie.echanges.map(({ motId, ...e }) => ({ ...e, date: new Date(e.date).toISOString(), mot: parId.get(motId) })),
      };
    },
    "POST /api/offres": (_, __, corps) => {
      const prix = lirePrix(corps?.prix);
      const motId = Number(corps?.motId);
      const enCours = partie.offres.filter((o) => o.acheteur === MOI && o.motId !== motId).length;
      verifierOffre({ prix, proprietaireId: partie.possessions[motId]?.[0], acheteurId: MOI, monnaie: partie.monnaie, enCours });
      const offre = { id: partie.prochaineVente++, motId, acheteur: MOI, prix, date: maintenant() };
      partie.offres = [...partie.offres.filter((o) => o.motId !== motId), offre];
      return { succes: true, offre: decrireOffre(offre) };
    },
    "POST /api/offres/:id/accepter": ({ id }) => {
      const { motId, acheteur, prix } = trouverOffre(id);
      if (acheteur === MOI) throw new ErreurJeu("Cette offre ne t'est pas destinée", 403);
      donner(motId, acheteur);
      partie.monnaie += prix;
      noterEchange(motId, prix, acheteur, false);
      return { succes: true, mot: parId.get(motId), prix, monnaie: partie.monnaie };
    },
    "DELETE /api/offres/:id": ({ id }) => {
      const offre = trouverOffre(id);
      partie.offres = partie.offres.filter((o) => o !== offre);
      return { succes: true };
    },
    "GET /api/mots/recherche": (_, params) => {
      const q = (params.get("q") || "").trim().toLowerCase();
      if (q.length < 2) throw new ErreurJeu("Écris au moins deux lettres");
      const exact = dictionnaire.find((m) => m.mot === q);
      const similaires = dictionnaire.filter((m) => m !== exact && m.mot.includes(q)).sort((a, b) => b.cote - a.cote).slice(0, 10);
      return { exact: exact ? decrireMot(exact) : null, similaires: similaires.map(decrireMot) };
    },
    "GET /api/profil/:pseudo": ({ pseudo }) => profil(pseudo),
    "GET /api/lots": () => ({ lots: preparerLots(collection(MOI)) }),
    "POST /api/lots": (_, __, corps) => {
      const ids = lireLot(corps?.motIds);
      if (!ids.every((id) => partie.possessions[id]?.[0] === MOI)) throw new ErreurJeu("Un de ces mots n'est plus à toi", 403);
      const { genre, prix } = evaluerLot(ids.map((id) => parId.get(id)));
      for (const id of ids) {
        oublierOffres(id);
        delete partie.possessions[id];
        occupes.delete(id);
      }
      partie.monnaie += prix;
      return { succes: true, genre, prix, monnaie: partie.monnaie };
    },
    "GET /api/missions": () => {
      const jour = jourDe(maintenant());
      return { missions: etatMissions(jour, faitsDuJour(jour), missionsTouchees(jour)) };
    },
    "POST /api/missions/:id": ({ id }) => {
      const jour = jourDe(maintenant());
      const { gain } = verifierMission(jour, faitsDuJour(jour), id);
      const touchees = missionsTouchees(jour);
      if (touchees.includes(id)) throw new ErreurJeu("Tu as déjà touché ces pièces", 409);
      partie.missions = { jour, touchees: [...touchees, id] };
      partie.monnaie += gain;
      return { succes: true, gain, monnaie: partie.monnaie };
    },
    "GET /api/duel": () => etatDuel(),
    "POST /api/duel": (_, __, corps) => repondreDuel(corps?.motId),
    // propres à la démo
    "GET /api/demo/nouvelles": () => ({ nouvelles: partie.nouvelles.splice(0), monnaie: partie.monnaie }),
    "POST /api/demo/lendemain": () => {
      partie.decalage += JOUR;
      for (let i = 0; i < 10; i++) agir();
      return { joueur: moi() };
    },
    "POST /api/demo/recommencer": () => {
      partie = nouvellePartie();
      occupes = recenser();
      return { joueur: moi() };
    },
  };

  const table = Object.entries(routes).map(([cle, action]) => {
    const [methode, modele] = cle.split(" ");
    return { methode, morceaux: modele.split("/"), action };
  });

  return async function requete(methode, chemin, corps) {
    const url = new URL(chemin, "http://glyph");
    const morceaux = url.pathname.split("/").map(decodeURIComponent);
    for (const route of table) {
      if (route.methode !== methode || route.morceaux.length !== morceaux.length) continue;
      const variables = {};
      const correspond = route.morceaux.every((m, i) => (m.startsWith(":") ? ((variables[m.slice(1)] = morceaux[i]), true) : m === morceaux[i]));
      if (!correspond) continue;
      vivre();
      const reponse = await route.action(variables, url.searchParams, corps);
      if (methode !== "GET" || chemin.includes("/duel") || chemin.includes("/nouvelles")) sauver();
      return structuredClone(reponse);
    }
    throw new ErreurJeu("Adresse inconnue", 404);
  };
}
