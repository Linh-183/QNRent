const { test, expect } = require('@playwright/test');
const { ACCOUNTS, attachErrorTrackers, login, logout } = require('./helpers');

test.describe('Phase 1: Auth, Registration & RBAC', () => {
  test('Register QA Landlord, Tenant1, Tenant2 via UI and test duplicate email', async ({ page }) => {
    const tracker = attachErrorTrackers(page);

    const toRegister = [
      { ...ACCOUNTS.landlord, role: 'chutro' },
      { ...ACCOUNTS.tenant1, role: 'nguoithue' },
      { ...ACCOUNTS.tenant2, role: 'nguoithue' },
    ];

    for (const acc of toRegister) {
      await page.goto('/register');
      await page.locator('input[name="fullName"]').fill(acc.fullName);
      await page.locator('input[name="phone"]').fill(acc.phone);
      await page.locator('input[name="email"]').fill(acc.email);
      await page.locator(`input[name="role"][value="${acc.role}"]`).check({ force: true });
      await page.locator('input[name="password"]').fill(acc.password);
      await page.getByRole('button', { name: 'Đăng ký tài khoản' }).click();
      await page.waitForLoadState('networkidle');

      // Either registered & logged in, or already exists from previous run
      const isLoggedIn = await page.locator('#qn-account-trigger').isVisible().catch(() => false);
      if (isLoggedIn) {
        await logout(page);
      } else {
        await expect(page.getByText('Email này đã được sử dụng.')).toBeVisible();
      }
    }

    // Duplicate email check
    await page.goto('/register');
    await page.locator('input[name="fullName"]').fill('Duplicate Test');
    await page.locator('input[name="email"]').fill(ACCOUNTS.tenant1.email);
    await page.locator('input[name="password"]').fill('123456');
    await page.getByRole('button', { name: 'Đăng ký tài khoản' }).click();
    await expect(page.getByText('Email này đã được sử dụng.')).toBeVisible();

    tracker.assertClean();
  });

  test('Invalid login & non-existent account show error flash', async ({ page }) => {
    const tracker = attachErrorTrackers(page);

    await page.goto('/login');
    await page.locator('input[name="email"]').fill('nonexistent_qa@qnrent.vn');
    await page.locator('input[name="password"]').fill('wrongpass');
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await expect(page.getByText('Email hoặc mật khẩu không chính xác.')).toBeVisible();

    await page.locator('input[name="email"]').fill(ACCOUNTS.tenant1.email);
    await page.locator('input[name="password"]').fill('WrongPassword123!');
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await expect(page.getByText('Email hoặc mật khẩu không chính xác.')).toBeVisible();

    tracker.assertClean();
  });

  test('RBAC: Unauthenticated & cross-role access blocked', async ({ page }) => {
    const tracker = attachErrorTrackers(page);

    // Unauthenticated
    for (const path of ['/admin', '/landlord', '/tenant', '/messages', '/notifications', '/profile']) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    }

    // Tenant cannot access landlord or admin
    await login(page, ACCOUNTS.tenant1.email, ACCOUNTS.tenant1.password);
    await page.goto('/landlord');
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/$/);
    await logout(page);

    // Landlord cannot access tenant or admin
    await login(page, ACCOUNTS.landlord.email, ACCOUNTS.landlord.password);
    await page.goto('/tenant');
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/$/);
    await logout(page);

    // Admin cannot access landlord or tenant
    await login(page, ACCOUNTS.admin.email, ACCOUNTS.admin.password);
    await page.goto('/landlord');
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/tenant');
    await expect(page).toHaveURL(/\/$/);
    await logout(page);

    tracker.assertClean();
  });
});
