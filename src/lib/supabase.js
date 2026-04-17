// =============================================================
// Client Supabase côté frontend
// =============================================================
// Utilisé pour l'authentification (login, register, session).
// Le token récupéré est ensuite envoyé à notre backend Express.
// =============================================================

import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  console.error(
    "❌ Les variables VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY doivent être définies dans .env"
  );
}

export const supabase = createClient(url, anonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    // Désactive le navigator lock qui cause des timeouts en dev (StrictMode)
    lock: async (name, acquireTimeout, fn) => await fn(),
  },
});
