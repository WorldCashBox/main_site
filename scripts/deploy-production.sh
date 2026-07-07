#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="/var/www/worldcashbox"
cd "$PROJECT_DIR"

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_DIR="$PROJECT_DIR/backups/ci-deploy-$TIMESTAMP"
mkdir -p "$BACKUP_DIR"

echo "=== Backup data files ==="
cp "$PROJECT_DIR/data/products.json" "$BACKUP_DIR/products.json"
cp "$PROJECT_DIR/data/promotions.json" "$BACKUP_DIR/promotions.json"
PRODUCTS_SIZE_BEFORE="$(wc -c < "$PROJECT_DIR/data/products.json")"

echo "=== Pull latest code ==="
git fetch origin main
git reset --hard origin/main

# products.json is gitignored in repo; restore from backup if reset touched it
if [[ -f "$BACKUP_DIR/products.json" ]]; then
  cp "$BACKUP_DIR/products.json" "$PROJECT_DIR/data/products.json"
fi

PRODUCTS_SIZE_AFTER="$(wc -c < "$PROJECT_DIR/data/products.json")"
if [[ "$PRODUCTS_SIZE_BEFORE" != "$PRODUCTS_SIZE_AFTER" ]]; then
  echo "ERROR: products.json size changed ($PRODUCTS_SIZE_BEFORE -> $PRODUCTS_SIZE_AFTER), restoring backup"
  cp "$BACKUP_DIR/products.json" "$PROJECT_DIR/data/products.json"
  exit 1
fi

echo "products.json OK ($PRODUCTS_SIZE_AFTER bytes)"

echo "=== Install & build ==="
npm ci || npm install
npm run build

echo "=== Restart PM2 ==="
pm2 reload ecosystem.config.js --update-env
pm2 save

echo "=== Deploy complete ==="
