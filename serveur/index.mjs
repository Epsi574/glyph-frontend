import "dotenv/config";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { creerApp } from "./app.mjs";
import { creerComptes } from "./comptes.mjs";
import { creerPrisma } from "./prisma.mjs";

const { BETTER_AUTH_SECRET, DATABASE_URL, HOTES, PORT = 3001, VERCEL } = process.env;
if (!DATABASE_URL) throw new Error("DATABASE_URL manque, voir serveur/.env.example");

// Les adresses où le site a le droit de vivre. Vercel donne les siennes à chaque déploiement.
const hotes = VERCEL
  ? ["VERCEL_PROJECT_PRODUCTION_URL", "VERCEL_BRANCH_URL", "VERCEL_URL"].map((nom) => process.env[nom])
  : ["localhost:*", "127.0.0.1:*"];
if (HOTES) hotes.push(...HOTES.split(","));

// Le secret qui signe les cookies. Sans secret choisi, il est calculé à partir de l'adresse
// de la base, qui est déjà secrète : un réglage de moins à copier.
const secret = BETTER_AUTH_SECRET || crypto.createHash("sha256").update(`glyph, sessions, ${DATABASE_URL}`).digest("hex");

const prisma = creerPrisma();
const app = creerApp({
  prisma,
  comptes: creerComptes({ prisma, secret, hotes: hotes.filter(Boolean), derriereVercel: !!VERCEL }),
});

export default app;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  app.listen(PORT, () => console.log(`Glyph écoute sur http://localhost:${PORT}`));
}
