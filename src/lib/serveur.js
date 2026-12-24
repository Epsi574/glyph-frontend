// Parle au serveur Express, à la même adresse que le site. Le cookie de session part tout seul.
import { ApiError } from "./api";

// Better Auth répond en anglais, avec un code.
const ERREURS = {
  INVALID_EMAIL_OR_PASSWORD: "Adresse mail ou mot de passe incorrect",
  INVALID_EMAIL: "Cette adresse mail n'est pas valide",
  VALIDATION_ERROR: "Vérifie ton adresse mail et ton mot de passe",
  USER_ALREADY_EXISTS: "Cette adresse mail a déjà un compte",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Cette adresse mail a déjà un compte",
  PASSWORD_TOO_SHORT: "Le mot de passe doit faire au moins 8 caractères",
  PASSWORD_TOO_LONG: "Le mot de passe est trop long",
  FAILED_TO_CREATE_USER: "Ce pseudo ou cette adresse vient d'être pris",
};

export async function requete(methode, chemin, corps) {
  let reponse;
  try {
    reponse = await fetch(chemin, {
      method: methode,
      headers: { "Content-Type": "application/json" },
      body: corps && JSON.stringify(corps),
    });
  } catch {
    throw new ApiError("Impossible de joindre le serveur", 0);
  }
  const donnees = await reponse.json().catch(() => null);
  if (reponse.ok) return donnees;
  const message = reponse.status === 429
    ? "Trop d'essais. Attends un peu avant de recommencer."
    : donnees?.erreur || ERREURS[donnees?.code] || (donnees?.code === "PSEUDO" && donnees.message);
  throw new ApiError(message || `Erreur ${reponse.status}`, reponse.status, donnees);
}
