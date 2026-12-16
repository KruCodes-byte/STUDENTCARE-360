(() => {
  const icons = {
    login: '<path d="M10 17l5-5-5-5M15 12H3"/><path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/>',
    logout: '<path d="M14 17l-5-5 5-5M9 12h12"/><path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/>',
    home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z"/>',
    grades: '<path d="M6 3h12a2 2 0 0 1 2 2v16H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z"/><path d="M7 3v18M11 8h5M11 12h5M11 16h3"/>',
    study: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M4 5.5v13M8 7h8M8 11h7"/>',
    exam: '<path d="M8 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3"/><path d="M9 2h6v4H9zM8 12h8M8 16h5"/>',
    classroom: '<path d="M3 4h18v14H3zM7 21h10M12 18v3"/><path d="M7 8h4v4H7zM14 8h3M14 11h3M7 15h10"/>',
    heart: '<path d="M20.8 8.7c0 5.1-8.8 11.2-8.8 11.2S3.2 13.8 3.2 8.7A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.8 2.3Z"/>',
    chat: '<path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.5 8.5 0 0 1-4-.9L3 20l1.3-4.1A7 7 0 0 1 4 12c0-4.1 3.6-7.5 8-7.5s8 3 8 7Z"/><path d="M8 12h.01M12 12h.01M16 12h.01"/>',
    activity: '<path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
    scholarship: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',
    bell: '<path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"/>',
    schedule: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    announcement: '<path d="M3 11v2a2 2 0 0 0 2 2h2l9 5V4l-9 5H5a2 2 0 0 0-2 2Z"/><path d="m7 15 2 6h4l-3-5M18 9l3-2M18 15l3 2"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/>',
    filter: '<path d="M4 5h16l-6.2 7.1v5.3l-3.6 1.8v-7.1z"/>',
    profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    arrowRight: '<path d="M4 12h16M13 5l7 7-7 7"/>',
    arrowLeft: '<path d="M20 12H4m7 7-7-7 7-7"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    userGroup: '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    leave: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h3M8 17h6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    document: '<path d="M6 3h9l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v5h5M8 12h8M8 16h8"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    warning: '<path d="M10.3 4.3 2.7 18a2 2 0 0 0 1.8 3h15a2 2 0 0 0 1.8-3L13.7 4.3a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    moodHappy: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
    moodNeutral: '<circle cx="12" cy="12" r="9"/><path d="M8 15h8M9 9h.01M15 9h.01"/>',
    moodWorried: '<circle cx="12" cy="12" r="9"/><path d="M8 17c1-2 2.3-3 4-3s3 1 4 3M9 9h.01M15 9h.01"/>',
    moodSad: '<circle cx="12" cy="12" r="9"/><path d="M8 17c1-2 2.3-3 4-3s3 1 4 3M9 9h.01M15 9h.01"/>',
    facebook: '<path d="M14 21v-8h3l.5-4H14V7c0-1.2.4-2 2-2h2V1.5C17.3 1.3 16.3 1.2 15 1.2 11.8 1.2 10 3.1 10 6.6V9H7v4h3v8h4Z"/>',
    video: '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    math: '<path d="M5 6h14M12 6v12M7 18h10"/>'
  };

  function render(element) {
    const name = element.dataset.icon;
    if (!icons[name]) return;
    element.classList.add('ui-icon');
    element.setAttribute('aria-hidden', 'true');
    element.innerHTML = `<svg viewBox="0 0 24 24" role="presentation" focusable="false">${icons[name]}</svg>`;
  }
  window.uiIcon = (name, className = '') => {
    const element = document.createElement('span');
    element.dataset.icon = name;
    if (className) element.className = className;
    render(element);
    return element;
  };
  window.renderUiIcons = (root = document) => root.querySelectorAll('[data-icon]').forEach(render);
  window.renderUiIcons();
})();
