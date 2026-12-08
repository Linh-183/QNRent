const { test, expect } = require('@playwright/test');
const { ACCOUNTS, attachErrorTrackers, login } = require('./helpers');

test.describe('Phase 5: Security, Input Validation & Responsive UI', () => {
  test('Invalid ObjectIds, regex special chars, and XSS payloads do not crash or execute', async ({ page }) => {
    const tracker = attachErrorTrackers(page);

    // Regex special chars in search
    await page.goto('/search?q=' + encodeURIComponent('[unclosed(regex*+?'));
    await expect(page).toHaveURL(/\/search/);

    // Invalid ObjectIds
    await page.goto('/rooms/not-a-valid-objectid');
    await page.goto('/compare?ids=invalid1,invalid2');

    // XSS payload in student post
    await login(page, ACCOUNTS.tenant1.email, ACCOUNTS.tenant1.password);
    let alertFired = false;
    page.on('dialog', async (d) => {
      alertFired = true;
      await d.dismiss();
    });
    await page.goto('/student-posts');
    await page.locator('input[name="title"]').fill('<img src=x onerror="alert(1)"> XSS Test');
    await page.locator('input[name="budget"]').fill('1400000');
    await page.locator('textarea[name="description"]').fill('<script>alert(2)</script> safe text');
    await page.getByRole('button', { name: 'Đăng bài tìm trọ & ở ghép' }).click();
    await page.waitForLoadState('networkidle');
    expect(alertFired).toBe(false);

    tracker.assertClean();
  });

  test('Responsive layout check across 1920px, 1366px, 768px, 390px', async ({ page }) => {
    const tracker = attachErrorTrackers(page);
    const viewports = [
      { width: 1920, height: 1080 },
      { width: 1366, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      for (const path of ['/', '/search', '/student-posts', '/huongdanthue']) {
        await page.goto(path);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
        expect(overflow, `Horizontal overflow at ${vp.width}x${vp.height} on ${path}`).toBe(false);
      }
    }

    // Mobile drawer toggle check at 390px
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.locator('#qn-mobile-toggle').click();
    await expect(page.locator('#qn-mobile-drawer')).toHaveClass(/open/);

    tracker.assertClean();
  });
});
