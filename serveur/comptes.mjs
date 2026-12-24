import { createClient } from "@supabase/supabase-js";
import { ErreurJeu } from "../regles/erreur.js";

export function comptesSupabase(url, cle) {
  if (!url || !cle) throw new Error("SUPABASE_URL et SUPABASE_ANON_KEY manquent dans serveur/.env");
  const supabase = createClient(url, cle, { auth: { persistSession: false, autoRefreshToken: false } });
  return {
    async identifier(jeton) {
      const { data } = await supabase.auth.getUser(jeton);
      return data.user;
    },
    async inscrire(email, password) {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error || !data.user) throw new ErreurJeu("Inscription refusée", 400, error?.message);
      const s = data.session;
      return { utilisateur: data.user, session: s && { access_token: s.access_token, refresh_token: s.refresh_token } };
    },
  };
}
