import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";

// Charge une liste paginée et la recharge quand un filtre change.
export function useListe(adresse, filtres) {
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState(null);
  const derniere = useRef(0);
  const params = new URLSearchParams(Object.entries(filtres).filter(([, v]) => v)).toString();

  const recharger = useCallback(async () => {
    const numero = ++derniere.current;
    try {
      const reponse = await api.get(`${adresse}?${params}`);
      if (numero === derniere.current) setDonnees(reponse);
    } catch (e) {
      if (numero === derniere.current) setErreur(e.message);
    }
  }, [adresse, params]);

  useEffect(() => { recharger(); }, [recharger]);
  return { donnees, erreur, recharger };
}
