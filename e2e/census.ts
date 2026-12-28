// Shared by the specs that look for the accent: home, inner, b2b, roadmap, funnel.
import type { Page } from '@playwright/test';

// Red has two meanings on the site, an error in a text and the main action, and one place more: the words
// «Заказать интеграцию» of the footer. A census of every visible element and its ::before / ::after: which carry the accent in colour, ground,
// border, underline or outline.
export const ACCENT = { light: 'rgb(196, 38, 29)', dark: 'rgb(240, 86, 74)' } as const;
export async function accentCensus(page: Page, accent: string): Promise<string[]> {
  return page.evaluate((accent) => {
    const hits: string[] = [];
    const props = ['color', 'backgroundColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'textDecorationColor', 'outlineColor', 'fill'] as const;
    const name = (el: Element) => el.tagName.toLowerCase() + [...el.classList].map((c) => '.' + c).join('');
    for (const el of document.querySelectorAll('body *')) {
      const box = el.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) continue;
      for (const pseudo of [null, '::before', '::after'] as const) {
        const s = getComputedStyle(el, pseudo);
        if (pseudo && (s.content === 'none' || s.content === 'normal')) continue;
        if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) continue;
        for (const prop of props) {
          if (prop === 'outlineColor' && s.outlineStyle === 'none') continue;
          if (prop === 'textDecorationColor' && !s.textDecorationLine.includes('underline')) continue;
          if (prop.startsWith('border') && s[prop.replace('Color', 'Width') as 'borderTopWidth'] === '0px') continue;
          if (s[prop] === accent) hits.push(`${name(el)}${pseudo ?? ''} ${prop}`);
        }
      }
    }
    return [...new Set(hits)];
  }, accent);
}

/** /roadmap/ alone, both languages: the outlined squares and the thin lines of what is to come, the accepted marks of the page. Details of 2 px, never a text, a ground or a link. */
export const ROADMAP_MARKS = [/^span\.rm-mark\.rm-will border\w+Color$/, /^i\.rm-will(\.rm-start)?::before border\w+Color$/, /^i\.rm-will(\.rm-start)?::after backgroundColor$/] as const;

/** The places of the red, on every page of the site. */
export const RED = [/^(a|button)(\.btn|\.copy)*\.btn--primary (backgroundColor|border\w+Color)$/, /^mark(\.nw)? textDecorationColor$/, /^a\.order color$/, /^(path|tspan)\.p-red fill$/] as const;
/** What is red and should not be. `more`: the marks of /roadmap/. */
export const strayRed = (hits: readonly string[], more: readonly RegExp[] = []): string[] => hits.filter((h) => ![...RED, ...more].some((re) => re.test(h)));
/** The pages that end with «Подключить ru-text», the one red button of each. */
export const ENDS: readonly string[] = ['how/', 'rules/', 'ai-text/', 'about/', 'security/', 'russia/', 'law/', 'new/'];
