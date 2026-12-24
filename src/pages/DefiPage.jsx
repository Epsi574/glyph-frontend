import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { numeroDefi, texteDefi } from "../../regles/defi.js";
import { gagnantDuel } from "../../regles/duel.js";
import { jourDe } from "../../regles/packs.js";
import { BarreDefi } from "../components/BarreDefi";
import { Classement } from "../components/Classement";
import { DuelCartes } from "../components/DuelCartes";
import { mesGroupes } from "../lib/amis";
import { EN_LIGNE } from "../lib/mode";
import { garderReponses, lireReponses } from "../lib/reponses";

// Le dictionnaire est lourd : il ne se charge que si on vient jouer.
const chargement = () => import("../lib/defi.js");

export function DefiPage() {
  const [jour, setJour] = useState(() => jourDe(Date.now()));
  const [defi, setDefi] = useState(null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => { chargement().then(setDefi).catch(() => setErreur(true)); }, []);

  // Un onglet laissé ouvert la veille passe au nouveau défi quand on y revient.
  useEffect(() => {
    const verifier = () => { if (!document.hidden) setJour(jourDe(Date.now())); };
    document.addEventListener("visibilitychange", verifier);
    return () => document.removeEventListener("visibilitychange", verifier);
  }, []);

  return (
    <>
      <BarreDefi />
      {defi
        ? <Defi key={jour} jour={jour} defi={defi} />
        : <main className="page"><p className="doux" role="status">{erreur ? "Le défi n'a pas pu se charger. Recharge la page." : "Chargement…"}</p></main>}
    </>
  );
}

function Defi({ jour, defi }) {
  const [duels] = useState(() => defi.duelsDu(jour));
  const [reponses, setReponses] = useState(() => lireReponses(jour));
  const [corrige, setCorrige] = useState(false); // la bonne réponse du dernier duel est à l'écran

  const rang = corrige ? reponses.length - 1 : reponses.length;
  const paire = duels[rang];
  const justes = reponses.filter(Boolean).length;

  function choisir(id) {
    const suite = [...reponses, id === gagnantDuel(paire).id];
    setReponses(suite);
    garderReponses(jour, suite);
    setCorrige(true);
  }

  return (
    <main className="page fondu">
      <div className="entete entete-duel">
        <p className="doux">Défi du jour, n° {numeroDefi(jour)}</p>
        <h1>{paire ? "Lequel est le plus courant ?" : `${justes} sur ${duels.length}`}</h1>
        <p>{paire
          ? "Choisis le mot qui revient le plus souvent dans les livres. Tout le monde a les mêmes mots aujourd'hui."
          : "Le prochain défi arrive à minuit, heure de Paris."}</p>
        <div className="points" role="img" aria-label={`${reponses.length} duels joués sur ${duels.length}, ${justes} gagnés`}>
          {duels.map((_, i) => <i key={i} className={i < reponses.length ? (reponses[i] ? "gagne" : "joue") : ""} />)}
        </div>
      </div>

      {paire && <DuelCartes key={rang} mots={paire} gagnant={corrige ? gagnantDuel(paire).id : null} choisir={choisir} />}
      {corrige && (
        <div className="rangee centre fondu" role="status">
          <strong>{reponses[rang] ? "Bien vu." : "Raté."}</strong>
          <button className="bouton" onClick={() => setCorrige(false)} autoFocus>{reponses.length < duels.length ? "Duel suivant" : "Voir mon résultat"}</button>
        </div>
      )}
      {!paire && <Resultat jour={jour} duels={duels} reponses={reponses} />}
    </main>
  );
}

function Resultat({ jour, duels, reponses }) {
  const [message, setMessage] = useState(null);
  const texte = texteDefi(jour, reponses, `${location.origin}/defi`);

  async function copier() {
    try {
      await navigator.clipboard.writeText(texte);
      setMessage("C'est copié. Colle-le dans ta conversation.");
    } catch {
      setMessage("La copie est bloquée par ton navigateur. Sélectionne le texte pour le copier.");
    }
  }

  return (
    <>
      <section className="defi-partage">
        <pre>{texte}</pre>
        <div className="rangee centre">
          <button className="bouton" onClick={copier}>Copier mon résultat</button>
          {navigator.share && <button className="bouton bouton-clair" onClick={() => navigator.share({ text: texte }).catch(() => {})}>Partager</button>}
        </div>
        <p role="status" className="doux">{message || "Le message ne révèle aucun mot."}</p>
      </section>
      {EN_LIGNE && <EntreAmis />}
      <section className="defi-corrige">
        <h2>Les bonnes réponses</h2>
        <ol>
          {duels.map((paire, i) => {
            const bon = gagnantDuel(paire);
            return (
              <li key={bon.id}>
                <span><strong>{bon.mot}</strong> est plus courant que {paire.find((m) => m !== bon).mot}</span>
                <span className={reponses[i] ? "defi-juste" : "doux"}>{reponses[i] ? "Trouvé" : "Raté"}</span>
              </li>
            );
          })}
        </ol>
      </section>
      <div className="rangee centre"><Link to="/" className="bouton bouton-clair">Collectionner des mots</Link></div>
    </>
  );
}

// Envoie le résultat à mes groupes et montre où j'en suis. Une panne du serveur ne gâche pas le défi.
function EntreAmis() {
  const [groupes, setGroupes] = useState(null);
  const [erreur, setErreur] = useState(null);
  useEffect(() => { mesGroupes().then(setGroupes).catch((e) => setErreur(e.message)); }, []);

  if (erreur) return <p className="doux centre" role="status">Classement entre amis : {erreur}</p>;
  if (!groupes) return null;
  if (groupes.length === 0) {
    return (
      <section className="defi-bandeau fondu">
        <div><h2>Joue avec tes amis</h2><p>Crée un groupe, envoie le lien, et suivez votre classement chaque semaine. Sans compte.</p></div>
        <Link to="/amis" className="bouton">Créer un groupe</Link>
      </section>
    );
  }
  return (
    <section className="groupe fondu">
      {groupes.map((g) => <Classement key={g.code} groupe={g} />)}
      <Link to={groupes.length === 1 ? `/amis/${groupes[0].code}` : "/amis"} className="bouton bouton-clair">Inviter des amis</Link>
    </section>
  );
}
