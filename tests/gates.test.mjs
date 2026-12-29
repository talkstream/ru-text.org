// Red cases of the gates: each gate is run against a tree made to be wrong and MUST fail, then
// against the fixed tree and must pass. A gate that cannot turn red is not a gate.
// SCRIPTS_DIR lets the same suite run against an older copy of the scripts (to see the new cases fail).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, cpSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash, randomBytes } from 'node:crypto';

const repo = new URL('..', import.meta.url).pathname;
const scripts = process.env.SCRIPTS_DIR ?? join(repo, 'scripts');
const made = [];
const tmp = () => { const d = mkdtempSync(join(tmpdir(), 'gate-')); made.push(d); return d; };
after(() => { for (const d of made) rmSync(d, { recursive: true, force: true }); });
const run = (script, args = [], env = {}) =>
  spawnSync('node', [join(scripts, script), ...args], { encoding: 'utf8', env: { ...process.env, ...env } });
const nb = '\u00A0';

// ---------- check-nbsp ----------
test('check-nbsp: red on «в» + plain space, on a number + unit, on a plain space before a dash; green on NBSP', () => {
  const root = tmp();
  mkdirSync(join(root, 'dist'));
  const html = (t) => `<!doctype html><html lang="ru"><body><h1>Т</h1><p>${t.split('\n').join('</p><p>')}</p></body></html>`;
  writeFileSync(join(root, 'dist/index.html'), html('Живу в Москве.\n5 кг сахара.\nСлово — слово.'));
  const red = run('check-nbsp.mjs', ['--root', root]);
  assert.equal(red.status, 1);
  assert.equal((red.stderr.match(/^FAIL/gm) ?? []).length, 3);
  writeFileSync(join(root, 'dist/index.html'), html(`Живу в${nb}Москве.\n5${nb}кг сахара.\nСлово${nb}— слово.`));
  assert.equal(run('check-nbsp.mjs', ['--root', root]).status, 0);
});

test('check-nbsp: English prose and code are not flagged; no dist is a failure, not a pass', () => {
  const root = tmp();
  mkdirSync(join(root, 'dist'));
  writeFileSync(join(root, 'dist/index.html'), '<!doctype html><html lang="en"><body><h1>T</h1><p>a b c — d</p></body></html>');
  assert.equal(run('check-nbsp.mjs', ['--root', root]).status, 0);
  const empty = tmp();
  assert.equal(run('check-nbsp.mjs', ['--root', empty]).status, 1);
});

test('check-nbsp: sources are not scanned; the marked example and a <pre> in src/a.astro are green after the build, an unmarked one is red', () => {
  const root = tmp();
  mkdirSync(join(root, 'src'));
  mkdirSync(join(root, 'dist'));
  const source = '<p data-nbsp-exempt="example">Было: в Москве</p>\n<pre>в Москве</pre>\n<p>Дом</p>\n';
  writeFileSync(join(root, 'src/a.astro'), source);
  const built = (extra) => `<!doctype html><html lang="ru"><body><h1>Т</h1>${source}${extra}</body></html>`;
  writeFileSync(join(root, 'dist/index.html'), built(''));
  const green = run('check-nbsp.mjs', ['--root', root]);
  assert.equal(green.status, 0, green.stderr);
  assert.match(green.stdout, /exempted: dist\/index\.html: \d+ characters/);
  writeFileSync(join(root, 'dist/index.html'), built('<p>Живу в Москве.</p>'));
  const red = run('check-nbsp.mjs', ['--root', root]);
  assert.equal(red.status, 1);
  assert.equal((red.stderr.match(/^FAIL/gm) ?? []).length, 1);
});

test('check-nbsp: reads the built pages, so a one-letter word before a tag or a line break is seen', () => {
  const root = tmp();
  mkdirSync(join(root, 'dist'));
  const page = (inner) => `<!doctype html><html lang="ru"><body><p>${inner}</p></body></html>`;
  for (const inner of ['Живу в <a href="/">Москве</a>', 'Живу в\n  Москве', 'Живу в {x}'.replace('{x}', '<b>Москве</b>')]) {
    writeFileSync(join(root, 'dist/index.html'), page(inner));
    assert.equal(run('check-nbsp.mjs', ['--root', root]).status, 1, inner);
  }
  writeFileSync(join(root, 'dist/index.html'), page(`Живу в&nbsp;<a href="/">Москве</a>`));
  assert.equal(run('check-nbsp.mjs', ['--root', root]).status, 0);
  writeFileSync(join(root, 'dist/index.html'), '<!doctype html><html lang="ru"><body><h1>Дом</h1><p>в</p><p>Москве</p></body></html>');
  assert.equal(run('check-nbsp.mjs', ['--root', root]).status, 0, 'a block boundary is not a plain space');
});

// ---------- check-private ----------
test('check-private: red on each marker shape, green when clean', () => {
  const markers = ['x.ru-text.org', '10.0.0.1', 'talkstream/ru-text-foo', 'ru-text-zzz', 'ЮKassa', 'Selectel', 'ADMIN_TOKEN',
    'a.XYZ', '12345678901.xyz', '/Users/someone/work/x', '~/Projects/a', '~/.claude/rules', 'a/_scratch/b', 'Scratchpad dir', '/private/tmp/x', 'zamery/3.8/a.md', 'a file of the private repository', 'apps/worker/src/page.ts', 'ADR-6'];
  for (const m of markers) {
    const root = tmp();
    writeFileSync(join(root, 'page.html'), `<p>${m}</p>\n`);
    assert.equal(run('check-private.mjs', ['--root', root]).status, 1, `marker «${m}» must fail`);
  }
  const clean = tmp();
  writeFileSync(join(clean, 'page.html'), '<p>https://ru-text.org/en/ and talkstream/ru-text and ru-text-org-site</p>\n');
  assert.equal(run('check-private.mjs', ['--root', clean]).status, 0);
});

test('check-private: also scans dist/', () => {
  const root = tmp();
  mkdirSync(join(root, 'dist'));
  writeFileSync(join(root, 'dist/index.html'), '<p>/Users/x/y/</p>');
  assert.equal(run('check-private.mjs', ['--root', root]).status, 1);
});

test('check-private: the git path sees a non-ASCII file name', () => {
  const root = tmp();
  assert.equal(spawnSync('git', ['init', '-q', root]).status, 0);
  writeFileSync(join(root, 'файл.html'), '<p>/Users/someone/x/</p>');
  const r = run('check-private.mjs', ['--root', root]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /файл\.html/);
});

test('check-private: a local deny-list file adds literal entries, and the shapes stay without it', () => {
  const root = tmp();
  writeFileSync(join(root, 'page.html'), '<p>zq-placeholder-literal</p>');
  assert.equal(run('check-private.mjs', ['--root', root]).status, 0);
  writeFileSync(join(root, '.private-denylist'), 'zq-placeholder-literal\n');
  assert.equal(run('check-private.mjs', ['--root', root]).status, 1);
});

test('check-private: package-lock is scanned on its resolved lines only', () => {
  const root = tmp();
  writeFileSync(join(root, 'package-lock.json'), '{"a":{"version":"1.2.3.4"}}\n');
  assert.equal(run('check-private.mjs', ['--root', root]).status, 0);
  writeFileSync(join(root, 'package-lock.json'), '{"a":{"resolved":"https://x.ru-text.org/a.tgz"}}\n');
  assert.equal(run('check-private.mjs', ['--root', root]).status, 1);
});

// ---------- path arguments ----------
test('every gate refuses a --root outside the project and the temporary directory', () => {
  for (const s of ['check-nbsp.mjs', 'check-private.mjs', 'check-html.mjs', 'check-budget.mjs', 'check-tokens.mjs']) {
    const r = run(s, ['--root', '/etc']);
    assert.equal(r.status, 2, s);
    assert.match(r.stderr, /outside the project/);
  }
});

// ---------- check-budget ----------
function fakeSite({ heavy = false, dep = 0, caret = false, fontNoRange = false, heavyPage = false } = {}) {
  const root = tmp();
  const dist = join(root, 'dist');
  mkdirSync(dist);
  const body = heavy ? randomBytes(200_000).toString('base64') : 'text';
  const face = fontNoRange ? '<style>@font-face{font-family:x;src:url("/f.woff2") format("woff2")}</style>' : '';
  writeFileSync(join(dist, 'index.html'), `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>t</title>${face}</head><body><h1>x</h1><p>${body}</p></body></html>`);
  if (fontNoRange) writeFileSync(join(dist, 'f.woff2'), randomBytes(70_000));
  if (heavyPage) {
    mkdirSync(join(dist, 'en'));
    writeFileSync(join(dist, 'en/index.html'), `<!doctype html><html lang="en"><head><title>t</title></head><body><h1>x</h1><p>${randomBytes(200_000).toString('base64')}</p></body></html>`);
  }
  const deps = { astro: caret ? '^7.4.14' : '7.4.14' };
  for (let i = 0; i < dep; i++) deps[`extra-${i}`] = '1.0.0';
  writeFileSync(join(root, 'package.json'), JSON.stringify({ dependencies: deps, devDependencies: {} }));
  return root;
}

test('check-budget: green on a light site; red on a heavy page, on a second dependency, on a caret', () => {
  assert.equal(run('check-budget.mjs', ['--root', fakeSite()]).status, 0);
  const heavy = run('check-budget.mjs', ['--root', fakeSite({ heavy: true })]);
  assert.equal(heavy.status, 1);
  assert.match(heavy.stdout, /transfer.*FAIL/);
  assert.equal(run('check-budget.mjs', ['--root', fakeSite({ dep: 1 })]).status, 1);
  assert.equal(run('check-budget.mjs', ['--root', fakeSite({ caret: true })]).status, 1);
});

test('check-budget: a @font-face without unicode-range counts as downloaded, and the fonts row turns red', () => {
  const r = run('check-budget.mjs', ['--root', fakeSite({ fontNoRange: true })]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /of it fonts.*FAIL/);
});

test('check-budget: a script that runs is weighed as one, inline or a module; a data block is not', () => {
  const noise = `"${randomBytes(3000).toString('base64')}"`;
  for (const [tag, status] of [['script', 1], ['script type="module"', 1], ['script type="text/javascript"', 1], ['script type="application/ld+json"', 0], ['script type="application/json"', 0]]) {
    const root = fakeSite();
    writeFileSync(join(root, 'dist/index.html'), `<!doctype html><html lang="ru"><head><title>t</title><${tag}>${noise}</script></head><body><h1>x</h1></body></html>`);
    const r = run('check-budget.mjs', ['--root', root]);
    assert.equal(r.status, status, tag);
    if (status) assert.match(r.stdout, /JS gzip.*FAIL/);
  }
});

test('check-budget: every built page is measured, not only the RU home', () => {
  const r = run('check-budget.mjs', ['--root', fakeSite({ heavyPage: true })]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /worst: en\/index\.html/);
});

test('check-budget: /check/ alone may carry more script, up to its own limit, and does not hide another page over the common one', () => {
  const site = (scripts) => {
    const root = fakeSite();
    for (const [page, bytes] of Object.entries(scripts)) {
      mkdirSync(join(root, 'dist', page), { recursive: true });
      writeFileSync(join(root, 'dist', page, 'index.html'), `<!doctype html><html lang="en"><head><title>t</title></head><body><h1>x</h1><script>/*${randomBytes(bytes).toString('base64')}*/</script></body></html>`);
    }
    return run('check-budget.mjs', ['--root', root]);
  };
  assert.equal(site({ check: 3_200, 'en/check': 3_200 }).status, 0);
  assert.equal(site({ check: 4_000 }).status, 1);
  const other = site({ check: 3_400, how: 3_200 });
  assert.equal(other.status, 1);
  assert.match(other.stdout, /JS gzip, bytes \[worst: how\/index\.html\]/);
});

// ---------- check-html ----------
const CSP = '<meta http-equiv="content-security-policy" content="script-src \'self\'; style-src \'self\'">';
const CANON = '<link rel="canonical" href="https://ru-text.org/">';
const page = (inner, head = '<title>t</title>', csp = CSP) =>
  `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">${csp}${head}${CANON}</head><body>${inner}</body></html>`;
function htmlRoot(html, extra = {}) {
  const root = tmp();
  mkdirSync(join(root, 'dist'));
  writeFileSync(join(root, 'dist/index.html'), html);
  for (const [name, text] of Object.entries(extra)) {
    mkdirSync(join(root, 'dist', name, '..'), { recursive: true });
    writeFileSync(join(root, 'dist', name), text);
  }
  return root;
}

test('check-html: red on each kind of broken page, green on a good one', () => {
  const cases = {
    unclosed: page('<h1>x</h1><div><p>a</div>'),
    notitle: page('<h1>x</h1>', ''),
    twoh1: page('<h1>a</h1><h1>b</h1>'),
    brokenlink: page('<h1>a</h1><a href="/nope/">x</a>'),
    inlinescript: page('<h1>a</h1><script>window.x = 1</script>'),
    inlinestyle: page('<h1>a</h1><style>p{color:red}</style>'),
    styleattr: page('<h1 style="color:red">a</h1>'),
    nocsp: page('<h1>a</h1>', '<title>t</title>', ''),
    onclick: page('<h1 onclick="x()">a</h1>'),
    jsurl: page('<h1>a</h1><a href="javascript:x()">b</a>'),
    missingimg: page('<h1>a</h1><img src="/nope.svg" alt="">'),
    selfclosingdiv: page('<h1>a</h1><div/>'),
    blockinp: page('<h1>a</h1><p>text<div>x</div></p>'),
    badfragment: page('<h1>a</h1><a href="#nope">x</a>'),
    badfragmentother: page('<h1>a</h1><a href="/other/#nope">x</a>'),
    entityastext: page('<h1>a</h1><p>в&amp;nbsp;проекте</p>'),
    entitycut: page('<h1>a</h1><p>он не&nbsp;уходит:nbsp;мне</p>'),
  };
  for (const [name, html] of Object.entries(cases)) {
    const root = htmlRoot(html, { 'other/index.html': page('<h1 id="here">o</h1>') });
    const r = run('check-html.mjs', ['--root', root]);
    assert.equal(r.status, 1, `${name} must fail:\n${r.stdout}${r.stderr}`);
  }
  const ok = htmlRoot(page('<h1 id="top">a</h1><a href="/">home</a><a href="#top">up</a><a href="/other/#here">o</a>'), { 'other/index.html': page('<h1 id="here">o</h1>') });
  const r = run('check-html.mjs', ['--root', ok]);
  assert.equal(r.status, 0, r.stderr);
});

test('check-html: hashed inline script and style pass the CSP rule', () => {
  const h = (b) => `'sha256-${createHash('sha256').update(b).digest('base64')}'`;
  const js = 'window.a=1';
  const css = 'p{color:red}';
  const csp = `<meta http-equiv="content-security-policy" content="script-src 'self' ${h(js)}; style-src 'self' ${h(css)}">`;
  const root = htmlRoot(page(`<h1>a</h1><script>${js}</script>`, `<title>t</title><style>${css}</style>`, csp));
  assert.equal(run('check-html.mjs', ['--root', root]).status, 0);
});

test('check-html: with SITE_BASE set an internal link without the base is red; with the base it is green', () => {
  const env = { SITE_BASE: '/site/' };
  const at = (html) => html.replace(CANON, '<link rel="canonical" href="https://ru-text.org/site/">');
  const bad = htmlRoot(at(page('<h1>a</h1><a href="/other/">x</a>')), { 'other/index.html': at(page('<h1>o</h1>')) });
  assert.equal(run('check-html.mjs', ['--root', bad], env).status, 1);
  const good = htmlRoot(at(page('<h1>a</h1><a href="/site/other/">x</a>')), { 'other/index.html': at(page('<h1>o</h1>')) });
  assert.equal(run('check-html.mjs', ['--root', good], env).status, 0);
});

test('check-html: a CSS url() that does not resolve is red', () => {
  const csp = "<meta http-equiv=\"content-security-policy\" content=\"script-src 'self'; style-src 'self' 'sha256-x'\">";
  const css = 'p{background:url(/missing.png)}';
  const hash = `'sha256-${createHash('sha256').update(css).digest('base64')}'`;
  const root = htmlRoot(page('<h1>a</h1>', `<title>t</title><style>${css}</style>`, csp.replace("'sha256-x'", hash)));
  const r = run('check-html.mjs', ['--root', root]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /missing\.png/);
});

// ---------- check-tokens ----------
test('check-tokens: red when tokens.css drifts from the source, green when it matches', () => {
  const root = tmp();
  cpSync(join(repo, 'design'), join(root, 'design'), { recursive: true });
  mkdirSync(join(root, 'src/styles'), { recursive: true });
  const css = readFileSync(join(repo, 'src/styles/tokens.css'), 'utf8');
  writeFileSync(join(root, 'src/styles/tokens.css'), css);
  assert.equal(run('check-tokens.mjs', ['--root', root]).status, 0);
  writeFileSync(join(root, 'src/styles/tokens.css'), css.replace('--color-accent: #c4261d', '--color-accent: #c4261e'));
  const red = run('check-tokens.mjs', ['--root', root]);
  assert.equal(red.status, 1);
  assert.match(red.stderr, /--color-accent/);
  writeFileSync(join(root, 'src/styles/tokens.css'), css.replace('  --space-gutter: 24px;\n', ''));
  assert.equal(run('check-tokens.mjs', ['--root', root]).status, 1);
  // The motion group is a token group too: a drifted duration is red.
  writeFileSync(join(root, 'src/styles/tokens.css'), css.replace('--motion-dur-1: 120ms', '--motion-dur-1: 300ms'));
  assert.equal(run('check-tokens.mjs', ['--root', root]).status, 1);
});

test('check-tokens: --require-design fails when DESIGN_MD is unset, and when the design file differs', () => {
  const root = tmp();
  cpSync(join(repo, 'design'), join(root, 'design'), { recursive: true });
  mkdirSync(join(root, 'src/styles'), { recursive: true });
  writeFileSync(join(root, 'src/styles/tokens.css'), readFileSync(join(repo, 'src/styles/tokens.css'), 'utf8'));
  const unset = run('check-tokens.mjs', ['--root', root, '--require-design'], { DESIGN_MD: '' });
  assert.equal(unset.status, 1);
  assert.match(unset.stderr, /needs DESIGN_MD/);
  const dir = tmp();
  const source = readFileSync(join(repo, 'design/tokens-source.yml'), 'utf8');
  writeFileSync(join(dir, 'DESIGN.md'), source.replace('#c4261d', '#c4261f') + '\n## Overview\n');
  const diff = run('check-tokens.mjs', ['--root', root, '--require-design'], { DESIGN_MD: join(dir, 'DESIGN.md') });
  assert.equal(diff.status, 1);
  assert.match(diff.stderr, /differs from DESIGN\.md at colors\.accent/);
  writeFileSync(join(dir, 'DESIGN.md'), source + '\n## Overview\n');
  assert.equal(run('check-tokens.mjs', ['--root', root, '--require-design'], { DESIGN_MD: join(dir, 'DESIGN.md') }).status, 0);
});

// ---------- plugin-docs ----------
test('requireDoc: throws when the collection is empty or the id is absent', async () => {
  const { requireDoc } = await import('../src/lib/plugin-docs.ts');
  assert.throws(() => requireDoc([], 'changelog'), /PLUGIN_DIR is wrong/);
  assert.throws(() => requireDoc([{ id: 'security' }], 'changelog'), /1 entries loaded/);
  assert.deepEqual(requireDoc([{ id: 'changelog' }], 'changelog'), { id: 'changelog' });
});

// ---------- round 3 ----------
test('check-private: the plugin\'s public names pass, any other ru-text-<word> is a hit (real lines of the plugin)', () => {
  const real = [
    'the published `ru-text-skill.zip` still holds «Also any Russian output» at line',
    '- Notion integration: AI Custom Skill template (`notion/ru-text-notion-skill.md`)',
    '[шаблон-страницу](notion/ru-text-notion-skill.md) в Notion, откройте меню страницы',
    'Здесь навык загружают архивом, и архив уже собран: `ru-text-skill.zip` из [последнего',
    'zip -q -r -X "$STAGE/ru-text-skills.zip" ru-text ru-check ru-score',
    '"name": "ru-text-org-site"',
  ];
  const root = tmp();
  writeFileSync(join(root, 'page.html'), real.join('\n'));
  assert.equal(run('check-private.mjs', ['--root', root]).status, 0);
  for (const bad of ['ru-text-zzz', 'ru-text-skillful', 'ru-text-example', 'ru-text-notion-skills', 'ru-text-org-private']) {
    const r2 = tmp();
    writeFileSync(join(r2, 'page.html'), `<p>${bad}</p>`);
    assert.equal(run('check-private.mjs', ['--root', r2]).status, 1, bad);
  }
});

test('check-private: the id of a heading repeats its words and is no name; the same shape anywhere else is a hit', () => {
  for (const [html, status] of [
    ['<h2 id="what-ru-text-is">What <span class="nw">ru-text</span> is</h2>\n<h3 class="k" id="what-ru-text-does-not-do">x</h3>', 0],
    ['<h2 id="a">ru-text-zzz</h2>', 1],
    ['<p id="ru-text-zzz">x</p>', 1],
    ['<h2 id="a">x</h2><a href="/x/#what-ru-text-zzz">y</a>', 1],
  ]) {
    const root = tmp();
    writeFileSync(join(root, 'page.html'), html);
    assert.equal(run('check-private.mjs', ['--root', root]).status, status, html);
  }
});

const nbPage = (inner) => `<!doctype html><html lang="ru"><body><h1>Т</h1>${inner}</body></html>`;
function nbRoot(inner) {
  const root = tmp();
  mkdirSync(join(root, 'dist'));
  writeFileSync(join(root, 'dist/index.html'), nbPage(inner));
  return root;
}

test('check-nbsp: a violation outside a marked region is red; the same text inside each exempt region is green', () => {
  const wrong = 'Вес 5 кг.';
  assert.equal(run('check-nbsp.mjs', ['--root', nbRoot(`<p>${wrong}</p>`)]).status, 1);
  for (const open of ['<div data-nbsp-exempt="example">', '<section data-nbsp-exempt="plugin">', '<pre>', '<code>', '<kbd>', '<samp>']) {
    const name = /<(\w+)/.exec(open)[1];
    const r = run('check-nbsp.mjs', ['--root', nbRoot(`${open}<p>${wrong}</p></${name}>`)]);
    assert.equal(r.status, 0, `${open}\n${r.stderr}`);
    assert.match(r.stdout, /exempted: dist\/index\.html: \d+ characters/);
  }
});

test('check-nbsp: the exemption ends with its element; a violation after it is red', () => {
  const r = run('check-nbsp.mjs', ['--root', nbRoot('<div data-nbsp-exempt="plugin"><p>Вес 5 кг.</p></div><p>Живу в Москве.</p>')]);
  assert.equal(r.status, 1);
  assert.equal((r.stderr.match(/^FAIL/gm) ?? []).length, 1);
});

test('check-nbsp: an unknown or empty data-nbsp-exempt value is red', () => {
  for (const attr of ['data-nbsp-exempt="all"', 'data-nbsp-exempt']) {
    const r = run('check-nbsp.mjs', ['--root', nbRoot(`<div ${attr}><p>Дом</p></div>`)]);
    assert.equal(r.status, 1, attr);
    assert.match(r.stderr, /unknown data-nbsp-exempt value/);
  }
});

test('check-html: srcset, video poster, a block inside a span and an own-origin link are checked', () => {
  const cases = {
    srcset: page('<h1>a</h1><img src="/ok.svg" srcset="/ok.svg 1x, /nope@2x.png 2x" alt="">'),
    poster: page('<h1>a</h1><video src="/ok.svg" poster="/nope.png"></video>'),
    videosrc: page('<h1>a</h1><video src="/nope.mp4"></video>'),
    divinspan: page('<h1>a</h1><span><div>x</div></span>'),
    ownorigin: page('<h1>a</h1><a href="https://ru-text.org/nope/">x</a>'),
    canonical: page('<h1>a</h1>', '<title>t</title><link rel="canonical" href="https://ru-text.org/nope/">'),
  };
  for (const [name, html] of Object.entries(cases)) {
    const root = htmlRoot(html, { 'ok.svg': '<svg/>' });
    assert.equal(run('check-html.mjs', ['--root', root]).status, 1, name);
  }
  const ok = htmlRoot(page('<h1>a</h1><img src="/ok.svg" srcset="/ok.svg 1x, /ok.svg 2x" alt=""><a href="https://ru-text.org/">h</a>', '<title>t</title><link rel="canonical" href="https://ru-text.org/">'), { 'ok.svg': '<svg/>' });
  const r = run('check-html.mjs', ['--root', ok]);
  assert.equal(r.status, 0, r.stderr);
});

test('astro.config: SITE_URL must be an origin without a path; SITE_BASE needs SITE_URL', () => {
  const load = (env) => spawnSync('node', ['--input-type=module', '-e', "await import('./astro.config.mjs')"], { cwd: repo, encoding: 'utf8', env: { ...process.env, SITE_URL: '', SITE_BASE: '', ...env } });
  assert.notEqual(load({ SITE_URL: 'https://x.example/sub/' }).status, 0);
  assert.match(load({ SITE_URL: 'https://x.example/sub/' }).stderr, /SITE_URL must be an origin/);
  assert.notEqual(load({ SITE_BASE: '/b/' }).status, 0);
  assert.equal(load({ SITE_URL: 'https://x.example', SITE_BASE: '/b/' }).status, 0);
});

test('check-tokens --if-design: prints «skipped» without DESIGN_MD, compares with it', () => {
  const none = run('check-tokens.mjs', ['--if-design'], { DESIGN_MD: '' });
  assert.equal(none.status, 0);
  assert.match(none.stdout, /skipped.*DESIGN_MD not set/);
  const dir = tmp();
  const source = readFileSync(join(repo, 'design/tokens-source.yml'), 'utf8');
  writeFileSync(join(dir, 'DESIGN.md'), source.replace('#c4261d', '#c4261f') + '\n## Overview\n');
  assert.equal(run('check-tokens.mjs', ['--if-design'], { DESIGN_MD: join(dir, 'DESIGN.md') }).status, 1);
});

// ---------- check-html: the address in a <meta content>, and indexing ----------
test('check-html: an og:image or twitter:image that is not a file of dist is red; an existing one and a description are green', () => {
  const meta = (img) => `<title>t</title><meta name="description" content="/ not a path, it has spaces"><meta property="og:image" content="${img}"><meta name="twitter:image" content="${img}">`;
  const missing = htmlRoot(page('<h1>a</h1>', meta('https://ru-text.org/og/card.png')));
  const r = run('check-html.mjs', ['--root', missing]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /og\/card\.png does not resolve/);
  const present = htmlRoot(page('<h1>a</h1>', meta('https://ru-text.org/og/card.png')), { 'og/card.png': 'png' });
  const g = run('check-html.mjs', ['--root', present]);
  assert.equal(g.status, 0, g.stderr);
  const rooted = htmlRoot(page('<h1>a</h1>', meta('/og/none.png')));
  assert.equal(run('check-html.mjs', ['--root', rooted]).status, 1);
  const base = htmlRoot(page('<h1>a</h1>', meta('https://ru-text.org/site/og/card.png')).replace(CANON, '<link rel="canonical" href="https://ru-text.org/site/">'), { 'og/card.png': 'png' });
  assert.equal(run('check-html.mjs', ['--root', base], { SITE_BASE: '/site/' }).status, 0);
});

test('check-html: a preview build is red without noindex on a page; the real build is red on noindex with a canonical and on neither', () => {
  const NOINDEX = '<meta name="robots" content="noindex">';
  const indexable = htmlRoot(page('<h1>a</h1>'));
  const kept = htmlRoot(page('<h1>a</h1>', '<title>t</title>' + NOINDEX).replace(CANON, ''));
  const both = htmlRoot(page('<h1>a</h1>', '<title>t</title>' + NOINDEX));
  const neither = htmlRoot(page('<h1>a</h1>').replace(CANON, ''));
  const prod = (root) => run('check-html.mjs', ['--root', root], { SITE_PREVIEW: '' });
  const preview = (root) => run('check-html.mjs', ['--root', root], { SITE_PREVIEW: '1' });
  assert.equal(prod(indexable).status, 0);
  assert.equal(prod(kept).status, 0);
  assert.equal(prod(both).status, 1, 'noindex beside a canonical link');
  assert.equal(prod(neither).status, 1, 'neither a canonical link nor noindex');
  assert.equal(preview(indexable).status, 1, 'a preview page without noindex');
  assert.match(preview(indexable).stderr, /preview build must carry/);
  assert.equal(preview(both).status, 0);
  assert.equal(run('check-html.mjs', ['--root', indexable], { SITE_URL: 'https://example.github.io', SITE_PREVIEW: '' }).status, 1, 'another origin is a preview too');
});

// ---------- check-seo ----------
const ORIGIN = 'https://ru-text.org';
function seoRoot(over = {}) {
  const canon = (p) => `<link rel="canonical" href="${ORIGIN}${p}">`;
  const files = {
    'index.html': page('<h1>a</h1>', `<title>t</title>${canon('/')}`).replace(CANON, ''),
    'install/index.html': page('<h1>i</h1>', `<title>t</title>${canon('/install/')}`).replace(CANON, ''),
    '404.html': page('<h1>n</h1>', '<title>t</title><meta name="robots" content="noindex">').replace(CANON, ''),
    'robots.txt': `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`,
    'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n<url><loc>${ORIGIN}/</loc></url>\n<url><loc>${ORIGIN}/install/</loc><lastmod>2026-12-08</lastmod><xhtml:link rel="alternate" hreflang="ru" href="${ORIGIN}/install/"/></url>\n</urlset>\n`,
    'llms.txt': `# ru-text\n\n> d\n\n- [Install](${ORIGIN}/install/): x\n- [Repo](https://github.com/talkstream/ru-text): y\n`,
    ...over,
  };
  const root = tmp();
  mkdirSync(join(root, 'dist'));
  for (const [name, text] of Object.entries(files)) {
    if (text === undefined) continue;
    mkdirSync(join(root, 'dist', name, '..'), { recursive: true });
    writeFileSync(join(root, 'dist', name), text);
  }
  return root;
}
const seo = (root, env = {}) => run('check-seo.mjs', ['--root', root], env);

test('check-seo: green on a consistent site; each of the rules turns it red', () => {
  const ok = seo(seoRoot());
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /2 indexable/);
  const red = (name, over, re) => {
    const r = seo(seoRoot(over));
    assert.equal(r.status, 1, `${name} must fail:\n${r.stdout}${r.stderr}`);
    assert.match(r.stderr, re, name);
  };
  red('a path closed', { 'robots.txt': `User-agent: *\nDisallow: /dashboard/\n\nSitemap: ${ORIGIN}/sitemap.xml\n` }, /Disallow: \/dashboard\//);
  red('a crawler closed', { 'robots.txt': `User-agent: Claude-SearchBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n` }, /Claude-SearchBot/);
  red('everything closed', { 'robots.txt': `User-agent: *\nDisallow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n` }, /Disallow: \//);
  red('wrong sitemap line', { 'robots.txt': 'User-agent: *\nAllow: /\n\nSitemap: https://ru-text.org/map.xml\n' }, /Sitemap line/);
  red('no robots', { 'robots.txt': undefined }, /robots\.txt/);
  red('a page missing from the sitemap', { 'sitemap.xml': `<?xml version="1.0"?>\n<urlset xmlns="x">\n<url><loc>${ORIGIN}/</loc></url>\n</urlset>\n` }, /install\/ is missing/);
  red('a noindex page in the sitemap', { 'sitemap.xml': `<?xml version="1.0"?>\n<urlset xmlns="x">\n<url><loc>${ORIGIN}/</loc></url><url><loc>${ORIGIN}/install/</loc></url><url><loc>${ORIGIN}/404.html</loc></url>\n</urlset>\n` }, /404\.html/);
  red('priority', { 'sitemap.xml': `<?xml version="1.0"?>\n<urlset xmlns="x">\n<url><loc>${ORIGIN}/</loc><priority>1</priority></url><url><loc>${ORIGIN}/install/</loc></url>\n</urlset>\n` }, /priority/);
  red('a made-up date', { 'sitemap.xml': `<?xml version="1.0"?>\n<urlset xmlns="x">\n<url><loc>${ORIGIN}/</loc><lastmod>today</lastmod></url><url><loc>${ORIGIN}/install/</loc></url>\n</urlset>\n` }, /lastmod/);
  red('no H1 in llms.txt', { 'llms.txt': `ru-text\n\n- [Install](${ORIGIN}/install/)\n` }, /H1/);
  red('a link of llms.txt that is not a file', { 'llms.txt': `# ru-text\n\n- [Gone](${ORIGIN}/gone/)\n` }, /gone\/ does not resolve/);
  red('a foreign link in llms.txt', { 'llms.txt': '# ru-text\n\n- [Other](https://example.com/x)\n' }, /example\.com/);
});

test('check-seo: with a base the Sitemap line and the links carry it', () => {
  const root = seoRoot({
    'index.html': page('<h1>a</h1>', '<title>t</title><link rel="canonical" href="https://ru-text.org/s/">').replace(CANON, ''),
    'install/index.html': page('<h1>i</h1>', '<title>t</title><link rel="canonical" href="https://ru-text.org/s/install/">').replace(CANON, ''),
    'robots.txt': 'User-agent: *\nAllow: /\n\nSitemap: https://ru-text.org/s/sitemap.xml\n',
    'sitemap.xml': '<?xml version="1.0"?>\n<urlset xmlns="x">\n<url><loc>https://ru-text.org/s/</loc></url><url><loc>https://ru-text.org/s/install/</loc></url>\n</urlset>\n',
    'llms.txt': '# ru-text\n\n- [Install](https://ru-text.org/s/install/)\n',
  });
  assert.equal(seo(root, { SITE_BASE: '/s/' }).status, 0);
  assert.equal(seo(root).status, 1, 'without the base the same tree is red');
});

// ---------- check-copy ----------
/** A plugin and a site that agree, in both languages: every quote, phrase, name and line on the page that carries it, the thought of the site on all. */
async function copyFixture() {
  const { QUOTES } = await import('../src/lib/quotes.ts');
  const { PHRASE, LINE, PLATFORM_LABELS, AREAS } = await import('../src/lib/copy.ts');
  const { PAGES, THOUGHT } = await import('../src/lib/pages.ts');
  const { AREAS_EN, LABELS_EN } = await import('../src/data/en/copy.ts');
  const plugin = tmp();
  const readme = [PHRASE, LINE, ...QUOTES.filter((q) => q.file === 'README.md').map((q) => q.text), ...AREAS.map((a) => a[2].replace(/\.$/, ''))].join('\n\n');
  writeFileSync(join(plugin, 'README.md'), readme);
  writeFileSync(join(plugin, 'README.en.md'), QUOTES.filter((q) => q.file === 'README.en.md').map((q) => q.text).join('\n\n'));
  const slugs = ['', ...PAGES.map((p) => p.slug)];
  const pages = Object.fromEntries([...slugs.map((p) => [p, [THOUGHT.ru]]), ...slugs.map((p) => [p ? `en/${p}` : 'en', [THOUGHT.en]])]);
  for (const q of QUOTES) pages[q.page].push(q.text);
  pages[''].push(PHRASE);
  pages.install.push(PHRASE, ...Object.values(PLATFORM_LABELS));
  pages.how.push(LINE);
  pages.rules.push(...AREAS.flatMap((a) => [a[1], a[2]]));
  pages.en.push(PHRASE);
  pages['en/install'].push(PHRASE, ...Object.values(LABELS_EN));
  pages['en/how'].push(LINE);
  pages['en/rules'].push(...Object.values(AREAS_EN).flat());
  const build = (change = (html) => html) => {
    const root = tmp();
    for (const [p, texts] of Object.entries(pages)) {
      mkdirSync(join(root, 'dist', p), { recursive: true });
      const body = `<h1>x</h1>${texts.map((t) => `<p>${t.replace(/ /g, '&nbsp;')}</p>`).join('')}`;
      writeFileSync(join(root, 'dist', p, 'index.html'), `<!doctype html><html><body>${change(body, p)}</body></html>`);
    }
    return root;
  };
  return { QUOTES, plugin, readme, build, check: (root) => run('check-copy.mjs', ['--root', root], { PLUGIN_DIR: plugin }) };
}

test('check-copy: a quoted sentence missing from its page, or edited in the plugin, turns the gate red', async () => {
  const { QUOTES, plugin, readme, build, check } = await copyFixture();
  const ok = check(build());
  assert.equal(ok.status, 0, ok.stderr);
  const lost = QUOTES.find((q) => q.page === 'rules').text.replace(/ /g, '&nbsp;');
  const dropped = check(build((html) => html.replace(`<p>${lost}</p>`, '')));
  assert.equal(dropped.status, 1);
  assert.match(dropped.stderr, /does not carry/);
  writeFileSync(join(plugin, 'README.md'), readme.replace('Формулировки оригинальные', 'Формулировки свои'));
  const edited = check(build());
  assert.equal(edited.status, 1);
  assert.match(edited.stderr, /no longer says/);
});

test('check-copy: each text is looked for on its own page: the phrase, the line, a platform, an area, the thought of the site', async () => {
  const { build, check } = await copyFixture();
  for (const [page, text, says] of [
    ['', 'Установи', /\/ does not carry the install phrase/],
    ['install', 'Установи', /\/install does not carry the install phrase/],
    ['how', 'Русский', /\/how does not carry the one-line instruction/],
    ['install', 'OpenClaw', /\/install does not carry the platform «OpenClaw»/],
    ['rules', 'UX-тексты', /\/rules does not carry the area «UX-тексты»/],
    ['support', 'правилами', /\/support does not carry the thought of the site/],
    ['en', 'Установи', /\/en does not carry the install phrase/],
    ['en/how', 'Русский', /\/en\/how does not carry the one-line instruction/],
    ['en/install', 'Notion', /\/en\/install does not carry the platform “Notion”/],
    ['en/rules', 'Punctuation', /\/en\/rules does not carry the topic “Punctuation”/],
    ['en/support', 'rules', /\/en\/support does not carry the thought of the site/],
  ]) {
    const r = check(build((html, p) => (p === page ? html.replaceAll(text, 'x') : html)));
    assert.equal(r.status, 1, `${page}: ${text}`);
    assert.match(r.stderr, says);
  }
});

test('check-copy: a page that speaks of its own work is red, a red case a phrase; what answers the reader is not', async () => {
  const { SELF, SELF_EN, selfTalk } = await import('../scripts/check-copy.mjs');
  const { build, check } = await copyFixture();
  for (const [rules, at] of [[SELF, 'support'], [SELF_EN, 'en/support']]) for (const { label, red } of rules) {
    for (const said of [red, red.toUpperCase(), red.replaceAll(' ', '&nbsp;'), red.replace(' ', ' <b>').concat('</b>')]) {
      assert.ok(selfTalk(`<body><p>${said}.</p></body>`, rules).some((hit) => hit.startsWith(`«${label}»`)), `${label}: ${said}`);
    }
    // On a built page, in its description and in a label for a screen reader the gate turns red too.
    for (const put of [(h) => `${h}<p>${red}</p>`, (h) => `${h}<ol aria-label="${red}"></ol>`]) {
      const r = check(build((html, page) => (page === at ? put(html) : html)));
      assert.equal(r.status, 1, label);
      assert.match(r.stderr, new RegExp(`/${at}/ speaks of its own work, «`));
    }
  }
  assert.equal(selfTalk('<head><title>x</title><meta name="description" content="Здесь собрано всё"></head><body><p>a</p></body>').length, 1);
  for (const ok of ['Явного запрета нет, но это ещё не разрешение.', 'Такие места идут в список «Не&nbsp;проверено».', 'Чего ru-text не проверяет?', 'Нашли неверное правило? Напишите.', 'Не нашли свою программу? Возьмите короткие правила.', 'Данные на 25 декабря 2026 года.', 'Работает в Gemini CLI 0.74.1. Источник: geminicli.com', 'Из 156 ошибок нашёл 141.', '<span class="pending">черновик, на моделях не проверен</span>', '<div class="prose"><p>Команда не проверена</p></div>', 'Отчёт, собранный за ночь', 'Не нужно проверять дважды', 'Как считают балл']) {
    assert.deepEqual(selfTalk(`<body><p>${ok}</p></body>`), [], ok);
  }
});

test('check-copy: English that answers the reader is no talk of the author', async () => {
  const { SELF_EN, selfTalk } = await import('../scripts/check-copy.mjs');
  for (const ok of ['No explicit ban, but this is not yet permission.', 'Such places go to a list called “Not&nbsp;verified”.', 'What does ru-text not check?', 'Found a wrong rule? Write to me.', 'As of 25 December 2026.', 'Installs in Gemini CLI 0.74.1. Source: geminicli.com', 'Of 156 mistakes ru-text found 141.', 'For YandexGPT there are no measurements yet.', 'To have it update by itself, press “Check for updates”.', 'The page “Install” opens in a new tab', '<span class="pending">a draft, not tried on the models</span>', '<div class="prose"><p>We found it</p></div>', 'How the score is calculated']) {
    assert.deepEqual(selfTalk(`<body><p>${ok}</p></body>`, SELF_EN), [], ok);
  }
});

// ---------- check-tally ----------
/** A site of the pages the contract names and one it does not; `on`: a release build. */
async function tallyFixture(on, change = {}) {
  const { NEVER, TALLY, TALLY_ADDRESS, connectSrc } = await import('../src/lib/tally.ts');
  const { CHECK_ADDRESS, CHECK_PAGE } = await import('../src/lib/check.ts');
  const root = tmp();
  for (const lang of ['', 'en/']) for (const name of [...TALLY.page.filter((p) => !lang || p !== '404'), 'dashboard']) {
    const file = name === 'home' ? `${lang}index.html` : name === '404' ? '404.html' : `${lang}${name}/index.html`;
    const address = on && name !== 'dashboard' ? TALLY_ADDRESS : undefined;
    const asks = name === CHECK_PAGE ? CHECK_ADDRESS : undefined; // the one page with a form that asks
    const html = `<!doctype html><html><head><meta http-equiv="content-security-policy" content="font-src 'self'; ${NEVER.join('; ')}; ${connectSrc(address, asks)}; script-src 'self'"><link rel="canonical" href="https://ru-text.org/"><link rel="preload" href="/_astro/a.woff2"></head><body${name === 'dashboard' ? '' : ` data-page="${name}"`}${address ? ` data-tally="${address}"` : ''}><main><a href="https://github.com/talkstream/ru-text">x</a><img src="/a.png" alt=""></main><script type="application/ld+json">{"@context":"https://schema.org"}</script><script type="module">navigator.sendBeacon(t,'x');a.startsWith("https://t.me/")</script>${asks ? `<form data-check="${asks}"></form>` : ''}</body></html>`;
    mkdirSync(join(root, 'dist', file, '..'), { recursive: true });
    writeFileSync(join(root, 'dist', file), change[file] ? change[file](html) : html);
  }
  if (change.js) { mkdirSync(join(root, 'dist/_astro'), { recursive: true }); writeFileSync(join(root, 'dist/_astro/a.js'), change.js); }
  if (change.css) { mkdirSync(join(root, 'dist/_astro'), { recursive: true }); writeFileSync(join(root, 'dist/_astro/a.css'), change.css); }
  return run('check-tally.mjs', ['--root', root]);
}

test('check-tally: green on a release with the counter and on a build for showing without it', async () => {
  const release = await tallyFixture(true);
  assert.equal(release.status, 0, release.stderr);
  assert.match(release.stdout, /39 pages, the counter on 37/);
  const show = await tallyFixture(false);
  assert.equal(show.status, 0, show.stderr);
  assert.match(show.stdout, /no counter: not a release build/);
});

test('check-tally: a script, a picture, a style or a font of another site, a second way to open a connection and any other address are red', async () => {
  for (const [put, says] of [
    ['<script src="https://mc.yandex.ru/metrika/tag.js"></script>', /<script> is loaded from another site: https:\/\/mc\.yandex\.ru/],
    ['<script src="//cdn.example.com/a.js"></script>', /<script> is loaded from another site/],
    ['<noscript><img src="https://mc.yandex.ru/watch/1" alt=""></noscript>', /<img> is loaded from another site/],
    ['<img srcset="/a.png 1x, https://x.example/b.png 2x" alt="">', /<img> is loaded from another site/],
    ['<iframe src="https://www.youtube.com/embed/x"></iframe>', /<iframe> is loaded from another site/],
    ['<link rel="stylesheet" href="https://fonts.googleapis.com/css2">', /<link> is loaded from another site/],
    ['<link rel="preconnect" href="https://go.ru-text.org">', /<link> is loaded from another site/],
    ['<style>@font-face{src:url("https://fonts.gstatic.com/x.woff2")}</style>', /a style is loaded from another site/],
    ['<script>fetch("/n")</script>', /a script opens a connection: fetch/],
    ['<script>new WebSocket(u)</script>', /a script opens a connection: WebSocket/],
    ['<script>new Image().src=u</script>', /a script opens a connection: Image/],
    ['<script>import("/x.js")</script>', /a script opens a connection: import\(/],
    ['<script>navigator.sendBeacon(u);navigator.sendBeacon(u)</script>', /2 calls of sendBeacon/],
    ['<script>var u="https://go.ru-text.org/n"</script>', /an address in a script: https:\/\/go\.ru-text\.org\/n/],
    ['<script>var u="//stats.example.com/x"</script>', /an address in a script: \/\/stats\.example\.com/],
    ['<form action="https://x.example/c" method="post"><textarea name="t"></textarea></form>', /<form> sends by itself: action/],
    ['<form action="/c"></form>', /<form> sends by itself: action/],
    ['<button formaction="https://x.example/c">x</button>', /<button> sends by itself: formaction/],
    ['<a href="/a/" ping="https://x.example/c">x</a>', /<a> sends by itself: ping/],
    ['<textarea oninput="go(this.value)"></textarea>', /<textarea> has a handler in the markup: oninput/],
    ['<meta http-equiv="refresh" content="0; url=https://x.example/">', /the page leaves by itself: meta refresh/],
  ]) {
    const r = await tallyFixture(true, { 'how/index.html': (html) => html.replace('</main>', `${put}</main>`) });
    assert.equal(r.status, 1, put);
    assert.match(r.stderr, new RegExp(`FAIL how/index\\.html: ${says.source}`), put);
    assert.equal(r.stderr.trim().split('\n').length, 1, `${put}\n${r.stderr}`);
  }
  assert.match((await tallyFixture(false, { js: 'fetch("/x")' })).stderr, /_astro\/a\.js: a script opens a connection: fetch/);
  assert.match((await tallyFixture(false, { css: 'a{background:url(//x.example/a.png)}' })).stderr, /_astro\/a\.css: a style is loaded from another site/);
});

test('check-tally: the address and the policy stand on every page the contract names or on none, and name the counter alone', async () => {
  for (const [on, file, from, to, says] of [
    [true, 'rules/index.html', / data-tally="[^"]*"/, '', /rules\/index\.html: the address of the counter is missing, expected https:\/\/go\.ru-text\.org\/n/],
    [true, 'rules/index.html', 'data-tally="https://go.ru-text.org/n"', 'data-tally="https://x.example/n"', /the address of the counter is https:\/\/x\.example\/n/],
    [true, 'en/dashboard/index.html', '<body', '<body data-tally="https://go.ru-text.org/n"', /en\/dashboard\/index\.html: the address of the counter is https:\/\/go\.ru-text\.org\/n, expected none/],
    [true, '404.html', 'connect-src https://go.ru-text.org/n', "connect-src 'none'", /404\.html: the policy of the page says «connect-src 'none'»/],
    [true, 'index.html', 'connect-src https://go.ru-text.org/n', 'connect-src https://go.ru-text.org', /the policy of the page says «connect-src https:\/\/go\.ru-text\.org»/],
    [true, 'index.html', 'connect-src https://go.ru-text.org/n', "connect-src 'self' https://go.ru-text.org/n", /the policy of the page says «connect-src 'self'/],
    [false, 'index.html', "connect-src 'none'; ", '', /the policy of the page says «nothing of connections», expected «connect-src 'none'»/],
  ]) {
    const r = await tallyFixture(on, { [file]: (html) => html.replace(from, to) });
    assert.equal(r.status, 1, String(says));
    assert.match(r.stderr, says);
    assert.equal(r.stderr.trim().split('\n').length, 1, r.stderr);
  }
});

test('check-tally: /check/ alone may ask, once, and only the address on its form', async () => {
  const { CHECK_ADDRESS } = await import('../src/lib/check.ts');
  const { NEVER, TALLY_ADDRESS, connectSrc } = await import('../src/lib/tally.ts');
  const { checkTally } = await import('../scripts/check-tally.mjs');
  const site = (change = {}) => {
    const root = tmp();
    const page = ({ policy = connectSrc(CHECK_ADDRESS), form = CHECK_ADDRESS, script = 'fetch(form.dataset.check)', loads = '' } = {}) =>
      `<!doctype html><html><head><meta http-equiv="content-security-policy" content="${[...NEVER, policy].join('; ')}"></head><body><form class="check" data-check="${form}"></form><script>${script}</script>${loads}</body></html>`;
    const plain = `<!doctype html><html><head><meta http-equiv="content-security-policy" content="${[...NEVER, connectSrc()].join('; ')}"></head><body>${change.other ?? ''}</body></html>`;
    for (const [file, html] of [['check/index.html', page(change.check)], ['en/check/index.html', page()], ['dashboard/index.html', plain]]) {
      mkdirSync(join(root, file, '..'), { recursive: true });
      writeFileSync(join(root, file), html);
    }
    if (change.js) { mkdirSync(join(root, '_astro'), { recursive: true }); writeFileSync(join(root, '_astro/c.js'), change.js); }
    if (change.home) writeFileSync(join(root, '_astro/home.js'), change.home);
    return checkTally(root).problems;
  };
  assert.deepEqual(site(), []);
  assert.deepEqual(site({ check: { script: '', loads: '<script src="/_astro/c.js"></script>' }, js: 'fetch(a)' }), []);
  for (const [change, says] of [
    [{ check: { script: 'fetch(a);fetch(b)' } }, /check\/index\.html: 2 calls of fetch; the page has one/],
    [{ check: { loads: '<script>fetch(b)</script>' } }, /check\/index\.html: 2 calls of fetch; the page has one/],
    [{ check: { loads: '<script src="/_astro/c.js"></script>' }, js: 'fetch(b)' }, /check\/index\.html: 2 calls of fetch; the page has one/],
    [{ check: { script: '', loads: '<script src="/_astro/c.js"></script>' }, js: 'fetch(a)', home: 'import{a}from"./c.js"', other: '<script src="/_astro/home.js"></script>' }, /_astro\/c\.js: a script opens a connection: fetch/],
    [{ check: { script: 'fetch("https://x.example/a")' } }, /an address in a script: https:\/\/x\.example\/a/],
    [{ check: { script: 'new WebSocket(u)' } }, /a script opens a connection: WebSocket/],
    [{ check: { form: 'https://x.example/check' } }, /a form asks https:\/\/x\.example\/check, expected https:\/\/mcp\.ru-text\.org\/page\/check/],
    [{ check: { policy: connectSrc() } }, /the policy of the page says «connect-src 'none'», expected «connect-src https:\/\/mcp/],
    [{ check: { policy: connectSrc(CHECK_ADDRESS, TALLY_ADDRESS) } }, /the policy of the page says/],
    [{ other: '<script>fetch(a)</script>' }, /dashboard\/index\.html: a script opens a connection: fetch/],
    [{ other: `<form data-check="${CHECK_ADDRESS}"></form>` }, /dashboard\/index\.html: a form asks https:\/\/mcp\.ru-text\.org\/page\/check, expected nothing/],
    [{ other: '<script src="/_astro/c.js"></script>', check: { loads: '<script src="/_astro/c.js"></script>' }, js: 'fetch(a)' }, /_astro\/c\.js: a script opens a connection: fetch/],
    [{ js: 'fetch(a)' }, /_astro\/c\.js: a script opens a connection: fetch/],
  ]) {
    const problems = site(change);
    assert.ok(problems.some((p) => says.test(p)), `${says}: ${problems.join(' | ') || 'green'}`);
  }
});

test('check-tally: what is written inside a script or a comment is no markup', async () => {
  for (const put of ['<script>for(let i=0;i<n;i++){const action=()=>i>1;let once=!1}</script>', '<!-- <form action="/c"></form> <a ping="/x">x</a> -->']) {
    const r = await tallyFixture(true, { 'how/index.html': (html) => html.replace('</main>', `${put}</main>`) });
    assert.equal(r.status, 0, `${put}\n${r.stderr}`);
  }
});

test('check-tally: every page forbids what no page does, line by line', async () => {
  const { NEVER } = await import('../src/lib/tally.ts');
  for (const never of NEVER) {
    const r = await tallyFixture(true, { 'how/index.html': (html) => html.replace(`${never}; `, '') });
    assert.equal(r.status, 1, never);
    assert.ok(r.stderr.includes(`FAIL how/index.html: the policy of the page lacks «${never}»`), r.stderr);
  }
});

test('check-private: of the sub-domains the counter, the page of consent and the server alone may be named', () => {
  for (const [text, status] of [
    ['https://go.ru-text.org/n', 0], ['go.ru-text.org', 0], ['auth.ru-text.org', 0], ['https://mcp.ru-text.org/mcp', 0], ['x-mcp.ru-text.org', 1], ['?u=https%3A%2F%2Fmcp.ru-text.org%2Fmcp', 0], ['?u=https%3A%2F%2Fx-mcp.ru-text.org', 1], ['x.mcp.ru-text.org', 1], ['x.auth.ru-text.org', 1], ['auth-x.ru-text.org', 1], ['the key ru-text-own', 0], ['support@ru-text.org https://ru-text.org/', 0],
    ['x.ru-text.org', 1], ['x.go.ru-text.org', 1], ['logo.ru-text.org', 1], ['go-x.ru-text.org', 1], ['go.x.ru-text.org', 1], ['ru-text-owner', 1],
  ]) {
    const root = tmp();
    writeFileSync(join(root, 'page.html'), `<p>${text}</p>`);
    assert.equal(run('check-private.mjs', ['--root', root]).status, status, text);
  }
});

// ---------- check-en ----------
/** A site of two languages, a page of each slug; `ru` and `en` give what stands in <main> of a page. */
async function pairFixture() {
  const { SLUGS } = await import('../scripts/check-en.mjs');
  const root = tmp();
  mkdirSync(join(root, 'src/data/en'), { recursive: true });
  const write = (lang, slug, main, title = 'x') => {
    const dir = join(root, 'dist', lang === 'en' ? 'en' : '', slug === 'home' ? '' : slug);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), `<!doctype html><html lang="${lang}"><head><title>${title}</title><meta name="description" content="d"></head><body><nav><a href="/" lang="ru">Русский</a></nav><main>${main}</main></body></html>`);
  };
  const ru = '<section aria-labelledby="a"><h2 id="a">Раз</h2><p>Первый&nbsp;абзац.</p></section><section aria-labelledby="b"><h2 id="b">Два</h2><p>Второй <b>абзац</b>.</p></section>';
  const en = '<section aria-labelledby="a"><h2 id="a">One</h2><p>The first paragraph: <span lang="ru">«абзац»</span>.</p></section><section aria-labelledby="b"><h2 id="b">Two</h2><p>The second.</p></section>';
  for (const s of SLUGS) { write('ru', s, ru, 'Раз'); write('en', s, en); }
  const check = (...args) => run('check-en.mjs', ['--root', root, ...args]);
  return { SLUGS, root, write, ru, en, check };
}

test('check-en: a pair that has not been read is red; read, it is green; the Russian page changes and the English one does not: red, by name', async () => {
  const { SLUGS, write, ru, en, check } = await pairFixture();
  assert.equal(check().status, 1);
  assert.match(check().stderr, /\/how\/: its English page has not been read against it/);
  assert.equal(check('--read', ...SLUGS).status, 0);
  assert.equal(check().status, 0, check().stderr);
  // What no reader sees moves nothing: the kind of a space, a tag inside a line, the mark of a draft.
  write('ru', 'how', ru.replace('&nbsp;', ' ').replace('<b>абзац</b>', 'абзац').replace('</section>', '<p><span class="pending">черновик</span></p></section>'), 'Раз');
  assert.equal(check().status, 0, check().stderr);
  for (const [changed, title, says] of [
    [ru.replace('Второй', 'Другой'), 'Раз', /«Другой абзац\.»/],
    [ru.replace('<p>Первый&nbsp;абзац.</p>', ''), 'Раз', /1 gone/],
    [ru.replace('Раз</h2><p>Первый&nbsp;абзац.', 'Первый&nbsp;абзац.</h2><p>Раз'), 'Раз', /the order/],
    [ru, 'Другое название', /«Другое название»/],
    [`${ru}<p>Третий.</p><p>Четвёртый.</p>`, 'Раз', /«Третий\.» and 1 more/],
    [`${ru}<ol aria-label="Правки"></ol>`, 'Раз', /«Правки»/],
  ]) {
    write('ru', 'how', changed, title);
    const r = check();
    assert.equal(r.status, 1, changed);
    assert.match(r.stderr, /FAIL \/how\/ has changed and \/en\/how\/ has not been read against it since/);
    assert.match(r.stderr, says);
    assert.equal(r.stderr.trim().split('\n').length, 1, 'only the page that has changed is named');
  }
  // It cannot be written down as read while the English text is the same, unless somebody says that nothing had to change.
  const refused = check('--read', 'how');
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /how: the Russian page has changed and the English one is word for word the same/);
  assert.equal(check().status, 1);
  assert.equal(check('--read', 'how', '--same').status, 0);
  assert.equal(check().status, 0);
  write('ru', 'how', ru, 'Раз');
  write('en', 'how', en.replace('The second.', 'The other.'));
  assert.equal(check('--read', 'how').status, 0);
  assert.equal(check().status, 0);
  // The English text alone may be improved at any time.
  write('en', 'how', en.replace('The second.', 'The better one.'));
  assert.equal(check().status, 0);
});

test('check-en: a page without its English one, a section left out or moved, Russian that is not said to be Russian', async () => {
  const { SLUGS, root, write, ru, en, check } = await pairFixture();
  assert.equal(check('--read', ...SLUGS).status, 0);
  for (const [main, says] of [
    [en.replace(/<section aria-labelledby="b">[\s\S]*/, ''), /\/en\/how\/ has no section «b»/],
    [en.replace(/(<section aria-labelledby="a">[\s\S]*?<\/section>)([\s\S]*)/, '$2$1'), /\/en\/how\/ has no section «b» in its place/],
    [en.replace(' lang="ru"', ''), /\/en\/how\/: Russian outside lang="ru": ««абзац»»/],
    [en.replace(' lang="ru"', ' lang="en"'), /Russian outside lang="ru"/],
    [`${en}<p>Забыли перевести.</p>`, /«Забыли перевести\.»/],
    [`${en}<ol aria-label="Правки"></ol>`, /«Правки»/],
    [`${en}<div lang="ru"><p>да</p></div><p>и нет</p>`, /«и нет»/],
  ]) {
    write('en', 'how', main);
    const r = check();
    assert.equal(r.status, 1, main);
    assert.match(r.stderr, says);
  }
  // A number is a fact: it may be written the way of the language, it may not be another one or stand once where the Russian page has it twice.
  for (const [ruText, enText, says] of [
    ['Цена 10&#8239;000&#xA0;₽, 7,5&nbsp;балла, 10–15&nbsp;минут.', 'RUB 10,000, 7.5 points, 10 to 15 minutes, as of 2026.', null],
    ['Срок 10&nbsp;дней.', 'It takes ten days.', /\/en\/how\/ lacks numbers of \/how\/: 10$/m],
    ['Цена 60&nbsp;000&nbsp;₽ за 10&nbsp;дней.', 'RUB 50,000, 10 days.', /lacks numbers of \/how\/: 60000$/m],
    ['До 15&nbsp;человек, 15&nbsp;минут.', 'Up to 15 people.', /lacks numbers of \/how\/: 15$/m],
  ]) {
    write('ru', 'how', `${ru}<p>${ruText}</p>`, 'Раз');
    write('en', 'how', `${en}<p>${enText}</p>`);
    assert.equal(check('--read', 'how').status, 0);
    const r = check();
    assert.equal(r.status, says ? 1 : 0, r.stderr);
    if (says) assert.match(r.stderr, says);
  }
  write('ru', 'how', ru, 'Раз');
  write('en', 'how', `${en}<section aria-labelledby="thai"><h2 id="thai">x</h2></section>`);
  assert.equal(check('--read', 'how').status, 0);
  assert.equal(check().status, 0, 'an English page may have a section more');
  write('en', 'how', en, 'Как это работает');
  assert.match(check().stderr, /Russian outside lang="ru": «Как это работает»/);
  renameSync(join(root, 'dist/en/how'), join(root, 'dist/en/gone'));
  assert.match(check().stderr, /\/en\/how\/ is not built: every Russian page has an English one/);
  assert.equal(check('--read', 'how').status, 1);
  assert.equal(check('--read').status, 2);
  assert.match(check('--read', 'nowhere').stderr, /there is no nowhere/);
});

test('check-copy: an inline span (the unbroken «ru-text») is no space, so a lost space next to it is caught', async () => {
  const { build, check } = await copyFixture();
  const wrap = (html) => html.replace(/talkstream\//g, 'talkstream/<wbr>').replace(/ru-text/g, '<span class="nw">ru-text</span>');
  const wrapped = check(build(wrap));
  assert.equal(wrapped.status, 0, wrapped.stderr);
  // The wrap ate the space before the name: read as a space, the span would hide it (the old normalisation did).
  const glued = check(build((html, p) => (p === 'how' ? wrap(html).replace(/&nbsp;<span class="nw">ru-text<\/span><\/p>/, '<span class="nw">ru-text</span></p>') : wrap(html))));
  assert.equal(glued.status, 1, 'a space lost next to the span must turn the gate red');
  assert.match(glued.stderr, /does not carry/);
});
