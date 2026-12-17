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

### Status

- **Done:** repo created at `vxperson/vxperson.github.io`, site pushed to `main`, Pages enabled (`main` / root), Pages build finished, custom domain set to `vxperson.com`.
- **Remaining:** point Cloudflare DNS at GitHub Pages (step 1 below), then enable HTTPS (step 2).

### 1. Point Cloudflare DNS at GitHub Pages (remaining)

`vxperson.com` uses Cloudflare nameservers (`bob.ns.cloudflare.com`, `kim.ns.cloudflare.com`). In Cloudflare → `vxperson.com` → **DNS → Records**:

1. Delete the existing **A** and **AAAA** records for `vxperson.com` / `@` (they currently point at Cloudflare's proxy / parking setup). Leave everything else alone, especially **MX** (`mx01.mail.icloud.com`, `mx02.mail.icloud.com`) and **TXT** (`apple-domain=…`, `v=spf1 include:icloud.com ~all`).
2. Add these records, all with proxy status **DNS only** (grey cloud):

| Type | Name | Content | Proxy status |
| --- | --- | --- | --- |
| A | `@` | `185.199.108.153` | DNS only |
| A | `@` | `185.199.109.153` | DNS only |
| A | `@` | `185.199.110.153` | DNS only |
| A | `@` | `185.199.111.153` | DNS only |
| CNAME | `www` | `vxperson.github.io` | DNS only |

If GitHub shows a **DNS check** warning or a verification TXT record under **Settings → Pages**, add the exact TXT record it gives you. It usually looks like `_github-pages-challenge-vxperson` with a token value.

Optional IPv6: add AAAA records for `@` with `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153` and `2606:50c0:8003::153`, also DNS only. The site works fine without them.

### 2. Enable HTTPS and verify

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
