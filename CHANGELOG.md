# Changelog

## 0.1.0 (2026-12-09)

First release, to be served at https://color.vivekbhange.tech.

- Colour converter for every CSS format (HEX, RGB, HSL, HWB, LAB, LCH, OKLab, OKLCH, Display P3 and colour names), with copy buttons, a colour picker and a warning for colours outside sRGB.
- Contrast checker with WCAG 2.2 AA and AAA results for normal text, large text and UI components, a live sample, the APCA Lc value (draft, informative) and a fix that finds the nearest passing OKLCH lightness.
- Palette generator with six OKLCH harmonies, lock and shuffle (space bar), per-swatch editing, palettes kept in the URL hash, and export to CSS variables, Tailwind v4 and v3, JSON, PNG and SVG.
- Shade generator for Tailwind-style 50 to 950 scales in OKLCH, with contrast on white and black and the same exports.
- Image colour picker with a magnifier, keyboard picking and palette extraction (k-means in OKLab). Images never leave the browser.
- Hub page, privacy page, 404 page, sitemap, llms.txt, JSON-LD (WebApplication, FAQPage, BreadcrumbList) and a strict Content-Security-Policy.
