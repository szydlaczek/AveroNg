# Playground SSR in Docker

Requires Docker with Linux containers and Docker Compose v2 supporting `--wait`.

```powershell
docker compose up -d --build --wait
```

Open http://127.0.0.1:8080/accordion. The build installs dependencies, builds the
library and playground, and copies both browser assets and the bundled server into
a Node.js 24 runtime running as the unprivileged `node` user. No local Node.js is
required. The health check verifies actual server-rendered Accordion content.

```powershell
docker compose ps
docker compose logs --tail 100
docker compose down
```

Rebuild after changes. The host port binds to loopback by default. Override it with
`$env:HTTP_PORT = '8081'` before starting Compose if necessary.

For production, keep the existing host Nginx and HTTPS certificates. Follow
[the VPS migration guide](../vps/README.md), using proxy destination
`http://127.0.0.1:8080` instead of the systemd service's port 4000.
Do not run the systemd deployment script when using Docker.

The old `deploy/docker/nginx.conf` is a legacy static-serving config; the SSR image
does not use it. `/robots.txt` and `/sitemap.xml` are served by the Node server.
