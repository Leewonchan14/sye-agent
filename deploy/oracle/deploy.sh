#!/usr/bin/env bash
# oracle에서 실행: deploy/oracle/deploy.sh [git ref]   (기본 origin/main)
# 빌드 → DB 백업 → 마이그레이션 → 앱 교체 → 상태 확인. 실패하면 이전 이미지로 되돌린다.
set -euo pipefail
cd "$(dirname "$0")/../.."
REF=${1:-origin/main}

git fetch -q origin
git checkout -q --detach "$REF"
TAG=$(git rev-parse --short HEAD)
export TAG
dc() { docker compose -f deploy/oracle/compose.yml "$@"; }

PREV=$(docker inspect sye-prod-app --format '{{.Config.Image}}' 2>/dev/null || true)
echo "배포: $TAG (이전: ${PREV:-없음})"

dc --profile tools build -q migrate app
dc up -d db
deploy/oracle/backup.sh
dc run --rm migrate

if ! dc up -d --wait app; then
  docker logs --tail 40 sye-prod-app || true
  if [ -n "$PREV" ]; then
    echo "상태 확인 실패 → $PREV 로 되돌립니다. (마이그레이션은 되돌리지 않습니다)"
    TAG=${PREV##*:} dc up -d --wait app
  fi
  exit 1
fi
echo "완료: $TAG"
