// The drawings of the site (Icon.astro): a field of 20 × 20, one stroke of 1.5, the colour of the text. A picture has one meaning on every page:
// on: further on this site; out: another site or program; down: lower on this page; fold: opens here; copy: takes the text beside it.
export const DRAWN = {
  menu: 'M0 4h20M0 10h20M0 16h20',
  close: 'M3 3l14 14M17 3L3 17',
  on: 'M3.5 10h13M11.5 5l5 5-5 5',
  out: 'M5.5 14.5l9-9M7.5 5.5h7v7',
  down: 'M10 3.5v13M5 11.5l5 5 5-5',
  fold: 'M7.5 4.5l5.5 5.5-5.5 5.5',
  copy: 'M7.5 7.5h9v9h-9zM12.5 7.5v-4h-9v9h4',
  globe: 'M2.5 10a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0M2.5 10h15M10 2.5c2.2 2 3.3 4.6 3.3 7.5s-1.1 5.5-3.3 7.5c-2.2-2-3.3-4.6-3.3-7.5s1.1-5.5 3.3-7.5z',
  moon: 'M16.9 12A7.5 7.5 0 1 1 8 3.1a6 6 0 0 0 8.9 8.9z',
  sun: 'M6.5 10a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M10 1.5v2M10 16.5v2M1.5 10h2M16.5 10h2M4 4l1.4 1.4M14.6 14.6L16 16M4 16l1.4-1.4M14.6 5.4L16 4',
} as const;

/** The same drawing for HTML that is written as a string (inner-html.ts). */
export const iconHtml = (name: keyof typeof DRAWN): string => `<svg class="icon icon--${name}" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="${DRAWN[name]}"/></svg>`;
