import { useState } from "react";
import { DUELS_DU_DEFI } from "../../regles/defi.js";

const INITIALES = ["L", "M", "M", "J", "V", "S", "D"];
const JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const enumerer = (noms) => (noms.length > 1 ? `${noms.slice(0, -1).join(", ")} et ${noms.at(-1)}` : noms[0]);

// Le tableau de la semaine d'un groupe, tel que le serveur le rend.
export function Classement({ groupe, titre = groupe.nom }) {
  const { jour, jours, lignes, semainePassee } = groupe;
  return (
    <div className="classement">
      <table>
        <caption className="doux">Bonnes réponses au défi du jour, du lundi au dimanche</caption>
        <thead>
          <tr>
            <th scope="col"><span className="cache">Place</span></th>
            <th scope="col" className="classement-nom">{titre}</th>
            {jours.map((j, i) => (
              <th key={j} scope="col" className={j === jour ? "classement-jour auj" : "classement-jour"}>
                <span aria-hidden="true">{INITIALES[i]}</span><span className="cache">{JOURS[i]}</span>
              </th>
            ))}
            <th scope="col">Total</th>
          </tr>
        </thead>
        <tbody>
          {lignes.map((l) => (
            <tr key={l.pseudo} className={l.moi ? "moi" : ""}>
              <td className="classement-place">{l.place}</td>
              <th scope="row" className="classement-nom">{l.pseudo}{l.moi && <span className="doux"> (toi)</span>}</th>
              {l.jours.map((n, i) => (
                <td key={jours[i]} className="classement-jour">
                  {n === null
                    ? <span className="case vide-jour"><span className="cache">pas joué</span></span>
                    : <span className={n === DUELS_DU_DEFI ? "case parfait" : "case"}>{n}</span>}
                </td>
              ))}
              <td className="classement-total">{l.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {semainePassee && <p className="doux">Semaine dernière : {enumerer(semainePassee.gagnants)} en tête, avec {semainePassee.points} {semainePassee.points > 1 ? "points" : "point"}.</p>}
    </div>
  );
}

export function Inviter({ groupe }) {
  const [message, setMessage] = useState(null);
  const lien = `${location.origin}/amis/${groupe.code}`;
  const texte = `Rejoins « ${groupe.nom} » sur Glyph : cinq duels de mots par jour, et un classement chaque semaine.\n${lien}`;

  async function copier() {
    try {
      await navigator.clipboard.writeText(texte);
      setMessage("C'est copié. Colle l'invitation dans ta conversation.");
    } catch {
      setMessage(`La copie est bloquée par ton navigateur. Voici le lien : ${lien}`);
    }
  }

  return (
    <>
      <div className="rangee">
        <button className="bouton" onClick={copier}>Copier l'invitation</button>
        {navigator.share && <button className="bouton bouton-clair" onClick={() => navigator.share({ text: texte }).catch(() => {})}>Partager</button>}
      </div>
      <p role="status" className="doux lien-invitation">{message}</p>
    </>
  );
}
