# BlockSAT website

A static site (no build step) for GitHub Pages, and an installable offline web app:

- `index.html` home page with a live practice round and animations
- `play/` the full game: adaptive questions, drag-and-drop board, daily challenge, XP and unlocks, progress saved in the browser
- `lab.html` question lab: printable worksheets with an answer key, shareable links, CSV export
- `download.html`, `about.html`, `privacy.html`, `terms.html`
- `sw.js` + `manifest.webmanifest`: offline support and "install app"

The game and lab run the same TypeScript engine as the app (`lib/questions`, `lib/game`), bundled into `assets/engine.js`. After changing anything in `lib/`, run `npm run site:engine` from the repo root and commit the result. When you change any site file, bump `VERSION` in `sw.js` so installed copies update.

## Publish it

1. In the repo on GitHub, open **Settings, Pages**.
2. Under **Build and deployment**, set **Source** to *Deploy from a branch*, choose branch `main` and folder `/docs`, then Save.
3. Wait a minute. The site appears at `https://eshunburge.github.io/BlockSAT.app/`.

## Things to update

- **Web app address.** When BlockSAT is deployed, set `webAppUrl` at the top of `assets/site.js` and "Play in your browser" buttons appear everywhere.
- **Desktop downloads.** `download.html` reads your latest published GitHub Release automatically. Nothing to edit; it says "Not released yet" until you publish one.
- **Custom domain.** If you point a domain at the site, add it under Settings, Pages, then update `BASE` URLs in `sitemap.xml`, `robots.txt`, and the `og:image` tags.
- **Legal pages.** `privacy.html` and `terms.html` mirror `app/legal/*`. Change both places if you edit one, and update the "Last updated" date.
- **Share image.** `assets/og.png` is the 1200 by 630 picture shown when the site is shared.
