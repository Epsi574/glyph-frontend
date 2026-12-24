import { Link, NavLink } from "react-router-dom";
import { collectionsDuMot } from "../../regles/collections.js";

// Les deux vues de la page Collection : tous ses mots, ou ce qu'il reste à réunir.
export function OngletsCollection() {
  return (
    <nav className="choix" aria-label="Ma collection">
      <NavLink to="/inventaire" end>Tous mes mots</NavLink>
      <NavLink to="/inventaire/collections">À compléter</NavLink>
    </nav>
  );
}

// Une barre qui se remplit, avec un repère à chaque palier.
export function Avancee({ avancee, paliers }) {
  const fin = paliers.at(-1).objectif;
  return (
    <div className="avancee" role="progressbar" aria-valuemin={0} aria-valuemax={fin} aria-valuenow={Math.min(avancee, fin)} aria-label="Avancée">
      <i style={{ width: `${Math.min(100, (avancee / fin) * 100)}%` }} />
      {paliers.slice(0, -1).map((p) => <b key={p.objectif} style={{ left: `${(p.objectif / fin) * 100}%` }} />)}
    </div>
  );
}

// Après un pack : les collections que ces mots font avancer.
export function PourCollections({ cartes }) {
  const lignes = cartes.flatMap((carte) => collectionsDuMot(carte).map((c) => ({ mot: carte.mot, c })));
  if (lignes.length === 0) return null;
  return (
    <ul className="pour-collections fondu">
      {lignes.map(({ mot, c }) => (
        <li key={mot + c.id}>« {mot} » compte pour <Link to={`/inventaire/collections/${c.id}`}>{c.nom}</Link></li>
      ))}
    </ul>
  );
}
