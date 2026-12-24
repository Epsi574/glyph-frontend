import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { WordCard, pieces } from "./WordCard";

export function Ecart({ prix, cote }) {
  const ecart = Math.round((prix / cote - 1) * 100);
  if (ecart <= -5) return <span className="affaire">{-ecart} % sous la cote</span>;
  if (ecart >= 5) return <span className="cher">{ecart} % au-dessus</span>;
  return <span className="vendeur">au prix de la cote</span>;
}

// Un mot en vente, avec son prix et de quoi l'acheter.
export function Annonce({ vente, onAcheter }) {
  const { joueur } = useAuth();
  const manque = vente.prix - joueur.monnaie;
  return (
    <WordCard mot={vente.mot}>
      <span className="carte-prix"><strong>{pieces(vente.prix)}</strong></span>
      <Ecart prix={vente.prix} cote={vente.mot.cote} />
      <span className="vendeur">par <Link to={`/profil/${vente.vendeur.pseudo}`}>{vente.vendeur.pseudo}</Link></span>
      {vente.vendeur.id !== joueur.id && (
        <button className="bouton bouton-petit" disabled={manque > 0} onClick={() => onAcheter(vente)} aria-label={`Acheter ${vente.mot.mot}`}>
          {manque > 0 ? `Il manque ${manque}` : "Acheter"}
        </button>
      )}
    </WordCard>
  );
}
