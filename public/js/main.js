document.addEventListener('DOMContentLoaded', () => {
  // Subtle scroll reveal
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    reveals.forEach(el => observer.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('visible'));
  }

  // Confirm important actions with custom QNRent modal
  let pendingForm = null;
  const modal = document.createElement('div');
  modal.id = 'qn-confirm-modal';
  modal.style.cssText = 'display:none; position:fixed; inset:0; z-index:9999; background:rgba(15,35,46,0.55); backdrop-filter:blur(4px); align-items:center; justify-content:center; padding:16px;';
  modal.innerHTML = `
    <div style="background:#FFFFFF; border:1px solid #D5E0E8; border-radius:6px; max-width:400px; width:100%; padding:24px; box-shadow:0 16px 32px -8px rgba(15,35,46,0.22);">
      <div style="font-weight:700; font-size:16px; color:#0F232E; margin-bottom:8px;">Xác nhận thao tác</div>
      <div id="qn-confirm-msg" style="font-size:14px; color:#475D6B; line-height:1.55; margin-bottom:20px;"></div>
      <div style="display:flex; justify-content:flex-end; gap:10px;">
        <button type="button" id="qn-confirm-cancel" style="min-height:44px; padding:0 16px; border-radius:4px; border:1px solid #D5E0E8; background:#FFFFFF; color:#0F232E; font-size:14px; font-weight:600; cursor:pointer;">Hủy</button>
        <button type="button" id="qn-confirm-ok" style="min-height:44px; padding:0 18px; border-radius:4px; border:none; background:#0E4D64; color:#FFFFFF; font-size:14px; font-weight:600; cursor:pointer;">Đồng ý</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  const msgEl = document.getElementById('qn-confirm-msg');
  document.getElementById('qn-confirm-cancel').onclick = () => { modal.style.display = 'none'; pendingForm = null; };
  document.getElementById('qn-confirm-ok').onclick = () => {
    modal.style.display = 'none';
    if (pendingForm) {
      const f = pendingForm;
      pendingForm = null;
      f.submit();
    }
  };
  modal.addEventListener('click', (e) => { if (e.target === modal) { modal.style.display = 'none'; pendingForm = null; } });

  document.querySelectorAll('[data-confirm]').forEach(form => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      pendingForm = form;
      msgEl.textContent = form.getAttribute('data-confirm') || 'Bạn có chắc chắn muốn thực hiện thao tác này?';
      modal.style.display = 'flex';
    });
  });
});
