import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";
import { useListe } from "../lib/useListe";
import { Ecart } from "../components/Ecart";
import { Offres } from "../components/Offres";
import { ChampRecherche, ChoixNiveau, Pages } from "../components/Filtres";
import { WordCard, pieces } from "../components/WordCard";

export function MarchePage() {
  const { state } = useLocation();
  const [onglet, setOnglet] = useState(state?.onglet || "annonces");
  const offres = useListe("/api/offres", {});
  const recues = offres.donnees?.recues.length;
  return (
    <main className="page fondu">
      <div className="entete">
        <h1>Marché</h1>
        <p>Les mots que d'autres joueurs veulent bien céder. Compare le prix à la cote avant d'acheter.</p>
      </div>
      <div className="rangee">
        <div className="choix" role="tablist">
          <button role="tab" aria-selected={onglet === "annonces"} onClick={() => setOnglet("annonces")}>Toutes les annonces</button>
          <button role="tab" aria-selected={onglet === "miennes"} onClick={() => setOnglet("miennes")}>Mes annonces</button>
          <button role="tab" aria-selected={onglet === "offres"} onClick={() => { setOnglet("offres"); offres.recharger(); }}>Offres{recues ? ` (${recues})` : ""}</button>
        </div>
        <Link to="/vendre" className="bouton">Vendre un mot</Link>
        <Link to="/lots">Vendre un lot au jeu</Link>
      </div>
      {onglet === "annonces" && <Annonces />}
      {onglet === "miennes" && <MesAnnonces />}
      {onglet === "offres" && <Offres {...offres} />}
    </main>
  );
}

function Annonces() {
  const { joueur, refreshJoueur } = useAuth();
  const [filtres, setFiltres] = useState({ tri: "recent", tier: null, recherche: "", page: 1, limite: 20 });
  const [message, setMessage] = useState(null);
  const { donnees, erreur, recharger } = useListe("/api/marche", filtres);
  const changer = (modif) => setFiltres((f) => ({ ...f, page: 1, ...modif }));

  async function acheter(vente) {
    try {
      await api.post(`/api/marche/acheter/${vente.id}`);
      setMessage({ texte: `« ${vente.mot.mot} » est à toi.` });
    } catch (e) {
      setMessage({ erreur: true, texte: e.message });
    }
    await Promise.all([refreshJoueur(), recharger()]);
  }

  return (
    <>
      <div className="filtres">
        <ChampRecherche onChange={(recherche) => changer({ recherche })} />
        <ChoixNiveau niveau={filtres.tier} onChange={(tier) => changer({ tier })} />
        <select className="champ" aria-label="Trier" value={filtres.tri} onChange={(e) => changer({ tri: e.target.value })}>
          <option value="recent">Les plus récentes</option>
          <option value="affaires">Les bonnes affaires</option>
          <option value="prix_asc">Les moins chères</option>
          <option value="prix_desc">Les plus chères</option>
        </select>
      </div>
      {(message || erreur) && <p role="status" className={`message${message?.erreur || erreur ? " message-erreur" : ""}`}>{message?.texte || erreur}</p>}
      {donnees?.ventes.length === 0 && <p className="vide doux">Aucune annonce ne correspond.</p>}
      <div className="grille">
        {donnees?.ventes.map((vente) => {
          const manque = vente.prix - joueur.monnaie;
          return (
            <WordCard key={vente.id} mot={vente.mot}>
              <span className="carte-prix"><strong>{pieces(vente.prix)}</strong></span>
              <Ecart prix={vente.prix} cote={vente.mot.cote} />
              <span className="vendeur">par <Link to={`/profil/${vente.vendeur.pseudo}`}>{vente.vendeur.pseudo}</Link></span>
              {vente.vendeur.id !== joueur.id && (
                <button className="bouton bouton-petit" disabled={manque > 0} onClick={() => acheter(vente)} aria-label={`Acheter ${vente.mot.mot}`}>
                  {manque > 0 ? `Il manque ${manque}` : "Acheter"}
                </button>
              )}
            </WordCard>
          );
        })}
      </div>
      <Pages pagination={donnees?.pagination} onChange={(page) => changer({ page })} />
    </>
  );
}

function MesAnnonces() {
  const { donnees, erreur, recharger } = useListe("/api/marche/mes-ventes", {});
  const [message, setMessage] = useState(null);

  async function retirer(vente) {
    try {
      await api.delete(`/api/marche/annuler/${vente.id}`);
      setMessage(`« ${vente.mot.mot} » est revenu dans ta collection.`);
    } catch (e) {
      setMessage(e.message);
    }
    recharger();
  }

  if (!donnees) return <p className="doux">{erreur || "Chargement…"}</p>;
  return (
    <>
      {message && <p className="message" role="status">{message}</p>}
      {donnees.ventes.length === 0 && (
        <div className="vide">
          <h3>Tu ne vends rien pour l'instant</h3>
          <p className="doux">Un mot proposé près de sa cote part vite.</p>
          <Link to="/vendre" className="bouton">Vendre un mot</Link>
        </div>
      )}
      <div className="grille">
        {donnees.ventes.map((vente) => (
          <WordCard key={vente.id} mot={vente.mot}>
            <span className="carte-prix"><strong>{pieces(vente.prix)}</strong></span>
            <Ecart prix={vente.prix} cote={vente.mot.cote} />
            <button className="bouton bouton-clair bouton-petit" onClick={() => retirer(vente)}>Retirer</button>
          </WordCard>
        ))}
      </div>
    </>
  );
}
