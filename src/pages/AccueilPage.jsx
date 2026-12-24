import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api } from "../lib/api";
import { EN_LIGNE } from "../lib/mode";
import { Missions } from "../components/Missions";
import { WordCard } from "../components/WordCard";

const VITRINE = [
  { id: 1, mot: "brimborion", tier: 1, cote: 7 },
  { id: 2, mot: "maison", tier: 3, cote: 651 },
  { id: 3, mot: "libellule", tier: 2, cote: 16 },
];

export function AccueilPage() {
  const { state } = useLocation();
  const [pack, setPack] = useState(null);
  const [collection, setCollection] = useState(null);
  const [recues, setRecues] = useState(0);

  useEffect(() => {
    api.get("/api/pack/status").then(setPack).catch(() => {});
    api.get("/api/inventaire?tri=cote&limite=3").then(setCollection).catch(() => {});
    api.get("/api/offres").then((o) => setRecues(o.recues.length)).catch(() => {});
  }, [state?.cle]);

  const miens = collection?.mots || [];
  const montrees = miens.length === 3 ? [miens[1], miens[0], miens[2]] : VITRINE;

  return (
    <main className="page fondu">
      <section className="accueil">
        <div className="entete">
          <h1>Collectionne les mots français</h1>
          <p>Chaque mot n'existe qu'en un seul exemplaire. Plus il est courant dans les livres, plus il vaut cher.</p>
          <div className="rangee" style={{ marginTop: 10 }}>
            {pack?.disponible === false
              ? <Link to="/duel" className="bouton">Gagner des pièces en duel</Link>
              : <Link to="/pack" className="bouton">Ouvrir le pack du jour</Link>}
            <Link to="/marche" className="bouton bouton-clair">Voir le marché</Link>
          </div>
          {pack?.disponible === false && <p className="doux">Prochain pack dans {pack.prochainPack}.</p>}
        </div>
        <div className="eventail">
          {collection && montrees.map((mot) => <WordCard key={mot.id} mot={mot} />)}
        </div>
      </section>

      {recues > 0 && (
        <p className="message">
          {recues > 1 ? `${recues} offres t'attendent.` : "Une offre t'attend."} <Link to="/marche" state={{ onglet: "offres" }}>Voir ce qu'on te propose</Link>
        </p>
      )}

      <Missions key={state?.cle} />

      <section className="defi-bandeau">
        <div><h2>Le défi du jour</h2><p>Cinq duels, les mêmes pour tout le monde. Compare ton résultat avec tes amis.</p></div>
        <div className="rangee">
          <Link to="/defi" className="bouton">Jouer le défi</Link>
          {EN_LIGNE && <Link to="/amis">Classement entre amis</Link>}
        </div>
      </section>

      {collection?.stats.totalInventaire > 0 && (
        <section className="bilan" style={{ justifyContent: "flex-start" }} aria-label="Ta collection">
          <span className="chiffre"><strong>{collection.stats.totalInventaire}</strong>mots à toi</span>
          <span className="chiffre"><strong>{collection.stats.parTier.tier3}</strong>mots prisés</span>
          <span className="chiffre"><strong>{collection.stats.valeur.toLocaleString("fr-FR")}</strong>pièces, au prix de la cote</span>
        </section>
      )}

      <section className="regle">
        <div><h3>Ouvre un pack</h3><p className="doux">Trois mots offerts chaque jour. La chance de tomber sur un mot prisé monte à chaque carte.</p></div>
        <div><h3>Fais tourner le marché</h3><p className="doux">Un mot est déjà pris ? Propose un prix à son propriétaire. Un mot de trop ? Mets-le en vente, ou réunis cinq mots qui vont ensemble et vends le lot au jeu.</p></div>
        <div><h3>Apprends les prix</h3><p className="doux">Dans un duel, tu devines lequel de deux mots revient le plus dans les livres. Une bonne réponse rapporte des pièces.</p></div>
      </section>
    </main>
  );
}
