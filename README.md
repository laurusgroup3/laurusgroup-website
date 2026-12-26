# Laurus Group corporate website

Static website for Laurus Group Limited, served at https://laurusgroup.co.uk by
Cloudflare Pages. There is no build step: Cloudflare publishes the repository
as it is. Pushing to `main` deploys to production; any other branch gets a
preview deployment (previews are served with `X-Robots-Tag: noindex`).

## Pages

| Path | File |
|---|---|
| `/` | `index.html` (divisions, technology products, About, Standard, contact) |
| `/paddockconnect/` | `paddockconnect/index.html` |
| `/privacy/` | `privacy/index.html` |
| not found | `404.html` |

`/about/`, `/contact/` and `/paddockdesk/` redirect to homepage sections (`_redirects`).

Shared assets: `assets/css/style.css`, `assets/js/main.js`, `assets/images/`
(original artwork) and `assets/img/` (optimised logo and social image).
Search files: `robots.txt`, `sitemap.xml`. Response headers: `_headers`.
The header and footer are repeated in each page; bump the `?v=` number on
`style.css` when it changes.

The December 2026 redesign is kept on the branch `rollback/redesign-2026-12-22`;
the site before it is on `rollback/pre-refresh-2026-12-22`.

## Content rules

- British English. Describe only what exists; label anything in development.
- No client names, supplier logos, testimonials or invented figures.
- The public site carries three divisions (Automotive, Technology, Engineering Solutions) and no recruitment content.
- The founder story does not name former employers or imply any affiliation.
- The site sets no cookies and has no forms or analytics. If that changes,
  update `privacy/index.html` first.
- Company details (name, number 17295288, registered office, ICO ZC246352)
  must match Companies House and the ICO register.

## Trade marks (26 December 2026)

After the UK trade mark application for PaddockDesk was submitted, the owner introduced the ™ symbol for
PaddockDesk, PaddockConnect, PaddockLaunch, PaddockCheckIn and Ask Paddy. On this site it is written as
`<sup class="tm">&trade;</sup>` on each brand's first mention and on its product heading: seven places across
`index.html`, `paddockconnect/index.html` and `privacy/index.html`. Logos, page titles, descriptions, structured
data, navigation, buttons and links are unchanged.

To change one brand to ® once its registration is confirmed: replace `&trade;` with `&reg;` after that brand's name
only (search the three pages for `class="tm"`). Never use ® before the registration certificate is held.
