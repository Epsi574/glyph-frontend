import { supabase } from "./supabase";
import { ApiError } from "./api";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

export async function requete(methode, chemin, corps) {
  const { data: { session } } = await supabase.auth.getSession();
  let reponse;
  try {
    reponse = await fetch(API_URL + chemin, {
      method: methode,
      headers: {
        "Content-Type": "application/json",
        ...(session && { Authorization: `Bearer ${session.access_token}` }),
      },
      body: corps && JSON.stringify(corps),
    });
  } catch {
    throw new ApiError("Impossible de joindre le serveur", 0);
  }
  const donnees = await reponse.json().catch(() => null);
  if (!reponse.ok) throw new ApiError(donnees?.erreur || `Erreur ${reponse.status}`, reponse.status, donnees);
  return donnees;
}
