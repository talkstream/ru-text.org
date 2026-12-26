import { expect, test } from '@playwright/test';

// The two papers a person accepts on the page of consent (auth.ru-text.org): there in both languages, out of the index, and nothing on the site leads to them yet.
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
