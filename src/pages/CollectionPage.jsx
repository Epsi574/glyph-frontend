import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { COLLECTIONS } from "../../regles/collections.js";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";
import { Annonce } from "../components/Annonce";
import { Avancee } from "../components/Collections";
import { WordCard } from "../components/WordCard";

export function CollectionPage() {
  const { id } = useParams();
  const { refreshJoueur } = useAuth();
  const [donnees, setDonnees] = useState(null);
  const [message, setMessage] = useState(null);

  const charger = () => api.get(`/api/collections/${id}`).then(setDonnees).catch((e) => setMessage({ erreur: true, texte: e.message }));
  useEffect(() => { setDonnees(null); setMessage(null); charger(); }, [id]);

  async function agir(action, texte) {
    try {
      const r = await action();
      setMessage({ texte: texte(r) });
    } catch (e) {
      setMessage({ erreur: true, texte: e.message });
    }
    await Promise.all([refreshJoueur(), charger()]);
  }
  const toucher = (p) => agir(() => api.post(`/api/collections/${id}/toucher`, { objectif: p.objectif }), (r) => `+ ${r.gain} pièces.`);
  const acheter = (v) => agir(() => api.post(`/api/marche/acheter/${v.id}`), () => `« ${v.mot.mot} » est à toi.`);

  const retour = <Link to="/inventaire/collections">Toutes les collections</Link>;
  const note = message && <p role="status" className={`message${message.erreur ? " message-erreur" : ""}`}>{message.texte}</p>;
  if (!donnees) return <main className="page">{retour}{note || <p className="doux">Chargement…</p>}</main>;

  const { nom, description, avancee, paliers, mots, cases, annonces } = donnees;
  const liste = COLLECTIONS.find((c) => c.id === id)?.liste;
  const miens = new Set(mots.map((m) => m.mot));
  const unite = cases ? "cases remplies" : avancee > 1 ? "mots réunis" : "mot réuni";

  return (
    <main className="page fondu">
      {retour}
      <div className="entete"><h1>{nom}</h1><p>{description}</p></div>
      {note}
      <section className="paliers" aria-label="Paliers">
        <p><strong>{avancee}</strong> {unite}</p>
        <Avancee avancee={avancee} paliers={paliers} />
        <ul>
          {paliers.map((p) => (
            <li key={p.objectif}>
              <span>{p.objectif} {cases ? "cases" : "mots"}</span>
              {p.etat === "pret" && <button className="bouton bouton-petit" onClick={() => toucher(p)}>Toucher {p.gain} pièces</button>}
              {p.etat === "touche" && <span className="affaire">{p.gain} pièces reçues</span>}
              {p.etat === "a-venir" && <span className="doux">{p.gain} pièces</span>}
            </li>
          ))}
        </ul>
        <p className="doux">Un mot que tu mets en vente ne compte plus.</p>
      </section>

      {cases ? (
        <ol className="tuiles">
          {cases.map(({ nom: titre, mot }) => (
            <li key={titre} className={mot ? `tuile niveau-${mot.tier}` : "tuile tuile-vide"}>
              <strong>{titre.toUpperCase()}</strong><span>{mot ? mot.mot : "à trouver"}</span>
            </li>
          ))}
        </ol>
      ) : (
        <>
          <h2>Tes mots</h2>
          {mots.length === 0
            ? <p className="vide doux">Aucun pour l'instant. Ouvre des packs, ou regarde le marché.</p>
            : <div className="grille">{mots.map((mot) => <WordCard key={mot.id} mot={mot} />)}</div>}
        </>
      )}

      <h2>En vente en ce moment</h2>
      {annonces.length === 0
        ? <p className="vide doux">Personne ne vend de mot utile ici. Reviens plus tard.</p>
        : <div className="grille">{annonces.map((v) => <Annonce key={v.id} vente={v} onAcheter={acheter} />)}</div>}

      {liste && (
        <details className="tous-les-mots">
          <summary>Voir les {liste.length} mots qui comptent</summary>
          <p>{liste.map((mot, i) => <span key={mot}>{i > 0 && ", "}{miens.has(mot) ? <strong>{mot}</strong> : mot}</span>)}.</p>
        </details>
      )}
    </main>
  );
}
