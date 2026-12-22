#!/usr/bin/env bash
set -Eeuo pipefail
sha=${1:?sha required}
[[ $sha =~ ^[0-9a-f]{40}$ ]]

app=/var/www/worldcashbox
staging=/var/www/.worldcash-staging-$sha
incoming=/tmp/worldcash-release-$sha
backup_root=/root/backups
backup=$backup_root/worldcash-deploy-$(date -u +%Y%m%dT%H%M%SZ)-${sha:0:8}
tarfile=$incoming/worldcash-release.tar.gz

exec 9>/run/lock/wcb-worldcash-deploy.lock
flock -n 9 || exit 1
umask 077
mkdir -p -m 700 "$backup_root"

cleanup_stale() {
  rm -rf -- "$backup_root"/worldcash-deploy-* 2>/dev/null || true
  find /var/www -maxdepth 1 -mindepth 1 -type d -name '.worldcash-staging-*' ! -name ".worldcash-staging-$sha" -exec rm -rf {} +
  find /tmp -maxdepth 1 -mindepth 1 -type d -name 'worldcash-release-*' ! -name "worldcash-release-$sha" -exec rm -rf {} +
}

cleanup_stale
echo "Disk before deploy:" >&2
df -h / /var/www /tmp 2>/dev/null >&2 || df -h >&2

test -s "$tarfile"
mkdir -m 700 "$backup"
cp -a "$app/package.json" "$app/package-lock.json" "$app/next.config.js" "$backup/"
cp -a "$app/data" "$backup/data"
curl -fsS http://127.0.0.1:3000/api/health > "$backup/health-before.json"
test -s "$backup/data/products.json"

changed=0
rollback() {
  status=$?
  trap - ERR
  if (( changed )); then
    if [[ -d "$backup/.next" ]]; then
      rm -rf -- "$app/.next" || true
      mv "$backup/.next" "$app/.next" || true
    fi
    cp -a "$backup/package.json" "$backup/package-lock.json" "$backup/next.config.js" "$app/" || true
    if [[ ! -f "$app/node_modules/next/dist/bin/next" ]] && [[ -s "$tarfile" ]]; then
      mkdir -p "$staging"
      tar xzf "$tarfile" -C "$staging" node_modules
      rm -rf -- "$app/node_modules" || true
      mv "$staging/node_modules" "$app/node_modules" || true
    fi
    chown -R wcb-sites:wcb-sites "$app/.next" "$app/node_modules" "$app/public" || true
    wcb-pm2 wcb-sites restart worldcashbox || true
  fi
  echo "Deploy failed; verify service. Backup: $backup; staging: $staging" >&2
  df -h >&2 || true
  exit "$status"
}
trap rollback ERR
changed=1

# Rename live .next into backup (same FS → no extra disk). Drop modules before unpack.
mv "$app/.next" "$backup/.next"
test -s "$backup/.next/BUILD_ID"
rm -rf -- "$app/node_modules"

mkdir -m 700 "$staging"
tar xzf "$tarfile" -C "$staging"
test -s "$staging/.next/BUILD_ID"
test -f "$staging/node_modules/next/dist/bin/next"
# Preserve previously hashed assets for open tabs.
cp -an "$backup/.next/static/." "$staging/.next/static/" 2>/dev/null || true

rsync -a --exclude '/images/products/' "$staging/public/" "$app/public/"
mkdir -p "$app/public/images/products"
if [[ -d "$staging/public/images/products" ]]; then
  rsync -a --ignore-existing "$staging/public/images/products/" "$app/public/images/products/"
fi
cp -a "$staging/package.json" "$staging/package-lock.json" "$staging/next.config.js" "$app/"
mv "$staging/node_modules" "$app/node_modules"
mv "$staging/.next" "$app/.next"

chown -R wcb-sites:wcb-sites "$app/.next" "$app/node_modules" "$app/public" "$app/package.json" "$app/package-lock.json" "$app/next.config.js"
wcb-pm2 wcb-sites restart worldcashbox
for attempt in {1..30}; do
  if curl -fsS http://127.0.0.1:3000/api/health >/dev/null; then break; fi
  sleep 2
done
curl -fsS http://127.0.0.1:3000/api/health > "$backup/health-after.json"
python3 -c 'import json,sys; a=json.load(open(sys.argv[1])); b=json.load(open(sys.argv[2])); assert b.get("status")=="ok";
keys=("renderer","catalog_renderer","blog_renderer")
for k in keys:
    before, after = a.get(k), b.get(k)
    if before == "cms":
        assert after == "cms", k
    elif before == "legacy_fallback" and k == "renderer":
        assert after in ("cms", "legacy_fallback"), k
    else:
        assert after == before, k' "$backup/health-before.json" "$backup/health-after.json"
printf '%s\n' "$sha" > "$app/RELEASE_SHA"
chown wcb-sites:wcb-sites "$app/RELEASE_SHA"
trap - ERR

rm -rf -- "$staging" "$incoming" "$backup/.next"
mapfile -t extra_backups < <(ls -1dt "$backup_root"/worldcash-deploy-* 2>/dev/null | tail -n +2 || true)
if ((${#extra_backups[@]} > 0)); then
  printf '%s\n' "${extra_backups[@]}" | xargs -r rm -rf --
fi
echo "Deployed $sha; backup: $backup"
df -h / /var/www /tmp 2>/dev/null || true
