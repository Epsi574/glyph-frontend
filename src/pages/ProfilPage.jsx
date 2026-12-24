import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { Proposer } from "../components/Proposer";
import { WordCard } from "../components/WordCard";

export function ProfilPage() {
  const { pseudo } = useParams();
  const { joueur: moi } = useAuth();
  const [profil, setProfil] = useState(null);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    setProfil(null);
    setErreur(null);
    api.get(`/api/profil/${encodeURIComponent(pseudo)}`).then(setProfil).catch((e) => setErreur(e.message));
  }, [pseudo]);

  if (!profil) return <main className="page"><p className="doux">{erreur || "Chargement…"}</p></main>;
  const { joueur, stats, vitrine } = profil;
  const depuis = new Date(joueur.dateInscription).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

  return (
    <main className="page fondu">
      <div className="entete"><h1 style={{ overflowWrap: "anywhere" }}>{joueur.pseudo}</h1><p className="doux">Collectionne depuis {depuis}.</p></div>
      <div className="bilan" style={{ justifyContent: "flex-start" }}>
        <span className="chiffre"><strong>{stats.totalMots}</strong>mots</span>
        <span className="chiffre"><strong>{stats.parTier.tier3}</strong>prisés</span>
        <span className="chiffre"><strong>{stats.valeur.toLocaleString("fr-FR")}</strong>pièces, au prix de la cote</span>
        <span className="chiffre"><strong>{stats.enVente}</strong>en vente</span>
      </div>
      {vitrine.length > 0 && <h2>Ses plus beaux mots</h2>}
      <div className="grille">{vitrine.map((mot) => <WordCard key={mot.id} mot={mot}>{joueur.pseudo !== moi.pseudo && <Proposer mot={mot} />}</WordCard>)}</div>
    </main>
  );
}
