import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { NIVEAUX } from "../../regles/rarete.js";
import { api } from "../lib/api";
import { ChampRecherche } from "../components/Filtres";
import { useAuth } from "../contexts/AuthContext";
import { Proposer } from "../components/Proposer";
import { Lettrine } from "../components/Lettrine";
import { pieces } from "../components/WordCard";

export function RecherchePage() {
  const { joueur, refreshJoueur } = useAuth();
  const [achat, setAchat] = useState(null);
  const [q, setQ] = useState("");
  const [resultats, setResultats] = useState(null);

  useEffect(() => {
    if (q.trim().length < 2) { setResultats(null); return; }
    let actuel = true;
    api.get(`/api/mots/recherche?q=${encodeURIComponent(q.trim())}`).then((r) => actuel && setResultats(r)).catch(() => actuel && setResultats(null));
    return () => { actuel = false; };
  }, [q]);

  async function acheter(mot) {
    try {
      await api.post(`/api/marche/acheter/${mot.enVente.id}`);
      setAchat({ texte: `« ${mot.mot} » est à toi.` });
    } catch (e) {
      setAchat({ erreur: true, texte: e.message });
    }
    await refreshJoueur();
    api.get(`/api/mots/recherche?q=${encodeURIComponent(q.trim())}`).then(setResultats).catch(() => {});
  }

  const liste = resultats ? [resultats.exact, ...resultats.similaires].filter(Boolean) : [];

  return (
    <main className="page fondu">
      <div className="entete">
        <h1>Chercher un mot</h1>
        <p>Ton métier, ton plat préféré, ton animal : regarde ce que le mot vaut, et qui l'a déjà.</p>
      </div>
      <div className="filtres"><ChampRecherche onChange={setQ} nom="Écris au moins deux lettres" /></div>
      {achat && <p role="status" className={`message${achat.erreur ? " message-erreur" : ""}`}>{achat.texte}</p>}
      {resultats && !resultats.exact && <p className="doux">« {q.trim()} » n'est pas dans le jeu{liste.length ? ". Voici des mots qui s'en approchent." : "."}</p>}
      {liste.map((mot) => (
        <article key={mot.id} className="resultat">
          <span className={`resultat-lettre niveau-${mot.tier}`}><Lettrine mot={mot.mot} /></span>
          <div className="entete" style={{ gap: 4 }}>
            <h2 style={{ overflowWrap: "anywhere" }}>{mot.mot}</h2>
            <p className="doux">{NIVEAUX[mot.tier]}, cote de {pieces(mot.cote)}</p>
            <p>
              {mot.statut === "libre" && "Libre. Il attend dans un pack."}
              {mot.statut === "possédé" && <>À <Link to={`/profil/${mot.proprietaire}`}>{mot.proprietaire}</Link>.</>}
              {mot.statut === "en vente" && <>En vente pour {pieces(mot.enVente.prix)}, par <Link to={`/profil/${mot.proprietaire}`}>{mot.proprietaire}</Link>.</>}
            </p>
            {mot.proprietaire && mot.proprietaire !== joueur.pseudo && (mot.statut === "possédé"
              ? <Proposer mot={mot} />
              : <div><button className="bouton bouton-petit" disabled={mot.enVente.prix > joueur.monnaie} onClick={() => acheter(mot)} aria-label={`Acheter ${mot.mot}`}>
                {mot.enVente.prix > joueur.monnaie ? `Il manque ${mot.enVente.prix - joueur.monnaie}` : "Acheter"}
              </button></div>)}
          </div>
        </article>
      ))}
    </main>
  );
}
