# Colour Tools

**Free colour tools that run entirely in your browser.**
Convert colours between every CSS format, check contrast against WCAG 2.2, build palettes and Tailwind-style shade scales, and pick colours from an image. Nothing you type or open is uploaded.

**Live:** https://color.vivekbhange.tech

## What it does

- **[Colour converter](https://color.vivekbhange.tech/color-converter/):** type any CSS colour (HEX with 3, 4, 6 or 8 digits, `rgb()`, `hsl()`, `hwb()`, `lab()`, `lch()`, `oklab()`, `oklch()`, `color(display-p3 …)` or a colour name) and get every other format with a copy button. Colours outside sRGB are flagged, and the HEX, RGB, HSL and HWB values show the nearest sRGB colour (CSS Colour 4 gamut mapping).
- **[Contrast checker](https://color.vivekbhange.tech/contrast-checker/):** the WCAG 2.2 ratio with AA and AAA results for normal text, large text and UI components, a live sample, and the APCA Lc value (labelled as draft and informative). "Fix text colour" and "Fix background" change only OKLCH lightness to reach the nearest passing value. Ratios are rounded down, so 4.499 never shows as a pass.
- **[Palette generator](https://color.vivekbhange.tech/palette-generator/):** complementary, analogous, triadic, split-complementary, tetradic and monochrome harmonies, made in OKLCH. Lock colours, shuffle the rest (space bar), edit any swatch. Export as CSS custom properties, Tailwind v4 `@theme`, Tailwind v3 config, JSON, PNG or SVG. The palette lives in the URL hash (`#c=ff6b35-004e89-…`), so links share it with no server.
- **[Shade generator](https://color.vivekbhange.tech/shade-generator/):** an 11-step 50–950 scale from one colour, in OKLCH so the steps look even, with your colour kept at its nearest step. Each shade shows its contrast on white and on black. Export as CSS variables, Tailwind v4 or v3, or JSON.
- **[Image colour picker](https://color.vivekbhange.tech/image-color-picker/):** open, drop or paste an image. Click to pick colours, with a magnifier; or use the arrow keys and Enter. "Extract palette" finds the 5 to 8 main colours with k-means in OKLab and can open them in the palette generator. The image is drawn to a canvas in the page and never uploaded.

## Privacy and security

- Every calculation runs in the browser. There is no server code and no storage: the site is static files.
- `public/_headers` sends a **Content-Security-Policy** that allows scripts, styles and fonts only from this site and connections only to this site (`connect-src 'self'`). There are no inline scripts (`assetsInlineLimit: 0`), and images may only be local (`data:` and `blob:`).
- No cookies, accounts or analytics. The theme choice is kept in local storage.

## Run it locally

Requires Node 22.23.4 or newer (see `.nvmrc`).

```sh
npm install
npm run dev      # http://localhost:4370
npm test         # colour engine: conversions, contrast, APCA, shades, palettes, URL hash, extraction, exports
npm run build    # static site in dist/
```

## How it works

| File | Job |
|---|---|
| `src/lib/color.js` | The colour engine, with no DOM code. Parsing, conversion and gamut mapping come from culori; WCAG contrast, APCA, the contrast fix, harmonies, shade scales, palette extraction, the URL-hash codec and the export formats are here. |
| `src/scripts/` | One file per tool (`converter.js`, `contrast.js`, `palette.js`, `shades.js`, `image.js`), loaded by `app.js` only on its own page, plus shared helpers in `common.js`. |
| `src/components/Tool.astro` | The markup for each tool. |
| `src/data/site.js` | Site facts and the text for each tool page (title, description, steps, FAQ). |
| `public/theme.js` | System, light or dark theme, applied before the page is drawn. |

## Deploy

Static site, deployed as a Cloudflare Worker with static assets only (`wrangler.jsonc`, no Worker script): `npm run build`, then `npx wrangler deploy`. On Cloudflare Pages instead: build command `npm run build`, output folder `dist`, environment variable `NODE_VERSION=22.23.4`.

## Roadmap

- Colour-blindness simulation for palettes and the contrast sample
- Gradient generator in OKLCH
- Import a palette from CSS or Tailwind config
- Offline install (PWA)

## Author

Built by [Vivek Bhange](https://vivekbhange.tech), Full-Stack AI Engineer.
See this project on my portfolio: https://vivekbhange.tech/projects/color-tools/
More open-source skill packs: https://vivekbhange.tech/projects/

## License

MIT. Built on culori (MIT) and Astro (MIT), with the Bricolage Grotesque font (SIL Open Font License 1.1).
