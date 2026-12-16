(() => {
  const demoMode = new URLSearchParams(location.search).get('demo') === '1';
  const client = window.supabaseClient;
  const authStatus = document.querySelector('#parentAuthStatus');
  const roleRoutes = { teacher: './teacher.html', student: './student.html', admin: './admin.html' };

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
  document.querySelector('[data-scroll="parentNotifications"]').addEventListener('click', () => {
    selectView('overview');
    document.querySelector('#parentNotifications').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  document.querySelector('#parentDate').textContent = new Intl.DateTimeFormat('th-TH', { dateStyle: 'full' }).format(new Date());

  document.querySelector('#parentChatForm').addEventListener('submit', event => {
    event.preventDefault();
    const input = document.querySelector('#parentChatInput');
    const text = input.value.trim();
    if (!text) return;
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble parent-bubble';
    const message = document.createElement('p');
    message.textContent = text;
    const time = document.createElement('time');
    time.textContent = new Intl.DateTimeFormat('th-TH', { hour: '2-digit', minute: '2-digit' }).format(new Date());
    bubble.append(message, time);
    document.querySelector('#parentChatHistory').append(bubble);
    document.querySelector('#parentChatHistory').scrollTop = document.querySelector('#parentChatHistory').scrollHeight;
    input.value = '';
    authStatus.textContent = 'ข้อความนี้แสดงเฉพาะตัวอย่างใน browser และไม่ได้ส่งถึงครู';
  });

  document.querySelector('#parentLogout').addEventListener('click', async () => {
    if (!demoMode && client) await client.auth.signOut();
    location.replace('./login.html');
  });

  async function authorize() {
    if (demoMode) {
      document.querySelector('#parentDemoBanner').hidden = false;
      authStatus.textContent = 'ดูตัวอย่างโดยไม่เชื่อมต่อฐานข้อมูล';
      return;
    }
    if (!client) { location.replace('./login.html?role=parent'); return; }
    try {
      const { data: { user }, error } = await client.auth.getUser();
      if (error || !user) { location.replace('./login.html?role=parent'); return; }
      const role = user.app_metadata?.role;
      if (role !== 'parent') {
        if (roleRoutes[role]) location.replace(roleRoutes[role]);
        else { await client.auth.signOut(); location.replace('./login.html'); }
        return;
      }
      document.querySelector('#parentDemoBanner').textContent = 'ข้อมูลบนหน้าตัวอย่างนี้เป็นข้อมูลสมมติ';
      document.querySelector('#parentDemoBanner').hidden = false;
      authStatus.textContent = `เข้าสู่ระบบแล้ว · ${user.email || ''}`;
    } catch { location.replace('./login.html?role=parent'); }
  }
  authorize();
})();
