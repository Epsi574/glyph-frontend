// Le site a deux modes. Par défaut, la démo : tout se joue dans le navigateur, sans compte.
// Avec VITE_MODE_JEU=serveur, il parle à l'API Express et demande une connexion.
export const DEMO = import.meta.env.VITE_MODE_JEU !== "serveur";
