import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";
import { pieces } from "./WordCard";

// Propose un prix au propriétaire d'un mot qui n'est pas en vente.
export function Proposer({ mot }) {
  const { joueur } = useAuth();
  const [ouvert, setOuvert] = useState(false);
  const [prix, setPrix] = useState(String(mot.cote));
  const [message, setMessage] = useState(null);

  async function envoyer(e) {
    e.preventDefault();
    try {
      await api.post("/api/offres", { motId: mot.id, prix });
      setMessage({ texte: `Offre envoyée : ${pieces(Number(prix))}.` });
      setOuvert(false);
    } catch (err) {
      setMessage({ erreur: true, texte: err.message });
    }
  }

  return (
    <div className="proposer">
      {message && <p role="status" className={message.erreur ? "cher" : "affaire"}>{message.texte}</p>}
      {ouvert ? (
        <form onSubmit={envoyer}>
          <label className="etiquette">Ton prix (tu as {pieces(joueur.monnaie)})
            <input className="champ" type="number" inputMode="numeric" min="1" max="1000000" step="1" required autoFocus value={prix} onChange={(e) => setPrix(e.target.value)} />
          </label>
          <div className="rangee">
            <button className="bouton bouton-petit">Envoyer</button>
            <button type="button" className="bouton bouton-clair bouton-petit" onClick={() => setOuvert(false)}>Annuler</button>
          </div>
        </form>
      ) : (
        <button className="bouton bouton-clair bouton-petit" onClick={() => { setMessage(null); setOuvert(true); }} aria-label={`Proposer un prix pour ${mot.mot}`}>
          {message && !message.erreur ? "Changer mon prix" : "Proposer un prix"}
        </button>
      )}
    </div>
  );
}
