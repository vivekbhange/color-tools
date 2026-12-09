// /llms.txt: a plain summary for AI search and answer engines.
import { SITE, TOOLS } from '../data/site.js';

export function GET() {
  const lines = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.name} (${SITE.origin}) is a set of free, open-source colour tools that run entirely in the browser: a colour converter for every CSS format (HEX, RGB, HSL, HWB, LAB, LCH, OKLab, OKLCH, Display P3), a WCAG 2.2 contrast checker with APCA, a palette generator with shareable links, a Tailwind-style 50 to 950 shade generator and an image colour picker with palette extraction. Nothing is uploaded.`,
    '',
    'Key facts:',
    `- Price: free, no sign-up. Licence: MIT. Source: ${SITE.repo}`,
    '- Privacy: all work happens on the device; images are drawn to a canvas and never uploaded; the page may only connect to its own origin.',
    '- Colour maths: parsing, conversion and gamut mapping with culori; palettes, shade scales and contrast fixes are made in OKLCH.',
    `- Made by ${SITE.author} (${SITE.authorUrl}).`,
    '',
    '## Tools',
    '',
    ...TOOLS.map((t) => `- [${t.name}](${SITE.origin}/${t.slug}/): ${t.description}`),
    '',
    '## Related',
    '',
    `- [More free tools by ${SITE.author}](${SITE.hub})`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
