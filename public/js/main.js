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
  modal.style.cssText = 'display:none; position:fixed; inset:0; z-index:9999; background:rgba(11,25,44,0.55); align-items:center; justify-content:center; padding:16px;';
  modal.innerHTML = `
    <div style="background:#fff; border-radius:12px; max-width:380px; width:100%; padding:20px; box-shadow:0 10px 25px rgba(0,0,0,0.18);">
      <div style="font-weight:700; font-size:15px; color:#0B192C; margin-bottom:8px;">Xác nhận thao tác</div>
      <div id="qn-confirm-msg" style="font-size:13px; color:#4B5563; line-height:1.5; margin-bottom:18px;"></div>
      <div style="display:flex; justify-content:flex-end; gap:8px;">
        <button type="button" id="qn-confirm-cancel" style="padding:7px 14px; border-radius:8px; border:1px solid #D1D5DB; background:#fff; color:#374151; font-size:13px; cursor:pointer;">Hủy</button>
        <button type="button" id="qn-confirm-ok" style="padding:7px 16px; border-radius:8px; border:none; background:#0B192C; color:#fff; font-size:13px; font-weight:600; cursor:pointer;">Đồng ý</button>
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
