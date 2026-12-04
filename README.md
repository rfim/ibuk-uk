# IBUK · Komunitas Ibu Berdaya di UK

Static website for IBUK (Ibu Berdaya di UK), the community for Indonesian mothers in the United Kingdom. Instagram: [@ibuberdaya.uk](https://www.instagram.com/ibuberdaya.uk/).

Bahasa Indonesia by default, English toggle, light and dark mode. No build step.

- `index.html`: page and Bahasa Indonesia copy.
- `app.js`: English copy (`EN`, keys match `data-i18n`), the team list (`TEAMS`), language and dark-mode switches, mobile menu, tabs.
- `styles.css`: design follows the TenangAI site (floating pill menu, full-bleed hero, editorial light/dark sections, pill buttons with a round arrow, glass cards), recoloured with the IBUK palette (forest green `#1f5236`, sunflower gold `#f2b51d`, cream `#fbf3df`, logo rose `#d8336e`).
- `assets/`: favicon and `team/` for member photos.

## Updating

- **Team photo**: put the file in `assets/team/` and in `app.js` change the name to an object, e.g. `{ n: "Weca Naziah", photo: "assets/team/weca.jpg" }`.
- **Events**: edit the `#events` section in `index.html` (and the hero card and top bar), plus the matching `ev.*` / `bar.*` keys in `app.js`.
- **Logo**: `assets/logo.png` (cropped from the @ibuberdaya.uk profile picture) is used in the header and footer; `assets/favicon.svg` wraps it as a round icon. Replace `assets/logo.png` with a higher-resolution original if you have one.

Run locally: `python3 -m http.server` and open http://localhost:8000.

Deploy: GitHub Pages, Settings → Pages → Deploy from a branch → `main` / root.
