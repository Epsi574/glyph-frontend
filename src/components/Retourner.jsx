import { useEffect, useRef, useState } from "react";
import { Lettrine } from "./Lettrine";
import { WordCard } from "./WordCard";

const NOMS = { quotidien: "Le quotidien", decouverte: "La découverte", privilege: "Le privilège" };

// Trois cartes face cachée, à retourner dans l'ordre.
// La dernière tremble si elle cache mieux qu'un mot oublié, et deux fois plus longtemps s'il est prisé.
export function Retourner({ cartes, onFini }) {
  const [vues, setVues] = useState(0);
  const [tremble, setTremble] = useState(false);
  const places = useRef([]);

  // Sur téléphone, les cartes sont les unes sous les autres : on amène la suivante à l'écran.
  useEffect(() => {
    if (vues === 0 || vues === cartes.length) return;
    const minuteur = setTimeout(() => places.current[vues]?.scrollIntoView({ behavior: "smooth", block: "center" }), 900);
    return () => clearTimeout(minuteur);
  }, [vues, cartes.length]);

  function montrer() {
    setTremble(false);
    setVues(vues + 1);
    if (vues + 1 === cartes.length) setTimeout(onFini, 700);
  }

  function retourner(i) {
    if (i !== vues || tremble) return;
    const derniere = i === cartes.length - 1;
    if (derniere && cartes[i].tier > 1) {
      setTremble(true);
      setTimeout(montrer, cartes[i].tier === 3 ? 1800 : 900);
    } else montrer();
  }

  return (
    <div className="pack">
      {cartes.map((carte, i) => {
        const vue = i < vues;
        const prete = i === vues;
        return (
          <div key={carte.id} className="pack-place" ref={(el) => { places.current[i] = el; }}>
            <p>{NOMS[carte.slotNom]}</p>
            <button
              type="button"
              className={`retourne${vue ? " vue" : ""}${prete ? " prete" : ""}${prete && tremble ? " tremble" : ""}`}
              onClick={() => retourner(i)}
              disabled={!prete}
              aria-label={vue ? `${carte.mot}, cote ${carte.cote}` : `Retourner la carte ${i + 1}`}
            >
              <span className="dos"><Lettrine mot={`g${i}`} /></span>
              <WordCard mot={carte} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
