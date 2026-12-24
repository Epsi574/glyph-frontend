// En ligne : la session est dans un cookie, et le joueur vient du serveur.
import { useCallback, useEffect, useState } from "react";
import { AuthContext } from "./AuthContext";
import { api } from "../lib/api";

export function AuthProvider({ children }) {
  const [joueur, setJoueur] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshJoueur = useCallback(async () => {
    setJoueur((await api.get("/api/moi")).joueur);
  }, []);

  useEffect(() => {
    refreshJoueur().catch(console.error).finally(() => setLoading(false));
  }, [refreshJoueur]);

  async function entrer(chemin, corps) {
    try {
      await api.post(chemin, corps);
      await refreshJoueur();
      return { success: true };
    } catch (erreur) {
      return { success: false, error: erreur.message };
    }
  }

  const valeur = {
    joueur,
    loading,
    refreshJoueur,
    isAuthenticated: !!joueur,
    login: (email, password) => entrer("/api/auth/sign-in/email", { email, password }),
    register: (email, password, pseudo) => entrer("/api/auth/sign-up/email", { email, password, name: pseudo }),
    async logout() {
      await api.post("/api/auth/sign-out", {});
      setJoueur(null);
    },
  };
  return <AuthContext.Provider value={valeur}>{children}</AuthContext.Provider>;
}
