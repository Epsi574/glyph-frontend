import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";
import { PourCollections } from "../components/Collections";
import { Retourner } from "../components/Retourner";

export function PackPage() {
  const { joueur, refreshJoueur } = useAuth();
  const [statut, setStatut] = useState(null);
  const [resultat, setResultat] = useState(null);
  const [fini, setFini] = useState(false);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    api.get("/api/pack/status").then(setStatut).catch((e) => setErreur(e.message));
  }, []);

  async function ouvrir() {
    try {
      setResultat(await api.post("/api/pack/ouvrir"));
    } catch (e) {
      setErreur(e.message);
    }
  }

  if (!resultat) {
    return (
      <main className="page fondu">
        <div className="entete">
          <h1>Pack du jour</h1>
          {statut && (statut.disponible
            ? <p>Trois mots t'attendent, face cachée. Retourne-les un par un.</p>
            : <p>Tu l'as déjà ouvert. Le prochain arrive dans {statut.prochainPack}.</p>)}
        </div>
        {erreur && <p className="message message-erreur">{erreur}</p>}
        {statut && (
          <div className="rangee">
            {statut.disponible && <button className="bouton" onClick={ouvrir}>Ouvrir le pack</button>}
            {!statut.disponible && <Link to="/duel" className="bouton">Jouer les duels du jour</Link>}
            <Link to="/boutique" className="bouton bouton-clair">Acheter un autre pack</Link>
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="page fondu">
      <div className="entete" style={{ alignSelf: "center", textAlign: "center" }}>
        <h1>Pack du jour</h1>
        <p>{fini ? "Ces trois mots sont à toi, et à personne d'autre." : "Touche la carte entourée pour la retourner."}</p>
      </div>
      <Retourner cartes={resultat.pack} onFini={async () => { setFini(true); await refreshJoueur(); }} />
      {fini && (
        <div className="bilan fondu">
          <span className="chiffre"><strong>{resultat.pack.reduce((s, m) => s + m.cote, 0)}</strong>pièces, au prix de la cote</span>
          <span className="chiffre"><strong>+ {resultat.bonusMonnaie}</strong>pièces offertes</span>
          <span className="chiffre"><strong>{joueur.monnaie}</strong>pièces en poche</span>
        </div>
      )}
      {fini && <PourCollections cartes={resultat.pack} />}
      {fini && (
        <div className="rangee centre fondu">
          <Link to="/inventaire" className="bouton">Voir ma collection</Link>
          <Link to="/duel" className="bouton bouton-clair">Jouer les duels du jour</Link>
        </div>
      )}
    </main>
  );
}
