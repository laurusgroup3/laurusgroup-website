# Laurus Group corporate website

Static website for Laurus Group Limited, served at https://laurusgroup.co.uk by
Cloudflare Pages. There is no build step: Cloudflare publishes the repository
as it is. Pushing to `main` deploys to production; any other branch gets a
preview deployment (previews are served with `X-Robots-Tag: noindex`).

## Pages

| Path | File |
|---|---|
| `/` | `index.html` |
| `/about/` | `about/index.html` (group overview, founder story, values, company details) |
| `/paddockdesk/` | `paddockdesk/index.html` (PaddockDesk ecosystem) |
| `/paddockconnect/` | `paddockconnect/index.html` |
| `/contact/` | `contact/index.html` (enquiry routes; email links, no form) |
| `/privacy/` | `privacy/index.html` |
| not found | `404.html` |

Shared assets: `assets/css/site.css`, `assets/js/site.js`, `assets/img/`,
`assets/fonts/` (self-hosted, SIL Open Font Licence; see `LICENSES.txt`).
Search files: `robots.txt`, `sitemap.xml`. Response headers: `_headers`.

The header and footer are repeated in each page. When one changes, change it
in every page, and bump the `?v=` number on `site.css` and `site.js`.

## Content rules

- British English. Describe only what exists; label anything in development.
- No client names, supplier logos, testimonials or invented figures.
- MM Recruitment Ltd is independent and is never shown as a group company.
- The founder story does not name former employers or imply any affiliation.
- The site sets no cookies and has no forms or analytics. If that changes,
  update `privacy/index.html` first.
- Company details (name, number 17295288, registered office, ICO ZC246352)
  must match Companies House and the ICO register.
