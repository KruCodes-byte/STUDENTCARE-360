(() => {
  const nav = document.querySelector('.nav');
  const menuButton = document.querySelector('.mobile-menu');
  menuButton?.addEventListener('click', () => {
    const opened = nav.classList.toggle('mobile-open');
    menuButton.setAttribute('aria-expanded', String(opened));
    menuButton.setAttribute('aria-label', opened ? 'ปิดเมนู' : 'เปิดเมนู');
  });
  nav?.querySelectorAll('.links a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('mobile-open');
    menuButton?.setAttribute('aria-expanded', 'false');
  }));
})();
