(() => {
  const demoMode = new URLSearchParams(location.search).get('demo') === '1';
  const client = window.supabaseClient;
  const authStatus = document.querySelector('#teacherAuthStatus');
  const roleRoutes = { student: './student.html', parent: './parent.html', admin: './admin.html' };

  function selectView(name) {
    const active = document.querySelector(`[data-view="${CSS.escape(name)}"]`);
    if (!active) return;
    document.querySelectorAll('[data-view]').forEach(view => { view.hidden = view !== active; });
    document.querySelectorAll('[data-view-target]').forEach(button => {
      const selected = button.dataset.viewTarget === name;
      button.classList.toggle('is-active', selected);
      if (selected) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    active.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  document.querySelectorAll('[data-view-target]').forEach(button => button.addEventListener('click', () => selectView(button.dataset.viewTarget)));
  document.querySelectorAll('[data-open-view]').forEach(button => button.addEventListener('click', () => selectView(button.dataset.openView)));
  document.querySelector('[data-scroll="teacherNotifications"]').addEventListener('click', () => document.querySelector('#teacherNotifications').scrollIntoView({ behavior: 'smooth', block: 'center' }));
  document.querySelector('#teacherDate').textContent = new Intl.DateTimeFormat('th-TH', { dateStyle: 'full' }).format(new Date());

  document.querySelector('#teacherLeaveForm').addEventListener('submit', event => {
    event.preventDefault();
    document.querySelector('#teacherLeaveStatus').textContent = 'โหมดตัวอย่าง: ยังไม่ได้ส่งคำขอลาหรือบันทึกข้อมูล';
    event.currentTarget.reset();
  });
  document.querySelectorAll('.teacher-info-grid button:not([data-open-view])').forEach(button => button.addEventListener('click', () => {
    authStatus.textContent = 'โหมดตัวอย่าง: รายการนี้ยังไม่ได้เชื่อมระบบ';
    window.setTimeout(() => { authStatus.textContent = ''; }, 2600);
  }));
  document.querySelector('#teacherLogout').addEventListener('click', async () => {
    if (!demoMode && client) await client.auth.signOut();
    location.replace('./login.html');
  });

  async function authorize() {
    if (demoMode) {
      document.querySelector('#teacherDemoBanner').hidden = false;
      authStatus.textContent = 'ดูตัวอย่างโดยไม่เชื่อมต่อฐานข้อมูล';
      return;
    }
    if (!client) { location.replace('./login.html?role=teacher'); return; }
    try {
      const { data: { user }, error } = await client.auth.getUser();
      if (error || !user) { location.replace('./login.html?role=teacher'); return; }
      const role = user.app_metadata?.role;
      if (role !== 'teacher') {
        if (roleRoutes[role]) location.replace(roleRoutes[role]);
        else { await client.auth.signOut(); location.replace('./login.html'); }
        return;
      }
      document.querySelector('#teacherDemoBanner').textContent = 'ข้อมูลบนหน้าตัวอย่างนี้เป็นข้อมูลสมมติ';
      document.querySelector('#teacherDemoBanner').hidden = false;
      authStatus.textContent = `เข้าสู่ระบบแล้ว · ${user.email || ''}`;
    } catch { location.replace('./login.html?role=teacher'); }
  }
  authorize();
})();
