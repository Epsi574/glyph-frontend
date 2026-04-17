// =============================================================
// Contexte d'authentification
// =============================================================
// Expose partout dans l'app :
//   - user     : l'utilisateur Supabase (email, id)
//   - joueur   : le profil joueur (pseudo, monnaie...)
//   - loading  : true pendant la vérification initiale de session
//   - login / register / logout : fonctions d'auth
//
// Usage dans un composant :
//   import { useAuth } from "../contexts/AuthContext";
//   const { user, joueur, login, logout } = useAuth();
// =============================================================

import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { api, ApiError } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [joueur, setJoueur] = useState(null);
  const [loading, setLoading] = useState(true);

  // Charger le profil joueur depuis notre backend
  async function chargerProfil() {
    try {
      const data = await api.get("/api/auth/me");
      setJoueur(data.joueur);
    } catch (err) {
      console.error("Erreur chargement profil :", err);
      setJoueur(null);
    }
  }

  // Au montage, on vérifie s'il y a une session existante
  useEffect(() => {
    let mounted = true;

    async function init() {
      const { data: { session } } = await supabase.auth.getSession();

      if (mounted) {
        if (session?.user) {
          setUser(session.user);
          await chargerProfil();
        }
        setLoading(false);
      }
    }

    init();

    // Écouter les changements d'auth (login, logout, refresh token)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;

        setUser(session?.user || null);
        if (session?.user) {
          await chargerProfil();
        } else {
          setJoueur(null);
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // ── Inscription ──
  async function register(email, password, pseudo) {
  try {
    const data = await api.post("/api/auth/register", { email, password, pseudo });
    if (data.session) {
      const { error } = await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });
      if (error) throw error;
    }

    return { success: true, message: data.message };
  } catch (err) {
    if (err instanceof ApiError) {
      return { success: false, error: err.message, detail: err.data?.detail };
    }
    return { success: false, error: err.message };
  }
}

  // ── Connexion ──
  async function login(email, password) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return { success: false, error: traduireErreurSupabase(error.message) };
      }

      // Le onAuthStateChange se chargera de mettre à jour user + charger le profil
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  // ── Déconnexion ──
  async function logout() {
    await supabase.auth.signOut();
    setUser(null);
    setJoueur(null);
  }

  // ── Rafraîchir le profil (après un pack, un achat, etc.) ──
  async function refreshJoueur() {
    if (user) {
      await chargerProfil();
    }
  }

  const value = {
    user,
    joueur,
    loading,
    login,
    register,
    logout,
    refreshJoueur,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth doit être utilisé dans un AuthProvider");
  }
  return context;
}

// Traduction des messages d'erreur Supabase anglais en français
function traduireErreurSupabase(msg) {
  const traductions = {
    "Invalid login credentials": "Email ou mot de passe incorrect",
    "Email not confirmed": "Tu dois confirmer ton email avant de te connecter",
    "User already registered": "Cet email est déjà utilisé",
  };
  return traductions[msg] || msg;
}
