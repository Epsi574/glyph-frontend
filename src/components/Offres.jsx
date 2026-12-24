import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";
import { Ecart } from "./Ecart";
import { WordCard, pieces } from "./WordCard";

const Joueur = ({ pseudo }) => <Link to={`/profil/${pseudo}`}>{pseudo}</Link>;
const jour = (date) => new Date(date).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });

// `donnees` : la réponse de /api/offres. `recharger` la redemande.
export function Offres({ donnees, erreur, recharger }) {
  const { refreshJoueur } = useAuth();
  const [message, setMessage] = useState(null);

  async function agir(action, texte) {
    try {
      await action();
      setMessage({ texte });
    } catch (e) {
      setMessage({ erreur: true, texte: e.message });
    }
    await Promise.all([refreshJoueur(), recharger()]);
  }
  const accepter = (o) => agir(() => api.post(`/api/offres/${o.id}/accepter`), `« ${o.mot.mot} » est vendu à ${o.acheteur} pour ${pieces(o.prix)}.`);
  const effacer = (o, texte) => agir(() => api.delete(`/api/offres/${o.id}`), texte);

  if (!donnees) return <p className="doux">{erreur || "Chargement…"}</p>;
  const { recues, envoyees, echanges } = donnees;
  return (
    <>
      {message && <p role="status" className={`message${message.erreur ? " message-erreur" : ""}`}>{message.texte}</p>}
      <h2>On te propose</h2>
      {recues.length === 0 && <p className="doux">Personne ne t'a fait d'offre pour l'instant.</p>}
      <div className="grille">
        {recues.map((o) => (
          <WordCard key={o.id} mot={o.mot}>
            <span className="carte-prix"><strong>{pieces(o.prix)}</strong></span>
            <Ecart prix={o.prix} cote={o.mot.cote} />
            <span className="vendeur">de <Joueur pseudo={o.acheteur} /></span>
            <button className="bouton bouton-petit" onClick={() => accepter(o)} aria-label={`Vendre ${o.mot.mot} à ${o.acheteur}`}>Accepter</button>
            <button className="bouton bouton-clair bouton-petit" onClick={() => effacer(o, "Offre refusée.")} aria-label={`Refuser l'offre de ${o.acheteur} pour ${o.mot.mot}`}>Refuser</button>
          </WordCard>
        ))}
      </div>
      <h2>Tu proposes</h2>
      {envoyees.length === 0 && <p className="doux">Un mot te plaît, mais il n'est pas en vente ? <Link to="/recherche">Cherche-le</Link> et propose ton prix.</p>}
      <div className="grille">
        {envoyees.map((o) => (
          <WordCard key={o.id} mot={o.mot}>
            <span className="carte-prix"><strong>{pieces(o.prix)}</strong></span>
            <span className="vendeur">à <Joueur pseudo={o.vendeur} /></span>
            <button className="bouton bouton-clair bouton-petit" onClick={() => effacer(o, "Offre retirée.")} aria-label={`Retirer l'offre pour ${o.mot.mot}`}>Retirer</button>
          </WordCard>
        ))}
      </div>
      {echanges.length > 0 && (
        <section className="echanges">
          <h2>Tes derniers échanges</h2>
          <ul>
            {echanges.map((e) => (
              <li key={e.id}>
                <span>« {e.mot.mot} » {e.achat ? "acheté à" : "vendu à"} <Joueur pseudo={e.avec} />, le {jour(e.date)}</span>
                <strong className={e.achat ? "" : "affaire"}>{e.achat ? "moins" : "plus"} {pieces(e.prix)}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
