import { useState } from "react";
import { Link } from "react-router-dom";
import { TAILLE_LOT, prixLot } from "../../regles/lots.js";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";
import { useListe } from "../lib/useListe";
import { WordCard, pieces } from "../components/WordCard";

const nomLot = ({ genre, cle }) => (genre === "rime" ? `Finit par « ${cle} »` : `Commence par ${cle.toUpperCase()}`);
const cleLot = (l) => `${l.genre}/${l.cle}`;

export function LotsPage() {
  const { refreshJoueur } = useAuth();
  const { donnees, erreur, recharger } = useListe("/api/lots", {});
  const [ouvert, setOuvert] = useState(null);
  const [choisis, setChoisis] = useState([]);
  const [message, setMessage] = useState(null);

  const lots = donnees?.lots || [];
  const lot = lots.find((l) => cleLot(l) === ouvert);
  const mots = lot ? lot.mots.filter((m) => choisis.includes(m.id)) : [];
  const complet = mots.length === TAILLE_LOT;

  function ouvrir(l) {
    setOuvert(cleLot(l));
    setChoisis(l.mots.slice(0, TAILLE_LOT).map((m) => m.id)); // les moins chers, pour ne pas vendre un trésor par mégarde
    setMessage(null);
  }
  const basculer = (id) => setChoisis((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length < TAILLE_LOT ? [...c, id] : c));

  async function vendre() {
    try {
      const { prix } = await api.post("/api/lots", { motIds: mots.map((m) => m.id) });
      setMessage({ texte: `Lot vendu pour ${pieces(prix)}. Ces mots sont de nouveau libres.` });
      setOuvert(null);
    } catch (e) {
      setMessage({ erreur: true, texte: e.message });
    }
    await Promise.all([refreshJoueur(), recharger()]);
  }

  return (
    <main className="page fondu">
      <div className="entete">
        <h1>Vendre un lot au jeu</h1>
        <p>Le jeu n'achète pas un mot seul. Il lui en faut cinq qui vont ensemble : la même première lettre, payée 75 % de la cote, ou les trois mêmes dernières lettres, payées 100 %.</p>
        <p className="doux">Les accents ne comptent pas. Un mot vendu au jeu quitte ta collection et peut ressortir dans un pack. <Link to="/vendre">Vendre plutôt à un joueur</Link></p>
      </div>
      {(message || erreur) && <p role="status" className={`message${message?.erreur || erreur ? " message-erreur" : ""}`}>{message?.texte || erreur}</p>}
      {donnees && lots.length === 0 && (
        <div className="vide"><h3>Pas encore de lot en vue</h3><p className="doux">Il te faut au moins deux mots qui vont ensemble pour en commencer un.</p><Link to="/pack" className="bouton">Ouvrir un pack</Link></div>
      )}
      <div className="choix">
        {lots.map((l) => (
          <button key={cleLot(l)} aria-pressed={cleLot(l) === ouvert} onClick={() => ouvrir(l)}>{nomLot(l)} <strong>{Math.min(l.mots.length, TAILLE_LOT)} sur {TAILLE_LOT}</strong></button>
        ))}
      </div>
      {lot && (
        <>
          <div className="rangee">
            {lot.mots.length < TAILLE_LOT
              ? <p>Il te manque {TAILLE_LOT - lot.mots.length} {TAILLE_LOT - lot.mots.length > 1 ? "mots" : "mot"} pour ce lot. <Link to="/marche">Chercher au marché</Link></p>
              : <button className="bouton" disabled={!complet} onClick={vendre}>{complet ? `Vendre ces cinq mots pour ${pieces(prixLot(lot.genre, mots))}` : `${mots.length} sur ${TAILLE_LOT} choisis`}</button>}
          </div>
          <div className="grille">
            {lot.mots.map((m) => <WordCard key={m.id} mot={m} choisi={choisis.includes(m.id)} onClick={() => basculer(m.id)} />)}
          </div>
        </>
      )}
    </main>
  );
}
