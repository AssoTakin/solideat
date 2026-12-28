#!/usr/bin/env bash
# Sauvegarde logique de la base SOLID'EAT (PostgreSQL Supabase).
#
#   DIRECT_URL='postgresql://…:5432/postgres' \
#   BACKUP_PASSPHRASE='…' ./scripts/backup-db.sh [dossier_de_sortie]
#
# - utilise l'image postgres:17 : le client pg_dump doit être >= version serveur
# - format custom (-Fc) : restauration sélective avec pg_restore
# - chiffrement symétrique AES256 si BACKUP_PASSPHRASE est fourni, sinon dump en clair
# - vérifie le dump avec `pg_restore -l` avant de le déclarer valide
# - supprime les fichiers de travail contenant le mot de passe
set -euo pipefail

OUTDIR="${1:-./backups}"
DUMP_IMAGE="${DUMP_IMAGE:-postgres:17}"
URL="${DIRECT_URL:-${DATABASE_URL:-}}"

if [[ -z "$URL" ]]; then
  echo "ERREUR: DIRECT_URL ou DATABASE_URL requis (port 5432, pas le pooler 6543)." >&2
  exit 1
fi
if [[ "$URL" == *":6543"* ]]; then
  echo "ERREUR: URL sur le pooler 6543 — pg_dump exige le port direct 5432." >&2
  exit 1
fi
command -v docker >/dev/null || { echo "ERREUR: docker requis." >&2; exit 1; }

mkdir -p "$OUTDIR"
TS="$(date -u +%Y%m%dT%H%M%SZ)"
STAMP="solid-eat-$TS"
RAW="$OUTDIR/$STAMP.dump"
TMPENV="$(mktemp)"; trap 'rm -f "$TMPENV"' EXIT
chmod 600 "$TMPENV"

# Découpage de l'URL sans l'afficher
python3 - "$URL" >"$TMPENV" <<'PY'
import sys, urllib.parse
u = urllib.parse.urlsplit(sys.argv[1])
print("PGPASSWORD=" + urllib.parse.unquote(u.password or ""))
print("PGHOST=" + (u.hostname or ""))
print("PGPORT=" + str(u.port or 5432))
print("PGUSER=" + urllib.parse.unquote(u.username or ""))
print("PGDATABASE=" + (u.path.lstrip('/') or 'postgres'))
PY

: >"$RAW"
docker run --rm --network host --env-file "$TMPENV" -v "$RAW:/tmp/out.dump" "$DUMP_IMAGE" \
  pg_dump -Fc --no-owner --no-privileges -f /tmp/out.dump
rm -f "$TMPENV"; trap - EXIT

SIZE_RAW=$(stat -c %s "$RAW")
if [[ "$SIZE_RAW" -lt 10000 ]]; then
  echo "ERREUR: dump suspicieusement petit ($SIZE_RAW octets)." >&2
  exit 1
fi

# Contrôle d'intégrité : le dump doit être relisible
OBJ=$(docker run --rm -v "$RAW:/tmp/out.dump" "$DUMP_IMAGE" pg_restore -l /tmp/out.dump \
      | grep -vc '^;' || true)
echo "dump brut : $(numfmt --to=iec "$SIZE_RAW") — $OBJ objets relus par pg_restore"

FINAL="$RAW"
if [[ -n "${BACKUP_PASSPHRASE:-}" ]]; then
  FINAL="$OUTDIR/$STAMP.dump.gpg"
  gpg --batch --yes --quiet --symmetric --cipher-algo AES256 \
      --passphrase-fd 3 3<<<"$BACKUP_PASSPHRASE" -o "$FINAL" "$RAW"
  rm -f "$RAW"
  echo "chiffré   : $(basename "$FINAL") ($(stat -c %s "$FINAL") octets, AES256)"
else
  echo "ATTENTION : BACKUP_PASSPHRASE absent — dump non chiffré."
fi

# Somme de contrôle écrite en chemin RELATIF : un .sha256 avec le chemin
# absolu du runner devient invérifiable après téléchargement de l'artefact
# (`sha256sum -c` échoue sur « No such file or directory »).
( cd "$OUTDIR" && sha256sum "$(basename "$FINAL")" > "$(basename "$FINAL").sha256" )
echo "sha256    : $(cut -d' ' -f1 "$FINAL.sha256")"
echo "OK        : $FINAL"
