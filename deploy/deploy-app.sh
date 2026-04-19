#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/var/www/rengeyangbenjian"

if [[ ! -d "$APP_DIR" ]]; then
  echo "Missing $APP_DIR. Run deploy/server-setup.sh first."
  exit 1
fi

cd "$APP_DIR"

if [[ ! -f package.json ]]; then
  echo "package.json not found in $APP_DIR"
  exit 1
fi

npm ci
npm run build
pm2 startOrReload ecosystem.config.cjs
pm2 save
