(() => {
  const client = window.supabaseClient;
  const requiredRole = document.body.dataset.requiredRole;
  const roleLabels = { teacher: 'ครู', student: 'นักเรียน', parent: 'ผู้ปกครอง', admin: 'ผู้ดูแลระบบ' };
  const destination = { teacher: './teacher.html', student: './student.html', parent: './parent.html', admin: './admin.html' };
  const status = document.querySelector('[data-auth-status]');

  async function protectPage() {
    if (!client) {
      if (status) status.textContent = 'ไม่สามารถเชื่อมต่อระบบเข้าสู่ระบบได้';
      return;
    }
    const { data: { user }, error } = await client.auth.getUser();
    if (error || !user) {
      location.replace(`./login.html?role=${encodeURIComponent(requiredRole)}`);
      return;
    }
    const role = user.app_metadata?.role;
    if (role !== requiredRole) {
      if (role && destination[role]) location.replace(destination[role]);
      else {
        await client.auth.signOut();
        location.replace('./login.html');
      }
      return;
    }
    if (status) status.textContent = `เข้าสู่ระบบในบทบาท${roleLabels[role]}แล้ว`;
    document.querySelectorAll('[data-user-email]').forEach(node => node.textContent = user.email || '');
    document.querySelectorAll('[data-sign-out]').forEach(button => {
      button.addEventListener('click', async () => {
        button.disabled = true;
        await client.auth.signOut();
        location.replace('./login.html');
      });
    });
    document.documentElement.classList.add('auth-ready');
  }
  protectPage();
})();
