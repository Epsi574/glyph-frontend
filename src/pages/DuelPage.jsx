import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";
import { DuelCartes } from "../components/DuelCartes";

export function DuelPage() {
  const { refreshJoueur } = useAuth();
  const [duel, setDuel] = useState(null);
  const [reponse, setReponse] = useState(null);
  const [historique, setHistorique] = useState([]);
  const [erreur, setErreur] = useState(null);

  const charger = () => api.get("/api/duel").then((d) => { setDuel(d); setReponse(null); }).catch((e) => setErreur(e.message));
  useEffect(() => { charger(); }, []);

  async function choisir(id) {
    try {
      const r = await api.post("/api/duel", { motId: id });
      setReponse(r);
      setHistorique((h) => [...h, r.gagne]);
      refreshJoueur();
    } catch (e) {
      setErreur(e.message);
    }
  }

  if (!duel) return <main className="page"><p className="doux">{erreur || "Chargement…"}</p></main>;

  const joues = reponse?.joues ?? duel.joues;
  const gagnes = reponse?.gagnes ?? duel.gagnes;
  const dejaJoues = joues - historique.length;
  const mots = reponse?.mots || duel.mots;

  return (
    <main className="page fondu">
      <div className="entete entete-duel">
        <h1>{mots ? "Lequel est le plus courant ?" : "C'est fini pour aujourd'hui"}</h1>
        <p>{mots
          ? `Choisis le mot qui revient le plus souvent dans les livres. Une bonne réponse rapporte ${duel.gain} pièces.`
          : `${gagnes} bonnes réponses sur ${duel.parJour}. Cinq nouveaux duels t'attendent demain.`}</p>
        <div className="points" role="img" aria-label={`${joues} duels joués sur ${duel.parJour}, ${gagnes} gagnés`}>
          {Array.from({ length: duel.parJour }, (_, i) => (
            <i key={i} className={i < dejaJoues ? "joue" : i < joues ? (historique[i - dejaJoues] ? "gagne" : "joue") : ""} />
          ))}
        </div>
      </div>
      {erreur && <p className="message message-erreur">{erreur}</p>}

      {mots && (
        <DuelCartes mots={mots} gagnant={reponse?.gagnant} choisir={choisir} />
      )}

      {reponse && (
        <div className="rangee centre fondu" role="status">
          <strong>{reponse.gagne ? `Bien vu. ${duel.gain} pièces de plus.` : "Raté."}</strong>
          <button className="bouton" onClick={charger} autoFocus>{joues < duel.parJour ? "Duel suivant" : "Terminer"}</button>
        </div>
      )}
      {!mots && <div className="rangee centre"><Link to="/defi" className="bouton">Jouer le défi du jour</Link><Link to="/marche" className="bouton bouton-clair">Aller au marché</Link></div>}
    </main>
  );
}
