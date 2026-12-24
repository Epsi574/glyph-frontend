// Dans la démo, on est connecté tout de suite, avec un joueur neuf.
import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthContext } from "./AuthContext";
import { api } from "../lib/api";

export function AuthProvider({ children }) {
  const [joueur, setJoueur] = useState(null);

  const refreshJoueur = useCallback(async () => {
    setJoueur((await api.get("/api/auth/me")).joueur);
  }, []);

  useEffect(() => { refreshJoueur(); }, [refreshJoueur]);

  const valeur = useMemo(
    () => ({ joueur, refreshJoueur, loading: !joueur, isAuthenticated: !!joueur }),
    [joueur, refreshJoueur]
  );
  return <AuthContext.Provider value={valeur}>{children}</AuthContext.Provider>;
}
