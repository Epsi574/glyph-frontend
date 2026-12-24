import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useListe } from "../lib/useListe";
import { ChampRecherche } from "../components/Filtres";
import { WordCard, pieces } from "../components/WordCard";

export function VendrePage() {
  const [recherche, setRecherche] = useState("");
  const { donnees, erreur, recharger } = useListe("/api/inventaire", { tri: "cote", limite: 200, recherche });
  const [choisi, setChoisi] = useState(null);
  const [prix, setPrix] = useState("");
  const [message, setMessage] = useState(null);

  function choisir(mot) {
    setChoisi(mot);
    setPrix(String(mot.cote));
    setMessage(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function vendre(e) {
    e.preventDefault();
    try {
      await api.post("/api/marche/vendre", { motId: choisi.id, prix });
      setMessage({ texte: `« ${choisi.mot} » est en vente pour ${pieces(Number(prix))}.` });
      setChoisi(null);
      recharger();
    } catch (err) {
      setMessage({ erreur: true, texte: err.message });
    }
  }

  return (
    <main className="page fondu">
      <div className="entete">
        <h1>Vendre un mot</h1>
        <p>Choisis un mot et ton prix. Il quitte ta collection tant que l'annonce est en ligne.</p>
        <p><Link to="/lots">Vendre un lot de cinq mots au jeu</Link></p>
      </div>
      {message && (
        <p role="status" className={`message${message.erreur ? " message-erreur" : ""}`}>
          {message.texte} {!message.erreur && <Link to="/marche">Voir le marché</Link>}
        </p>
      )}
      {choisi && (
        <section className="vendre">
          <WordCard mot={choisi} />
          <form onSubmit={vendre}>
            <label className="etiquette">Ton prix, en pièces
              <input className="champ" type="number" min="1" max="1000000" step="1" required value={prix} onChange={(e) => setPrix(e.target.value)} />
            </label>
            <p className="doux">Sa cote est de {pieces(choisi.cote)}. Bien au-dessus, il risque de rester longtemps sans acheteur.</p>
            <div className="rangee">
              <button className="bouton">Mettre en vente</button>
              <button type="button" className="bouton bouton-clair" onClick={() => setChoisi(null)}>Annuler</button>
            </div>
          </form>
        </section>
      )}
      <div className="filtres"><ChampRecherche onChange={setRecherche} nom="Chercher dans ta collection" /></div>
      {erreur && <p className="message message-erreur">{erreur}</p>}
      {donnees?.mots.length === 0 && <p className="vide doux">{recherche ? "Aucun de tes mots ne correspond." : "Tu n'as pas encore de mot à vendre."}</p>}
      <div className="grille">
        {donnees?.mots.map((mot) => <WordCard key={mot.id} mot={mot} choisi={choisi?.id === mot.id} onClick={() => choisir(mot)} />)}
      </div>
    </main>
  );
}
