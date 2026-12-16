(() => {
  const storageKey = 'studentcare360-demo-v1';
  const seed = {
    articles: [
      { id: 'demo-news-1', title: 'เปิดระบบติดตามดูแลผู้เรียน STUDENTCARE 360°', category: 'ประกาศ', summary: 'ระบบดิจิทัลสำหรับเชื่อมโยงข้อมูลและช่วยให้ครูดูแลผู้เรียนได้อย่างรอบด้าน', content: 'ยินดีต้อนรับสู่ STUDENTCARE 360° พื้นที่สำหรับติดตามข้อมูลการมาเรียน ผลสัมฤทธิ์ พฤติกรรมการส่งงาน และความต้องการความช่วยเหลือของผู้เรียน\n\nข้อมูลนี้เป็นตัวอย่างสำหรับแสดงรูปแบบข่าวสารเท่านั้น', image_url: '', published_at: '2026-12-10T09:00:00.000Z', is_published: true, created_at: '2026-12-10T09:00:00.000Z', updated_at: '2026-12-10T09:00:00.000Z' },
      { id: 'demo-news-2', title: 'แจ้งกำหนดการประชุมผู้ปกครองภาคเรียนใหม่', category: 'กิจกรรม', summary: 'โรงเรียนขอเชิญผู้ปกครองร่วมรับฟังข้อมูลการเรียนและแนวทางการดูแลนักเรียน', content: 'กำหนดการประชุมผู้ปกครองประจำภาคเรียน\n\nวันและเวลาจริงจะแจ้งให้ทราบอีกครั้ง ตัวอย่างนี้ใช้สำหรับแสดงรูปแบบข่าวสารในหน้าเว็บไซต์', image_url: '', published_at: '2026-12-08T03:00:00.000Z', is_published: true, created_at: '2026-12-08T03:00:00.000Z', updated_at: '2026-12-08T03:00:00.000Z' },
      { id: 'demo-news-3', title: 'เปิดรับข้อเสนอแนะเพื่อพัฒนาระบบดูแลผู้เรียน', category: 'ประชาสัมพันธ์', summary: 'ครู นักเรียน และผู้ปกครองสามารถส่งข้อเสนอแนะเพื่อพัฒนาการใช้งาน', content: 'ทีมงานยินดีรับฟังข้อเสนอแนะเกี่ยวกับการดูแลและติดตามผู้เรียน เพื่อนำไปพัฒนาระบบให้ตอบโจทย์การใช้งานจริง', image_url: '', published_at: '2026-12-05T04:00:00.000Z', is_published: true, created_at: '2026-12-05T04:00:00.000Z', updated_at: '2026-12-05T04:00:00.000Z' },
      { id: 'demo-news-4', title: 'ตัวอย่างประกาศฉบับร่าง', category: 'ประกาศ', summary: 'รายการนี้เป็นฉบับร่างและยังไม่แสดงบนหน้าข่าวสารสาธารณะ', content: 'ใช้สำหรับสาธิตสถานะฉบับร่างในหน้า Admin', image_url: '', published_at: '2026-12-04T04:00:00.000Z', is_published: false, created_at: '2026-12-04T04:00:00.000Z', updated_at: '2026-12-04T04:00:00.000Z' }
    ],
    accounts: [
      { user_id: 'demo-user-teacher', username: 'teacher01', display_name: 'ครูตัวอย่าง', role: 'teacher' },
      { user_id: 'demo-user-student', username: 'student01', display_name: 'นักเรียนตัวอย่าง', role: 'student' },
      { user_id: 'demo-user-parent', username: 'parent01', display_name: 'ผู้ปกครองตัวอย่าง', role: 'parent' }
    ]
  };

  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (saved && Array.isArray(saved.articles) && Array.isArray(saved.accounts)) return saved;
    } catch { /* Seed fresh local demo data. */ }
    localStorage.setItem(storageKey, JSON.stringify(seed));
    return structuredClone(seed);
  }
  function write(state) { localStorage.setItem(storageKey, JSON.stringify(state)); }

  window.STUDENTCARE_DEMO = {
    storageKey,
    articles(publishedOnly = false) {
      return read().articles.filter(item => !publishedOnly || item.is_published)
        .sort((a, b) => new Date(b.published_at) - new Date(a.published_at));
    },
    saveArticle(values, id = '') {
      const state = read();
      const now = new Date().toISOString();
      if (id) {
        const index = state.articles.findIndex(article => article.id === id);
        if (index < 0) throw new Error('ไม่พบข่าวที่ต้องการแก้ไข');
        state.articles[index] = { ...state.articles[index], ...values, updated_at: now };
      } else {
        state.articles.unshift({ id: `demo-news-${crypto.randomUUID()}`, ...values, published_at: now, created_at: now, updated_at: now });
      }
      write(state);
    },
    deleteArticle(id) {
      const state = read();
      state.articles = state.articles.filter(article => article.id !== id);
      write(state);
    },
    accounts() { return read().accounts; },
    addAccount({ username, display_name, role }) {
      const state = read();
      const normalized = username.trim().toLowerCase();
      if (state.accounts.some(account => account.username === normalized)) throw new Error('ชื่อผู้ใช้นี้มีอยู่แล้ว');
      const account = { user_id: `demo-user-${crypto.randomUUID()}`, username: normalized, display_name: display_name.trim(), role };
      state.accounts.push(account);
      write(state);
      return account;
    },
    deleteAccount(id) {
      const state = read();
      state.accounts = state.accounts.filter(account => account.user_id !== id);
      write(state);
    },
    reset() { localStorage.removeItem(storageKey); return read(); }
  };
})();
