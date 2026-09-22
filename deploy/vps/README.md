# Playground SSR on the Ubuntu VPS

Production domain: https://avero-ui.org. SSH: `ubuntu@146.59.99.124`.
Angular renders each documentation route on demand. Nginx terminates HTTPS and
proxies to a Node.js process on `127.0.0.1:4000`.

## Build and verify locally (PowerShell)

```powershell
npx ng build playground --configuration production
npm run test:ssr
npx ng test playground --watch=false
```

Stop if a command fails. Package **both** browser and server output:

```powershell
tar -czf dist/avero-ssr.tar.gz -C dist/playground browser server
scp ./dist/avero-ssr.tar.gz ./deploy/vps/avero-ssr.service ./deploy/vps/setup-ssr.sh ./deploy/vps/avero-ssr-location.conf ubuntu@146.59.99.124:
```

## Start Node on the VPS

Prerequisites: Node.js 24 LTS installed at `/usr/bin/node`, curl, and existing Nginx.
Check `node --version` and `command -v node` before running the script. An nvm
installation in a user's home cannot be used by this systemd unit.

```bash
sudo bash ./setup-ssr.sh
curl -fsS http://127.0.0.1:4000/accordion
sudo systemctl status avero-ssr --no-pager
```

The script installs isolated versioned releases in `/var/www/avero-ssr`, checks
rendered HTML, restores the previous release if the new service fails, and enables
restart on boot. It does not change Nginx, certificates, firewall rules or the old
static deployment. Inspect failures with `sudo journalctl -u avero-ssr -n 100`.

## First migration: preserve the existing HTTPS configuration

Back up the live config, including Certbot's changes:

```bash
sudo cp -a /etc/nginx/sites-available/avero-playground /etc/nginx/sites-available/avero-playground.before-ssr
sudo install -m 644 ./avero-ssr-location.conf /etc/nginx/snippets/avero-ssr-location.conf
sudo nano /etc/nginx/sites-available/avero-playground
```

Inside the existing **HTTPS server block** serving `avero-ui.org` and
`www.avero-ui.org`, remove the old `root`, `index` and all three static `location`
blocks (`/index.html`, the asset regex, and `/`). Insert:

```nginx
include /etc/nginx/snippets/avero-ssr-location.conf;
```

Keep the existing `listen 443 ssl`, certificate paths and other Certbot directives,
as well as the separate HTTP-to-HTTPS redirects. Do not copy the old HTTP-only
`avero-playground.conf` over the live configuration. Do not expose port 4000 in the
provider firewall; only Nginx needs public access.

```bash
sudo nginx -t && sudo systemctl reload nginx
curl -fsS https://avero-ui.org/accordion
curl -fsS https://avero-ui.org/sitemap.xml
curl -I https://avero-ui.org/does-not-exist
sudo certbot renew --dry-run
```

Verify rendered `<h1>Accordion</h1>` and route-specific metadata in the first
response, and HTTP 404 for the missing page. Check the browser's accordion controls
and navigation after hydration. Both hosts use canonical URLs without `www`.
Submit `https://avero-ui.org/sitemap.xml` to your search engine's webmaster tools.

If migration fails, restore the backup, run `nginx -t`, then reload Nginx. The old
static release remains available. For subsequent deployments, rebuild, test,
upload and rerun `setup-ssr.sh`; the Nginx migration is a one-time step.

## Docker alternative

See [Docker instructions](../docker/README.md). Use either systemd or Docker.
For Docker, change the proxy destination in the snippet to `127.0.0.1:8080`.

The old `setup-avero.sh` and `avero-playground.conf` describe the legacy static
HTTP deployment only. They are retained for reference and must not be used for SSR.
