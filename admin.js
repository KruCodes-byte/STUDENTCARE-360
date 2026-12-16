(() => {
  const client = window.supabaseClient;
  const demoMode = new URLSearchParams(location.search).get('demo') === '1' && Boolean(window.STUDENTCARE_DEMO);
  const status = document.querySelector('#adminStatus');
  const roleNames = { teacher: 'ครู', student: 'นักเรียน', parent: 'ผู้ปกครอง' };
  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const setMessage = (element, text, isError = false) => {
    element.textContent = text;
    element.dataset.error = String(isError);
  };

  document.querySelectorAll('[data-tab]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('[data-tab]').forEach(tab => tab.setAttribute('aria-selected', String(tab === button)));
    document.querySelectorAll('[data-panel]').forEach(panel => { panel.hidden = panel.dataset.panel !== button.dataset.tab; });
  }));

  document.querySelector('#adminSignOut').addEventListener('click', async event => {
    event.currentTarget.disabled = true;
    await client?.auth.signOut();
    location.replace('./login.html');
  });
  document.querySelector('#resetDemoData').addEventListener('click', () => {
    if (!demoMode) return;
    window.STUDENTCARE_DEMO.reset();
    setMessage(newsMessage, 'คืนค่าข่าวตัวอย่างแล้ว');
    setMessage(accountMessage, 'คืนค่ารายชื่อตัวอย่างแล้ว');
    loadArticles();
    loadAccounts();
  });

  async function authorize() {
    if (demoMode) {
      status.textContent = 'กำลังดูตัวอย่าง · ไม่มีการเข้าสู่ระบบหรือเชื่อมต่อฐานข้อมูล';
      document.querySelector('#adminDemoBanner').hidden = false;
      document.querySelector('#demoPasswordNote').hidden = false;
      document.documentElement.classList.add('auth-ready');
      await Promise.all([loadArticles(), loadAccounts()]);
      return true;
    }
    if (!client) {
      status.textContent = 'Supabase ไม่พร้อมใช้งาน';
      document.documentElement.classList.add('auth-ready');
      return false;
    }
    try {
      const { data: { user }, error } = await client.auth.getUser();
      if (error || !user) {
        location.replace('./login.html?role=admin');
        return false;
      }
      const role = user.app_metadata?.role;
      if (role !== 'admin') {
        const routes = { teacher: 'teacher.html', student: 'student.html', parent: 'parent.html' };
        if (routes[role]) location.replace(`./${routes[role]}`);
        else {
          await client.auth.signOut();
          location.replace('./login.html');
        }
        return false;
      }
      status.textContent = `เข้าสู่ระบบในบทบาทผู้ดูแลระบบ · ${user.email || ''}`;
      document.documentElement.classList.add('auth-ready');
      await Promise.all([loadArticles(), loadAccounts()]);
      return true;
    } catch (error) {
      console.error('Admin authorization failed:', error);
      status.textContent = 'ตรวจสอบสิทธิ์ไม่สำเร็จ กรุณาลองใหม่';
      document.documentElement.classList.add('auth-ready');
      return false;
    }
  }

  const newsForm = document.querySelector('#newsForm');
  const newsMessage = document.querySelector('#newsFormMessage');
  const newsList = document.querySelector('#adminNewsList');
  const newsCount = document.querySelector('#newsCount');

  function resetArticleForm() {
    newsForm.reset();
    document.querySelector('#articleId').value = '';
    document.querySelector('#saveArticle').textContent = 'เพิ่มข่าว';
    document.querySelector('#cancelArticleEdit').hidden = true;
  }

  async function loadArticles() {
    const result = demoMode
      ? { data: window.STUDENTCARE_DEMO.articles(), error: null }
      : await client.from('news_articles').select('*').order('updated_at', { ascending: false });
    const { data, error } = result;
    if (error) {
      newsList.replaceChildren(node('p', 'admin-empty', 'โหลดข่าวไม่สำเร็จ กรุณาตรวจสอบ migration และสิทธิ์ฐานข้อมูล'));
      return;
    }
    newsCount.textContent = `${data.length} รายการ`;
    newsList.replaceChildren();
    if (!data.length) {
      newsList.append(node('p', 'admin-empty', 'ยังไม่มีข่าว เพิ่มข่าวได้จากแบบฟอร์มด้านบน'));
      return;
    }
    data.forEach(article => {
      const row = node('article', 'admin-record');
      const copy = node('div');
      const heading = node('h3', '', article.title);
      heading.append(node('span', `admin-badge${article.is_published ? ' is-published' : ''}`, article.is_published ? 'เผยแพร่' : 'ฉบับร่าง'));
      copy.append(heading, node('p', '', `${article.category} · ${new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium' }).format(new Date(article.updated_at))}`));
      const actions = node('div', 'admin-record-actions');
      const edit = node('button', '', 'แก้ไข');
      edit.type = 'button';
      edit.addEventListener('click', () => {
        document.querySelector('#articleId').value = article.id;
        document.querySelector('#articleTitle').value = article.title;
        document.querySelector('#articleCategory').value = article.category;
        document.querySelector('#articleSummary').value = article.summary || '';
        document.querySelector('#articleContent').value = article.content || '';
        document.querySelector('#articleImage').value = article.image_url || '';
        document.querySelector('#articlePublished').checked = article.is_published;
        document.querySelector('#saveArticle').textContent = 'บันทึกการแก้ไข';
        document.querySelector('#cancelArticleEdit').hidden = false;
        newsForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      const remove = node('button', '', 'ลบ');
      remove.type = 'button';
      remove.dataset.delete = '';
      remove.addEventListener('click', async () => {
        if (!confirm(`ลบข่าว “${article.title}” ใช่หรือไม่?`)) return;
        remove.disabled = true;
        const deleteError = demoMode
          ? (window.STUDENTCARE_DEMO.deleteArticle(article.id), null)
          : (await client.from('news_articles').delete().eq('id', article.id)).error;
        if (deleteError) {
          setMessage(newsMessage, 'ลบข่าวไม่สำเร็จ', true);
          remove.disabled = false;
          return;
        }
        setMessage(newsMessage, 'ลบข่าวแล้ว');
        await loadArticles();
      });
      actions.append(edit, remove);
      row.append(copy, actions);
      newsList.append(row);
    });
  }

  newsForm.addEventListener('submit', async event => {
    event.preventDefault();
    const save = document.querySelector('#saveArticle');
    const id = document.querySelector('#articleId').value;
    const payload = {
      title: document.querySelector('#articleTitle').value.trim(),
      category: document.querySelector('#articleCategory').value.trim(),
      summary: document.querySelector('#articleSummary').value.trim(),
      content: document.querySelector('#articleContent').value.trim(),
      image_url: document.querySelector('#articleImage').value.trim() || null,
      is_published: document.querySelector('#articlePublished').checked,
    };
    save.disabled = true;
    setMessage(newsMessage, 'กำลังบันทึก…');
    try {
      let error;
      if (demoMode) {
        window.STUDENTCARE_DEMO.saveArticle(payload, id);
      } else {
        const query = id
          ? client.from('news_articles').update(payload).eq('id', id)
          : client.from('news_articles').insert(payload);
        ({ error } = await query);
      }
      if (error) throw error;
      resetArticleForm();
      setMessage(newsMessage, id ? 'บันทึกการแก้ไขแล้ว' : 'เพิ่มข่าวแล้ว');
      await loadArticles();
    } catch (error) {
      console.error('Could not save news article:', error.message);
      setMessage(newsMessage, 'บันทึกไม่สำเร็จ กรุณาตรวจข้อมูลและสิทธิ์ฐานข้อมูล', true);
    } finally {
      save.disabled = false;
    }
  });
  document.querySelector('#cancelArticleEdit').addEventListener('click', resetArticleForm);

  const accountForm = document.querySelector('#accountForm');
  const accountMessage = document.querySelector('#accountFormMessage');
  const accountList = document.querySelector('#adminAccountList');
  const accountCount = document.querySelector('#accountCount');

  async function userAction(body) {
    if (demoMode) {
      if (body.action === 'list') return { accounts: window.STUDENTCARE_DEMO.accounts() };
      if (body.action === 'create') return { account: window.STUDENTCARE_DEMO.addAccount(body) };
      if (body.action === 'delete') { window.STUDENTCARE_DEMO.deleteAccount(body.user_id); return { ok: true }; }
    }
    const { data, error } = await client.functions.invoke('admin-users', { body });
    if (error) {
      let message = 'คำขอจัดการบัญชีไม่สำเร็จ';
      try {
        const response = error.context;
        if (response?.json) {
          const payload = await response.json();
          if (payload.error) message = payload.error;
        }
      } catch { /* Use the generic message. */ }
      throw new Error(message);
    }
    return data;
  }

  async function loadAccounts() {
    try {
      const { accounts = [] } = await userAction({ action: 'list' });
      accountCount.textContent = `${accounts.length} บัญชี`;
      accountList.replaceChildren();
      if (!accounts.length) {
        accountList.append(node('p', 'admin-empty', 'ยังไม่มีบัญชีในรายการ'));
        return;
      }
      accounts.forEach(account => {
        const row = node('article', 'admin-record');
        const copy = node('div');
        copy.append(node('h3', '', account.display_name), node('p', '', `${account.username} · ${roleNames[account.role] || account.role}`));
        const actions = node('div', 'admin-record-actions');
        const remove = node('button', '', 'ลบบัญชี');
        remove.type = 'button';
        remove.dataset.delete = '';
        remove.addEventListener('click', async () => {
          if (!confirm(`ลบบัญชี ${account.display_name} (${account.username}) และยกเลิกการเข้าสู่ระบบใช่หรือไม่?`)) return;
          remove.disabled = true;
          try {
            await userAction({ action: 'delete', user_id: account.user_id });
            setMessage(accountMessage, 'ลบบัญชีแล้ว');
            await loadAccounts();
          } catch (error) {
            setMessage(accountMessage, error.message, true);
            remove.disabled = false;
          }
        });
        actions.append(remove);
        row.append(copy, actions);
        accountList.append(row);
      });
    } catch (error) {
      accountCount.textContent = '—';
      accountList.replaceChildren(node('p', 'admin-empty', `${error.message} · ตรวจสอบการ deploy ฟังก์ชัน admin-users`));
    }
  }

  accountForm.addEventListener('submit', async event => {
    event.preventDefault();
    const createButton = document.querySelector('#createAccount');
    const body = {
      action: 'create',
      username: document.querySelector('#accountUsername').value.trim(),
      display_name: document.querySelector('#accountName').value.trim(),
      role: document.querySelector('#accountRole').value,
      password: document.querySelector('#accountPassword').value,
    };
    createButton.disabled = true;
    setMessage(accountMessage, 'กำลังสร้างบัญชี…');
    try {
      await userAction(body);
      accountForm.reset();
      setMessage(accountMessage, demoMode ? 'เพิ่มรายชื่อแล้ว (ไม่ได้บันทึกรหัสผ่านในโหมดตัวอย่าง)' : 'สร้างบัญชีแล้ว');
      await loadAccounts();
    } catch (error) {
      setMessage(accountMessage, error.message, true);
    } finally {
      createButton.disabled = false;
    }
  });

  authorize();
})();
