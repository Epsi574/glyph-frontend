import { NIVEAUX } from "../../regles/rarete.js";
import { Lettrine } from "./Lettrine";

const nombre = new Intl.NumberFormat("fr-FR");
export const pieces = (n) => `${nombre.format(n)} ${n > 1 ? "pièces" : "pièce"}`;

// Largeur approchée d'un mot, en cadratins, pour que les plus longs tiennent sur la carte.
export function largeur(mot) {
  let total = 0;
  for (const lettre of mot) total += "mwœæ".includes(lettre) ? 0.96 : "iljftrîï".includes(lettre) ? 0.4 : 0.6;
  return total.toFixed(2);
}

export function WordCard({ mot, children, onClick, choisi }) {
  const Balise = onClick ? "button" : "article";
  return (
    <Balise className={`carte niveau-${mot.tier}${choisi ? " carte-choisie" : ""}`} onClick={onClick} type={onClick && "button"} aria-pressed={onClick ? !!choisi : undefined}>
      <span className="carte-tete">
        <Lettrine mot={mot.mot} />
        <span className="carte-niveau">{NIVEAUX[mot.tier]}</span>
      </span>
      <span className="carte-corps">
        <span className="carte-mot" style={{ "--largeur": largeur(mot.mot) }}>{mot.mot}</span>
        <span className="carte-infos">
          <span>cote <strong>{nombre.format(mot.cote)}</strong></span>
          <span>{[...mot.mot].length} lettres</span>
        </span>
        {children}
      </span>
    </Balise>
  );
}
