(() => {
  const demoMode = new URLSearchParams(location.search).get('demo') === '1';
  const client = window.supabaseClient;
  const authStatus = document.querySelector('#studentAuthStatus');
  const demoBanner = document.querySelector('#studentDemoBanner');
  const routes = { teacher: './teacher.html', student: './student.html', parent: './parent.html', admin: './admin.html' };

  function selectView(viewName) {
    const target = document.querySelector(`[data-view="${CSS.escape(viewName)}"]`);
    if (!target) return;
    document.querySelectorAll('[data-view]').forEach(view => { view.hidden = view !== target; });
    document.querySelectorAll('[data-view-target]').forEach(button => {
      button.classList.toggle('is-active', button.dataset.viewTarget === viewName);
      if (button.dataset.viewTarget === viewName) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.querySelectorAll('[data-view-target]').forEach(button => {
    button.addEventListener('click', () => {
      if (button.dataset.viewTarget === 'logout') return;
      selectView(button.dataset.viewTarget);
    });
  });
  document.querySelectorAll('[data-open-view]').forEach(button => {
    button.addEventListener('click', () => selectView(button.dataset.openView));
  });
  document.querySelector('[data-scroll-notifications]').addEventListener('click', () => {
    document.querySelector('#studentNotifications').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  const now = new Date();
  document.querySelector('#studentDate').textContent = new Intl.DateTimeFormat('th-TH', { dateStyle: 'full' }).format(now);

  document.querySelectorAll('.mood-options button').forEach(button => button.addEventListener('click', () => {
    document.querySelector('#moodMessage').textContent = `เลือก “${button.textContent.trim()}” แล้ว · ข้อมูลนี้ไม่ถูกบันทึก`;
  }));
  document.querySelector('#teacherMessageForm').addEventListener('submit', event => {
    event.preventDefault();
    const input = document.querySelector('#teacherMessage');
    document.querySelector('#teacherMessageStatus').textContent = input.value.trim()
      ? 'โหมดตัวอย่าง: ยังไม่ได้ส่งข้อความถึงครู'
      : 'กรุณาพิมพ์ข้อความก่อน';
    if (input.value.trim()) input.value = '';
  });
  const learningCourses = [
    {
      id: 'functions', title: 'ความสัมพันธ์และฟังก์ชัน', subject: 'คณิตศาสตร์ · ม.4 · 12 นาที',
      video: 'XvHvu45Y3QE', sourceTitle: 'สรุป ความสัมพันธ์และฟังก์ชัน ม.4', sourceUrl: 'https://www.youtube.com/watch?v=XvHvu45Y3QE',
      questions: [
        { text: 'ฟังก์ชันกำหนดให้สมาชิก x หนึ่งค่า จับคู่กับ y ได้กี่ค่า?', choices: ['ได้เพียงค่าเดียว', 'ได้หลายค่าเสมอ', 'ไม่มีข้อกำหนด'], answer: 0 },
        { text: 'คู่อันดับ (2, 5) มีสมาชิกตัวหน้าเป็นค่าใด?', choices: ['5', '2', '7'], answer: 1 },
        { text: 'ข้อใดเป็นฟังก์ชัน?', choices: ['x เดียวกันจับคู่กับ y สองค่า', 'x แต่ละค่าจับคู่กับ y ค่าเดียว', 'ทุก x ต้องจับคู่กับ y สองค่า'], answer: 1 }
      ]
    },
    {
      id: 'daily-english', title: 'คำศัพท์กิจวัตรประจำวัน', subject: 'ภาษาอังกฤษ · พื้นฐาน · 10 นาที',
      video: 'pX91MG83Etc', sourceTitle: 'What’s Your Daily Routine? | How to Talk about Your Day in English', sourceUrl: 'https://www.youtube.com/watch?v=pX91MG83Etc',
      questions: [
        { text: '“Wake up” หมายถึงอะไร?', choices: ['เข้านอน', 'ตื่นนอน', 'รับประทานอาหาร'], answer: 1 },
        { text: '“I brush my teeth” หมายถึงอะไร?', choices: ['ฉันแปรงฟัน', 'ฉันล้างมือ', 'ฉันอาบน้ำ'], answer: 0 },
        { text: 'กิจกรรมใดมักทำในตอนเช้า?', choices: ['Go to bed', 'Have breakfast', 'Go to sleep'], answer: 1 }
      ]
    },
    {
      id: 'force-motion', title: 'แรงและการเคลื่อนที่', subject: 'วิทยาศาสตร์ · ฟิสิกส์ ม.4 · 15 นาที',
      video: 'N9yoibrobCg', sourceTitle: 'แรงและการเคลื่อนที่ สรุปเนื้อหา | ฟิสิกส์ ม.4 by ideal Physics', sourceUrl: 'https://www.youtube.com/watch?v=N9yoibrobCg',
      questions: [
        { text: 'หน่วย SI ของแรงคือข้อใด?', choices: ['นิวตัน', 'จูล', 'วัตต์'], answer: 0 },
        { text: 'ถ้าแรงลัพธ์ที่กระทำต่อวัตถุไม่เป็นศูนย์ วัตถุจะมีอะไร?', choices: ['ความเร่ง', 'มวลเป็นศูนย์', 'อุณหภูมิคงที่'], answer: 0 },
        { text: 'แรงเสียดทานมีทิศทางอย่างไรเมื่อเทียบกับการเคลื่อนที่?', choices: ['ทิศเดียวกันเสมอ', 'ต้านการเคลื่อนที่', 'ตั้งฉากเสมอ'], answer: 1 }
      ]
    }
  ];
  const learningKey = 'studentLearningRewardsV1';
  const learningList = document.querySelector('#learningLessonList');
  const learningStage = document.querySelector('#learningStage');
  const starsDisplay = document.querySelector('#learningStarCount');
  const pointsDisplay = document.querySelector('#learningPointCount');
  const progressDisplay = document.querySelector('#learningProgressLabel');
  const exchangeButton = document.querySelector('#exchangeStarsButton');
  let learningState = { stars: 0, points: 0, completed: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(learningKey) || 'null');
    if (saved && typeof saved === 'object') learningState = { ...learningState, ...saved, completed: saved.completed || {} };
  } catch { /* Use fresh example progress when browser storage is unavailable. */ }

  function saveLearningState() {
    try { localStorage.setItem(learningKey, JSON.stringify(learningState)); } catch { /* Page still works for this visit. */ }
  }
  function refreshLearningSummary() {
    starsDisplay.textContent = learningState.stars;
    pointsDisplay.textContent = learningState.points;
    const completedCount = learningCourses.filter(course => learningState.completed[course.id]).length;
    progressDisplay.textContent = `${completedCount} / ${learningCourses.length} บท`;
    exchangeButton.disabled = learningState.stars < 5;
  }
  function renderLearningLessons() {
    learningList.innerHTML = learningCourses.map((course, index) => {
      const done = Boolean(learningState.completed[course.id]);
      const locked = index > 0 && !learningState.completed[learningCourses[index - 1].id];
      const status = done ? `เรียนจบแล้ว · รับ ${learningState.completed[course.id]} ดาว` : locked ? 'ทำบทก่อนหน้าให้ผ่านเพื่อปลดล็อก' : 'คลิปเรียน + แบบทดสอบ 3 ข้อ';
      return `<article class="learning-lesson${done ? ' is-complete' : ''}${locked ? ' is-locked' : ''}"><span class="learning-lesson-index">${done ? '✓' : String(index + 1).padStart(2, '0')}</span><div class="learning-lesson-copy"><b>${course.title}</b><small>${course.subject} · ${status}</small></div><button class="learning-lesson-action" type="button" data-learning-open="${course.id}" ${locked ? 'disabled' : ''}>${done ? 'ทบทวน' : locked ? 'ล็อกอยู่' : 'เริ่มเรียน'}</button></article>`;
    }).join('');
    learningList.querySelectorAll('[data-learning-open]').forEach(button => button.addEventListener('click', () => openLearningCourse(button.dataset.learningOpen)));
    refreshLearningSummary();
  }
  function openLearningCourse(courseId) {
    const course = learningCourses.find(item => item.id === courseId);
    if (!course) return;
    const completedStars = learningState.completed[course.id];
    learningStage.hidden = false;
    learningStage.innerHTML = `<div class="learning-stage-header"><div><p>${course.subject}</p><h2>${course.title}</h2></div><button type="button" class="learning-stage-close" aria-label="ปิดบทเรียน">×</button></div>${completedStars ? `<div class="learning-complete-note"><b>ผ่านบทเรียนนี้แล้ว · รับ ${completedStars} ดาว</b>กลับมาทบทวนคลิปและแบบทดสอบได้ แต่จะไม่ได้รับดาวซ้ำ</div>` : ''}<div class="learning-video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${course.video}?rel=0" title="คลิปบทเรียน ${course.title}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div><div class="learning-video-caption"><span>เมื่อดูคลิปจบแล้ว กดยืนยันเพื่อเปิดแบบทดสอบท้ายบท</span><a href="${course.sourceUrl}" target="_blank" rel="noopener noreferrer">เปิดคลิปใน YouTube</a></div>${completedStars ? '' : '<button type="button" class="student-action-button learning-complete-video" id="learningVideoDone">เรียนจบคลิปแล้ว · ไปทำแบบทดสอบ</button><div id="learningQuizMount"></div>'}<p class="learning-content-source">คลิปจากผู้เผยแพร่ภายนอก · STUDENTCARE 360° ไม่ได้เป็นเจ้าของวิดีโอนี้</p>`;
    learningStage.querySelector('.learning-stage-close').addEventListener('click', () => { learningStage.hidden = true; learningStage.innerHTML = ''; });
    if (!completedStars) learningStage.querySelector('#learningVideoDone').addEventListener('click', () => renderLearningQuiz(course));
    learningStage.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function renderLearningQuiz(course) {
    const mount = learningStage.querySelector('#learningQuizMount');
    const doneButton = learningStage.querySelector('#learningVideoDone');
    if (doneButton) doneButton.remove();
    mount.innerHTML = `<form class="learning-quiz" id="learningQuizForm"><h3>แบบทดสอบท้ายบท · ตอบถูกข้อหนึ่ง รับ 1 ดาว</h3>${course.questions.map((question, questionIndex) => `<fieldset class="learning-question"><legend>${questionIndex + 1}. ${question.text}</legend>${question.choices.map((choice, choiceIndex) => `<label class="learning-answer"><input type="radio" name="q${questionIndex}" value="${choiceIndex}" required> ${choice}</label>`).join('')}</fieldset>`).join('')}<button class="student-action-button" type="submit">ส่งคำตอบ</button><p class="learning-quiz-result" id="learningQuizResult" aria-live="polite"></p></form>`;
    const form = mount.querySelector('#learningQuizForm');
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const correct = course.questions.reduce((count, question, index) => count + (Number(data.get(`q${index}`)) === question.answer ? 1 : 0), 0);
      const result = form.querySelector('#learningQuizResult');
      if (correct < 2) {
        result.textContent = `ตอบถูก ${correct} / ${course.questions.length} ข้อ ยังไม่ผ่าน ลองทบทวนคลิปแล้วทำใหม่ได้เลย`;
        result.classList.add('is-retry');
        return;
      }
      const earnedStars = correct;
      learningState.stars += earnedStars;
      learningState.completed[course.id] = earnedStars;
      saveLearningState();
      renderLearningLessons();
      result.classList.remove('is-retry');
      result.innerHTML = `ผ่านแล้ว! ตอบถูก ${correct} / ${course.questions.length} ข้อ รับ <b>${earnedStars} ดาว</b>แล้ว`;
      form.querySelector('button[type="submit"]').disabled = true;
      form.querySelectorAll('input').forEach(input => { input.disabled = true; });
    });
  }
  renderLearningLessons();
  exchangeButton.addEventListener('click', () => {
    if (learningState.stars < 5) return;
    learningState.stars -= 5;
    learningState.points += 1;
    saveLearningState();
    refreshLearningSummary();
    authStatus.textContent = 'แลก 5 ดาวเป็น 1 คะแนนเรียบร้อยแล้ว';
    window.setTimeout(() => { authStatus.textContent = ''; }, 2800);
  });

  document.querySelectorAll('.student-action-button').forEach(button => {
    if (button.type === 'submit' || button.id === 'exchangeStarsButton') return;
    button.addEventListener('click', () => {
      authStatus.textContent = 'ตัวอย่างนี้ยังไม่ได้เชื่อมระบบเนื้อหา';
      window.setTimeout(() => { authStatus.textContent = ''; }, 2800);
    });
  });

  document.querySelector('#studentLogout').addEventListener('click', async () => {
    if (!demoMode && client) await client.auth.signOut();
    location.replace('./login.html');
  });

  async function authorize() {
    if (demoMode) {
      demoBanner.textContent = 'โหมดตัวอย่าง · ข้อมูลนักเรียนทั้งหมดเป็นข้อมูลสมมติ';
      demoBanner.hidden = false;
      authStatus.textContent = 'ดูตัวอย่างโดยไม่เชื่อมต่อฐานข้อมูล';
      return;
    }
    if (!client) {
      location.replace('./login.html?role=student');
      return;
    }
    try {
      const { data: { user }, error } = await client.auth.getUser();
      if (error || !user) {
        location.replace('./login.html?role=student');
        return;
      }
      const role = user.app_metadata?.role;
      if (role !== 'student') {
        if (routes[role]) location.replace(routes[role]);
        else {
          await client.auth.signOut();
          location.replace('./login.html');
        }
        return;
      }
      demoBanner.textContent = 'ข้อมูลบนหน้าตัวอย่างนี้ยังเป็นข้อมูลจำลอง';
      demoBanner.hidden = false;
      authStatus.textContent = `เข้าสู่ระบบแล้ว · ${user.email || ''}`;
    } catch {
      location.replace('./login.html?role=student');
    }
  }
  authorize();
})();
