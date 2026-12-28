// The drawings as shapes (28.12.2026): nothing of a drawing is cut off by its sheet, and a grey line never touches
// another shape or comes nearer to it than 3 units. No other test looked at the shapes: a line of /security/ ran into the block beside it, and the tail of a «р» of /new/ was cut.
import { test, expect, type Page } from '@playwright/test';

const PAGES = ['how', 'rules', 'ai-text', 'law', 'new', 'connect', 'changelog', 'security', 'b2b'];

/** Runs in the page. Shapes are the parts of a path: each begins with its own M. */
function faults(only?: string): string[] {
  type Box = readonly [number, number, number, number];
  const NS = 'http://www.w3.org/2000/svg';
  const out: string[] = [];
  const within = (p: Box, q: Box) => p[0] >= q[0] - 0.05 && p[1] >= q[1] - 0.05 && p[2] <= q[2] + 0.05 && p[3] <= q[3] + 0.05;
  for (const svg of document.querySelectorAll<SVGSVGElement>(only ?? 'main svg.pic')) {
    const sheet = svg.viewBox.baseVal;
    const name = `${svg.getAttribute('viewBox')} «${svg.getAttribute('aria-label')?.slice(0, 30) ?? ''}»`;
    const shapes: { box: Box; soft: boolean }[] = [];
    for (const el of svg.querySelectorAll<SVGGraphicsElement>('path, text')) {
      const scale = Number(/scale\(([\d.]+)\)/.exec(el.getAttribute('transform') ?? '')?.[1] ?? 1);
      const parts: Box[] = [];
      if (el.tagName === 'path') {
        // `Mx y…Z` and what follows a Z with an m or an M: every part is measured by itself.
        const probe = document.createElementNS(NS, 'path');
        el.parentNode!.append(probe);
        for (const d of (el.getAttribute('d') ?? '').match(/M[^M]*/g) ?? []) {
          probe.setAttribute('d', d);
          const b = probe.getBBox();
          parts.push([b.x * scale, b.y * scale, (b.x + b.width) * scale, (b.y + b.height) * scale]);
        }
        probe.remove();
      }
      // The box of a word is the box of its line, taller than its letters: only its breadth is asked.
      else { const b = el.getBBox(); parts.push([b.x, sheet.y, b.x + b.width, sheet.y]); }
      const thick = getComputedStyle(el).stroke === 'none' ? 0 : parseFloat(getComputedStyle(el).strokeWidth) / 2;
      for (const [x1, y1, x2, y2] of parts) {
        const over = Math.max(sheet.x - x1, sheet.y - (y1 - thick), x2 - (sheet.x + sheet.width), y2 + thick - (sheet.y + sheet.height));
        if (over > 0.3) out.push(`${name}: ${el.tagName}.${el.getAttribute('class') ?? ''} is cut by ${over.toFixed(1)}`);
        if (el.tagName === 'path' && !thick) shapes.push({ box: [x1, y1, x2, y2], soft: el.matches('.p-soft, .p-line') });
      }
    }
    for (const a of shapes.filter((s) => s.soft)) for (const b of shapes) {
      if (a === b) continue;
      const [dx, dy] = [Math.max(a.box[0], b.box[0]) - Math.min(a.box[2], b.box[2]), Math.max(a.box[1], b.box[1]) - Math.min(a.box[3], b.box[3])];
      // Nearer than 3 units, or partly over it: what lies wholly inside another shape is drawn on it.
      if (dx < 3 && dy < 3 && !within(a.box, b.box) && !within(b.box, a.box)) out.push(`${name}: a grey line ${a.box.join(' ')} runs into ${b.box.join(' ')}`);
    }
  }
  return out;
}
const look = (page: Page, only?: string) => page.evaluate(faults, only);

for (const path of PAGES) {
  test(`/${path}/: no drawing is cut by its sheet, and no grey line runs into another shape`, async ({ page }) => {
    await page.goto(`/${path}/`);
    await page.evaluate(() => { document.querySelectorAll<HTMLDetailsElement>('main details').forEach((d) => { d.open = true; }); return document.fonts.ready; });
    expect(await page.locator('main svg.pic').count()).toBeGreaterThan(0);
    expect(await look(page)).toEqual([]);
  });
}

test('the two faults that were on the site are red here', async ({ page }) => {
  await page.goto('/security/');
  await page.evaluate(() => {
    const draw = (id: string, box: string, inside: string) => document.querySelector('main')!.insertAdjacentHTML('beforeend', `<svg id="${id}" class="pic" viewBox="${box}">${inside}</svg>`);
    draw('touch', '0 0 448 136', '<path class="p-soft" d="M0 32H80V40H0ZM0 56H112V64H0Z"/><path class="p-mass" d="M112 0H256V136H112Z"/>');
    draw('near', '0 0 448 136', '<path class="p-line" d="M0 56H111V64H0Z"/><path class="p-mass" d="M112 0H256V136H112Z"/>');
    draw('cut', '0 0 640 128', '<path d="M0 22H38V137H0Z"/>');
  });
  expect(await look(page, '#touch')).toEqual([expect.stringContaining('a grey line 0 56 112 64 runs into 112 0 256 136')]);
  expect(await look(page, '#near')).toHaveLength(1);
  expect(await look(page, '#cut')).toEqual([expect.stringContaining('is cut by 9.0')]);
});
