// A link that leaves the site opens in a tab of its own: the page a reader was on stays where he left it. The word about the tab is a description
// and not a part of the name: a screen reader says it after the link he has stopped on, and leaves it out of the list of links and of the reading
// of a table. The words are said once a page (Base.astro). Everything that leads out takes these three attributes from here.
export const OUTSIDE = { target: '_blank', rel: 'noopener', 'aria-describedby': 'new-tab' } as const;
export const isOutside = (address: string): boolean => /^https?:/.test(address);
export const outside = (address: string): Partial<typeof OUTSIDE> => (isOutside(address) ? OUTSIDE : {});
/** The same three for HTML that is written as a string (inner-html.ts). */
export const OUTSIDE_HTML = Object.entries(OUTSIDE).map(([k, v]) => ` ${k}="${v}"`).join('');
