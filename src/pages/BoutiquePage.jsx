import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";
import { Retourner } from "../components/Retourner";
import { pieces } from "../components/WordCard";

export function BoutiquePage() {
  const { joueur, refreshJoueur } = useAuth();
  const [packs, setPacks] = useState([]);
  const [resultat, setResultat] = useState(null);
  const [fini, setFini] = useState(false);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    api.get("/api/pack/boutique").then((d) => setPacks(d.packs)).catch((e) => setErreur(e.message));
  }, []);

  async function acheter(type) {
    setErreur(null);
    try {
      setFini(false);
      setResultat(await api.post(`/api/pack/acheter/${type}`));
      refreshJoueur();
    } catch (e) {
      setErreur(e.message);
    }
  }

  if (resultat) {
    return (
      <main className="page fondu">
        <div className="entete" style={{ alignSelf: "center", textAlign: "center" }}>
          <h1>{packs.find((p) => p.type === resultat.packType)?.nom}</h1>
          <p>{fini ? `Au prix de la cote, il valait ${pieces(resultat.pack.reduce((s, m) => s + m.cote, 0))}.` : "Touche la carte entourée pour la retourner."}</p>
        </div>
        <Retourner key={resultat.pack[0].id} cartes={resultat.pack} onFini={() => setFini(true)} />
        {fini && (
          <div className="rangee centre fondu">
            <button className="bouton" onClick={() => setResultat(null)}>Retour à la boutique</button>
            <Link to="/inventaire" className="bouton bouton-clair">Voir ma collection</Link>
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="page fondu">
      <div className="entete">
        <h1>Boutique</h1>
        <p>Tu as {pieces(joueur.monnaie)}. En moyenne, un pack vaut moins que son prix : on l'achète pour la surprise.</p>
      </div>
      {erreur && <p className="message message-erreur" role="alert">{erreur}</p>}
      <div className="offres">
        {packs.map((pack) => {
          const manque = pack.prix - joueur.monnaie;
          return (
            <section key={pack.type} className={`offre${pack.type === "premium" ? " offre-prise" : ""}`}>
              <div className="entete"><h2>{pack.nom}</h2><p className="doux">{pack.description}</p></div>
              <div className="chances">
                {pack.slots.map((s) => (
                  <Carte key={s.slot} {...s} />
                ))}
              </div>
              <div className="legende">
                <span><i style={{ background: "var(--prune)" }} />prisé</span>
                <span><i style={{ background: "var(--sceau)" }} />recherché</span>
                <span><i style={{ background: "#c9d9a6" }} />oublié</span>
              </div>
              <button className="bouton" disabled={manque > 0} onClick={() => acheter(pack.type)}>
                {manque > 0 ? `Il te manque ${pieces(manque)}` : `Acheter pour ${pieces(pack.prix)}`}
              </button>
            </section>
          );
        })}
      </div>
    </main>
  );
}

function Carte({ slot, chanceTier2, chanceTier3 }) {
  return (
    <>
      <span>Carte {slot}</span>
      <span className="jauge" role="img" aria-label={`${chanceTier3} % prisé, ${chanceTier2} % recherché`}>
        <i style={{ width: `${chanceTier3}%` }} /><i style={{ width: `${chanceTier2}%` }} />
      </span>
      <strong>{chanceTier3} % prisé</strong>
    </>
  );
}
