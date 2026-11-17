#!/usr/bin/env bash
set -Eeuo pipefail
sha=${1:?sha required}
[[ $sha =~ ^[0-9a-f]{40}$ ]]
release=/tmp/worldcash-release-$sha
app=/var/www/worldcashbox
backup=/root/backups/worldcash-deploy-$(date -u +%Y%m%dT%H%M%SZ)-${sha:0:8}
exec 9>/run/lock/wcb-worldcash-deploy.lock
flock -n 9 || exit 1
umask 077
mkdir -m 700 "$backup" "$release/new"
cp -a "$app/.next" "$app/node_modules" "$app/package.json" "$app/package-lock.json" "$app/next.config.js" "$backup/"
cp -a "$app/data" "$backup/data"
cp -a "$app/public" "$backup/public"
test -s "$backup/.next/BUILD_ID"
test -s "$backup/data/products.json"
tar xzf "$release/worldcash-release.tar.gz" -C "$release/new"
test -s "$release/new/.next/BUILD_ID"
test -f "$release/new/node_modules/next/dist/bin/next"
# Keep previously served immutable assets available to open pages.
cp -an "$app/.next/static/." "$release/new/.next/static/"
curl -fsS http://127.0.0.1:3000/api/health > "$backup/health-before.json"
changed=0; swapped_next=0; swapped_modules=0
rollback() {
 status=$?
 trap - ERR
 if (( changed )); then
  if (( swapped_next )); then mv "$app/.next" "$release/failed-next" || true; mv "$release/old-next" "$app/.next" || true; fi
  if (( swapped_modules )); then mv "$app/node_modules" "$release/failed-modules" || true; mv "$release/old-modules" "$app/node_modules" || true; fi
  cp -a "$backup/package.json" "$backup/package-lock.json" "$backup/next.config.js" "$app/" || true
  # Restore overwritten static files, retaining new uploads.
  rsync -a "$backup/public/" "$app/public/" || true
  chown -R wcb-sites:wcb-sites "$app/.next" "$app/node_modules" "$app/public" || true
  wcb-pm2 wcb-sites restart worldcashbox || true
 fi
 echo "Deploy failed; verify service. Backup: $backup; release retained: $release" >&2
 exit "$status"
}
trap rollback ERR
changed=1
# Publish assets before the new HTML; never overwrite product uploads.
rsync -a --exclude '/images/products/' "$release/new/public/" "$app/public/"
mkdir -p "$app/public/images/products"
if [[ -d "$release/new/public/images/products" ]]; then rsync -a --ignore-existing "$release/new/public/images/products/" "$app/public/images/products/"; fi
cp -a "$release/new/package.json" "$release/new/package-lock.json" "$release/new/next.config.js" "$app/"
mv "$app/node_modules" "$release/old-modules"; swapped_modules=1
mv "$release/new/node_modules" "$app/node_modules"
mv "$app/.next" "$release/old-next"; swapped_next=1
mv "$release/new/.next" "$app/.next"
chown -R wcb-sites:wcb-sites "$app/.next" "$app/node_modules" "$app/public" "$app/package.json" "$app/package-lock.json" "$app/next.config.js"
wcb-pm2 wcb-sites restart worldcashbox
for attempt in {1..30}; do
 if curl -fsS http://127.0.0.1:3000/api/health >/dev/null; then break; fi
 sleep 2
done
curl -fsS http://127.0.0.1:3000/api/health > "$release/health-after.json"
python3 -c 'import json,sys; a=json.load(open(sys.argv[1])); b=json.load(open(sys.argv[2])); assert b.get("status")=="ok" and all(a.get(k)==b.get(k) for k in ("renderer","catalog_renderer","blog_renderer"))' "$backup/health-before.json" "$release/health-after.json"
printf '%s\n' "$sha" > "$app/RELEASE_SHA"
chown wcb-sites:wcb-sites "$app/RELEASE_SHA"
trap - ERR
rm -rf -- "$release"
echo "Deployed $sha; backup: $backup"
