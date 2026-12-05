# IBUK · Komunitas Ibu Berdaya di UK

Static website for IBUK (Ibu Berdaya di UK), the community for Indonesian mothers in the United Kingdom. Instagram: [@ibuberdaya.uk](https://www.instagram.com/ibuberdaya.uk/).

Bahasa Indonesia by default, English toggle, light and dark mode. No build step.

- `index.html`: the home page, one focused screen (hero, next event, partners). Bahasa Indonesia copy.
- One page per topic, each in its own folder: `tentang/`, `visi-misi/`, `identitas/`, `program/`, `acara/`, `tim/`, `tanya-jawab/`, `podcast/`, `layanan/`, plus the app pages (`cerita/`, `buku/`, `gabung/`, `rsvp/`, `relawan/`, `masuk/`, `anggota/`, `admin/`, `privasi/`).
- `app/ibuk.js`: the shared header (menu cards under Cerita IBUK, Tentang and Tim: edit `MENU`), footer, sign-in and data access.
- `app.js`: script for the content pages: English copy (`EN`, keys match `data-i18n`), the team list (`TEAMS`), language switch, team tabs, Mom Cast player.
- `styles.css`: design follows the TenangAI site (floating pill menu, full-bleed hero, editorial light/dark sections, pill buttons with a round arrow, glass cards), recoloured with the IBUK palette (forest green `#1f5236`, sunflower gold `#f2b51d`, cream `#fbf3df`, logo rose `#d8336e`).
- `assets/`: logo, `team/` and `cerita/` photos, `buku/sampul.jpg` (book cover), `partners/` (partner logos).

## Updating

- **Team photo**: put the file in `assets/team/` and in `app.js` change the name to an object, e.g. `{ n: "Weca Naziah", photo: "assets/team/weca.jpg" }`.
- **Events**: edit `acara/index.html` and the hero card in `index.html`, plus the matching `ev.*` keys in `app.js`.
- **Partners**: the logo row at the bottom of `index.html`; logos live in `assets/partners/`.
- **Logo**: `assets/logo.png` (cropped from the @ibuberdaya.uk profile picture) is used in the header and footer; `assets/favicon.svg` wraps it as a round icon. Replace `assets/logo.png` with a higher-resolution original if you have one.

Run locally: `python3 -m http.server` and open http://localhost:8000.

Deploy: GitHub Pages, Settings → Pages → Deploy from a branch → `main` / root.
