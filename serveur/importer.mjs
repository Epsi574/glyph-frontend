// Charge dictionnaire/mots.tsv dans la base, avec le niveau et la cote de chaque mot.
import "dotenv/config";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { classer, lireDictionnaire } from "../regles/rarete.js";
import { creerPrisma } from "./prisma.mjs";

export async function importer(prisma) {
  const tsv = fs.readFileSync(new URL("../dictionnaire/mots.tsv", import.meta.url), "utf8");
  const mots = classer(lireDictionnaire(tsv));
  for (let i = 0; i < mots.length; i += 2000) {
    await prisma.mot.createMany({ data: mots.slice(i, i + 2000), skipDuplicates: true });
  }
  return mots.length;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const prisma = creerPrisma();
  console.log(`${await importer(prisma)} mots dans la base`);
  await prisma.$disconnect();
}
