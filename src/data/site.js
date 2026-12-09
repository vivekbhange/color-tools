// Site facts and the text for each tool page. Every tool page is built from TOOLS: `ui` picks the markup in
// src/components/Tool.astro and the behaviour in src/scripts/. Copy rules: plain English, no claims we cannot
// back, say what a tool does not do. Prose may say "colour"; slugs and titles keep "color" for search.

export const SITE = {
  name: 'Colour Tools',
  origin: 'https://color.vivekbhange.tech',
  repo: 'https://github.com/vivekbhange/color-tools',
  author: 'Vivek Bhange',
  authorUrl: 'https://vivekbhange.tech',
  hub: 'https://vivekbhange.tech/tools/',
  updated: '2026-12-09',
};

const PRIVATE = {
  q: 'Is anything I enter sent to a server?',
  a: 'No. Every calculation runs in your browser with JavaScript. Colours, palettes and images never leave your device, and the site\'s security policy stops the page from connecting to any other website.',
};
const FREE = { q: 'Is it free?', a: 'Yes. No sign-up, no ads and no limits. It is open source under the MIT licence.' };
const OKLCH = {
  q: 'What is OKLCH and why do these tools use it?',
  a: 'OKLCH describes a colour by lightness (L), chroma or colourfulness (C) and hue angle (H). Unlike HSL, equal steps in OKLCH lightness look like equal steps to the eye, and changing the hue does not change how light a colour looks. That makes it the best space for palettes, shade scales and contrast fixes. All modern browsers understand oklch() in CSS.',
};

export const TOOLS = [
  {
    slug: 'color-converter', ui: 'converter', icon: 'convert',
    name: 'Colour converter', nav: 'Converter', short: 'HEX, RGB, HSL, OKLCH and every other CSS format.',
    title: 'Color Converter: HEX, RGB, HSL, OKLCH, LAB',
    description: 'Convert any CSS colour between HEX, RGB, HSL, HWB, LAB, LCH, OKLab, OKLCH and Display P3, with copy buttons and a wide-gamut warning. Free; runs in your browser.',
    h1: 'Colour converter',
    lede: 'Type or paste a colour in any CSS format and get it in every other format, ready to copy. Colours outside the sRGB range are flagged, and the sRGB formats show the closest colour a normal screen can display.',
    steps: [
      'Type or paste a colour: #ff6b35, rgb(255 107 53), hsl(), oklch(), lab(), a colour name such as tomato, or use the colour picker.',
      'Every format updates as you type. If the colour is outside sRGB, a warning says which values have been mapped.',
      'Select Copy next to the format you need, or copy the CSS name if the colour has one.',
    ],
    faq: [
      { q: 'Which formats can I type in?', a: 'Any colour CSS understands: HEX with 3, 4, 6 or 8 digits (with or without the #), rgb() and rgba(), hsl() and hsla(), hwb(), lab(), lch(), oklab(), oklch(), color(display-p3 ...) and the other color() spaces, and the 148 CSS colour names.' },
      { q: 'What does "outside the sRGB gamut" mean?', a: 'sRGB is the range of colours every screen can show, and the only range HEX, RGB and HSL can describe. Formats such as OKLCH, LAB and Display P3 can describe more saturated colours that only wide-gamut screens show. For those, the HEX, RGB, HSL and HWB values are the nearest sRGB colour, found with the CSS Colour 4 gamut-mapping method (chroma is reduced in OKLCH; lightness and hue are kept).' },
      { q: 'Why does the HEX value have 8 digits?', a: 'The colour is not fully opaque. The last two digits are the alpha (opacity), from 00 (transparent) to ff (opaque).' },
      OKLCH, PRIVATE,
    ],
    related: ['contrast-checker', 'shade-generator'],
  },
  {
    slug: 'contrast-checker', ui: 'contrast', icon: 'contrast',
    name: 'Contrast checker', nav: 'Contrast', short: 'WCAG 2.2 AA and AAA, plus APCA.',
    title: 'Color Contrast Checker: WCAG 2.2 AA, AAA and APCA',
    description: 'Check text and background colours against WCAG 2.2 AA and AAA for normal text, large text and UI components. See the APCA value and get a passing colour suggested.',
    h1: 'Colour contrast checker',
    lede: 'Check whether text is readable on its background. You get the WCAG 2.2 contrast ratio with a pass or fail for normal text, large text and interface parts, a live sample, and a one-click fix that finds the nearest colour that passes.',
    steps: [
      'Enter the text colour and the background colour in any CSS format, or pick them with the colour pickers.',
      'Read the ratio and the AA and AAA results. The sample shows the pair at normal and large sizes.',
      'If it fails, choose the level you need and select Fix text colour or Fix background. Only the lightness changes, so the hue stays yours.',
    ],
    faq: [
      { q: 'What ratio do I need?', a: 'For WCAG 2.2 level AA: 4.5:1 for normal text, 3:1 for large text (24px and up, or 18.66px and up when bold) and 3:1 for icons, input borders and other parts of the interface. Level AAA asks for 7:1 for normal text and 4.5:1 for large text.' },
      { q: 'Why is 4.49 a fail?', a: 'WCAG thresholds are exact. A ratio of 4.499:1 does not meet 4.5:1, so the ratio shown here is rounded down, never up.' },
      { q: 'What is APCA?', a: 'The Accessible Perceptual Contrast Algorithm is a newer way of measuring contrast, proposed for a future version of WCAG. Its Lc value takes into account that dark text on light backgrounds and light text on dark backgrounds are perceived differently. It is still a draft and is not part of WCAG 2.2, so it is shown here for information only. Roughly, Lc 75 suits body text, Lc 60 other text you need to read and Lc 45 large headings. Negative values mean light text on a dark background.' },
      { q: 'How does "Fix" choose a colour?', a: 'It keeps the hue and chroma of the colour you are fixing and changes only its OKLCH lightness, searching up and down for the nearest value that meets the level you chose. If no lightness of that hue can pass, it says so.' },
      { q: 'What about transparent colours?', a: 'A translucent text colour is blended over the background first, and a translucent background over white, so the ratio is for what you would actually see.' },
      PRIVATE,
    ],
    related: ['shade-generator', 'color-converter'],
  },
  {
    slug: 'palette-generator', ui: 'palette', icon: 'palette',
    name: 'Palette generator', nav: 'Palette', short: 'Harmonies in OKLCH. Lock, shuffle, share.',
    title: 'Color Palette Generator: Harmonies, Shareable Links',
    description: 'Generate colour palettes from one colour: complementary, analogous, triadic, split-complementary, tetradic and monochrome, in OKLCH. Lock, shuffle, export and share.',
    h1: 'Colour palette generator',
    lede: 'Start from one colour and get a five-colour palette in a classic harmony, made in OKLCH so the colours sit well together. Lock the ones you like, shuffle the rest, then export the palette as CSS, Tailwind, JSON, PNG or SVG. The address bar always holds the palette, so you can bookmark or share it.',
    steps: [
      'Pick a base colour and a harmony, or press the space bar (or Shuffle) for a random palette.',
      'Lock the colours you want to keep. Shuffling only changes the unlocked ones.',
      'Copy a colour, export the whole palette, or copy the link to share it.',
    ],
    faq: [
      { q: 'What do the harmonies mean?', a: 'Complementary uses the colour opposite your base on the colour wheel. Analogous uses neighbouring hues. Triadic uses three hues spaced evenly around the wheel, split-complementary the two hues either side of the complement, and tetradic four evenly spaced hues. Monochrome keeps one hue and varies lightness and colourfulness.' },
      { q: 'How do I share a palette?', a: 'The palette is stored in the page address after the # sign, for example #c=ff6b35-004e89-1a659e. Copy the link and anyone who opens it sees the same palette. Nothing is stored on a server.' },
      { q: 'Why use OKLCH for harmonies?', a: 'Rotating the hue in HSL changes how light colours look: HSL yellow looks far lighter than HSL blue at the same "lightness". OKLCH keeps perceived lightness steady while the hue turns, so harmonies come out balanced.' },
      PRIVATE, FREE,
    ],
    related: ['shade-generator', 'image-color-picker'],
  },
  {
    slug: 'shade-generator', ui: 'shades', icon: 'shades',
    name: 'Shade generator', nav: 'Shades', short: 'A Tailwind-style 50 to 950 scale.',
    title: 'Tailwind Color Shade Generator (50 to 950), OKLCH',
    description: 'Make a Tailwind-style 50 to 950 colour scale from one colour, in OKLCH so the steps look even. See contrast on white and black. Export CSS variables, Tailwind or JSON.',
    h1: 'Colour shade generator',
    lede: 'Turn one brand colour into an 11-step scale from 50 (lightest) to 950 (darkest), like the colour scales in Tailwind CSS. The steps are made in OKLCH so they look evenly spaced, and each one shows its contrast on white and on black.',
    steps: [
      'Enter your colour. It is placed at the step whose lightness is nearest its own, so your exact colour stays in the scale.',
      'Check the contrast column to see which shades work for text on white or on black.',
      'Name the colour and export the scale as CSS variables, a Tailwind v4 @theme block, a Tailwind v3 config or JSON.',
    ],
    faq: [
      { q: 'How are the shades worked out?', a: 'Each step has a target OKLCH lightness close to the ones Tailwind CSS v4 uses for its own colours. Chroma is highest in the middle of the scale and lower at the light and dark ends, and the hue stays fixed. If a shade would be outside sRGB, its chroma is reduced until it fits.' },
      { q: 'Can I keep my colour exactly?', a: 'Yes, that is the default: your colour replaces the step nearest to it in lightness and is marked "Your colour". Untick "Keep my colour" to get the pure, evenly spaced scale instead.' },
      { q: 'Which Tailwind version is the export for?', a: 'Both. Tailwind v4 reads colours from CSS, so use the @theme block in your main CSS file. Tailwind v3 uses tailwind.config.js, so use the config snippet. Either way you get classes like bg-brand-500 and text-brand-900.' },
      OKLCH, PRIVATE,
    ],
    related: ['contrast-checker', 'palette-generator'],
  },
  {
    slug: 'image-color-picker', ui: 'image', icon: 'image',
    name: 'Image colour picker', nav: 'From image', short: 'Pick colours and extract a palette from a photo.',
    title: 'Image Color Picker and Palette Extractor, No Upload',
    description: 'Pick colours from any image with a magnifier and extract its main colours as a palette. The image stays in your browser and is never uploaded. Free.',
    h1: 'Image colour picker',
    lede: 'Open a photo, screenshot or logo and click anywhere to get the exact colour, with a magnifier for single pixels. Or extract the main colours of the whole image as a palette. The image is drawn in your browser and never uploaded.',
    steps: [
      'Open an image, drop it on the box, or paste one from the clipboard.',
      'Move over the image to see the magnifier, then click to pick a colour. With the keyboard, focus the image, move with the arrow keys and press Enter.',
      'Select Extract palette for the main colours, then copy them or open them in the palette generator.',
    ],
    faq: [
      { q: 'Is my image uploaded?', a: 'No. The file is read and drawn to a canvas inside your browser tab. The page has no way to send it anywhere: the site\'s security policy allows connections only to this site, and there is no upload code. Closing the tab discards it.' },
      { q: 'How does Extract palette work?', a: 'It groups the image\'s pixels with k-means clustering in the OKLab colour space, which measures colour difference the way people see it. The result is the 5 to 8 colours (your choice) that best represent the image, ordered by how much of the image each covers.' },
      { q: 'Why is the picked colour slightly different from what I expected?', a: 'Photos and JPEGs have noise and compression, so neighbouring pixels differ a little. Use the magnifier to see exactly which pixel you are picking. The value is the pixel as your browser decoded it, in sRGB.' },
      { q: 'Which image types work?', a: 'Any image your browser can open: JPEG, PNG, WebP, GIF, AVIF, SVG and others. Very large images are scaled down to at most 4096 pixels on the longest side.' },
      FREE,
    ],
    related: ['palette-generator', 'color-converter'],
  },
];

export const bySlug = Object.fromEntries(TOOLS.map((t) => [t.slug, t]));
