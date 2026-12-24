import "dotenv/config";
import { creerApp } from "./app.mjs";
import { creerPrisma } from "./prisma.mjs";
import { comptesSupabase } from "./comptes.mjs";

const { PORT = 3001, ORIGINE_SITE, SUPABASE_URL, SUPABASE_ANON_KEY } = process.env;

creerApp({
  prisma: creerPrisma(),
  comptes: comptesSupabase(SUPABASE_URL, SUPABASE_ANON_KEY),
  origine: ORIGINE_SITE,
}).listen(PORT, () => console.log(`Glyph écoute sur http://localhost:${PORT}`));
