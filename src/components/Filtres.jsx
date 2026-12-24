import { useEffect, useState } from "react";
import { NIVEAUX } from "../../regles/rarete.js";

export function ChoixNiveau({ niveau, onChange, compte }) {
  return (
    <div className="choix" role="group" aria-label="Niveau">
      {[1, 2, 3].map((n) => (
        <button key={n} type="button" aria-pressed={niveau === n} onClick={() => onChange(niveau === n ? null : n)}>
          <i className={`pastille niveau-${n}`} />{NIVEAUX[n]}{compte && <strong>{compte[`tier${n}`]}</strong>}
        </button>
      ))}
    </div>
  );
}

// Attend que l'on ait fini de taper avant de prévenir la page.
export function ChampRecherche({ onChange, nom = "Chercher un mot" }) {
  const [texte, setTexte] = useState("");
  useEffect(() => {
    const minuteur = setTimeout(() => onChange(texte), 250);
    return () => clearTimeout(minuteur);
  }, [texte]);
  return <input type="search" className="champ" placeholder={nom} aria-label={nom} value={texte} onChange={(e) => setTexte(e.target.value)} />;
}

export function Pages({ pagination, onChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages } = pagination;
  return (
    <nav className="rangee centre" aria-label="Pages">
      <button className="bouton bouton-clair" disabled={page <= 1} onClick={() => onChange(page - 1)}>Précédent</button>
      <span>{page} sur {totalPages}</span>
      <button className="bouton bouton-clair" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Suivant</button>
    </nav>
  );
}
