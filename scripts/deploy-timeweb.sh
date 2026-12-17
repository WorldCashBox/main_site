#!/usr/bin/env bash
set -Eeuo pipefail
sha=${1:?sha required}
[[ $sha =~ ^[0-9a-f]{40}$ ]]
release=/tmp/worldcash-release-$sha
app=/var/www/worldcashbox
backup_root=/root/backups
backup=$backup_root/worldcash-deploy-$(date -u +%Y%m%dT%H%M%SZ)-${sha:0:8}
exec 9>/run/lock/wcb-worldcash-deploy.lock
flock -n 9 || exit 1
umask 077
mkdir -p -m 700 "$backup_root"

# Free space before we duplicate .next/node_modules (peak disk use is high).
# Keep only the newest previous backup; drop stale release dirs.
mapfile -t old_backups < <(ls -1dt "$backup_root"/worldcash-deploy-* 2>/dev/null || true)
if ((${#old_backups[@]} > 1)); then
  printf '%s\n' "${old_backups[@]:1}" | xargs -r rm -rf --
fi
mapfile -t stale_releases < <(find /tmp -maxdepth 1 -mindepth 1 -type d -name 'worldcash-release-*' ! -name "worldcash-release-$sha" 2>/dev/null || true)
if ((${#stale_releases[@]} > 0)); then
  printf '%s\n' "${stale_releases[@]}" | xargs -r rm -rf --
fi
# Leftovers from failed swaps
rm -rf -- /tmp/worldcash-failed-next /tmp/worldcash-failed-modules 2>/dev/null || true

avail_kb=$(df -Pk "$app" | awk 'NR==2 {print $4}')
# Need headroom for extract + module swap (~2.5 GiB minimum).
if [[ -n "$avail_kb" ]] && (( avail_kb < 2500000 )); then
  echo "Low disk on app volume: ${avail_kb}KB free — pruning all deploy backups" >&2
  rm -rf -- "$backup_root"/worldcash-deploy-* 2>/dev/null || true
  avail_kb=$(df -Pk "$app" | awk 'NR==2 {print $4}')
fi
if [[ -n "$avail_kb" ]] && (( avail_kb < 1500000 )); then
  echo "Insufficient disk for deploy: ${avail_kb}KB free" >&2
  df -h >&2 || true
  du -sh "$backup_root" "$app/.next" "$app/node_modules" 2>/dev/null >&2 || true
  du -sh /tmp/worldcash-release-* 2>/dev/null >&2 || true
  exit 1
fi

mkdir -m 700 "$backup" "$release/new"
# Do not duplicate node_modules into backup (largest); rollback uses $release/old-modules.
cp -a "$app/.next" "$app/package.json" "$app/package-lock.json" "$app/next.config.js" "$backup/"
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
# After success keep only this backup.
mapfile -t extra_backups < <(ls -1dt "$backup_root"/worldcash-deploy-* 2>/dev/null | tail -n +2 || true)
if ((${#extra_backups[@]} > 0)); then
  printf '%s\n' "${extra_backups[@]}" | xargs -r rm -rf --
fi
echo "Deployed $sha; backup: $backup"
