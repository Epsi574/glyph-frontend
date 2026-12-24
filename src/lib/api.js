// Toutes les pages passent par ici. Selon le mode, la requête part vers l'API Express
// ou vers le moteur de la démo. Les deux répondent aux mêmes adresses.
import { DEMO } from "./mode";

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

const canal = DEMO ? import("../demo/index.js") : import("./serveur.js");

async function appeler(methode, chemin, corps) {
  const { requete } = await canal;
  return requete(methode, chemin, corps);
}

export const api = {
  get: (chemin) => appeler("GET", chemin),
  post: (chemin, corps) => appeler("POST", chemin, corps),
  delete: (chemin) => appeler("DELETE", chemin),
};
