#!/usr/bin/env bash
# Pull latest code, rebuild the minio-local:source image and recreate minio_cpb.
# Data (/home/docker_compose/minio/data/cpb) is a bind mount and is never touched.
# Usage: ./deploy-cpb.sh [--no-pull] [--ui]   (--ui = rebuild console web-app first)
set -euo pipefail

SRC_DIR="/home/code /minio"
COMPOSE_DIR="/home/docker_compose/minio"
SERVICE="minio_cpb"
IMAGE="minio-local:source"

PULL=1; UI=0
for a in "$@"; do
  case "$a" in
    --no-pull) PULL=0 ;;
    --ui) UI=1 ;;
    *) echo "Unknown option: $a"; exit 1 ;;
  esac
done

cd "$SRC_DIR"

if [ "$PULL" = 1 ]; then
  echo "==> git pull"
  git pull --ff-only
fi

if [ "$UI" = 1 ]; then
  echo "==> building console web-app"
  (cd console/web-app && npx react-scripts build)
fi

# keep the current image as a rollback point
if docker image inspect "$IMAGE" >/dev/null 2>&1; then
  echo "==> tagging current image as minio-local:prev"
  docker tag "$IMAGE" minio-local:prev
fi

echo "==> building $IMAGE"
# placeholders only satisfy compose's required vars; real creds come from .env.cpb
MINIO_ROOT_USER=x MINIO_ROOT_PASSWORD=x docker compose -f docker-compose.local.yml build

echo "==> recreating $SERVICE"
cd "$COMPOSE_DIR"
docker compose up -d --force-recreate "$SERVICE"

echo "==> health check"
for i in $(seq 1 20); do
  if [ "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:9200/minio/health/live)" = 200 ]; then
    echo "OK: $SERVICE is healthy"; docker ps --filter "name=$SERVICE" --format '{{.Names}} {{.Image}} {{.Status}}'; exit 0
  fi
  sleep 1
done
echo "FAILED health check. Logs:"; docker logs --tail 20 "$SERVICE"
echo "Rollback: set image to minio-local:prev in $COMPOSE_DIR/docker-compose.yml and run: docker compose up -d --force-recreate $SERVICE"
exit 1
