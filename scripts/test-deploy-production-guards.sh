#!/usr/bin/env bash
# Shell regressions for scripts/deploy-production.sh guards.
# Uses mocked npm / pm2 / git only — never touches a real package registry or PM2.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEPLOY_SCRIPT="$ROOT/scripts/deploy-production.sh"
PASS=0
FAIL=0

assert_eq() {
  local name="$1" expected="$2" actual="$3"
  if [[ "$expected" == "$actual" ]]; then
    echo "PASS: $name"
    PASS=$((PASS + 1))
  else
    echo "FAIL: $name (expected=$expected actual=$actual)"
    FAIL=$((FAIL + 1))
  fi
}

assert_true() {
  local name="$1"
  shift
  if "$@"; then
    echo "PASS: $name"
    PASS=$((PASS + 1))
  else
    echo "FAIL: $name"
    FAIL=$((FAIL + 1))
  fi
}

assert_false() {
  local name="$1"
  shift
  if "$@"; then
    echo "FAIL: $name (expected false)"
    FAIL=$((FAIL + 1))
  else
    echo "PASS: $name"
    PASS=$((PASS + 1))
  fi
}

# --- Unit: articles tree hash detects content drift at same file count --------
echo "=== unit: articles content drift (same file count) ==="
# shellcheck source=deploy-production.sh
source "$DEPLOY_SCRIPT"
ART_DIR="$(mktemp -d)"
mkdir -p "$ART_DIR/nested"
printf 'alpha\n' >"$ART_DIR/one.json"
printf 'beta\n' >"$ART_DIR/nested/two.json"
H_BEFORE="$(articles_tree_sha256 "$ART_DIR")"
printf 'BETA-MUTATED\n' >"$ART_DIR/nested/two.json"
H_AFTER="$(articles_tree_sha256 "$ART_DIR")"
COUNT_BEFORE="$(find "$ART_DIR" -type f | wc -l | tr -d ' ')"
COUNT_AFTER="$(find "$ART_DIR" -type f | wc -l | tr -d ' ')"
assert_eq "articles file count unchanged" "$COUNT_BEFORE" "$COUNT_AFTER"
assert_true "articles tree sha changes on content mutation" test "$H_BEFORE" != "$H_AFTER"
rm -rf "$ART_DIR"

setup_fixture() {
  local base="$1"
  # Must live outside PROJECT_DIR — deploy refuses CMS_PREVIEW_STORE_DIR under checkout.
  local store
  store="$(mktemp -d "${TMPDIR:-/tmp}/wcb-cms-store.XXXXXX")"
  mkdir -p "$base/bin" "$base/data/articles/nested" "$base/backups" \
    "$base/deploy"

  cat >"$base/.env.production" <<EOF
SBIS_SERVICE_KEY=test-sbis
CONTENT_HUB_API_KEY=test-hub
CMS_PREVIEW_DELIVERY_SECRET=test-preview-secret
CMS_PREVIEW_STORE_DIR=$store
OFFICE_JWT_SECRET=test-office-jwt
OFFICE_URL=https://office.worldcashbox.ru
NEXT_PUBLIC_OFFICE_URL=https://office.worldcashbox.ru
NEXT_PUBLIC_YANDEX_METRIKA_ID=49121116
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-F4MZ76NDC6
EOF

  printf '{"products":[]}\n' >"$base/data/products.json"
  printf '{"promotions":[]}\n' >"$base/data/promotions.json"
  printf '{"slug":"one"}\n' >"$base/data/articles/one.json"
  printf '{"slug":"two"}\n' >"$base/data/articles/nested/two.json"

  printf '{"name":"fixture"}\n' >"$base/package.json"
  printf '{"lockfileVersion":3,"name":"fixture"}\n' >"$base/package-lock.json"
  printf 'module.exports = {}\n' >"$base/ecosystem.config.js"

  # Mock git: clean status, no-op fetch/reset, stable rev-parse.
  cat >"$base/bin/git" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
cmd="${1:-}"
case "$cmd" in
  status)
    # Emit nothing — clean tracked tree for deploy guard.
    exit 0
    ;;
  fetch)
    exit 0
    ;;
  reset)
    exit 0
    ;;
  rev-parse)
    echo "ffffffffffffffffffffffffffffffffffffffff"
    exit 0
    ;;
  *)
    echo "unexpected git invocation: $*" >&2
    exit 90
    ;;
esac
EOF

  cat >"$base/bin/pm2" <<EOF
#!/usr/bin/env bash
set -euo pipefail
echo "pm2 \$*" >>"$base/pm2.log"
exit 0
EOF

  cat >"$base/bin/npm" <<EOF
#!/usr/bin/env bash
set -euo pipefail
echo "\$*" >>"$base/npm.log"
mode="\${NPM_CI_MODE:-success}"
if [[ "\${1:-}" == "install" ]]; then
  echo "ERROR: npm install must never be invoked" >&2
  exit 99
fi
if [[ "\${1:-}" == "ci" ]]; then
  case "\$mode" in
    success)
      exit 0
      ;;
    fail)
      exit 1
      ;;
    signal)
      # OOM-killer equivalent exit status (128 + 9 = SIGKILL).
      exit 137
      ;;
    drift-lock)
      printf '\\n' >>"$base/package-lock.json"
      exit 0
      ;;
    *)
      echo "unknown NPM_CI_MODE=\$mode" >&2
      exit 98
      ;;
  esac
fi
if [[ "\${1:-}" == "run" && "\${2:-}" == "build" ]]; then
  if [[ "\${NPM_BUILD_MODE:-ok}" == "drift-lock" ]]; then
    printf '\\n' >>"$base/package-lock.json"
  fi
  exit 0
fi
echo "unexpected npm invocation: \$*" >&2
exit 97
EOF

  chmod +x "$base/bin/git" "$base/bin/pm2" "$base/bin/npm"
}

run_deploy() {
  local base="$1"
  shift
  env "$@" \
    PATH="$base/bin:/usr/bin:/bin" \
    PROJECT_DIR="$base" \
    bash "$DEPLOY_SCRIPT"
}

npm_called_install() {
  local base="$1"
  [[ -f "$base/npm.log" ]] && grep -E '(^|[[:space:]])install($|[[:space:]])' "$base/npm.log" >/dev/null
}

pm2_was_called() {
  local base="$1"
  [[ -f "$base/pm2.log" ]] && [[ -s "$base/pm2.log" ]]
}

# --- Integration cases -------------------------------------------------------

echo "=== case: npm ci success ==="
FX="$(mktemp -d)"
setup_fixture "$FX"
set +e
run_deploy "$FX" NPM_CI_MODE=success >/tmp/deploy-success.out 2>&1
rc=$?
set -e
assert_eq "npm ci success exit 0" "0" "$rc"
assert_true "npm ci invoked with --no-audit --no-fund" grep -q 'ci --no-audit --no-fund' "$FX/npm.log"
assert_false "npm install never called (success)" npm_called_install "$FX"
assert_true "pm2 reload on success" pm2_was_called "$FX"
assert_true "deploy complete marker" grep -q 'Deploy complete' /tmp/deploy-success.out
rm -rf "$FX"

echo "=== case: npm ci failure ==="
FX="$(mktemp -d)"
setup_fixture "$FX"
set +e
run_deploy "$FX" NPM_CI_MODE=fail >/tmp/deploy-fail.out 2>&1
rc=$?
set -e
assert_true "npm ci failure non-zero exit" test "$rc" -ne 0
assert_false "npm install never called (fail)" npm_called_install "$FX"
assert_false "pm2 not called after npm ci fail" pm2_was_called "$FX"
assert_false "no deploy complete on fail" grep -q 'Deploy complete' /tmp/deploy-fail.out
rm -rf "$FX"

echo "=== case: npm ci killed / signal-equivalent (137) ==="
FX="$(mktemp -d)"
setup_fixture "$FX"
set +e
run_deploy "$FX" NPM_CI_MODE=signal >/tmp/deploy-signal.out 2>&1
rc=$?
set -e
assert_true "npm ci signal non-zero exit" test "$rc" -ne 0
assert_eq "npm ci signal exit status 137" "137" "$rc"
assert_false "npm install never called (signal)" npm_called_install "$FX"
assert_false "pm2 not called after signal" pm2_was_called "$FX"
rm -rf "$FX"

echo "=== case: package-lock drift after npm ci blocks PM2 ==="
FX="$(mktemp -d)"
setup_fixture "$FX"
set +e
run_deploy "$FX" NPM_CI_MODE=drift-lock >/tmp/deploy-drift.out 2>&1
rc=$?
set -e
assert_true "lock drift non-zero exit" test "$rc" -ne 0
assert_true "lock drift error message" grep -q 'package-lock.json changed after npm ci' /tmp/deploy-drift.out
assert_false "npm install never called (drift)" npm_called_install "$FX"
assert_false "pm2 not called after lock drift" pm2_was_called "$FX"
rm -rf "$FX"

echo "=== case: articles content mutation detected by deploy guard ==="
FX="$(mktemp -d)"
setup_fixture "$FX"
# Corrupt restore path: replace backup copy helper via wrapping real flow.
# After backup hashes are taken, mock git reset mutates article content while
# keeping the same file set; then disable restore by emptying backup articles
# after the script's backup step using a wrapper around the deploy script.
cat >"$FX/bin/git" <<EOF
#!/usr/bin/env bash
set -euo pipefail
cmd="\${1:-}"
case "\$cmd" in
  status) exit 0 ;;
  fetch) exit 0 ;;
  reset)
    # Same paths/count, different content — size/count guards would miss this.
    printf '{"slug":"one","mutated":true}\\n' >"$FX/data/articles/one.json"
    printf '{"slug":"two","mutated":true}\\n' >"$FX/data/articles/nested/two.json"
    # Remove backup articles so restore cannot put originals back.
    rm -rf "$FX"/backups/ci-deploy-*/articles
    exit 0
    ;;
  rev-parse)
    echo "ffffffffffffffffffffffffffffffffffffffff"
    exit 0
    ;;
  *)
    echo "unexpected git: \$*" >&2
    exit 90
    ;;
esac
EOF
chmod +x "$FX/bin/git"
set +e
run_deploy "$FX" NPM_CI_MODE=success >/tmp/deploy-articles.out 2>&1
rc=$?
set -e
assert_true "articles content drift non-zero exit" test "$rc" -ne 0
assert_true "articles SHA error reported" grep -q 'articles tree SHA-256 changed' /tmp/deploy-articles.out
assert_false "pm2 not called after articles drift" pm2_was_called "$FX"
# After failure path restores from backup — backup was deleted, so restore of
# articles may be skipped; products/promotions should still be intact.
assert_true "products.json still present" test -f "$FX/data/products.json"
rm -rf "$FX"

echo
echo "Results: $PASS passed, $FAIL failed"
if [[ "$FAIL" -ne 0 ]]; then
  exit 1
fi
