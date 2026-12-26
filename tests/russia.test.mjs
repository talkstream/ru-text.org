// The guard of /russia/: a day older than 30 days and a word about a way around a block both stop a build. Every rule has red cases.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LEAD, LEGENDS, LOCAL, MARKS, PLATFORMS, RUSSIA_APPROVED, russiaPending } from '../src/data/russia.ts';
import { PENDING } from '../src/data/pending.ts';
import { INSTALL_ANCHORS } from '../src/lib/anchors.ts';
import { ANYWHERE, MAX_AGE_DAYS, ON_RUSSIA, bypassHits, rowProblems, said, siteProblems } from '../src/lib/russia.ts';

const made = [];
after(() => { for (const d of made) rmSync(d, { recursive: true, force: true }); });
const rows = [...PLATFORMS, ...LOCAL];
const both = [...ANYWHERE, ...ON_RUSSIA];
const row = (on, pages = [{ url: 'https://example.org/' }]) => [{ name: 'X', on, pages }];
const at = (day) => new Date(`${day}T12:00:00Z`);

test('every platform of /install/ has one row; every row has a line, a page and a day', () => {
  assert.deepEqual(PLATFORMS.flatMap((r) => r.covers).sort(), [...INSTALL_ANCHORS].sort());
  assert.deepEqual(rowProblems(rows, new Date(`${rows[0].on}T00:00:00Z`)), []);
  for (const r of rows) assert.ok(r.says.length > 40 && r.pages.every((p) => p.text), r.name);
});

test('green: a page opened up to 30 days ago, or a day ahead by the clock of another time zone', () => {
  assert.equal(MAX_AGE_DAYS, 30);
  assert.deepEqual(rowProblems(row('2026-12-25'), at('2027-01-24')), []);
  assert.deepEqual(rowProblems(row('2026-12-25'), at('2026-12-24')), []);
});

test('red: 31 days, a day ahead, no date, a day that does not exist, no page, no rows', () => {
  assert.match(rowProblems(row('2026-12-25'), at('2027-01-25'))[0], /opened 31 days ago \(limit 30\)/);
  assert.match(rowProblems(row('2026-12-25'), at('2026-12-23'))[0], /ahead of today/);
  for (const bad of ['', '25.12.2026', '2026-13-01', '2026-02-30']) assert.match(rowProblems(row(bad), at('2026-12-25'))[0], /is not a date/, bad);
  assert.match(rowProblems(row('2026-12-25', []), at('2026-12-25'))[0], /no official page/);
  assert.match(rowProblems(row('2026-12-25', [{ url: 'http://example.org/' }]), at('2026-12-25'))[0], /no official page/);
  assert.deepEqual(rowProblems([], at('2026-12-25')), ['there are no rows']);
});

test('red: one stale row among fresh ones is named', () => {
  const day = at('2027-02-01');
  const fresh = rows.map((r, i) => ({ ...r, on: i === 3 ? '2026-12-25' : '2027-01-31' }));
  const out = rowProblems(fresh, day);
  assert.equal(out.length, 1);
  assert.ok(out[0].startsWith(`${rows[3].name}: `));
});

test('red: every rule catches each of its samples, in any case and with a no-break space', () => {
  for (const r of both) {
    assert.ok(r.red.length, r.label);
    for (const s of r.red) for (const t of [s, s.toUpperCase(), s.replaceAll(' ', '\u00A0')]) assert.equal(bypassHits(t, [r]).length, 1, `${r.label}: ${t}`);
  }
});

test('red: a word hidden by markup, an attribute or an entity is still said', () => {
  for (const h of ['<p>V<b>P</b>N</p>', '<p>В\u00ADПН</p>', '<p>за&shy;йдите через про&shy;кси</p>', '<a href="https://example.org/best-vpn">тут</a>', '<meta name="description" content="Через прокси">', '<img alt="VPN">', '<p>обход&nbsp;блокировок</p>']) {
    assert.ok(bypassHits(said(h), ANYWHERE).length, h);
  }
});

test('green: what the platforms say about accounts and countries is no hint; hashes of the policy tag and scripts are not read', () => {
  for (const t of ['Аккаунт могут заблокировать.', 'России нет в списке стран.', 'Сервис закрыт для граждан стран под санкциями.', 'Для входа подходит номер любого российского оператора.', 'Доступа не даём и не подсказываем.', 'Как начать', 'Условия, п. 17']) assert.deepEqual(bypassHits(t, both), [], t);
  assert.deepEqual(bypassHits(said('<meta http-equiv="content-security-policy" content="sha256-aVPNb="><script>const vpn = 1</script><p>Да</p>'), both), []);
  // A page about texts may say that nobody promises to get past a detector: only /russia/ is held to the shorter word.
  assert.deepEqual(bypassHits('Обойти детектор не обещаем.', ANYWHERE), []);
  assert.equal(bypassHits('Обойти это можно.', ON_RUSSIA).length, 1);
});

test('the built site: red on a word on any page, on a softer hint on /russia/ in either language, and when /russia/ is missing', () => {
  const dist = mkdtempSync(join(tmpdir(), 'russia-'));
  made.push(dist);
  const put = (f, t) => { mkdirSync(join(dist, f, '..'), { recursive: true }); writeFileSync(join(dist, f), t); };
  put('index.html', '<p>Главная</p>');
  assert.deepEqual(siteProblems(dist), ['/russia/ is not built']);
  put('russia/index.html', '<p>Доступа не даём.</p>');
  put('en/russia/index.html', '<p>From Russia</p>');
  assert.deepEqual(siteProblems(dist), []);
  put('how/index.html', '<p>Включите VPN.</p>');
  put('llms.txt', 'use a proxy');
  assert.deepEqual(siteProblems(dist).map((p) => p.split(':')[0]), ['how/index.html', 'llms.txt']);
  put('how/index.html', '<p>Зеркало проекта на GitVerse.</p>');
  put('llms.txt', '');
  assert.deepEqual(siteProblems(dist), []);
  put('russia/index.html', '<p>Откройте зеркало.</p>');
  put('en/russia/index.html', '<p>Смените страну.</p>');
  assert.deepEqual(siteProblems(dist).map((p) => p.split(':')[0]), ['en/russia/index.html', 'russia/index.html']);
});

test('the page waits for approval, and the list of the release build knows it', () => {
  assert.deepEqual(russiaPending(true), []);
  assert.deepEqual(russiaPending(false), [{ id: 'russia', what: 'страница «Какие ИИ работают в России»', waits: 'показ автору' }]);
  assert.equal(PENDING.some((p) => p.id === 'russia'), !RUSSIA_APPROVED);
});

// The real command on a copy of this repository: the guard is wired into the build, not only written.
test('the build stops on a stale day, and on a word about a way around a block', () => {
  const root = mkdtempSync(join(tmpdir(), 'russia-build-'));
  made.push(root);
  const repo = new URL('..', import.meta.url).pathname;
  for (const f of ['src', 'public', 'astro.config.mjs', 'package.json', 'tsconfig.json', 'design']) cpSync(join(repo, f), join(root, f), { recursive: true });
  const env = { ...process.env, SITE_SHOW: '1', PLUGIN_DIR: process.env.PLUGIN_DIR ?? join(repo, 'plugin-src'), ASTRO_TELEMETRY_DISABLED: '1' };
  spawnSync('ln', ['-s', join(repo, 'node_modules'), join(root, 'node_modules')]);
  const build = () => spawnSync('node', [join(repo, 'node_modules/astro/bin/astro.mjs'), 'build'], { cwd: root, encoding: 'utf8', env });
  const change = (f, from, to) => { const t = readFileSync(join(repo, f), 'utf8'); assert.ok(t.includes(from), f); writeFileSync(join(root, f), t.replace(from, to)); };
  change('src/data/russia.ts', "const ON = '", "const ON = '2020-01-01'; const WAS = '");
  let r = build();
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /opened \d+ days ago \(limit 30\)/);
  change('src/data/russia.ts', 'Россия не', 'Включите VPN. Россия не');
  r = build();
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /russia\/index\.html: VPN/);
});

// The marks. A mark says no more than the words of the source it stands on; the rules below read `proof.quote`.
/** Russia itself, or every country of the world. */
const SAYS_RUSSIA_WORKS = /российск\p{L}* федерац|в россии|российск\p{L}* контур|всех стран(ах)? мира|all countries of the world/iu;
/** Words that take the access away: no marked row may stand on them or say them. */
const DENIES = /не\s+(работает|доступ|обслужива)|недоступ|нельзя|запрещ|not available|unavailable|may not|can[’']t use|prohibit/iu;
/** Russia named, a list of countries it is not on, or a condition built on «trade or economic sanctions». */
const RULES_IT_OUT = /russia|росси|trade or economic sanctions|(these|following|listed) (countries|locations)|(countries|locations|territories)[^.]{0,30}(listed|below)|only permitted in/iu;
const BANS = /prohibit|forbid|may not|can[’']t use|no longer available|запрещ|незаконн/iu;
const markProblems = (list) => list.flatMap((r) => {
  const q = r.proof?.quote ?? '';
  const out = [];
  if (q.length < 10) out.push(`${r.name}: no quote of the source`);
  else if (!r.pages.some((p) => p.url === r.proof.url)) out.push(`${r.name}: the quote is from a page the row does not show`);
  if (r.mark === 'works' && (!SAYS_RUSSIA_WORKS.test(q) || DENIES.test(q))) out.push(`${r.name}: «works», but the quote names neither Russia nor all countries, or takes the access away`);
  if (r.mark === 'no-ban' && RULES_IT_OUT.test(q)) out.push(`${r.name}: «no-ban», but the source has a rule about countries that reaches Russia`);
  if (r.mark && DENIES.test(r.says)) out.push(`${r.name}: marked, but the line takes the access away`);
  if (/запрещ|незаконн/iu.test(r.says) && !BANS.test(q)) out.push(`${r.name}: the line says «ban», the quote does not`);
  return out;
});
const byName = (name) => rows.find((r) => r.name.startsWith(name));

test('marks 1–4: every mark and every unmarked line stands on a quote from a page of the row, opened within 30 days', () => {
  assert.deepEqual(markProblems(rows), []);
  assert.deepEqual(rowProblems(rows), []);
});

test('marks, red: no quote, a quote from elsewhere, a stale day, «works» without Russia, «no-ban» against a rule, a ban nobody stated', () => {
  const giga = byName('ГигаЧат');
  assert.match(markProblems([{ ...giga, proof: { url: giga.proof.url, quote: '' } }])[0], /no quote/);
  assert.match(markProblems([{ ...giga, proof: { ...giga.proof, url: 'https://example.org/' } }])[0], /does not show/);
  assert.match(rowProblems([{ ...giga, on: '2020-01-01' }])[0], /days ago/);
  // The GigaCode line as it was before: a help page about skills, nothing about access.
  const code = { ...byName('GigaCode'), proof: { url: byName('GigaCode').pages[1].url, quote: 'Помощник программиста читает навыки в том же формате, что у ru-text.' } };
  assert.match(markProblems([code])[0], /«works», but/);
  for (const name of ['Cline', 'ChatGPT', 'Claude', 'Google Antigravity', 'Gemini CLI', 'JetBrains Junie', 'GitHub Copilot', 'Notion']) {
    assert.equal(byName(name).mark, undefined, name);
    assert.match(markProblems([{ ...byName(name), mark: 'no-ban' }])[0], /«no-ban», but/, name);
  }
  const denied = { ...giga, proof: { ...giga.proof, quote: 'В России сервис больше не работает и недоступен.' } };
  assert.match(markProblems([denied])[0], /takes the access away/);
  assert.match(markProblems([{ ...giga, says: 'Сервис есть, но жителям России пользоваться нельзя.' }])[0], /marked, but the line/);
  const open = byName('ChatGPT'); // unmarked, and its quote states no ban
  for (const says of ['Сервис запрещён в России.', 'Это незаконно.']) assert.match(markProblems([{ ...open, says }])[0], /says «ban»/, says);
});

const PROMISES = /разрешен|разрешё|стабильн|гаранти/iu;
const wordsOk = (marks, legends) => !Object.values(marks).some((m) => PROMISES.test(m))
  && legends.includes('не разрешение') && legends.includes('Если в строке нет пометки «Явного запрета нет»');
const flatten = (s) => s.replaceAll('\u00A0', ' ');

test('marks 5: the words of a mark promise nothing; the legend says what no mark means', () => {
  const legends = flatten(Object.values(LEGENDS).join(' '));
  assert.ok(wordsOk(MARKS, legends));
  for (const bad of ['Разрешено в России', 'Работает стабильно', 'Гарантия доступа']) assert.equal(wordsOk({ works: bad }, legends), false, bad);
  assert.equal(wordsOk(MARKS, '— это ещё не разрешение.'), false);
  assert.equal(wordsOk(MARKS, 'Если в строке нет пометки «Явного запрета нет», есть правило.'), false);
});

const markedFirst = (list) => list.every((r, i) => !r.mark || i === 0 || Boolean(list[i - 1].mark));

test('marks 6: the marked rows stand before the rest', () => {
  assert.ok(markedFirst(PLATFORMS) && markedFirst(LOCAL));
  assert.equal(markedFirst([PLATFORMS.at(-1), PLATFORMS[0]]), false);
});

const ALARM = /не даём|закро|заблок|удал|отключ|потеря|пропад/iu;

test('marks 7: the opening of the page neither refuses nor threatens', () => {
  assert.doesNotMatch(flatten(LEAD), ALARM);
  for (const old of ['Доступа не даём и не подсказываем.', 'Закроют аккаунт — правила останутся у вас.', 'Аккаунт могут заблокировать.', 'Пропадёт доступ.', 'Аккаунт удалят.', 'Доступ отключат.', 'Переписку потеряете.']) assert.match(old, ALARM);
});
