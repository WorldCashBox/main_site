#!/usr/bin/env bash
set -euo pipefail

# ---------------------------------------------------------------------------
# Guard helpers (sourced by shell regressions when this file is sourced)
# ---------------------------------------------------------------------------

file_sha256() {
  local path="$1"
  # Portable: prefer sha256sum, fall back to shasum (macOS).
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum -- "$path" | awk '{print $1}'
  else
    shasum -a 256 -- "$path" | awk '{print $1}'
  fi
}

# Deterministic aggregate SHA-256 over every file under dir (content + relative path).
# Same file count with different contents produces a different digest.
articles_tree_sha256() {
  local dir="$1"
  mkdir -p "$dir"
  (
    cd "$dir"
    local files=()
    while IFS= read -r -d '' f; do
      files+=("$f")
    done < <(find . -type f -print0 | LC_ALL=C sort -z)

    if [[ ${#files[@]} -eq 0 ]]; then
      printf ''
      return 0
    fi

    local f
    for f in "${files[@]}"; do
      printf '%s\t%s\n' "$f" "$(file_sha256 "$f")"
    done
  ) | {
    if command -v sha256sum >/dev/null 2>&1; then
      sha256sum | awk '{print $1}'
    else
      shasum -a 256 | awk '{print $1}'
    fi
  }
}

assert_package_manifests_unchanged() {
  local stage="$1"
  local pkg_now lock_now
  pkg_now="$(file_sha256 "$PROJECT_DIR/package.json")"
  lock_now="$(file_sha256 "$PROJECT_DIR/package-lock.json")"
  if [[ "$pkg_now" != "$PACKAGE_JSON_SHA_BEFORE" ]]; then
    echo "ERROR: package.json changed $stage (refusing PM2 reload)"
    echo "  before=$PACKAGE_JSON_SHA_BEFORE"
    echo "  after=$pkg_now"
    exit 1
  fi
  if [[ "$lock_now" != "$PACKAGE_LOCK_SHA_BEFORE" ]]; then
    echo "ERROR: package-lock.json changed $stage (refusing PM2 reload)"
    echo "  before=$PACKAGE_LOCK_SHA_BEFORE"
    echo "  after=$lock_now"
    exit 1
  fi
  echo "package manifests OK $stage"
}

# If sourced for unit/guard tests, expose helpers only.
if [[ "${BASH_SOURCE[0]}" != "$0" ]]; then
  return 0
fi

PROJECT_DIR="${PROJECT_DIR:-/var/www/worldcashbox}"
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
PRODUCTS_SHA_BEFORE="$(file_sha256 "$PROJECT_DIR/data/products.json")"
PROMOTIONS_SHA_BEFORE="$(file_sha256 "$PROJECT_DIR/data/promotions.json")"
ARTICLES_SHA_BEFORE="$(articles_tree_sha256 "$PROJECT_DIR/data/articles")"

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

PRODUCTS_SHA_AFTER="$(file_sha256 "$PROJECT_DIR/data/products.json")"
if [[ "$PRODUCTS_SHA_BEFORE" != "$PRODUCTS_SHA_AFTER" ]]; then
  echo "ERROR: products.json SHA-256 changed ($PRODUCTS_SHA_BEFORE -> $PRODUCTS_SHA_AFTER), restoring backup"
  cp "$BACKUP_DIR/products.json" "$PROJECT_DIR/data/products.json"
  exit 1
fi

PROMOTIONS_SHA_AFTER="$(file_sha256 "$PROJECT_DIR/data/promotions.json")"
if [[ "$PROMOTIONS_SHA_BEFORE" != "$PROMOTIONS_SHA_AFTER" ]]; then
  echo "ERROR: promotions.json SHA-256 changed ($PROMOTIONS_SHA_BEFORE -> $PROMOTIONS_SHA_AFTER), restoring backup"
  cp "$BACKUP_DIR/promotions.json" "$PROJECT_DIR/data/promotions.json"
  exit 1
fi

ARTICLES_SHA_AFTER="$(articles_tree_sha256 "$PROJECT_DIR/data/articles")"
if [[ "$ARTICLES_SHA_BEFORE" != "$ARTICLES_SHA_AFTER" ]]; then
  echo "ERROR: articles tree SHA-256 changed ($ARTICLES_SHA_BEFORE -> $ARTICLES_SHA_AFTER), restoring backup"
  if [[ -d "$BACKUP_DIR/articles" ]]; then
    rm -rf "$PROJECT_DIR/data/articles"
    cp -a "$BACKUP_DIR/articles" "$PROJECT_DIR/data/articles"
  fi
  exit 1
fi

echo "products.json OK (sha256=$PRODUCTS_SHA_AFTER)"
echo "promotions.json OK (sha256=$PROMOTIONS_SHA_AFTER)"
echo "articles OK (tree sha256=$ARTICLES_SHA_AFTER)"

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

echo "=== Record package manifest checksums ==="
PACKAGE_JSON_SHA_BEFORE="$(file_sha256 "$PROJECT_DIR/package.json")"
PACKAGE_LOCK_SHA_BEFORE="$(file_sha256 "$PROJECT_DIR/package-lock.json")"
echo "package.json sha256=$PACKAGE_JSON_SHA_BEFORE"
echo "package-lock.json sha256=$PACKAGE_LOCK_SHA_BEFORE"

echo "=== Install & build ==="
# Fail-closed: never fall back to npm install (it rewrites package-lock.json).
# OOM/signal or non-zero exit must abort before PM2 reload.
npm ci --no-audit --no-fund
assert_package_manifests_unchanged "after npm ci"

npm run build
assert_package_manifests_unchanged "after build"

echo "=== Restart PM2 ==="
pm2 reload ecosystem.config.js --update-env
pm2 save

echo "=== Deploy complete ==="
