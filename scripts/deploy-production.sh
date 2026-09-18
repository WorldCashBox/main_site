#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="/var/www/worldcashbox"
cd "$PROJECT_DIR"

# Do not let a deploy replace operator changes or remove credentials that used
# to be embedded in the PM2 config. This check must run before git reset.
ENV_FILE="$PROJECT_DIR/.env.production"
for key in SBIS_SERVICE_KEY CONTENT_HUB_API_KEY CMS_PREVIEW_DELIVERY_SECRET CMS_PREVIEW_STORE_DIR; do
  if ! grep -q "^${key}=.\+" "$ENV_FILE" 2>/dev/null; then
    echo "ERROR: $key is missing from .env.production; refusing deploy"
    exit 1
  fi
done
STORE_DIR="$(grep '^CMS_PREVIEW_STORE_DIR=' "$ENV_FILE" | head -1 | cut -d= -f2-)"
case "$STORE_DIR" in
  /*) ;;
  *)
    echo "ERROR: CMS_PREVIEW_STORE_DIR must be an absolute path"
    exit 1
    ;;
esac
if [[ "$STORE_DIR" == "$PROJECT_DIR"* ]]; then
  echo "ERROR: CMS_PREVIEW_STORE_DIR must be outside the Git checkout"
  exit 1
fi
mkdir -p "$STORE_DIR"
chmod 700 "$STORE_DIR"

DIRTY_TRACKED="$(git status --porcelain --untracked-files=no | awk '$2 != "data/products.json" && $2 != "data/promotions.json" {print $2}')"
if [[ -n "$DIRTY_TRACKED" ]]; then
  echo "ERROR: tracked operator changes are present; refusing git reset"
  printf '%s\n' "$DIRTY_TRACKED"
  exit 1
fi

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_DIR="$PROJECT_DIR/backups/ci-deploy-$TIMESTAMP"
mkdir -p "$BACKUP_DIR"

echo "=== Backup data files ==="
cp "$PROJECT_DIR/data/products.json" "$BACKUP_DIR/products.json"
cp "$PROJECT_DIR/data/promotions.json" "$BACKUP_DIR/promotions.json"
mkdir -p "$PROJECT_DIR/data/articles"
if [[ -d "$PROJECT_DIR/data/articles" ]]; then
  cp -a "$PROJECT_DIR/data/articles" "$BACKUP_DIR/articles"
fi
PRODUCTS_SIZE_BEFORE="$(wc -c < "$PROJECT_DIR/data/products.json")"
PROMOTIONS_SIZE_BEFORE="$(wc -c < "$PROJECT_DIR/data/promotions.json")"
ARTICLES_COUNT_BEFORE="$(find "$PROJECT_DIR/data/articles" -type f | wc -l)"

echo "=== Pull latest code ==="
git fetch origin main
git reset --hard origin/main

# Runtime CMS data: always restore after git reset (admin edits live on server)
if [[ -f "$BACKUP_DIR/products.json" ]]; then
  cp "$BACKUP_DIR/products.json" "$PROJECT_DIR/data/products.json"
fi
if [[ -f "$BACKUP_DIR/promotions.json" ]]; then
  cp "$BACKUP_DIR/promotions.json" "$PROJECT_DIR/data/promotions.json"
fi
mkdir -p "$PROJECT_DIR/data/articles"
if [[ -d "$BACKUP_DIR/articles" ]]; then
  rm -rf "$PROJECT_DIR/data/articles"
  cp -a "$BACKUP_DIR/articles" "$PROJECT_DIR/data/articles"
fi

PRODUCTS_SIZE_AFTER="$(wc -c < "$PROJECT_DIR/data/products.json")"
if [[ "$PRODUCTS_SIZE_BEFORE" != "$PRODUCTS_SIZE_AFTER" ]]; then
  echo "ERROR: products.json size changed ($PRODUCTS_SIZE_BEFORE -> $PRODUCTS_SIZE_AFTER), restoring backup"
  cp "$BACKUP_DIR/products.json" "$PROJECT_DIR/data/products.json"
  exit 1
fi

PROMOTIONS_SIZE_AFTER="$(wc -c < "$PROJECT_DIR/data/promotions.json")"
if [[ "$PROMOTIONS_SIZE_BEFORE" != "$PROMOTIONS_SIZE_AFTER" ]]; then
  echo "ERROR: promotions.json size changed ($PROMOTIONS_SIZE_BEFORE -> $PROMOTIONS_SIZE_AFTER), restoring backup"
  cp "$BACKUP_DIR/promotions.json" "$PROJECT_DIR/data/promotions.json"
  exit 1
fi

ARTICLES_COUNT_AFTER="$(find "$PROJECT_DIR/data/articles" -type f | wc -l)"
if [[ "$ARTICLES_COUNT_BEFORE" != "$ARTICLES_COUNT_AFTER" ]]; then
  echo "ERROR: articles count changed ($ARTICLES_COUNT_BEFORE -> $ARTICLES_COUNT_AFTER), restoring backup"
  rm -rf "$PROJECT_DIR/data/articles"
  cp -a "$BACKUP_DIR/articles" "$PROJECT_DIR/data/articles"
  exit 1
fi

echo "products.json OK ($PRODUCTS_SIZE_AFTER bytes)"
echo "promotions.json OK ($PROMOTIONS_SIZE_AFTER bytes)"
echo "articles OK ($ARTICLES_COUNT_AFTER files)"

echo "=== Content Hub articles dir (runtime only, not from git) ==="
mkdir -p "$PROJECT_DIR/data/articles"

echo "=== Ensure Metrika counter in .env.production ==="
METRIKA_ID="49121116"
touch "$ENV_FILE"

# Bind preview snapshots to the exact site checkout being built. The receiver
# still fails closed until its server-only secret and external store are set.
RENDERER_BUILD="$(git rev-parse HEAD)"
if grep -q '^CMS_PREVIEW_RENDERER_BUILD=' "$ENV_FILE"; then
  sed -i "s/^CMS_PREVIEW_RENDERER_BUILD=.*/CMS_PREVIEW_RENDERER_BUILD=$RENDERER_BUILD/" "$ENV_FILE"
else
  echo "CMS_PREVIEW_RENDERER_BUILD=$RENDERER_BUILD" >> "$ENV_FILE"
fi

echo "=== Check Office SSO secret ==="
if ! grep -q '^OFFICE_JWT_SECRET=.\+' "$ENV_FILE"; then
  echo "ERROR: OFFICE_JWT_SECRET missing in .env.production — /admin SSO via Office will fail"
  echo "Copy the value from /opt/wcb-office/.env on the Hub VPS, then pm2 reload worldcashbox --update-env"
  exit 1
fi
if ! grep -q '^OFFICE_URL=' "$ENV_FILE"; then
  echo "OFFICE_URL=https://office.worldcashbox.ru" >> "$ENV_FILE"
fi
if ! grep -q '^NEXT_PUBLIC_OFFICE_URL=' "$ENV_FILE"; then
  echo "NEXT_PUBLIC_OFFICE_URL=https://office.worldcashbox.ru" >> "$ENV_FILE"
fi
if grep -q '^NEXT_PUBLIC_YANDEX_METRIKA_ID=' "$ENV_FILE"; then
  sed -i "s/^NEXT_PUBLIC_YANDEX_METRIKA_ID=.*/NEXT_PUBLIC_YANDEX_METRIKA_ID=$METRIKA_ID/" "$ENV_FILE"
else
  echo "NEXT_PUBLIC_YANDEX_METRIKA_ID=$METRIKA_ID" >> "$ENV_FILE"
fi
grep '^NEXT_PUBLIC_YANDEX_METRIKA_ID=' "$ENV_FILE"

GA4_ID="G-F4MZ76NDC6"
if [[ -f "$PROJECT_DIR/deploy/ga4-measurement-id.local.txt" ]]; then
  GA4_ID="$(tr -d '\r\n' < "$PROJECT_DIR/deploy/ga4-measurement-id.local.txt")"
fi
if grep -q '^NEXT_PUBLIC_GA_MEASUREMENT_ID=' "$ENV_FILE"; then
  sed -i "s/^NEXT_PUBLIC_GA_MEASUREMENT_ID=.*/NEXT_PUBLIC_GA_MEASUREMENT_ID=$GA4_ID/" "$ENV_FILE"
else
  echo "NEXT_PUBLIC_GA_MEASUREMENT_ID=$GA4_ID" >> "$ENV_FILE"
fi
grep '^NEXT_PUBLIC_GA_MEASUREMENT_ID=' "$ENV_FILE"

echo "=== Install & build ==="
npm ci || npm install
npm run build

echo "=== Restart PM2 ==="
pm2 reload ecosystem.config.js --update-env
pm2 save

echo "=== Deploy complete ==="
