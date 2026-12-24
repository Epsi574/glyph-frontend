// Vercel lance ce fichier avant de construire le site : il crée les tables et charge les mots.
import "dotenv/config";
import { execFileSync } from "node:child_process";
import { importer } from "./importer.mjs";
import { creerPrisma } from "./prisma.mjs";

const { DATABASE_URL, VERCEL_ENV } = process.env;

if (!DATABASE_URL) {
  console.log("Pas de base de données : le site n'aura que la démo.");
} else {
  const prisma = creerPrisma();
  const [{ pretes }] = await prisma.$queryRaw`SELECT to_regclass('public.mots') IS NOT NULL AS pretes`;
  // Une préversion partage la base du vrai site : elle peut la remplir, jamais la modifier.
  if (pretes && VERCEL_ENV === "preview") {
    console.log("Préversion : la base existe déjà, on n'y touche pas.");
  } else {
    execFileSync("npx", ["prisma", "migrate", "deploy"], { cwd: import.meta.dirname, stdio: "inherit" });
    const deja = await prisma.mot.count();
    console.log(deja ? `${deja} mots déjà dans la base` : `${await importer(prisma)} mots chargés`);
  }
  await prisma.$disconnect();
}
