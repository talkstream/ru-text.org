import { expect, test } from '@playwright/test';

// The two papers a person accepts on the page of consent (auth.ru-text.org): there in both languages, out of the index.
for (const [path, words, other] of [
  ['/service/privacy/', 'Сервис не записывает IP-адрес', '/en/service/privacy/'],
  ['/service/terms/', '50 проверок в сутки', '/en/service/terms/'],
  ['/en/service/privacy/', 'does not write down IP addresses', '/service/privacy/'],
  ['/en/service/terms/', '50 checks a day', '/service/terms/'],
] as const) {
  test(`${path}: the paper, its other language, no index, and it fits a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    expect((await page.locator('main').innerText()).replace(/[\u00a0\u202f]/g, ' ')).toContain(words);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    await expect(page.locator(`a[hreflang][href="${other}"]`).first()).toBeAttached();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test('/connect/: the button brings the name and the address of the server along, and every program can be switched off', async ({ page }) => {
  await page.goto('/connect/');
  const to = new URL((await page.locator('a.btn--primary').getAttribute('href')) as string);
  expect(to.origin + to.pathname).toBe('https://claude.ai/customize/connectors');
  expect(Object.fromEntries(to.searchParams)).toEqual({ modal: 'add-custom-connector', connectorName: 'ru-text', connectorUrl: 'https://mcp.ru-text.org/mcp' });
  for (const way of await page.locator('main details').all()) await expect(way.locator('h4', { hasText: 'Отключить' })).toHaveCount(1);
});

test('/check/ is open: the menu and the footer lead to it, and the index has it', async ({ page }) => {
  for (const [home, path] of [['/', '/check/'], ['/en/', '/en/check/']]) {
    await page.goto(home);
    for (const place of ['.nav-menu__list', '.site-footer']) await expect(page.locator(`${place} a[href="${path}"]`)).toHaveCount(1);
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  }
});

