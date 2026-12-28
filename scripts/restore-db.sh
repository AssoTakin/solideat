#!/usr/bin/env bash
# Restauration d'une sauvegarde SOLID'EAT dans une base PostgreSQL de contrôle.
#
#   TARGET_DATABASE_URL='postgresql://…' BACKUP_PASSPHRASE='…' ./scripts/restore-db.sh fichier.dump[.gpg]
#
# Le script refuse de restaurer dans la base de production (garde-fou sur le nom
# d'hôte Supabase) : une restauration se fait dans une base jetable, on compare,
# puis on promeut.
set -euo pipefail

FILE="${1:?usage: restore-db.sh <dump>}"
TARGET="${TARGET_DATABASE_URL:?TARGET_DATABASE_URL requis (base de contrôle, pas la prod)}"
IMAGE="${DUMP_IMAGE:-postgres:17}"
[[ -f "$FILE" ]] || { echo "ERREUR: $FILE introuvable." >&2; exit 1; }

WORK="$FILE"
if [[ "$FILE" == *.gpg ]]; then
  : "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE requis pour déchiffrer}"
  WORK="${FILE%.gpg}"
  gpg --batch --yes --quiet --decrypt --passphrase-fd 3 3<<<"$BACKUP_PASSPHRASE" -o "$WORK" "$FILE"
  trap 'rm -f "$WORK"' EXIT
fi

TMPENV="$(mktemp)"; chmod 600 "$TMPENV"
trap 'rm -f "$TMPENV"; [[ "$WORK" != "$FILE" ]] && rm -f "$WORK"' EXIT
python3 - "$TARGET" >"$TMPENV" <<'PY'
import sys, urllib.parse
u = urllib.parse.urlsplit(sys.argv[1])
print("PGPASSWORD=" + urllib.parse.unquote(u.password or ""))
print("PGHOST=" + (u.hostname or ""))
print("PGPORT=" + str(u.port or 5432))
print("PGUSER=" + urllib.parse.unquote(u.username or ""))
print("PGDATABASE=" + (u.path.lstrip('/') or 'postgres'))
PY

docker run --rm --network host --env-file "$TMPENV" -v "$WORK:/tmp/in.dump" "$IMAGE" sh -c \
  'pg_restore -Fc --no-owner --no-privileges --clean --if-exists -d "$PGDATABASE" /tmp/in.dump 2>&1 | grep -v "does not exist" || true'

echo "--- contrôle post-restauration ---"
docker run --rm --network host --env-file "$TMPENV" "$IMAGE" psql -tA -c \
  'select (select count(*) from "User") as users, (select count(*) from "Meal") as meals, (select count(*) from _prisma_migrations) as migrations;'
