(() => {
  const form = document.querySelector('#contactForm');
  const status = document.querySelector('#contactFormStatus');
  form?.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    status.textContent = 'แบบฟอร์มตัวอย่างยังไม่ส่งข้อมูล กรุณาติดต่อทีมงานผ่านช่องทางของโรงเรียน';
    form.reset();
  });
})();
