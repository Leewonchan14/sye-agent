#!/usr/bin/env bash
# 운영 DB를 서버 안에 백업한다. 최근 14개만 남긴다. 서버 밖 사본은 따로 두어야 한다.
set -euo pipefail
umask 077
DIR=${SYE_BACKUP_DIR:-$HOME/backups/sye-agent}
mkdir -p "$DIR"
OUT="$DIR/sye-$(date +%Y%m%d-%H%M%S).dump"
docker exec sye-prod-db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$OUT.part"
mv "$OUT.part" "$OUT"
ls -1t "$DIR"/sye-*.dump | tail -n +15 | xargs -r rm -f
echo "백업: $OUT ($(du -h "$OUT" | cut -f1))"
