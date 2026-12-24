// Vérifie les notes du projet : elles sont lues à chaque session, une note fausse coûte cher.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const RACINE = path.join(import.meta.dirname, "..");
const IGNORES = new Set(["node_modules", ".git", ".vercel", "dist", "genere", "package-lock.json"]);
const TEXTE = /\.(md|js|jsx|mjs|css|html|sql|json|yml|sh|prisma|txt|tsv|example)$/;

const parcourir = (dossier) => fs.readdirSync(path.join(RACINE, dossier), { withFileTypes: true }).flatMap((f) => {
  const chemin = path.posix.join(dossier, f.name);
  if (IGNORES.has(f.name)) return [];
  return f.isDirectory() ? parcourir(chemin) : [chemin];
});
const lire = (f) => fs.readFileSync(path.join(RACINE, f), "utf8");
const existe = (f) => fs.existsSync(path.join(RACINE, f));

const fichiers = parcourir(".").filter((f) => TEXTE.test(f));
const notes = fichiers.filter((f) => f.endsWith(".md"));
const sommaire = lire("CLAUDE.md");

// Rend « fichier:ligne » pour chaque ligne qui contient le motif.
const trouver = (liste, motif) => liste.flatMap((f) =>
  lire(f).split("\n").flatMap((ligne, i) => (motif.test(ligne) ? [`${f}:${i + 1}`] : [])));

test("aucun tiret cadratin, ni dans le jeu ni dans les notes", () => {
  assert.deepEqual(trouver(fichiers, new RegExp(String.fromCharCode(0x2014))), []);
});

test("aucune adresse de base ni clé dans le dépôt, qui est public", () => {
  assert.deepEqual(trouver(fichiers, /npg_\w{8,}|sb_secret_\w+|postgres(ql)?:\/\/\S+@ep-/), []);
});

test("les fichiers et les liens cités dans les notes existent", () => {
  const CHEMIN = /^(\.claude|\.github|api|dictionnaire|docs|outils|public|regles|serveur|src|tests)\/[\w./-]*$/;
  const absents = notes.flatMap((note) => {
    const texte = lire(note);
    const cites = [...texte.matchAll(/`([^`\n]+)`/g)].map(([, p]) => p)
      .filter((p) => CHEMIN.test(p) && !/\/genere\/|\.env$/.test(p));
    const liens = [...texte.matchAll(/\]\(([^)#\s]+)[^)]*\)/g)].map(([, p]) => p)
      .filter((p) => !/^[a-z]+:/i.test(p)).map((p) => path.posix.join(path.posix.dirname(note), p));
    return [...cites, ...liens].filter((p) => !existe(p)).map((p) => `${p} dans ${note}`);
  });
  assert.deepEqual(absents, []);
});

test("CLAUDE.md reste court et cite toutes les notes de docs/", () => {
  const lignes = sommaire.split("\n").length;
  assert.ok(lignes < 100, `CLAUDE.md fait ${lignes} lignes`);
  assert.deepEqual(notes.filter((f) => f.startsWith("docs/") && !sommaire.includes(`\`${f}\``)), []);
});
