import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { Avancee, OngletsCollection } from "../components/Collections";
import { Lettrine } from "../components/Lettrine";

function suite({ avancee, paliers }) {
  if (paliers.some((p) => p.etat === "pret")) return <strong className="a-toucher">Des pièces t'attendent</strong>;
  const prochain = paliers.find((p) => p.etat === "a-venir");
  if (!prochain) return <span className="affaire">Complète</span>;
  return <span className="doux">{avancee} sur {prochain.objectif}, pour {prochain.gain} pièces</span>;
}

export function CollectionsPage() {
  const [collections, setCollections] = useState(null);
  const [erreur, setErreur] = useState(null);
  useEffect(() => { api.get("/api/collections").then((r) => setCollections(r.collections)).catch((e) => setErreur(e.message)); }, []);

  return (
    <main className="page fondu">
      <div className="entete">
        <h1>Collections à compléter</h1>
        <p>Réunis des mots qui ont un point commun. Chaque palier atteint rapporte des pièces, une seule fois.</p>
      </div>
      <OngletsCollection />
      {!collections && <p className="doux">{erreur || "Chargement…"}</p>}
      <div className="collections">
        {collections?.map((c) => (
          <Link key={c.id} to={`/inventaire/collections/${c.id}`} className="collection">
            <span className={`resultat-lettre niveau-${niveauAtteint(c)}`}><Lettrine mot={c.nom.replace(/^(L'|Les? |La )/, "")} /></span>
            <span className="collection-texte">
              <h2>{c.nom}</h2>
              <span className="doux">{c.description}</span>
              <Avancee {...c} />
              {suite(c)}
            </span>
          </Link>
        ))}
      </div>
    </main>
  );
}

// La lettrine change de couleur quand la collection avance, comme les niveaux des cartes.
const niveauAtteint = ({ paliers }) => Math.max(1, paliers.filter((p) => p.etat !== "a-venir").length);
