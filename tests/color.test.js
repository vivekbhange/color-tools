import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseColor, hex, formats, oklch, fromOklch, contrastRatio, formatRatio, wcag, apca, suggestPassing,
  harmony, HARMONIES, shades, SHADE_STEPS, encodePalette, decodePalette, extractPalette, exportColors,
  svgStrip, cssName, inSrgb,
} from '../src/lib/color.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} ± ${tol}, got ${a}`);

test('parsing: every CSS syntax the converter accepts', () => {
  const same = ['#f00', '#ff0000', 'ff0000', '#ff0000ff', 'rgb(255 0 0)', 'rgb(255, 0, 0)', 'hsl(0 100% 50%)', 'hwb(0 0% 0%)', 'red', 'RED',
    'oklch(0.62796 0.25768 29.2339)', 'lab(54.29 80.8 69.89)', 'lch(54.29 106.84 40.85)', 'oklab(0.62796 0.22486 0.12585)'];
  for (const s of same) assert.equal(hex(s), '#ff0000', s);
  assert.equal(hex('#f008'), '#ff000088');
  assert.equal(parseColor('not a colour'), null);
  assert.equal(parseColor(''), null);
});

test('conversions round-trip: #ff0000 to OKLCH and back', () => {
  const o = oklch('#ff0000');
  near(o.l, 0.628, 0.001, 'L');
  near(o.c, 0.2577, 0.001, 'C');
  near(o.h, 29.23, 0.05, 'H');
  assert.equal(fromOklch(o.l, o.c, o.h), '#ff0000');
});

test('conversions round-trip: every printed format parses back to the same hex', () => {
  for (const start of ['#ff0000', '#00ff00', '#0000ff', '#336699', '#ffffff', '#000000', '#c0ffee', '#808080', '#ff6b35']) {
    const f = formats(start);
    for (const row of f.list) assert.equal(hex(row.value), start, `${start} via ${row.label}: ${row.value}`);
  }
});

test('formats: alpha, CSS names and the sRGB gamut warning', () => {
  const f = formats('rgb(255 0 0 / 50%)');
  assert.equal(f.list.find((x) => x.id === 'hex').value, '#ff000080');
  assert.match(f.list.find((x) => x.id === 'rgb').value, /\/ 0\.5\)$/);
  assert.equal(cssName('#ff6347'), 'tomato');
  const wide = formats('color(display-p3 1 0 0)');
  assert.equal(wide.inSrgb, false);
  assert.equal(wide.inP3, true);
  assert.ok(wide.list.find((x) => x.id === 'hex').mapped);
  assert.equal(inSrgb(parseColor('oklch(0.7 0.4 150)')), false);
  assert.equal(formats('#336699').inSrgb, true);
});

test('contrast: known WCAG ratios', () => {
  near(contrastRatio('#000', '#fff'), 21, 1e-9, 'black on white');
  near(contrastRatio('#fff', '#000'), 21, 1e-9, 'white on black');
  near(contrastRatio('#777', '#fff'), 4.48, 0.005, '#777 on white');
  assert.equal(formatRatio(contrastRatio('#777', '#fff')), '4.47');
  near(contrastRatio('#767676', '#fff'), 4.54, 0.005, '#767676 on white');
  near(contrastRatio('#abc', '#abc'), 1, 1e-9, 'same colour');
  const w = wcag(contrastRatio('#777', '#fff'));
  assert.deepEqual(w, { normalAA: false, normalAAA: false, largeAA: true, largeAAA: false, ui: true });
  assert.equal(wcag(21).normalAAA, true);
});

test('contrast: translucent text is composited over the background', () => {
  // 50% black over white is #808080 (to within rounding).
  near(contrastRatio('rgb(0 0 0 / 0.5)', '#fff'), contrastRatio('#7f7f7f', '#fff'), 0.05);
});

test('APCA: known Lc values (0.0.98G-4g)', () => {
  near(apca('#000', '#fff'), 106.04, 0.1, 'black on white');
  near(apca('#fff', '#000'), -107.88, 0.1, 'white on black');
  near(apca('#888', '#fff'), 63.06, 0.1, '#888 on white');
  assert.equal(apca('#777', '#777'), 0);
});

test('suggest a passing colour: nearest OKLCH lightness that passes', () => {
  const s = suggestPassing('#888888', '#ffffff', 4.5, 'text');
  assert.ok(s.ratio >= 4.5);
  assert.ok(s.to < s.from, 'text got darker');
  assert.ok(contrastRatio(s.hex, '#fff') < 4.8, 'only as far as needed');
  const bg = suggestPassing('#ffffff', '#999999', 4.5, 'bg');
  assert.ok(contrastRatio('#fff', bg.hex) >= 4.5);
  const already = suggestPassing('#000', '#fff', 7);
  assert.equal(already.hex, '#000000');
  assert.equal(suggestPassing('#777777', '#777777', 21, 'text'), null);
});

test('harmonies: five colours each, rotating hue in OKLCH', () => {
  for (const h of HARMONIES) {
    const p = harmony('#ff6b35', h);
    assert.equal(p.length, 5, h);
    for (const c of p) assert.match(c, /^#[0-9a-f]{6}$/);
  }
  const comp = harmony('#ff6b35', 'complementary');
  const dh = Math.abs(oklch(comp[2]).h - oklch(comp[0]).h);
  near(Math.min(dh, 360 - dh), 180, 6, 'complement hue');
  assert.equal(harmony('#ff6b35', 'triadic')[0], '#ff6b35');
});

test('shades: 11 steps from 50 to 950 with monotonic lightness', () => {
  for (const base of ['#3b82f6', '#ff6b35', '#10b981', '#777777', '#fef3c7', '#111827']) {
    const s = shades(base);
    assert.equal(s.length, 11);
    assert.deepEqual(s.map((x) => x.step), SHADE_STEPS);
    for (let i = 1; i < s.length; i++) assert.ok(s[i].oklch.l < s[i - 1].oklch.l, `${base}: ${s[i - 1].step} ${s[i - 1].hex} > ${s[i].step} ${s[i].hex}`);
    assert.equal(s.filter((x) => x.isBase).length, 1);
    assert.ok(s.some((x) => x.hex === base));
  }
  assert.equal(shades('#3b82f6', { keep: false }).filter((x) => x.isBase).length, 0);
});

test('URL hash: palettes encode and decode', () => {
  const colors = ['#ff6b35', '#004e89', '#1a659e', '#efefd0', '#f7c59f'];
  const h = encodePalette(colors, { m: 'triadic' });
  assert.equal(h, '#c=ff6b35-004e89-1a659e-efefd0-f7c59f&m=triadic');
  const d = decodePalette(h);
  assert.deepEqual(d.colors, colors);
  assert.equal(d.m, 'triadic');
  assert.deepEqual(decodePalette('c=FF6B35-zzz-004e89').colors, ['#ff6b35', '#004e89']);
  assert.deepEqual(decodePalette('').colors, []);
});

test('extract palette: finds the main colours of an image', () => {
  const px = new Uint8ClampedArray(100 * 100 * 4);
  for (let i = 0; i < 100 * 100; i++) {
    const [r, g, b] = i < 6000 ? [220, 30, 40] : i < 9000 ? [20, 60, 200] : [250, 250, 245];
    px.set([r, g, b, 255], i * 4);
  }
  const p = extractPalette(px, 3);
  assert.equal(p.length, 3);
  assert.deepEqual(p.map((x) => x.hex), ['#dc1e28', '#143cc8', '#fafaf5']);
  near(p[0].share, 0.6, 1e-9);
  assert.deepEqual(extractPalette(new Uint8ClampedArray(16), 5), [], 'transparent pixels are ignored');
});

test('exports: CSS variables, Tailwind, JSON and SVG', () => {
  const e = [{ name: '50', hex: '#eff6ff' }, { name: '500', hex: '#3b82f6' }];
  assert.equal(exportColors(e, { kind: 'css', prefix: 'Brand Blue' }), ':root {\n  --brand-blue-50: #eff6ff;\n  --brand-blue-500: #3b82f6;\n}\n');
  assert.match(exportColors(e, { kind: 'tailwind4', prefix: 'brand' }), /--color-brand-500: #3b82f6;/);
  assert.match(exportColors(e, { kind: 'tailwind3', prefix: 'brand' }), /brand: \{\n\s+50: '#eff6ff',/);
  assert.deepEqual(JSON.parse(exportColors(e, { kind: 'json', prefix: 'brand' })), { brand: { 50: '#eff6ff', 500: '#3b82f6' } });
  assert.match(exportColors(e, { as: 'oklch' }), /oklch\(0\.\d+ /);
  const svg = svgStrip(['#ff0000', '#ffffff']);
  assert.match(svg, /^<svg /);
  assert.match(svg, />#FF0000</);
});
