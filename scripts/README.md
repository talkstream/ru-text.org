# Gates

`npm run gates` runs every gate in order; each is also an npm script (`check`, `check:tokens`, `check:private`, `check:html`, `check:seo`, `check:copy`, `check:en`, `check:budget`, `check:nbsp`) with a red test in `tests/gates.test.mjs`.

- The fonts budget has a margin of 352 bytes: the two subsets a Russian page loads weigh 63 648 bytes against the 64 000 limit, and any page with a character from `cyrillic-ext` or `latin-ext` goes over it.
- `check:private` describes shapes only; literal values go into an untracked `.private-denylist` at the root (one regular expression per line).
- `check:nbsp` reads only the built pages in `dist/` (run it after the build; no `dist/` is a failure), so the exemption applies to what a reader sees. It skips `<pre>`, `<code>`, `<kbd>`, `<samp>` and elements marked `data-nbsp-exempt="example"` or `"plugin"`, and prints how many characters it skipped per page.
- `check:en` keeps the English pages beside the Russian ones: the same pages and sections, every number of the Russian page, Russian words only inside `lang="ru"`, and no Russian page that has changed since its English one was last read against it. The gate names the page and the first sentence that is new. Bring `src/pages/en/` or `src/data/en/` in line, build, then write it down: `npm run en:read -- how rules` (`home` is the home page). The command refuses a page whose English text is still the same; add `--same` when nothing had to change there. The record is `src/data/en/read.json`.
- `check:tokens:optional` compares the copy of the tokens with the design file named by `DESIGN_MD`, and prints «skipped» when it is not set.
