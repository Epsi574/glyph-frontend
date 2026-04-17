// =============================================================
// Helper pour appeler notre backend Express
// =============================================================
// Gère automatiquement :
//  - L'URL de base (depuis .env)
//  - Le header Authorization avec le token Supabase
//  - Le parsing JSON
//  - La gestion des erreurs
//
// Usage :
//   import { api } from "../lib/api";
//   const data = await api.get("/api/inventaire");
//   const result = await api.post("/api/pack/ouvrir");
// =============================================================

import { supabase } from "./supabase";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

// Récupère le token actuel depuis Supabase
async function getToken() {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token || null;
}

// Fonction de base qui construit et envoie la requête
async function request(method, path, body = null, options = {}) {
  const token = await getToken();

  const headers = {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const config = {
    method,
    headers,
    ...(body && { body: JSON.stringify(body) }),
  };

  const url = `${API_URL}${path}`;

  let response;
  try {
    response = await fetch(url, config);
  } catch (err) {
    throw new ApiError(
      "Impossible de joindre le serveur",
      0,
      { detail: "Vérifie que le backend tourne sur " + API_URL }
    );
  }

  // Essaie de parser le JSON même en cas d'erreur
  let data;
  const contentType = response.headers.get("content-type");
  if (contentType?.includes("application/json")) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    throw new ApiError(
      data?.erreur || `Erreur ${response.status}`,
      response.status,
      data
    );
  }

  return data;
}

// Classe d'erreur customisée pour avoir accès au status HTTP
export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export const api = {
  get: (path, options) => request("GET", path, null, options),
  post: (path, body, options) => request("POST", path, body, options),
  put: (path, body, options) => request("PUT", path, body, options),
  delete: (path, options) => request("DELETE", path, null, options),
};
