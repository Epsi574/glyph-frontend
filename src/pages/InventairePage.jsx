import { useState } from "react";
import { Link } from "react-router-dom";
import { useListe } from "../lib/useListe";
import { OngletsCollection } from "../components/Collections";
import { ChampRecherche, ChoixNiveau, Pages } from "../components/Filtres";
import { WordCard, pieces } from "../components/WordCard";

export function InventairePage() {
  const [filtres, setFiltres] = useState({ tri: "recent", tier: null, recherche: "", page: 1, limite: 24 });
  const { donnees, erreur } = useListe("/api/inventaire", filtres);
  const changer = (modif) => setFiltres((f) => ({ ...f, page: 1, ...modif }));

  if (!donnees) return <main className="page"><p className="doux">{erreur || "Chargement…"}</p></main>;
  const { mots, stats, pagination } = donnees;

  if (stats.totalInventaire === 0) {
    return (
      <main className="page fondu">
        <h1>Ma collection</h1>
        <OngletsCollection />
        <div className="vide">
          <h3>Elle est encore vide</h3>
          <p className="doux">Ton premier pack t'offre trois mots.</p>
          <Link to="/pack" className="bouton">Ouvrir le pack du jour</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page fondu">
      <div className="entete">
        <h1>Ma collection</h1>
        <p>{stats.totalInventaire} {stats.totalInventaire > 1 ? "mots" : "mot"}, {pieces(stats.valeur)} au prix de la cote.</p>
      </div>
      <OngletsCollection />
      <div className="filtres">
        <ChampRecherche onChange={(recherche) => changer({ recherche })} />
        <ChoixNiveau niveau={filtres.tier} compte={stats.parTier} onChange={(tier) => changer({ tier })} />
        <select className="champ" aria-label="Trier" value={filtres.tri} onChange={(e) => changer({ tri: e.target.value })}>
          <option value="recent">Les plus récents</option>
          <option value="cote">Les plus chers</option>
          <option value="alphabetique">De A à Z</option>
        </select>
        <Link to="/vendre" className="bouton">Vendre un mot</Link>
      </div>
      {mots.length === 0
        ? <p className="vide doux">Aucun de tes mots ne correspond.</p>
        : <div className="grille">{mots.map((mot) => <WordCard key={mot.id} mot={mot} />)}</div>}
      <Pages pagination={pagination} onChange={(page) => changer({ page })} />
    </main>
  );
}
