#!/usr/bin/env bash
# Lance les tests du serveur avec une base PostgreSQL jetable, créée puis effacée ici.
# Prévu pour une session Claude Code dans le cloud, sous Linux. Ailleurs, GitHub Actions
# fait les mêmes essais à chaque envoi.
set -euo pipefail
cd "$(dirname "$0")/../serveur"

outils=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | tail -1 || true)
if [ -z "$outils" ]; then
  echo "PostgreSQL n'est pas installé ici. Envoie la branche : GitHub Actions lancera ces tests."
  exit 1
fi

# Dans le cloud, binaries.prisma.sh est bloqué. Le programme qu'on y télécharge ne sert qu'à
# « prisma migrate », pas aux tests : on met un programme vide à sa place.
export PRISMA_SCHEMA_ENGINE_BINARY=/bin/true PRISMA_QUERY_ENGINE_LIBRARY=/bin/true PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1
if [ -d node_modules ]; then npx prisma generate >/dev/null; else npm ci --no-fund --no-audit | tail -1; fi

base=$(mktemp -d)
lancer() { "$@"; }
# PostgreSQL refuse de tourner en administrateur.
if [ "$(id -u)" = 0 ]; then
  chown postgres "$base"
  lancer() { runuser -u postgres -- "$@"; }
fi
trap 'lancer "$outils/pg_ctl" -D "$base/d" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$base"' EXIT

lancer "$outils/initdb" -D "$base/d" -U glyph -A trust -E UTF8 >/dev/null
lancer "$outils/pg_ctl" -D "$base/d" -l "$base/journal" -w -o "-p 5599 -k $base -c listen_addresses=127.0.0.1" start >/dev/null

# Prisma écrit des pages entières à chaque erreur attendue. On n'affiche que le résultat.
journal="${TMPDIR:-/tmp}/glyph-essai-serveur.log"
resultat=0
DATABASE_URL_TEST="postgresql://glyph@127.0.0.1:5599/postgres" npm test >"$journal" 2>&1 || resultat=$?
grep -E '^(ok|not ok) |^# (pass|fail) ' "$journal" | cut -c1-160
if [ "$resultat" != 0 ]; then
  grep -E -A12 '^not ok ' "$journal" | cut -c1-200 | head -60
  echo "Tout le détail est dans $journal. Y chercher avec grep, sans l'ouvrir en entier."
fi
exit "$resultat"
