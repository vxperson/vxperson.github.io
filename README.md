# vxperson.com

Personal homepage for **vxperson** — a static showcase of all five public projects: `flint`, `cyan1de`, `nexec`, `nexec-lgc` and `hibrid`.

Built with plain HTML, CSS and JavaScript. No frameworks, no build step, no trackers, no external requests. Fonts and images are self-hosted.

## What's inside

```
index.html                  Homepage (hero, project bento, about, CTA, lightbox)
404.html                    GitHub Pages 404 page
CNAME                       vxperson.com
.nojekyll                   Serve files as-is (skip Jekyll)
robots.txt / sitemap.xml    Search engine basics
site.webmanifest            PWA / browser metadata
assets/css/styles.css       All styles, dark + light themes
assets/js/main.js           Theme toggle, mobile nav, carousel, lightbox, reveal
assets/img/                 Optimised WebP screenshots, flint icon, favicons, og-image.png
assets/fonts/               Space Grotesk + JetBrains Mono (WOFF2, OFL)
assets/licenses/            Font licences
```

Project copy lives directly in `index.html`. Release download links in the `flint` card point at `v2.2.2`; the `nexec` / `nexec-lgc` buttons open their latest release pages.

## Preview locally

```bash
cd ~/Projects/vxperson.com
python3 -m http.server 4173
# open http://localhost:4173
```

## Publish with GitHub Pages

This folder is already a git repository with an initial commit on `main`. Publishing takes four steps.

### 1. Create the GitHub repo and push

The user-site repo must be named `vxperson.github.io` so `vxperson.com` can serve from the root.

```bash
cd ~/Projects/vxperson.com
gh repo create vxperson.github.io --public --source=. --remote=origin --push
```

Or create an empty public repo named `vxperson.github.io` on GitHub, then:

```bash
git remote add origin https://github.com/vxperson/vxperson.github.io.git
git push -u origin main
```

### 2. Turn on Pages

In the repo: **Settings → Pages → Build and deployment**

- **Source:** Deploy from a branch
- **Branch:** `main` / `/ (root)` → **Save**

Or with the CLI:

```bash
gh api --method POST repos/vxperson/vxperson.github.io/pages \
  -f 'source[branch]=main' -f 'source[path]=/' -f 'build_type=legacy'
```

### 3. Set the custom domain

Still in **Settings → Pages → Custom domain**, enter `vxperson.com` and **Save**. The `CNAME` file in the repo already contains `vxperson.com`.

CLI equivalent:

```bash
gh api --method PUT repos/vxperson/vxperson.github.io/pages -f 'cname=vxperson.com'
```

If GitHub shows a **DNS check** warning or a verification TXT record, add the exact TXT record it gives you in Cloudflare DNS. It usually looks like `_github-pages-challenge-vxperson` with a token value.

### 4. Point Cloudflare DNS at GitHub Pages

`vxperson.com` currently uses Cloudflare nameservers (`bob.ns.cloudflare.com`, `kim.ns.cloudflare.com`) and has iCloud MX + TXT records for mail. **Keep those MX and TXT records exactly as they are.** In Cloudflare → `vxperson.com` → **DNS → Records**:

| Type | Name | Content | Proxy status |
| --- | --- | --- | --- |
| A | `@` | `185.199.108.153` | DNS only |
| A | `@` | `185.199.109.153` | DNS only |
| A | `@` | `185.199.110.153` | DNS only |
| A | `@` | `185.199.111.153` | DNS only |
| AAAA | `@` | `2606:50c0:8000::153` | DNS only |
| AAAA | `@` | `2606:50c0:8001::153` | DNS only |
| AAAA | `@` | `2606:50c0:8002::153` | DNS only |
| AAAA | `@` | `2606:50c0:8003::153` | DNS only |
| CNAME | `www` | `vxperson.github.io` | DNS only |

Notes:

- The apex currently resolves to Cloudflare proxy IPs (`104.21.88.221`, `172.67.153.195`) and there is no `www` record currently. Remove/replace the old proxied apex A/AAAA records with the GitHub Pages records above, and make sure every new record is **DNS only** (grey cloud).
- Leave **MX** (`mx01.mail.icloud.com`, `mx02.mail.icloud.com`) and **TXT** (`apple-domain=…`, `v=spf1 include:icloud.com ~all`) untouched. Do not switch nameservers, or iCloud mail will break.
- DNS only is the simplest setup and lets GitHub issue/renew the TLS certificate cleanly. Once the certificate is active, you can optionally turn the orange cloud back on with SSL/TLS mode **Full (strict)**, but that is not required.

### 5. Enable HTTPS and verify

Wait for DNS to propagate and GitHub to issue the certificate (usually minutes, occasionally up to an hour or two). Then enable **Enforce HTTPS** in **Settings → Pages**, or run:

```bash
gh api --method PUT repos/vxperson/vxperson.github.io/pages -F 'https_enforced=true'
```

Check everything:

```bash
# Should return HTTP/2 200
curl -sI https://vxperson.com | head -n 1
curl -sI https://www.vxperson.com | head -n 1

# Pages status, domain and certificate state
gh api repos/vxperson/vxperson.github.io/pages \
  --jq '{status, cname, https_enforced, cert: .https_certificate.state}'

# DNS health check (run again if the first call returns 202)
gh api repos/vxperson/vxperson.github.io/pages/health \
  --jq '.domain | {dns_resolves, is_proxied, is_valid, responds_to_https, enforces_https, https_error}'
```

### Updating the site later

```bash
cd ~/Projects/vxperson.com
# edit index.html / styles.css / assets ...
git add -A && git commit -m "Update projects"
git push
```

GitHub Pages redeploys automatically on every push to `main`.
