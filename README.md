# vxperson.com

Personal homepage for **vxperson**: a static showcase of all five public projects (`flint`, `cyan1de`, `nexec`, `nexec-lgc` and `hibrid`).

Built with plain HTML, CSS and JavaScript. No frameworks, no build step, no trackers, no external requests. Fonts and images are self-hosted. Everything on the page is set in JetBrainsMono Nerd Font (regular, italic, medium, and bold), paired with real screenshots and layered contour-line backgrounds that work in both dark and light themes.

The header has a color scheme picker with five palettes (Ember, Moss, Harbor, Plum, Graphite). Each palette has dark and light values, and both the palette and the dark/light choice are saved in `localStorage` (`vx-scheme` and `vx-theme`). Project labels also use Nerd Font glyphs for the monitor, USB, chip, floppy, and package icons.

## What's inside

```
index.html                  Homepage (boot menu, project list, about)
<app>/index.html            One page each: cyan1de, flint, nexec, nexec-lgc, hibrid
404.html                    GitHub Pages 404 page
CNAME                       vxperson.com
.nojekyll                   Serve files as-is (skip Jekyll)
robots.txt / sitemap.xml    Search engine basics
site.webmanifest            PWA / browser metadata
assets/css/styles.css       All styles, dark + light themes, background art layers
assets/js/main.js           Theme toggle, color scheme picker, mobile nav, screenshot gallery, lightbox, reveal
assets/img/                 WebP screenshots, contour SVGs, flint icon, favicons, og-image.png
assets/fonts/               JetBrainsMono Nerd Font (regular, italic, medium, bold), WOFF2
assets/licenses/            Font licences
```

Copy lives directly in each page; the header and footer are repeated in all six, so change them together. Version numbers and the `flint` download links (`v2.2.2`) are hardcoded.

A repo with its own GitHub Pages site takes over `vxperson.com/<repo>/`. `cyan1de` currently has one (`gh-pages` branch), so `cyan1de/index.html` here is not served until that is turned off.

## Preview locally

```bash
cd ~/Projects/vxperson.com
python3 -m http.server 4173
# open http://localhost:4173
```

## Publish with GitHub Pages

### Status

- **Done:** repo created at `vxperson/vxperson.github.io`, site pushed to `main`, Pages enabled (`main` / root), Pages build finished, custom domain set to `vxperson.com`.
- **Done:** Cloudflare DNS points at GitHub Pages (`vxperson.com` and `www` are both CNAMEs to `vxperson.github.io`, DNS only). GitHub's health check reports `is_served_by_pages: true` and `is_pointed_to_github_pages_ip: true`.
- **Remaining:** GitHub is still issuing the HTTPS certificate. Once `curl -sI https://vxperson.com` returns `200`, run the command in step 2 to enforce HTTPS.

### 1. Cloudflare DNS (done, kept for reference)

`vxperson.com` uses Cloudflare nameservers (`bob.ns.cloudflare.com`, `kim.ns.cloudflare.com`) and is registered through Cloudflare Registrar. The registrar adds a locked apex `CNAME` to `default-page.registrar.cloudflare.com` for its parking page, which cannot be edited from DNS.

1. In Cloudflare, open **Domain Registration** (or **Registrar**) → `vxperson.com` → **Configuration**, and turn **Parking Page** off. This removes the locked parking CNAME.
2. In **DNS → Records**, add these two records, both with proxy status **DNS only** (grey cloud):

| Type | Name | Target | Proxy status |
| --- | --- | --- | --- |
| CNAME | `@` (or `vxperson.com`) | `vxperson.github.io` | DNS only |
| CNAME | `www` | `vxperson.github.io` | DNS only |

Cloudflare flattens the apex CNAME into GitHub Pages' IP addresses automatically. Leave the `sig1._domainkey`, `MX` and `TXT` records untouched; those are iCloud email records.

### 2. Enable HTTPS and verify (remaining)

Wait for GitHub to issue the certificate, then enable **Enforce HTTPS** in **Settings → Pages**, or run:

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

When you change `assets/css/styles.css` or `assets/js/main.js`, bump the `?v=5` version number on those URLs in every page. GitHub Pages caches assets for about 10 minutes, so without a new version number a returning browser can pair the new HTML with the old CSS, which makes new components look unstyled. Bump it to `?v=6`, `?v=7`, and so on after each asset change.
