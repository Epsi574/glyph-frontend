import { Lettrine } from "./Lettrine";
import { largeur } from "./WordCard";

const parMillion = (f) => `${f.toLocaleString("fr-FR", { maximumFractionDigits: f < 10 ? 1 : 0 })} fois par million de mots`;

// Les deux cartes d'un duel. `gagnant` est l'identifiant du bon mot, une fois la réponse donnée.
export function DuelCartes({ mots, gagnant, choisir }) {
  return (
    <div className="duel">
      {mots.map((m) => (
        <button key={m.id} type="button" disabled={!!gagnant} onClick={() => choisir(m.id)}
          className={`duel-carte${gagnant ? (m.id === gagnant ? " duel-gagnant" : " duel-perdant") : ""}`}>
          <span className="carte-tete"><Lettrine mot={m.mot} /></span>
          <span className="carte-corps">
            <span className="carte-mot" style={{ "--largeur": largeur(m.mot) }}>{m.mot}</span>
            {gagnant && <span className="doux fondu" style={{ fontSize: 14 }}>{parMillion(m.frequence)}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}
