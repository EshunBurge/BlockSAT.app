# BlockSAT website

A small static site (no build step) for GitHub Pages: home page with a playable practice round, desktop downloads, about and FAQ, privacy, and terms.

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
