// The shared colour engine for every tool on the site. Pure functions only (no DOM), so the tests can run
// them in Node. Parsing, conversion and gamut mapping come from culori; contrast, APCA, harmonies, shade
// scales, palette extraction, the URL-hash codec and the export formats are written here.
import 'culori/css'; // registers the CSS colour spaces (rgb, hsl, hwb, lab, lch, oklab, oklch, display-p3, ...)
import { parse, converter, formatHex, formatHex8, clampChroma, toGamut, colorsNamed } from 'culori/fn';

const toRgb = converter('rgb');
const toOklch = converter('oklch');
const toOklab = converter('oklab');
const toHsl = converter('hsl');
const toHwb = converter('hwb');
const toLab = converter('lab');
const toLch = converter('lch');
const toP3 = converter('p3');
const mapToSrgb = toGamut('rgb', 'oklch'); // CSS Color 4 gamut mapping (keeps lightness and hue)

/* ------------------------------------------------------------------ parsing */

const HEX_BARE = /^[0-9a-f]{3}$|^[0-9a-f]{4}$|^[0-9a-f]{6}$|^[0-9a-f]{8}$/i;

/** Parse any CSS colour string. Bare hex without "#" is accepted too. Returns a culori colour or null. */
export function parseColor(input) {
  if (input == null) return null;
  if (typeof input === 'object' && input.mode) return input;
  let s = String(input).trim();
  if (!s) return null;
  if (HEX_BARE.test(s)) s = '#' + s;
  return parse(s) ?? null;
}

const EPS = 1e-4;
function within(c, keys) {
  return keys.every((k) => c[k] >= -EPS && c[k] <= 1 + EPS);
}
/** True when the colour can be shown exactly on an sRGB screen. */
export function inSrgb(c) { return within(toRgb(c), ['r', 'g', 'b']); }
/** True when the colour fits the Display P3 gamut used by most recent phones and laptops. */
export function inP3(c) { return within(toP3(c), ['r', 'g', 'b']); }

/** sRGB version of a colour: exact if it fits, otherwise gamut-mapped in OKLCH. Channels clamped 0..1. */
export function srgb(c) {
  const m = inSrgb(c) ? toRgb(c) : mapToSrgb(c);
  const cl = (v) => Math.min(1, Math.max(0, v || 0));
  return { mode: 'rgb', r: cl(m.r), g: cl(m.g), b: cl(m.b), alpha: c.alpha ?? 1 };
}

/** "#rrggbb" (or "#rrggbbaa" when not opaque) for any colour, gamut-mapped to sRGB. */
export function hex(c) {
  const p = typeof c === 'string' ? parseColor(c) : c;
  if (!p) return null;
  const s = srgb(p);
  return s.alpha < 1 ? formatHex8(s) : formatHex(s);
}

/* ------------------------------------------------------------------ formatting */

const r = (v, d = 0) => {
  const n = Number((v ?? 0).toFixed(d));
  return Object.is(n, -0) ? 0 : n;
};
const hue = (h, d = 2) => (h === undefined || Number.isNaN(h) ? 0 : r(((h % 360) + 360) % 360, d));
const pct = (v, d = 1) => `${r(v * 100, d)}%`;
const alphaPart = (a) => (a !== undefined && a < 1 ? ` / ${r(a, 3)}` : '');

const NAMES = Object.entries(colorsNamed).map(([name, n]) => [name, `#${n.toString(16).padStart(6, '0')}`]);

/** The CSS keyword for this exact colour, if there is one (for example "tomato"). */
export function cssName(c) {
  const h = hex(c);
  if (!h || h.length !== 7) return null;
  const hit = NAMES.find(([, v]) => v === h);
  return hit ? hit[0] : null;
}

/** The CSS keyword closest to this colour (smallest OKLab distance), with that distance. */
export function nearestName(c) {
  const a = toOklab(srgb(c));
  let best = null;
  for (const [name, v] of NAMES) {
    const b = toOklab(parse(v));
    const d = Math.hypot(a.l - b.l, a.a - b.a, a.b - b.b);
    if (!best || d < best.distance) best = { name, hex: v, distance: d };
  }
  return best;
}

/**
 * Every format for one colour. sRGB formats (hex, rgb, hsl, hwb) are gamut-mapped when the colour does not
 * fit sRGB, and say so with `mapped: true`. The other formats keep the colour exactly.
 */
export function formats(input) {
  const c = typeof input === 'string' ? parseColor(input) : input;
  if (!c) return null;
  const a = c.alpha;
  const fits = inSrgb(c);
  const s = srgb(c);
  const hsl = toHsl(s);
  const hwb = toHwb(s);
  const lab = toLab(c);
  const lch = toLch(c);
  const ok = toOklab(c);
  const okl = toOklch(c);
  const p3 = toP3(c);
  const mapped = !fits;
  const list = [
    { id: 'hex', label: 'HEX', value: hex(c), mapped },
    { id: 'rgb', label: 'RGB', value: `rgb(${r(s.r * 255)} ${r(s.g * 255)} ${r(s.b * 255)}${alphaPart(a)})`, mapped },
    { id: 'hsl', label: 'HSL', value: `hsl(${hue(hsl.h, 1)} ${pct(hsl.s)} ${pct(hsl.l)}${alphaPart(a)})`, mapped },
    { id: 'hwb', label: 'HWB', value: `hwb(${hue(hwb.h, 1)} ${pct(hwb.w)} ${pct(hwb.b)}${alphaPart(a)})`, mapped },
    { id: 'lab', label: 'LAB', value: `lab(${r(lab.l, 3)} ${r(lab.a, 3)} ${r(lab.b, 3)}${alphaPart(a)})` },
    { id: 'lch', label: 'LCH', value: `lch(${r(lch.l, 3)} ${r(lch.c, 3)} ${hue(lch.h, 3)}${alphaPart(a)})` },
    { id: 'oklab', label: 'OKLab', value: `oklab(${r(ok.l, 4)} ${r(ok.a, 4)} ${r(ok.b, 4)}${alphaPart(a)})` },
    { id: 'oklch', label: 'OKLCH', value: `oklch(${r(okl.l, 4)} ${r(okl.c, 4)} ${hue(okl.h, 3)}${alphaPart(a)})` },
    { id: 'p3', label: 'Display P3', value: `color(display-p3 ${r(p3.r, 4)} ${r(p3.g, 4)} ${r(p3.b, 4)}${alphaPart(a)})`, mapped: false },
  ];
  const name = cssName(c);
  if (name && (a === undefined || a === 1)) list.push({ id: 'name', label: 'CSS name', value: name });
  return { color: c, list, inSrgb: fits, inP3: inP3(c) };
}

/** OKLCH numbers for a colour, with an achromatic hue reported as 0. */
export function oklch(c) {
  const p = typeof c === 'string' ? parseColor(c) : c;
  const o = toOklch(p);
  return { l: o.l, c: o.c || 0, h: o.h === undefined || Number.isNaN(o.h) ? 0 : o.h };
}

/** Build an sRGB hex from OKLCH numbers, reducing chroma (never lightness or hue) until it fits. */
export function fromOklch(l, c, h) {
  const col = clampChroma({ mode: 'oklch', l: Math.min(1, Math.max(0, l)), c: Math.max(0, c), h }, 'oklch', 'rgb');
  return formatHex(srgb(col));
}

/* ------------------------------------------------------------------ contrast */

function over(fg, bg) {
  // Composite a translucent colour over an opaque one in sRGB, as browsers do.
  const a = fg.alpha ?? 1;
  return { mode: 'rgb', r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), alpha: 1 };
}
const WHITE = { mode: 'rgb', r: 1, g: 1, b: 1, alpha: 1 };

/** Opaque sRGB colours for a text/background pair, after alpha compositing (background over white). */
export function resolvePair(text, bg) {
  const b = over(srgb(typeof bg === 'string' ? parseColor(bg) : bg), WHITE);
  const t = over(srgb(typeof text === 'string' ? parseColor(text) : text), b);
  return { text: t, bg: b };
}

const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** WCAG 2 relative luminance of an opaque sRGB colour. */
export function luminance(c) {
  const s = srgb(typeof c === 'string' ? parseColor(c) : c);
  return 0.2126 * lin(s.r) + 0.7152 * lin(s.g) + 0.0722 * lin(s.b);
}

/** WCAG 2.x contrast ratio, 1 to 21. Translucent colours are composited first. */
export function contrastRatio(text, bg) {
  const p = resolvePair(text, bg);
  const a = luminance(p.text);
  const b = luminance(p.bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Pass or fail for each WCAG 2.2 success criterion that uses the ratio. */
export function wcag(ratio) {
  // Compare on the ratio truncated to 2 decimals' worth of tolerance: 4.499 does not pass 4.5.
  return {
    normalAA: ratio >= 4.5, normalAAA: ratio >= 7,
    largeAA: ratio >= 3, largeAAA: ratio >= 4.5,
    ui: ratio >= 3,
  };
}

/** Round a ratio for display without ever rounding a fail up to a pass (4.496 shows as 4.49, not 4.5). */
export function formatRatio(ratio) {
  return (Math.floor(ratio * 100) / 100).toFixed(2);
}

/**
 * APCA lightness contrast (Lc), APCA-W3 0.0.98G-4g constants. Positive for dark text on a light
 * background, negative for light text on a dark one. Draft method, informative only.
 */
export function apca(text, bg) {
  const p = resolvePair(text, bg);
  const Y = (c) => 0.2126729 * c.r ** 2.4 + 0.7151522 * c.g ** 2.4 + 0.072175 * c.b ** 2.4;
  const clamp = (y) => (y > 0.022 ? y : y + (0.022 - y) ** 1.414);
  const txt = clamp(Y(p.text));
  const bgY = clamp(Y(p.bg));
  if (Math.abs(bgY - txt) < 0.0005) return 0;
  let out;
  if (bgY > txt) {
    const s = (bgY ** 0.56 - txt ** 0.57) * 1.14;
    out = s < 0.1 ? 0 : s - 0.027;
  } else {
    const s = (bgY ** 0.65 - txt ** 0.62) * 1.14;
    out = s > -0.1 ? 0 : s + 0.027;
  }
  return out * 100;
}

/**
 * Nudge one colour's OKLCH lightness to the nearest value that reaches `target` contrast against the other,
 * keeping its hue (and as much chroma as sRGB allows). `adjust` is 'text' or 'bg'.
 * Returns { hex, ratio, from, to } or null when no lightness of that hue reaches the target.
 */
export function suggestPassing(text, bg, target = 4.5, adjust = 'text') {
  const moving = parseColor(adjust === 'text' ? text : bg);
  const fixed = adjust === 'text' ? bg : text;
  const base = oklch(moving);
  const ratioOf = (h) => (adjust === 'text' ? contrastRatio(h, fixed) : contrastRatio(text, h));
  const start = hex({ ...srgb(moving), alpha: 1 });
  if (ratioOf(start) >= target) return { hex: start, ratio: ratioOf(start), from: base.l, to: base.l };
  for (let d = 0.001; d <= 1.0005; d += 0.001) {
    for (const l of [base.l - d, base.l + d]) {
      if (l < 0 || l > 1) continue;
      const h = fromOklch(l, base.c, base.h);
      const ratio = ratioOf(h);
      if (ratio >= target) return { hex: h, ratio, from: base.l, to: l };
    }
  }
  return null;
}

/* ------------------------------------------------------------------ palettes */

// Each harmony is a list of [hue offset, lightness offset, chroma scale] for five swatches.
const RECIPES = {
  complementary: [[0, 0, 1], [0, 0.16, 0.55], [180, 0, 1], [180, -0.16, 0.8], [0, -0.26, 0.6]],
  analogous: [[-40, 0.06, 0.9], [-20, 0.02, 1], [0, 0, 1], [20, -0.02, 1], [40, -0.06, 0.9]],
  triadic: [[0, 0, 1], [120, 0, 1], [240, 0, 1], [0, 0.2, 0.45], [0, -0.24, 0.7]],
  'split-complementary': [[0, 0, 1], [150, 0, 1], [210, 0, 1], [0, 0.2, 0.45], [0, -0.24, 0.7]],
  tetradic: [[0, 0, 1], [90, 0, 1], [180, 0, 1], [270, 0, 1], [0, 0.22, 0.35]],
  monochrome: [[0, 0.3, 0.45], [0, 0.15, 0.75], [0, 0, 1], [0, -0.15, 0.9], [0, -0.3, 0.7]],
};
export const HARMONIES = Object.keys(RECIPES);

/** Five hex colours in the chosen harmony, built by rotating hue (and stepping lightness) in OKLCH. */
export function harmony(base, type = 'complementary') {
  const b = oklch(base);
  const recipe = RECIPES[type] ?? RECIPES.complementary;
  return recipe.map(([dh, dl, cs]) => {
    // Keep lightness steps inside a usable band, reflecting back when the base is very light or dark.
    let l = b.l + dl;
    if (l > 0.97) l = b.l - dl * 0.8;
    if (l < 0.18) l = b.l - dl * 0.8;
    return fromOklch(Math.min(0.97, Math.max(0.18, l)), b.c * cs, (b.h + dh + 360) % 360);
  });
}

/** Seeded random numbers (mulberry32), so palettes and k-means are repeatable in tests. */
export function seeded(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A pleasant random base colour: mid lightness, moderate chroma, any hue. */
export function randomBase(rand = Math.random) {
  return fromOklch(0.5 + rand() * 0.3, 0.08 + rand() * 0.1, rand() * 360);
}

/* ------------------------------------------------------------------ shade scales */

export const SHADE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
// Target OKLCH lightness and relative chroma for each step, close to Tailwind CSS v4's own scales.
const SHADE_L = [0.971, 0.936, 0.885, 0.808, 0.707, 0.623, 0.546, 0.488, 0.424, 0.379, 0.282];
const SHADE_C = [0.06, 0.13, 0.25, 0.47, 0.78, 0.87, 1, 0.99, 0.81, 0.6, 0.37];

/**
 * An 11-step 50–950 scale from one colour, made in OKLCH so the steps look even. With `keep` (default)
 * the input colour is placed exactly at the step whose lightness is nearest to its own.
 */
export function shades(input, { keep = true } = {}) {
  const c = typeof input === 'string' ? parseColor(input) : input;
  const b = oklch(c);
  let anchor = 0;
  SHADE_L.forEach((l, i) => { if (Math.abs(l - b.l) < Math.abs(SHADE_L[anchor] - b.l)) anchor = i; });
  const baseHex = hex({ ...srgb(c), alpha: 1 });
  return SHADE_STEPS.map((step, i) => {
    const isBase = keep && i === anchor;
    const value = isBase ? baseHex : fromOklch(SHADE_L[i], b.c * Math.min(4, SHADE_C[i] / SHADE_C[anchor]), b.h);
    return { step, hex: value, isBase, oklch: oklch(value) };
  });
}

/* ------------------------------------------------------------------ URL hash */

/** "#c=ff6b35-004e89-..." from a list of colours (plus optional extra keys such as m=triadic). */
export function encodePalette(colors, extra = {}) {
  const parts = [`c=${colors.map((c) => hex(c).slice(1)).join('-')}`];
  for (const [k, v] of Object.entries(extra)) if (v !== undefined && v !== '') parts.push(`${k}=${encodeURIComponent(v)}`);
  return '#' + parts.join('&');
}

/** Read a palette hash back. Unknown or broken values are skipped. Returns { colors, ...extra }. */
export function decodePalette(hash) {
  const out = { colors: [] };
  const s = String(hash || '').replace(/^#/, '');
  for (const pair of s.split('&')) {
    const [k, v = ''] = pair.split('=');
    if (!k) continue;
    if (k === 'c') {
      out.colors = v.split('-').filter((h) => /^([0-9a-f]{6}|[0-9a-f]{8})$/i.test(h)).slice(0, 10).map((h) => '#' + h.toLowerCase());
    } else {
      try { out[k] = decodeURIComponent(v); } catch { /* skip */ }
    }
  }
  return out;
}

/* ------------------------------------------------------------------ palette extraction */

const LIN = new Float64Array(256).map((_, i) => lin(i / 255));
function rgbToOklab(R, G, B) {
  const rr = LIN[R], gg = LIN[G], bb = LIN[B];
  const l = Math.cbrt(0.4122214708 * rr + 0.5363325363 * gg + 0.0514459929 * bb);
  const m = Math.cbrt(0.2119034982 * rr + 0.6806995451 * gg + 0.1073969566 * bb);
  const s = Math.cbrt(0.0883024619 * rr + 0.2817188376 * gg + 0.6299787005 * bb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/**
 * The main colours of an image: k-means in OKLab over the RGBA pixels (as from canvas getImageData).
 * Pixels are first grouped into a 32-level-per-channel histogram so large images stay fast. Transparent
 * pixels are ignored. Returns up to k entries { hex, share } sorted by how much of the image they cover.
 */
export function extractPalette(pixels, k = 6, { seed = 7, iterations = 24 } = {}) {
  const bins = new Map();
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    const key = ((pixels[i] >> 3) << 10) | ((pixels[i + 1] >> 3) << 5) | (pixels[i + 2] >> 3);
    let bin = bins.get(key);
    if (!bin) { bin = [0, 0, 0, 0]; bins.set(key, bin); }
    bin[0] += pixels[i]; bin[1] += pixels[i + 1]; bin[2] += pixels[i + 2]; bin[3]++;
  }
  const pts = [];
  let total = 0;
  for (const [sr, sg, sb, n] of bins.values()) {
    pts.push({ p: rgbToOklab(Math.round(sr / n), Math.round(sg / n), Math.round(sb / n)), w: n });
    total += n;
  }
  if (!pts.length) return [];
  const rand = seeded(seed);
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  // k-means++ start: spread the first centres out, weighted by pixel count.
  const centres = [pts[Math.floor(rand() * pts.length)].p.slice()];
  while (centres.length < Math.min(k, pts.length)) {
    const dist = pts.map((q) => q.w * Math.min(...centres.map((c) => d2(q.p, c))));
    const sum = dist.reduce((a, b) => a + b, 0);
    if (sum === 0) break;
    let pick = rand() * sum, i = 0;
    while (pick > dist[i] && i < dist.length - 1) pick -= dist[i++];
    centres.push(pts[i].p.slice());
  }
  const assign = new Int32Array(pts.length);
  for (let it = 0; it < iterations; it++) {
    let moved = false;
    pts.forEach((q, i) => {
      let best = 0, bd = Infinity;
      centres.forEach((c, j) => { const d = d2(q.p, c); if (d < bd) { bd = d; best = j; } });
      if (assign[i] !== best) { assign[i] = best; moved = true; }
    });
    const acc = centres.map(() => [0, 0, 0, 0]);
    pts.forEach((q, i) => { const a = acc[assign[i]]; a[0] += q.p[0] * q.w; a[1] += q.p[1] * q.w; a[2] += q.p[2] * q.w; a[3] += q.w; });
    acc.forEach((a, j) => { if (a[3]) centres[j] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]; });
    if (!moved && it > 0) break;
  }
  const weight = centres.map(() => 0);
  pts.forEach((q, i) => { weight[assign[i]] += q.w; });
  return centres
    .map((c, j) => ({ hex: hex({ mode: 'oklab', l: c[0], a: c[1], b: c[2] }), share: weight[j] / total }))
    .filter((x) => x.share > 0)
    .sort((a, b) => b.share - a.share);
}

/* ------------------------------------------------------------------ exports */

/** Black or white, whichever reads better on this background (for labels drawn on swatches). */
export function readableOn(bg) {
  return contrastRatio('#000000', bg) >= contrastRatio('#ffffff', bg) ? '#000000' : '#ffffff';
}

const slug = (s) => String(s || 'color').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'color';
const valueOf = (hexValue, as) => {
  if (as !== 'oklch') return hexValue;
  const o = oklch(hexValue);
  return `oklch(${r(o.l, 4)} ${r(o.c, 4)} ${hue(o.h)})`;
};

/**
 * Text exports for a named set of colours. `entries` is [{ name, hex }]; `kind` is css, tailwind4,
 * tailwind3 or json; `as` is 'hex' or 'oklch'.
 */
export function exportColors(entries, { kind = 'css', prefix = 'palette', as = 'hex' } = {}) {
  const p = slug(prefix);
  const list = entries.map((e) => ({ name: String(e.name), value: valueOf(e.hex, as) }));
  if (kind === 'json') return JSON.stringify({ [p]: Object.fromEntries(list.map((e) => [e.name, e.value])) }, null, 2) + '\n';
  if (kind === 'tailwind4') return `@theme {\n${list.map((e) => `  --color-${p}-${e.name}: ${e.value};`).join('\n')}\n}\n`;
  if (kind === 'tailwind3') {
    const key = /^[a-z_$][a-z0-9_$]*$/i.test(p) ? p : `'${p}'`;
    return `// tailwind.config.js\nexport default {\n  theme: {\n    extend: {\n      colors: {\n        ${key}: {\n${list
      .map((e) => `          ${/^\d+$/.test(e.name) || /^[a-z_$][a-z0-9_$]*$/i.test(e.name) ? e.name : `'${e.name}'`}: '${e.value}',`)
      .join('\n')}\n        },\n      },\n    },\n  },\n};\n`;
  }
  return `:root {\n${list.map((e) => `  --${p}-${e.name}: ${e.value};`).join('\n')}\n}\n`;
}

/** An SVG swatch strip with each colour's hex written on it. */
export function svgStrip(colors, { width = 1200, height = 400 } = {}) {
  const w = width / colors.length;
  const cells = colors.map((c, i) => {
    const h = hex(c);
    const x = r(i * w, 2);
    return `<rect x="${x}" y="0" width="${r(w + 0.5, 2)}" height="${height}" fill="${h}"/>` +
      `<text x="${r(x + w / 2, 2)}" y="${height - 28}" fill="${readableOn(h)}" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="${Math.max(14, Math.min(28, w / 7))}" text-anchor="middle">${h.toUpperCase()}</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${cells.join('')}</svg>\n`;
}
