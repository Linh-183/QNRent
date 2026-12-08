const path = require('path');
const fs = require('fs');
const { test, expect } = require('@playwright/test');
const { ACCOUNTS, attachErrorTrackers, login } = require('./helpers');

test.describe('Phase 2: Landlord Full CRUD & Portal', () => {
  test('Landlord dashboard, property, room CRUD, image upload, tenants, contracts, invoices', async ({ page }) => {
    const tracker = attachErrorTrackers(page);
    await login(page, ACCOUNTS.landlord.email, ACCOUNTS.landlord.password);

    // 1. Dashboard
    await page.goto('/landlord');
    await expect(page.locator('body')).toContainText('Tổng quan');

    // 2. Properties
    await page.goto('/landlord/properties');
    await page.locator('input[name="name"]').fill('Khu trọ QA Quy Nhơn');
    await page.locator('input[name="ward"]').fill('Ghềnh Ráng');
    await page.locator('input[name="address"]').fill('99 Hàn Mặc Tử, Quy Nhơn');
    await page.getByRole('button', { name: /Thêm|Lưu|Tạo/i }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toContainText('Khu trọ QA Quy Nhơn');

    // 3. Create Room with real image upload
    const sampleImg = fs.readdirSync(path.join(__dirname, '../../public/uploads')).find(f => f.endsWith('.png') || f.endsWith('.jpg'));
    await page.goto('/landlord/rooms');
    await page.locator('input[name="title"]').fill('Phòng QA Test Studio Ghềnh Ráng');
    await page.locator('input[name="roomNumber"]').fill('QA-101');
    await page.locator('select[name="roomType"]').selectOption('Ở ghép');
    await page.locator('input[name="address"]').fill('99 Hàn Mặc Tử, P. Ghềnh Ráng');
    await page.locator('input[name="price"]').fill('2400000');
    await page.locator('input[name="area"]').fill('22');
    if (sampleImg) {
      await page.locator('#room-images-input').setInputFiles(path.join(__dirname, '../../public/uploads', sampleImg));
    }
    await page.getByRole('button', { name: 'Đăng phòng ngay' }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toContainText('QA-101');
    await expect(page.locator('body')).toContainText('Chờ duyệt');

    // Reload persistence check
    await page.reload();
    await expect(page.locator('body')).toContainText('QA-101');

    // 4. Edit Room
    await page.getByRole('link', { name: 'Sửa', exact: true }).first().click();
    await page.waitForURL(/\/landlord\/rooms\/.*\/edit/);
    await page.locator('input[name="price"]').fill('2450000');
    await page.getByRole('button', { name: /Lưu|Cập nhật/i }).click();
    await page.waitForURL(/\/landlord\/rooms$/);
    await expect(page.locator('body')).toContainText('2.450.000');

    // 5. Toggle status (available <-> hidden)
    await page.getByRole('button', { name: /Ẩn|Hiện/ }).first().click();
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: /Ẩn|Hiện/ }).first().click();
    await page.waitForLoadState('networkidle');

    // 6. Posts, Bookings, Maintenance, Settings
    for (const p of ['/landlord/posts', '/landlord/bookings', '/landlord/maintenance', '/landlord/settings', '/landlord/contracts', '/landlord/invoices']) {
      await page.goto(p);
      await expect(page.locator('body')).not.toContainText('Dữ liệu minh họa');
      await expect(page.locator('body')).not.toContainText('21 đang hiệu lực');
    }

    // 7. Tenant CCCD / Residence record CRUD
    await page.goto('/landlord/tenants');
    await page.locator('input[name="fullName"]').fill('Nguyễn Văn QA Tạm Trú');
    await page.locator('input[name="cccd"]').fill('052099001234');
    await page.locator('input[name="phone"]').fill('0905123456');
    await page.locator('form[action="/landlord/tenants/records"] button[type="submit"]').click();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toContainText('Nguyễn Văn QA Tạm Trú');
    await expect(page.locator('body')).toContainText('***1234');

    // 8. Profile update
    await page.goto('/profile');
    await page.locator('input[name="fullName"]').fill('QA Landlord Updated');
    await page.getByRole('button', { name: /Lưu|Cập nhật/i }).first().click();
    await page.waitForLoadState('networkidle');

    tracker.assertClean();
  });
});
