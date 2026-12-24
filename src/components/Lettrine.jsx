import { useId } from "react";
import { mosaique } from "../lib/mosaique";

// L'initiale d'un mot, comme en tête de chapitre, remplie par la mosaïque de ce mot.
export function Lettrine({ mot }) {
  const id = useId();
  const initiale = mot[0].toUpperCase();
  const accent = initiale.normalize("NFD").length > 1;
  const lettre = { x: 50, y: accent ? 92 : 87, textAnchor: "middle", className: "lettrine-lettre", fontSize: accent ? 88 : 108 };
  return (
    <svg className="lettrine" viewBox="0 0 100 100" aria-hidden="true">
      <clipPath id={id}><text {...lettre}>{initiale}</text></clipPath>
      <text {...lettre} fill="var(--joint)">{initiale}</text>
      <g clipPath={`url(#${id})`}>
        {mosaique(mot).map((eclat, i) => <path key={i} d={eclat.d} fill={`var(--ton-${eclat.ton})`} />)}
      </g>
    </svg>
  );
}
