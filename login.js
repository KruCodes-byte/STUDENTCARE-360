(() => {
  const roles = {
    teacher: { label: 'ครู', path: './teacher.html' },
    student: { label: 'นักเรียน', path: './student.html' },
    parent: { label: 'ผู้ปกครอง', path: './parent.html' },
    admin: { label: 'ผู้ดูแลระบบ', path: './admin.html' }
  };
  const buttons = [...document.querySelectorAll('[data-role]')];
  const form = document.querySelector('#loginForm');
  const message = document.querySelector('#loginMessage');
  const submit = document.querySelector('#loginSubmit');
  const client = window.supabaseClient;
  let selectedRole = '';

  function chooseRole(role) {
    selectedRole = roles[role] ? role : '';
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.role === selectedRole)));
    if (selectedRole === 'admin') {
      buttons.forEach(button => button.hidden = true);
      document.querySelector('.role-picker').hidden = true;
      document.querySelector('#loginTitle').textContent = 'เข้าสู่ระบบผู้ดูแล';
    }
  }

  const params = new URLSearchParams(location.search);
  const requestedRole = params.get('role');
  if (requestedRole === 'admin') chooseRole('admin');
  else if (roles[requestedRole]) chooseRole(requestedRole);

  buttons.forEach(button => button.addEventListener('click', () => chooseRole(button.dataset.role)));
  document.querySelector('#togglePassword').addEventListener('click', event => {
    const password = document.querySelector('#password');
    const visible = password.type === 'password';
    password.type = visible ? 'text' : 'password';
    event.currentTarget.textContent = visible ? 'ซ่อน' : 'แสดง';
    event.currentTarget.setAttribute('aria-label', visible ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน');
  });

  async function routeSignedInUser() {
    if (!client) return;
    const { data: { user } } = await client.auth.getUser();
    if (!user) return;
    const role = user.app_metadata?.role;
    if (roles[role]) location.replace(roles[role].path);
  }
  routeSignedInUser();

  form.addEventListener('submit', async event => {
    event.preventDefault();
    message.textContent = '';
    if (!selectedRole) {
      message.textContent = 'กรุณาเลือกประเภทผู้ใช้งาน';
      return;
    }
    if (!client) {
      message.textContent = 'เชื่อมต่อระบบเข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่ภายหลัง';
      return;
    }
    const username = document.querySelector('#username').value.trim();
    const password = document.querySelector('#password').value;
    if (!username || !password) {
      message.textContent = 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน';
      return;
    }

    submit.disabled = true;
    submit.textContent = 'กำลังเข้าสู่ระบบ…';
    try {
      const { data: tokens, error: functionError } = await client.functions.invoke('sign-in-username', {
        body: { username, password }
      });
      if (functionError || !tokens?.access_token || !tokens?.refresh_token) {
        message.textContent = 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';
      } else {
        const { data: sessionData, error: sessionError } = await client.auth.setSession({
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token
        });
        if (sessionError) throw sessionError;
        const actualRole = sessionData.user?.app_metadata?.role;
        if (actualRole !== selectedRole) {
          await client.auth.signOut();
          message.textContent = actualRole && roles[actualRole]
            ? `บัญชีนี้เป็น${roles[actualRole].label} กรุณาเลือกประเภทผู้ใช้งานให้ตรงกับบัญชี`
            : 'บัญชียังไม่ได้กำหนดบทบาท กรุณาติดต่อผู้ดูแลระบบ';
        } else {
          location.replace(roles[actualRole].path);
          return;
        }
      }
    } catch {
      message.textContent = 'เชื่อมต่อระบบไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่';
    }
    submit.disabled = false;
    submit.textContent = 'เข้าสู่ระบบ';
  });
})();
