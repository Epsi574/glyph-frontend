import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { DUELS_DU_DEFI } from "../../regles/defi.js";
import { jourDe } from "../../regles/packs.js";
import { BarreDefi } from "../components/BarreDefi";
import { Classement, Inviter } from "../components/Classement";
import { creerGroupe, mesGroupes, quitterGroupe, rejoindreGroupe, voirGroupe } from "../lib/amis";
import { lireReponses } from "../lib/reponses";

// /amis montre tous mes groupes, /amis/CODE un seul, ou l'invitation si je n'en suis pas.
export function AmisPage() {
  const { code } = useParams();
  return (
    <>
      <BarreDefi />
      <main className="page fondu">{code ? <Groupe key={code} code={code} /> : <MesGroupes />}</main>
    </>
  );
}

// Charge, puis recharge quand on revient sur l'onglet : les amis ont pu jouer entre-temps.
function useServeur(lire) {
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState(null);
  const charger = useCallback(async () => {
    try {
      setDonnees(await lire());
      setErreur(null);
    } catch (e) {
      setErreur(e.message);
    }
  }, [lire]);
  useEffect(() => {
    charger();
    const revenir = () => { if (!document.hidden) charger(); };
    document.addEventListener("visibilitychange", revenir);
    return () => document.removeEventListener("visibilitychange", revenir);
  }, [charger]);
  return { donnees, erreur, charger };
}

function Attente({ erreur }) {
  return erreur
    ? <p className="message message-erreur" role="alert">{erreur}</p>
    : <p className="doux" role="status">Chargement…</p>;
}

function MesGroupes() {
  const { donnees: groupes, erreur } = useServeur(mesGroupes);
  const navigate = useNavigate();
  return (
    <>
      <div className="entete">
        <h1>Le classement entre amis</h1>
        <p>Chaque bonne réponse au défi du jour vaut un point. On compte du lundi au dimanche, puis tout le monde repart de zéro.</p>
      </div>
      {!groupes ? <Attente erreur={erreur} /> : (
        <>
          {groupes.length > 0 && <JouerLeDefi />}
          {groupes.map((g) => (
            <section key={g.code} className="groupe">
              <Classement groupe={g} />
              <Link to={`/amis/${g.code}`} className="bouton bouton-clair">Inviter ou quitter</Link>
            </section>
          ))}
          <section className="groupe">
            <h2>{groupes.length ? "Créer un autre groupe" : "Créer un groupe"}</h2>
            <p className="doux">Tu reçois un lien à envoyer à tes amis. Ils n'ont pas besoin de compte.</p>
            <Formulaire bouton="Créer le groupe" avecNom
              envoyer={async (nom, pseudo) => navigate(`/amis/${(await creerGroupe(nom, pseudo)).code}`)} />
          </section>
        </>
      )}
    </>
  );
}

function Groupe({ code }) {
  const lire = useCallback(() => voirGroupe(code), [code]);
  const { donnees: groupe, erreur, charger } = useServeur(lire);
  if (!groupe) return <><Attente erreur={erreur} />{erreur && <p><Link to="/amis">Voir mes groupes</Link></p>}</>;

  if (!groupe.membre) {
    return (
      <section className="groupe">
        <div className="entete">
          <h1>Rejoins « {groupe.nom} »</h1>
          <p>{groupe.taille > 1 ? `${groupe.taille} personnes jouent` : "Une personne joue"} déjà dans ce groupe. Chaque jour, cinq duels de mots, les mêmes pour tout le monde. Chaque bonne réponse vaut un point.</p>
        </div>
        <Formulaire bouton="Rejoindre le groupe" envoyer={async (_, pseudo) => { await rejoindreGroupe(code, pseudo); await charger(); }} />
      </section>
    );
  }
  return (
    <>
      <div className="entete"><h1>{groupe.nom}</h1></div>
      <JouerLeDefi />
      <Classement groupe={groupe} titre="Cette semaine" />
      <section className="groupe">
        <h2>Inviter des amis</h2>
        <p className="doux">Toute personne qui a le lien peut rejoindre le groupe.</p>
        <Inviter groupe={groupe} />
      </section>
      <div className="rangee">
        <Link to="/amis">Tous mes groupes</Link>
        <Quitter code={code} />
      </div>
    </>
  );
}

function JouerLeDefi() {
  if (lireReponses(jourDe(Date.now())).length === DUELS_DU_DEFI) return null;
  return <div className="rangee"><Link to="/defi" className="bouton">Jouer le défi du jour</Link></div>;
}

function Quitter({ code }) {
  const navigate = useNavigate();
  const [demande, setDemande] = useState(false);
  const [erreur, setErreur] = useState(null);
  const quitter = () => quitterGroupe(code).then(() => navigate("/amis"), (e) => setErreur(e.message));
  if (!demande) return <button className="lien-texte" onClick={() => setDemande(true)}>Quitter ce groupe</button>;
  return (
    <>
      <span>Quitter le groupe ?</span>
      <button className="bouton bouton-petit" onClick={quitter} autoFocus>Oui, quitter</button>
      <button className="bouton bouton-clair bouton-petit" onClick={() => setDemande(false)}>Rester</button>
      {erreur && <span role="alert">{erreur}</span>}
    </>
  );
}

function Formulaire({ avecNom, bouton, envoyer }) {
  const [erreur, setErreur] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  async function soumettre(e) {
    e.preventDefault();
    const champs = new FormData(e.currentTarget);
    setEnvoi(true);
    setErreur(null);
    try {
      await envoyer(champs.get("nom"), champs.get("pseudo"));
    } catch (err) {
      setErreur(err.message);
      setEnvoi(false);
    }
  }

  return (
    <form className="groupe-formulaire" onSubmit={soumettre}>
      {avecNom && <label className="etiquette">Nom du groupe<input className="champ" name="nom" required minLength={2} maxLength={20} autoComplete="off" placeholder="Les cousins" /></label>}
      <label className="etiquette">Ton prénom, visible par le groupe<input className="champ" name="pseudo" required minLength={2} maxLength={20} autoComplete="given-name" /></label>
      {erreur && <p className="message message-erreur" role="alert">{erreur}</p>}
      <button className="bouton" disabled={envoi}>{bouton}</button>
    </form>
  );
}
