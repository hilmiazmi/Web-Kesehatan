#!/usr/bin/env bash
# Backup harian database Web-Kesehatan langsung dari container PostgreSQL.
# Dipakai di VPS yang tidak punya bun maupun pg_dump di host; dijalankan
# dari crontab pengguna `ubuntu`, tanpa kredensial di dalam skrip.
#
#   BACKUP_DIR=/home/ubuntu/web-kesehatan/backup ./scripts/backup-vps.sh
set -euo pipefail

DIR="${BACKUP_DIR:-/home/ubuntu/web-kesehatan/backup}"
HARI="${SIMPAN_HARI:-14}"
KONTAINER="${PG_CONTAINER:-pg-webkes}"
mkdir -p "$DIR"

CAP=$(TZ=Asia/Jakarta date +%Y-%m-%d_%H%M)
TMP="/tmp/webkes_backup_$$.dump"
NAMA="$DIR/rsud_${CAP}.dump"

# pg_dump berjalan di dalam container dan memakai POSTGRES_USER/POSTGRES_DB
# dari environment container, jadi kata sandi tidak pernah lewat argumen.
docker exec "$KONTAINER" sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -F c -f "$1"' sh "$TMP"
docker cp "$KONTAINER:$TMP" "$NAMA" >/dev/null
docker exec "$KONTAINER" rm -f "$TMP"

UKURAN=$(stat -c%s "$NAMA")
if [ "$UKURAN" -lt 1024 ]; then
  rm -f "$NAMA"
  echo "dump hanya ${UKURAN} byte, dibuang" >&2
  exit 1
fi

# Rotasi: hapus yang lebih tua dari HARI hari, tetapi dump terbaru tetap ada.
find "$DIR" -maxdepth 1 -name 'rsud_*.dump' -type f -mtime +"$HARI" -print \
  | sort | head -n -1 | while read -r berkas; do rm -f -- "$berkas"; done

echo "dump tersimpan: $NAMA ($((UKURAN / 1024)) KB)"
