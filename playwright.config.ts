// End-to-end checks on the BUILT site (dist/, served by `astro preview`): run `npm run build` first.
import { defineConfig, devices } from '@playwright/test';

// Two checkouts of the site can run their checks at the same time: each takes a port of its own.
const PORT = Number(process.env.E2E_PORT || 4329);
// An older build can be put in the place of dist/, to see that a new check turns red on it.
const DIST = process.env.E2E_DIST || 'dist';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  // What a press leads to is checked at its end; the way there has a suite of its own (motion.spec.ts), which switches the motion on.
  use: { baseURL: `http://localhost:${PORT}`, reducedMotion: 'reduce' },
  webServer: {
    // A plain static server, as on Pages: astro preview turns itself into a background process when
    // it is not attached to a terminal, which a test runner reads as an early exit.
    command: `python3 -m http.server ${PORT} --bind localhost --directory ${DIST}`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: false,
    timeout: 30_000,
    stderr: 'ignore',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // The attention budget is counted in one engine: the numbers are those of the style sheet, and one engine blurs a frame as well as two.
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, testIgnore: /attention\.spec\.ts$/ },
  ],
});
