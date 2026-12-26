# vxperson.com

Home page for **vxperson** and a showcase page for each public project: `cyan1de`, `hibrid`, `nexec`, `nexec-lgc` and `flint`.

Plain HTML, CSS and JavaScript. No framework, no build step, no trackers and no external requests. Page and section titles and project names use Google Sans, and everything else uses JetBrainsMono Nerd Font, both self-hosted.

## How it works

- **The stack** (`assets/js/scene.js`): five glass slabs, one per layer of a computer, drawn by a single WebGL shader. Layer numbers run from 0 (`flint`) at the bottom to 4 (`cyan1de`) at the top. It lowers its own resolution when frames run slow and stops when off screen. Without WebGL, CSS slabs are shown instead.
- **The background** (`assets/js/backdrop.js`): circuit traces with light running through them, over slowly drifting color.
- **Scroll scenes**: an element with `data-scene="<number of steps>"` gets its scroll progress as `--p` (0 to 1) and its current step as `data-beat`. The drawings are HTML, SVG and CSS that react to those. The CSS default is `--p: 1`, so with reduced motion or no JavaScript every scene shows its finished picture.
- **Colors**: five schemes (Harbor, Ember, Moss, Plum, Graphite), each in dark and light. A scheme is one base color (`--bg`) and three lights (`--c1` to `--c3`), which the shader also reads. Choices are saved in `localStorage` as `vx-scheme` and `vx-theme`.

```
index.html              Home page
<project>/index.html    One page per project
404.html                GitHub Pages 404 page
assets/css/styles.css   All styles
assets/js/scene.js      The stack
assets/js/backdrop.js   The background
assets/js/main.js       Pickers, menu, scroll scenes, gallery, copy buttons
assets/fonts/           Google Sans, JetBrainsMono Nerd Font (WOFF2)
assets/licenses/        Font licenses
assets/img/             Icons, social image, cyan1de screenshots
```

The header and footer are repeated in all seven pages, so change them together. Version numbers and the `flint` download links (`v2.2.2`) are written into the pages.

A repo with its own GitHub Pages site takes over `vxperson.com/<repo>/`, so keep Pages off for the five project repos. The old `cyan1de` demo site is saved under its `demo-site-backup` tag.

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
- **Done:** HTTPS certificate issued and **Enforce HTTPS** turned on. If the certificate ever goes missing, remove the custom domain in **Settings → Pages** and add it again.

### 1. Cloudflare DNS (done, kept for reference)

`vxperson.com` uses Cloudflare nameservers (`bob.ns.cloudflare.com`, `kim.ns.cloudflare.com`) and is registered through Cloudflare Registrar. The registrar adds a locked apex `CNAME` to `default-page.registrar.cloudflare.com` for its parking page, which cannot be edited from DNS.

1. In Cloudflare, open **Domain Registration** (or **Registrar**) → `vxperson.com` → **Configuration**, and turn **Parking Page** off. This removes the locked parking CNAME.
2. In **DNS → Records**, add these two records, both with proxy status **DNS only** (grey cloud):

| Type | Name | Target | Proxy status |
| --- | --- | --- | --- |
| CNAME | `@` (or `vxperson.com`) | `vxperson.github.io` | DNS only |
| CNAME | `www` | `vxperson.github.io` | DNS only |

Cloudflare flattens the apex CNAME into GitHub Pages' IP addresses automatically. Leave the `sig1._domainkey`, `MX` and `TXT` records untouched; those are iCloud email records.

### 2. Verify HTTPS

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

When you change a CSS or JS file, raise the `?v=7` on those URLs in every page. GitHub Pages caches files for about 10 minutes, so without a new number a returning visitor can get new HTML with old styles.
