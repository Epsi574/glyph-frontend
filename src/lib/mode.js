// Le site a deux modes. Par défaut, la démo : tout se joue dans le navigateur, sans compte.
// En ligne, il parle au serveur et demande une connexion. Le choix est retenu dans le navigateur.
const CLE = "glyph.mode";

export const EN_LIGNE = __EN_LIGNE__;

function choisi() {
  if (["/login", "/register"].includes(location.pathname)) return "enligne";
  try { return localStorage.getItem(CLE); } catch { return null; }
}

const mode = EN_LIGNE && choisi() === "enligne" ? "enligne" : "demo";
export const DEMO = mode === "demo";
if (EN_LIGNE) retenir(mode);

function retenir(valeur) {
  try { localStorage.setItem(CLE, valeur); } catch { /* navigation privée : on n'oublie qu'au prochain chargement */ }
}

export function revenirALaDemo() {
  retenir("demo");
  location.assign("/");
}
