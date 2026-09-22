#!/usr/bin/env bash
set -euo pipefail

if [[ "$EUID" -ne 0 ]]; then
  echo 'Run with sudo bash ./setup-avero.sh' >&2
  exit 1
fi

upload_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
archive="$upload_dir/avero-playground.tar.gz"
config="$upload_dir/avero-playground.conf"
base=/var/www/avero-playground
site=/etc/nginx/sites-available/avero-playground
enabled=/etc/nginx/sites-enabled/avero-playground

test -f "$archive"
test -f "$config"
if [[ -e "$site" ]] && ! cmp -s "$site" "$config"; then
  echo "Existing $site differs. Review it before replacing a configured site." >&2
  exit 1
fi
if [[ -e "$base/current" && ! -L "$base/current" ]]; then
  echo "$base/current is not a symlink. Stopping to preserve its contents." >&2
  exit 1
fi
if [[ -e "$enabled" || -L "$enabled" ]]; then
  if [[ ! -L "$enabled" || "$(readlink "$enabled")" != "$site" ]]; then
    echo "Existing $enabled is not our site link. Stopping." >&2
    exit 1
  fi
fi

apt-get update
apt-get install -y nginx curl
install -d -m 755 "$base/releases"
release="$(mktemp -d "$base/releases/release-XXXXXXXX")"
tar -xzf "$archive" -C "$release" --no-same-owner --no-same-permissions
test -s "$release/index.html"
find "$release" -type d -exec chmod 755 {} +
find "$release" -type f -exec chmod 644 {} +

install -m 644 "$config" "$site"
if [[ ! -L "$enabled" ]]; then ln -s "$site" "$enabled"; fi
nginx -t

previous="$(readlink "$base/current" || true)"
ln -s "$release" "$base/current.next"
mv -Tf "$base/current.next" "$base/current"
if ! { systemctl enable --now nginx && systemctl reload nginx &&
       curl --fail --silent --show-error -H 'Host: 146.59.99.124' http://127.0.0.1/accordion -o "$release/route-check.tmp" &&
       cmp -s "$release/index.html" "$release/route-check.tmp"; }; then
  if [[ -n "$previous" ]]; then
    ln -s "$previous" "$base/current.rollback"
    mv -Tf "$base/current.rollback" "$base/current"
    echo 'Previous release restored.' >&2
  fi
  echo 'Deployment verification failed; inspect systemctl status nginx.' >&2
  exit 1
fi
rm -- "$release/route-check.tmp"

# Preserve the existing firewall state and SSH rules; only allow HTTP if UFW is active.
if command -v ufw >/dev/null && LC_ALL=C ufw status | grep -q '^Status: active'; then
  ufw allow 80/tcp
fi
echo 'Local route verification passed. Open http://146.59.99.124/accordion'
echo "Release: $release"
echo 'If external access fails, check TCP port 80 in the VPS provider firewall.'
