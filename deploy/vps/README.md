# Playground on the Ubuntu VPS

Target: `ubuntu@146.59.99.124`, SSH port 22. Initial public site uses HTTP by IP.
No password is stored in this repository. Enter it only into SSH/SCP prompts.

From PowerShell in `D:\Projekty\AveroNg`, build the library first, then the app:

```powershell
npx ng build avero-ui
npx ng build playground --configuration production
tar -czf dist/avero-playground.tar.gz -C dist/playground/browser .
```

Stop if any command fails. Upload only the generated browser files and deployment config:

```powershell
scp .\dist\avero-playground.tar.gz .\deploy\vps\avero-playground.conf .\deploy\vps\setup-avero.sh ubuntu@146.59.99.124:
ssh -t ubuntu@146.59.99.124 "sudo bash ./setup-avero.sh"
```

On first connection, compare the SSH host key fingerprint to the server/provider console before accepting it.
SCP and SSH may each ask for your password; sudo may ask again. Password entry is not echoed.

The setup script installs Nginx and curl, creates a versioned release in
`/var/www/avero-playground/releases`, registers a site for the server IP,
checks Nginx syntax, switches the `current` symlink and verifies `/accordion` locally.
It retains previous releases. It does not replace a differing existing site configuration.
It permits HTTP in UFW only if UFW is already active and does not enable UFW or change SSH rules.
The VPS provider firewall must also allow incoming TCP port 80.

After deployment, check `http://146.59.99.124/` and refresh
`http://146.59.99.124/accordion` in a browser. A local verification alone does not prove public reachability.
For future updates, rebuild, repackage and run the same upload/setup commands.
Clients with an old open tab may need to refresh after an update.

When a domain is available, point its A record at the IP and configure the Nginx server name and HTTPS.
Update the deployment configuration to match before deploying again.

References: [Ubuntu Nginx installation](https://ubuntu.com/server/docs/how-to/web-services/install-nginx/)
and [Nginx try_files](https://nginx.org/en/docs/http/ngx_http_core_module.html#try_files).
