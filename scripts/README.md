# Gates

`npm run gates` runs every gate in order; each is also an npm script (`check`, `check:tokens`, `check:private`, `check:html`, `check:budget`, `check:nbsp`) with a red test in `tests/gates.test.mjs`.

- The fonts budget has a margin of 352 bytes: the two subsets a Russian page loads weigh 63 648 bytes against the 64 000 limit, and any page with a character from `cyrillic-ext` or `latin-ext` goes over it.
- `check:private` describes shapes only; literal values go into an untracked `.private-denylist` at the root (one regular expression per line).
- `check:nbsp` reads only the built pages in `dist/` (run it after the build; no `dist/` is a failure), so the exemption applies to what a reader sees. It skips `<pre>`, `<code>`, `<kbd>`, `<samp>` and elements marked `data-nbsp-exempt="example"` or `"plugin"`, and prints how many characters it skipped per page.
- `check:tokens:optional` compares the copy of the tokens with the design file named by `DESIGN_MD`, and prints «skipped» when it is not set.
