const { expect } = require('@playwright/test');

const ACCOUNTS = {
  admin: { email: 'qa_admin@qnrent.vn', password: 'QnRent@2026_Admin', fullName: 'QA Admin' },
  landlord: { email: 'qa_landlord@qnrent.vn', password: 'QnRent@2026_Land', fullName: 'QA Landlord', phone: '0905888001' },
  tenant1: { email: 'qa_tenant1@qnrent.vn', password: 'QnRent@2026_Tenant', fullName: 'QA Tenant 1', phone: '0905888002' },
  tenant2: { email: 'qa_tenant2@qnrent.vn', password: 'QnRent@2026_Tenant', fullName: 'QA Tenant 2', phone: '0905888003' },
};

function attachErrorTrackers(page) {
  const pageErrors = [];
  const serverErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', (res) => {
    if (res.status() >= 500) {
      serverErrors.push(`${res.status()} ${res.url()}`);
    }
  });
  return {
    assertClean() {
      expect(pageErrors, `Uncaught page errors: ${pageErrors.join(' | ')}`).toEqual([]);
      expect(serverErrors, `HTTP 500+ responses: ${serverErrors.join(' | ')}`).toEqual([]);
    },
  };
}

async function login(page, email, password) {
  await page.goto('/login');
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await Promise.all([
    page.waitForURL((url) => !url.pathname.endsWith('/login')),
    page.getByRole('button', { name: 'Đăng nhập' }).click(),
  ]);
}

async function logout(page) {
  const trigger = page.locator('#qn-account-trigger');
  if (await trigger.isVisible()) {
    await trigger.click();
    await page.getByRole('button', { name: 'Đăng xuất' }).click();
    await page.waitForLoadState('networkidle');
  }
}

module.exports = { ACCOUNTS, attachErrorTrackers, login, logout };
