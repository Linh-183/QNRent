const { test, expect } = require('@playwright/test');
const { ACCOUNTS, attachErrorTrackers, login } = require('./helpers');

test.describe('Phase 3: Admin Full Flow', () => {
  test('Admin dashboard, users, verify landlord, approve room, categories, content, reports, logs, settings', async ({ page }) => {
    const tracker = attachErrorTrackers(page);
    await login(page, ACCOUNTS.admin.email, ACCOUNTS.admin.password);

    // 1. Dashboard & Analytics
    await page.goto('/admin');
    await expect(page.locator('body')).toContainText('Tổng quan');
    await page.goto('/admin/analytics');
    await expect(page.locator('body')).toContainText('Thống kê');

    // 2. Users & Verify Landlord
    await page.goto('/admin/users');
    await expect(page.locator('body')).not.toContainText('Dữ liệu minh họa');
    await expect(page.locator('body')).toContainText(ACCOUNTS.landlord.email);

    const landlordRow = page.locator('tr', { hasText: ACCOUNTS.landlord.email });
    const verifyBtn = landlordRow.getByRole('button', { name: /Xác minh/i });
    if (await verifyBtn.isVisible().catch(() => false)) {
      await verifyBtn.click();
      await page.waitForLoadState('networkidle');
    }

    // Toggle tenant2 active/inactive & restore
    const tenant2Row = page.locator('tr', { hasText: ACCOUNTS.tenant2.email });
    const toggleBtn = tenant2Row.getByRole('button', { name: /Khóa|Mở/i });
    if (await toggleBtn.isVisible().catch(() => false)) {
      await toggleBtn.click();
      await page.waitForLoadState('networkidle');
      await page.locator('tr', { hasText: ACCOUNTS.tenant2.email }).getByRole('button', { name: /Khóa|Mở/i }).click();
      await page.waitForLoadState('networkidle');
    }

    // 3. Landlords page
    await page.goto('/admin/landlords');
    await expect(page.locator('body')).toContainText(ACCOUNTS.landlord.email);

    // 4. Approve QA-101 room
    await page.goto('/admin/rooms');
    await expect(page.locator('body')).toContainText('QA-101');
    const qaRoomCard = page.locator('div', { hasText: 'QA-101' }).filter({ has: page.getByRole('button', { name: 'Duyệt tin' }) }).first();
    await qaRoomCard.getByRole('button', { name: 'Duyệt tin' }).click();
    await page.waitForLoadState('networkidle');

    // 5. Categories CRUD
    await page.goto('/admin/categories');
    await page.locator('input[name="name"]').fill('QA Tiện ích Test');
    await page.getByRole('button', { name: /Thêm/i }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toContainText('QA Tiện ích Test');

    // 6. Content CRUD
    await page.goto('/admin/content');
    await page.locator('input[name="title"]').fill('QA Hướng dẫn Sinh viên');
    await page.getByRole('button', { name: /Thêm|Đăng/i }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toContainText('QA Hướng dẫn Sinh viên');

    // 7. Reports & Logs & Settings
    await page.goto('/admin/reports');
    await page.goto('/admin/logs');
    await expect(page.locator('body')).toContainText('Cập nhật duyệt phòng');
    await page.goto('/admin/settings');
    await page.getByRole('button', { name: /Lưu/i }).click();
    await page.waitForLoadState('networkidle');

    tracker.assertClean();
  });
});
