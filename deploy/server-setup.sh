#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/var/www/rengeyangbenjian"
APP_USER="${SUDO_USER:-$USER}"

sudo apt-get update
sudo apt-get install -y curl git nginx

if ! command -v node >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

sudo npm install -g pm2

sudo mkdir -p "$APP_DIR"
sudo chown -R "$APP_USER:$APP_USER" "$APP_DIR"

echo "Node version: $(node -v)"
echo "npm version: $(npm -v)"
echo "App directory prepared at $APP_DIR"
