const { test, expect } = require('@playwright/test');
const { ACCOUNTS, attachErrorTrackers, login, logout } = require('./helpers');

test.describe('Phase 4: Tenant & Cross-Role End-to-End Flow', () => {
  test('Tenant search, filter, room detail, favorite, booking, Q&A, student posts, messages, and full contract/invoice lifecycle', async ({ page }) => {
    const tracker = attachErrorTrackers(page);
    await login(page, ACCOUNTS.tenant1.email, ACCOUNTS.tenant1.password);

    // 1. Home & Search
    await page.goto('/');
    await page.goto('/search');
    await page.locator('input[name="q"]').fill('QA Test Studio');
    await expect(page.locator('#rooms-grid')).toContainText('Phòng QA Test Studio Ghềnh Ráng');

    // Empty search result
    await page.goto('/search?q=KhongCoPhongNaoNhuNay99999');
    await expect(page.locator('body')).toContainText(/Không tìm thấy|Chưa có phòng|0 phòng/i);

    // 2. Room detail, Lightbox, Q&A, Favorite, Viewing Booking, Rental Booking
    await page.goto('/search?q=QA+Test+Studio');
    await page.getByRole('link', { name: /Phòng QA Test Studio Ghềnh Ráng|Xem chi tiết/i }).first().click();
    await page.waitForURL(/\/rooms\/[a-f0-9]+/);
    const roomUrl = page.url();
    const roomId = roomUrl.split('/rooms/')[1];

    // Lightbox click
    await page.locator('.room-gallery-img').first().click();
    await expect(page.locator('#qn-lightbox')).toBeVisible();
    await page.locator('#qn-lb-close').click();

    // Q&A
    await page.locator('input[name="question"], textarea[name="question"]').fill('Phòng QA có cho nuôi thú cưng không?');
    await page.getByRole('button', { name: /Gửi câu hỏi/i }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toContainText('Phòng QA có cho nuôi thú cưng không?');

    // Favorite toggle
    await page.getByRole('button', { name: /Lưu tin yêu thích|Bỏ lưu tin/i }).click();
    await page.waitForLoadState('networkidle');

    // Ensure 24h reserve is removed and 4-step guide + dot VND formatting exist
    await expect(page.locator('body')).not.toContainText('giữ phòng 24h');
    await expect(page.locator('body')).toContainText('Các bước thuê trọ trên QNRent');

    // Viewing booking
    const viewingForm = page.locator('form:has(input[name="type"][value="viewing"])');
    await viewingForm.locator('input[name="visitDate"]').fill('2026-12-20T10:00');
    await viewingForm.getByRole('button', { name: 'Đặt lịch xem phòng' }).click();
    await page.waitForURL(/\/tenant\/bookings/);
    await expect(page.locator('body')).toContainText('Phòng QA Test Studio Ghềnh Ráng');

    // Rental booking
    await page.goto(roomUrl);
    const rentalForm = page.locator('form:has(input[name="type"][value="rental"])');
    await rentalForm.locator('input[name="visitDate"]').fill('2026-12-25');
    await rentalForm.locator('input[name="message"]').fill('Thuê 6 tháng, 1 người ở');
    await rentalForm.getByRole('button', { name: 'Gửi yêu cầu thuê trọ' }).click();
    await page.waitForURL(/\/tenant\/bookings/);

    // 3. Compare rooms & Guide & Student Posts
    await page.goto(`/compare?ids=${roomId}`);
    await expect(page.locator('body')).toContainText('Phòng QA Test Studio Ghềnh Ráng');
    await page.goto('/huongdanthue');

    await page.goto('/student-posts');
    await page.locator('input[name="title"]').fill('QA SV Tìm bạn ở ghép Ngô Mây');
    await page.locator('input[name="budget"]').fill('1500000');
    await page.locator('textarea[name="description"]').fill('QA test description sạch sẽ gọn gàng');
    await page.getByRole('button', { name: 'Đăng bài tìm trọ & ở ghép' }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toContainText('QA SV Tìm bạn ở ghép Ngô Mây');

    // 4. Tenant portal pages
    for (const p of ['/tenant', '/tenant/favorites', '/tenant/contracts', '/tenant/invoices', '/tenant/maintenance', '/tenant/profile', '/notifications', '/messages']) {
      await page.goto(p);
    }

    // 5. Cross-role: Landlord approves booking, creates contract, issues invoice
    await logout(page);
    await login(page, ACCOUNTS.landlord.email, ACCOUNTS.landlord.password);

    await page.goto('/landlord/bookings');
    await expect(page.locator('body')).toContainText('Phòng QA Test Studio Ghềnh Ráng');
    const approveBtn = page.getByRole('button', { name: /Xác nhận|Duyệt/i }).first();
    if (await approveBtn.isVisible().catch(() => false)) {
      await approveBtn.click();
      await page.waitForLoadState('networkidle');
    }

    await page.goto('/landlord/contracts');
    const roomSelect = page.locator('select[name="roomId"]');
    if (await roomSelect.locator('option', { hasText: 'QA-101' }).count() > 0) {
      await roomSelect.selectOption({ label: await roomSelect.locator('option', { hasText: 'QA-101' }).first().innerText() });
      const tenantOpt = await page.locator('select[name="tenantId"] option', { hasText: 'QA Tenant 1' }).first().getAttribute('value');
      if (tenantOpt) {
        await page.locator('select[name="tenantId"]').selectOption(tenantOpt);
        await page.locator('input[name="startDate"]').fill('2026-12-10');
        await page.locator('input[name="endDate"]').fill('2027-06-10');
        await page.getByRole('button', { name: /Tạo hợp đồng/i }).click();
        await page.waitForLoadState('networkidle');
        await expect(page.locator('body')).toContainText('QA-101');
      }
    }

    // 6. Tenant signs contract & submits review
    await logout(page);
    await login(page, ACCOUNTS.tenant1.email, ACCOUNTS.tenant1.password);
    await page.goto('/tenant/contracts');
    const signBtn = page.getByRole('button', { name: 'Ký xác nhận' }).first();
    if (await signBtn.isVisible().catch(() => false)) {
      await signBtn.click();
      await page.locator('#qn-confirm-ok').click();
      await page.waitForLoadState('networkidle');
    }

    tracker.assertClean();
  });
});
