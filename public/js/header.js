document.addEventListener('DOMContentLoaded', () => {
  const trigger = document.getElementById('qn-account-trigger');
  const dropdown = document.getElementById('qn-account-dropdown');
  if (trigger && dropdown) {
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = dropdown.classList.toggle('open');
      trigger.setAttribute('aria-expanded', String(isOpen));
    });
    document.addEventListener('click', () => {
      dropdown.classList.remove('open');
      trigger.setAttribute('aria-expanded', 'false');
    });
  }

  const mobileBtn = document.getElementById('qn-mobile-toggle');
  const mobileDrawer = document.getElementById('qn-mobile-drawer');
  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener('click', () => {
      const isOpen = mobileDrawer.classList.toggle('open');
      mobileBtn.setAttribute('aria-expanded', String(isOpen));
      mobileBtn.textContent = isOpen ? 'Đóng' : 'Danh mục';
    });
  }
});
