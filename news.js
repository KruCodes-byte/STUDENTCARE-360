(() => {
  const client = window.supabaseClient;
  const categoryRoot = document.querySelector('#newsCategories');
  const featuredRoot = document.querySelector('#newsFeatured');
  const cardsRoot = document.querySelector('#pageItems');
  const paginationRoot = document.querySelector('#newsPagination');
  const searchForm = document.querySelector('#newsSearchForm');
  const searchInput = document.querySelector('#newsSearch');
  const sortSelect = document.querySelector('#newsSort');
  const dialog = document.querySelector('#newsDetail');
  const detailRoot = document.querySelector('#newsDetailBody');
  let articles = [];
  let activeCategory = '';
  let searchTerm = '';
  let page = 1;
  const pageSize = 6;

  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const safeImage = value => {
    if (!value) return '';
    try {
      const url = new URL(value, location.href);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch { return ''; }
  };
  const formatDate = value => value ? new Intl.DateTimeFormat('th-TH', { dateStyle: 'long' }).format(new Date(value)) : '';
  const empty = text => node('div', 'news-page-empty', text);

  function showArticle(article) {
    detailRoot.replaceChildren();
    if (safeImage(article.image_url)) {
      const image = node('img');
      image.src = safeImage(article.image_url);
      image.alt = '';
      detailRoot.append(image);
    }
    detailRoot.append(node('p', 'news-detail-category', article.category || 'ทั่วไป'));
    detailRoot.append(node('h2', '', article.title));
    detailRoot.append(node('p', 'news-detail-date', formatDate(article.published_at)));
    if (article.summary) detailRoot.append(node('p', 'news-detail-summary', article.summary));
    detailRoot.append(node('div', 'news-detail-content', article.content || ''));
    dialog.showModal();
  }

  function articleCard(article, featured = false) {
    const card = node('article', featured ? 'news-featured' : 'news-card');
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `อ่านข่าว ${article.title}`);
    const open = () => showArticle(article);
    card.addEventListener('click', open);
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
    });
    const media = node('div', featured ? 'news-featured-media' : 'news-card-media');
    const imageUrl = safeImage(article.image_url);
    if (imageUrl) {
      const image = node('img');
      image.src = imageUrl;
      image.alt = '';
      image.loading = 'lazy';
      media.append(image);
    }
    const category = node('span', 'news-category-pill', article.category || 'ทั่วไป');
    if (!featured) media.append(category);
    const copy = node('div', featured ? 'news-featured-copy' : 'news-card-copy');
    if (featured) copy.append(category);
    copy.append(node(featured ? 'h2' : 'h3', '', article.title));
    if (article.summary) copy.append(node('p', '', article.summary));
    copy.append(node('div', featured ? 'news-featured-meta' : 'news-card-meta', formatDate(article.published_at)));
    card.append(media, copy);
    if (featured) {
      const open = node('span', 'news-open');
      open.append(window.uiIcon('chevronRight'));
      card.append(open);
    }
    return card;
  }

  function renderCategories(items) {
    const counts = new Map();
    items.forEach(item => counts.set(item.category || 'ทั่วไป', (counts.get(item.category || 'ทั่วไป') || 0) + 1));
    categoryRoot.replaceChildren();
    const categories = ['', ...counts.keys()];
    categories.forEach(category => {
      const label = category || 'ข่าวทั้งหมด';
      const button = node('button', 'news-category');
      button.type = 'button';
      button.setAttribute('aria-pressed', String(activeCategory === category));
      button.append(window.uiIcon(category ? 'document' : 'classroom', 'news-category-icon'));
      button.append(node('span', '', label));
      button.append(node('span', 'news-category-count', category ? String(counts.get(category)) : String(items.length)));
      button.addEventListener('click', () => { activeCategory = category; page = 1; renderCategories(articles); render(); });
      categoryRoot.append(button);
    });
  }

  function renderPagination(totalPages) {
    paginationRoot.replaceChildren();
    if (totalPages < 2) return;
    const addButton = (label, target, disabled = false, current = false) => {
      const button = node('button', 'news-page-button');
      button.type = 'button';
      if (label === '‹') button.append(window.uiIcon('chevronLeft'));
      else if (label === '›') button.append(window.uiIcon('chevronRight'));
      else button.textContent = label;
      button.disabled = disabled;
      if (current) button.setAttribute('aria-current', 'page');
      button.addEventListener('click', () => { page = target; render(); });
      paginationRoot.append(button);
    };
    addButton('‹', page - 1, page === 1);
    for (let index = 1; index <= totalPages; index += 1) addButton(String(index), index, false, index === page);
    addButton('›', page + 1, page === totalPages);
  }

  function render() {
    const filtered = articles.filter(article => {
      const categoryMatches = !activeCategory || (article.category || 'ทั่วไป') === activeCategory;
      const haystack = `${article.title} ${article.summary} ${article.content} ${article.category}`.toLocaleLowerCase('th');
      return categoryMatches && haystack.includes(searchTerm.toLocaleLowerCase('th'));
    });
    const order = sortSelect.value;
    filtered.sort((a, b) => order === 'title'
      ? a.title.localeCompare(b.title, 'th')
      : order === 'oldest'
        ? new Date(a.published_at) - new Date(b.published_at)
        : new Date(b.published_at) - new Date(a.published_at));

    featuredRoot.replaceChildren();
    cardsRoot.replaceChildren();
    if (!filtered.length) {
      featuredRoot.append(empty('ยังไม่มีข่าวสารที่ตรงกับการค้นหา'));
      paginationRoot.replaceChildren();
      return;
    }
    const featured = filtered[0];
    featuredRoot.append(articleCard(featured, true));
    const rest = filtered.slice(1);
    const totalPages = Math.max(1, Math.ceil(rest.length / pageSize));
    page = Math.min(page, totalPages);
    const start = (page - 1) * pageSize;
    const visible = rest.slice(start, start + pageSize);
    if (visible.length) visible.forEach(article => cardsRoot.append(articleCard(article)));
    else if (rest.length) cardsRoot.append(empty('ไม่มีข่าวในหน้านี้'));
    renderPagination(totalPages);
  }

  function loadDemoNews() {
    const demo = window.STUDENTCARE_DEMO;
    if (!demo) return false;
    document.querySelector('#demoDataNotice').hidden = false;
    articles = demo.articles(true);
    renderCategories(articles);
    render();
    return true;
  }

  searchForm.addEventListener('submit', event => {
    event.preventDefault();
    searchTerm = searchInput.value.trim();
    page = 1;
    render();
  });
  sortSelect.addEventListener('change', () => { page = 1; render(); });
  document.querySelector('#closeNewsDetail').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

  async function loadNews() {
    if (!client) {
      if (!loadDemoNews()) {
        categoryRoot.replaceChildren(empty('เชื่อมต่อ Supabase ไม่สำเร็จ'));
        featuredRoot.replaceChildren(empty('ไม่สามารถโหลดข่าวสารได้'));
        cardsRoot.replaceChildren();
      }
      return;
    }
    if (new URLSearchParams(location.search).get('demo') === '1' && loadDemoNews()) return;
    const { data, error } = await client.from('news_articles')
      .select('id,title,summary,content,category,image_url,published_at')
      .eq('is_published', true)
      .order('published_at', { ascending: false });
    if (error) {
      console.error('Could not load published news:', error.message);
      if (!loadDemoNews()) {
        categoryRoot.replaceChildren(empty('โหลดหมวดหมู่ไม่สำเร็จ'));
        featuredRoot.replaceChildren(empty('โหลดข่าวสารไม่สำเร็จ กรุณาตรวจสอบการตั้งค่าฐานข้อมูล'));
        cardsRoot.replaceChildren();
      }
      return;
    }
    document.querySelector('#demoDataNotice').hidden = true;
    articles = data || [];
    renderCategories(articles);
    render();
  }
  loadNews();
})();
