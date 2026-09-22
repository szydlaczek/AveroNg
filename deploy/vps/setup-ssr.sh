#!/usr/bin/env bash
set -euo pipefail

[[ "$EUID" -eq 0 ]] || { echo 'Run with sudo bash ./setup-ssr.sh' >&2; exit 1; }
upload_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
base=/var/www/avero-ssr
service=/etc/systemd/system/avero-ssr.service
test -f "$upload_dir/avero-ssr.tar.gz"
test -f "$upload_dir/avero-ssr.service"
test -x /usr/bin/node
/usr/bin/node -e 'if (Number(process.versions.node.split(".")[0]) < 24) process.exit(1)'
if [[ -e "$service" ]] && ! cmp -s "$service" "$upload_dir/avero-ssr.service"; then
  echo "Review differing $service before continuing." >&2
  exit 1
fi
if [[ -e "$base/current" && ! -L "$base/current" ]]; then
  echo "$base/current is not a symlink; stopping." >&2
  exit 1
fi
install -d -m 755 "$base/releases"
release="$(mktemp -d "$base/releases/release-XXXXXXXX")"
tar -xzf "$upload_dir/avero-ssr.tar.gz" -C "$release" --no-same-owner --no-same-permissions
test -s "$release/server/server.mjs"
test -d "$release/browser"
find "$release" -type d -exec chmod 755 {} +
find "$release" -type f -exec chmod 644 {} +
previous="$(readlink "$base/current" || true)"
install -m 644 "$upload_dir/avero-ssr.service" "$service"
systemctl daemon-reload
ln -s "$release" "$base/current.next"
mv -Tf "$base/current.next" "$base/current"
healthy=false
if systemctl restart avero-ssr; then
  for attempt in {1..15}; do
    if curl --fail --silent http://127.0.0.1:4000/accordion -o "$release/health-check.html" &&
       grep -Eq '<h1[^>]*>Accordion</h1>' "$release/health-check.html"; then
      healthy=true
      break
    fi
    sleep 1
  done
fi
if [[ "$healthy" != true ]]; then
  if [[ -n "$previous" ]]; then
    ln -s "$previous" "$base/current.rollback"
    mv -Tf "$base/current.rollback" "$base/current"
    systemctl restart avero-ssr
  else
    systemctl stop avero-ssr
  fi
  echo 'SSR health check failed. Inspect journalctl -u avero-ssr. Nginx was not changed.' >&2
  exit 1
fi
rm -- "$release/health-check.html"
systemctl enable avero-ssr
echo "SSR ready on 127.0.0.1:4000. Release: $release"
echo 'On first deployment, configure the existing HTTPS Nginx site as described in README.md.'
