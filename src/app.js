// SunnyMath — Cambridge Primary Stage 1 Mathematics (Bilingual EN/ID)
// Main SPA Controller

import { playSfx, speak, stopSpeaking } from './audio.js';
import { mascotSvg, renderAnalogClock } from './components.js';
import { UNITS as MATH_UNITS } from './curriculum.js';
import { ENGLISH_UNITS } from './english.js';
import { SCIENCE_UNITS } from './science.js';
import { bi, escapeHtml, t, UI } from './i18n.js';
import { BADGES, loadState, recordSession, resetState, saveState } from './storage.js';

const SUBJECTS = [
  { id: 'math', emoji: '📐', en: 'Math', idName: 'Matematika', chip: 'Cambridge + Singapore Math', units: MATH_UNITS },
  { id: 'english', emoji: '📖', en: 'English', idName: 'Bahasa Inggris', chip: 'Cambridge + UK Phonics', units: ENGLISH_UNITS },
  { id: 'science', emoji: '🔬', en: 'Science', idName: 'Sains', chip: 'Cambridge + IB PYP / Finlandia', units: SCIENCE_UNITS }
];

const ALL_UNITS = [...MATH_UNITS, ...ENGLISH_UNITS, ...SCIENCE_UNITS];

function generateMixedDaily() {
  const pickOne = (list) => list[Math.floor(Math.random() * list.length)].generateQuestions(1)[0];
  return [
    pickOne(MATH_UNITS),
    pickOne(MATH_UNITS),
    pickOne(ENGLISH_UNITS),
    pickOne(ENGLISH_UNITS),
    pickOne(SCIENCE_UNITS)
  ];
}

const AVATARS = [
  { emoji: '🦉', label: 'Owl' },
  { emoji: '🐼', label: 'Panda' },
  { emoji: '🦊', label: 'Fox' },
  { emoji: '🐰', label: 'Bunny' }
];

let state = loadState();
let view = state.onboarded ? 'home' : 'welcome';
let activeSubject = 'math';
let parentUnlocked = false;
let gateQuestion = null;

// Active session state
let activeUnit = null;
let lessonIdx = 0;
let lessonCounted = 0;
let quiz = null; // { questions, index, correct, answered, wrongAttempts, isDaily, unitId }
let lastResult = null;

const $main = document.getElementById('app-main');
const $stars = document.getElementById('header-stars');
const $streak = document.getElementById('header-streak');
const $soundBtn = document.getElementById('btn-sound');
const $bottomNav = document.getElementById('bottom-nav');
const $toast = document.getElementById('toast');
const $confetti = document.getElementById('confetti-layer');

function showToast(msg) {
  $toast.textContent = msg;
  $toast.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => $toast.classList.remove('show'), 2200);
}

function launchConfetti(pieces = 42) {
  const colors = ['#FFB703', '#FF6B6B', '#4D96FF', '#2EC4B6', '#4CC36D', '#9B5DE5'];
  for (let i = 0; i < pieces; i++) {
    const el = document.createElement('div');
    el.className = 'confetti-piece';
    el.style.left = `${Math.random() * 100}%`;
    el.style.background = colors[i % colors.length];
    el.style.setProperty('--dur', `${1.6 + Math.random() * 1.4}s`);
    el.style.animationDelay = `${Math.random() * 0.35}s`;
    $confetti.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }
}

function syncChrome() {
  const mode = state.settings.lang;
  $stars.textContent = String(state.totalStars || 0);
  $streak.textContent = String(state.streak || 0);
  $soundBtn.textContent = state.settings.sound ? '🔊' : '🔇';
  $soundBtn.classList.toggle('muted', !state.settings.sound);

  document.querySelectorAll('.lang-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === mode);
  });

  // Update bottom nav labels and visibility
  const showNav = view === 'home' || view === 'stickers' || view === 'parent';
  $bottomNav.classList.toggle('hidden', !showNav);
  document.querySelector('.app-shell')?.classList.toggle('welcome-mode', view === 'welcome');
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });
  document.querySelectorAll('[data-nav]').forEach((el) => {
    const key = el.dataset.nav;
    const label = UI.nav[key];
    if (label) el.textContent = mode === 'id' ? label.id : label.en;
  });
}

function navigate(nextView) {
  stopSpeaking();
  view = nextView;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderStars(count) {
  return [1, 2, 3]
    .map((n) => `<span class="${n <= count ? '' : 'dim'}">⭐</span>`)
    .join('');
}

// ---------- Views ----------

function renderWelcome() {
  const mode = state.settings.lang;
  $main.innerHTML = `
    <section class="welcome-card">
      <div class="float" style="width:96px;height:96px;margin:0 auto;">${mascotSvg('cheer')}</div>
      <h1 class="welcome-title">Welcome to SunnyMath!</h1>
      <p class="welcome-sub">Cambridge Primary Stage 1 • Matematika Kelas 1 SD (EN / ID)</p>

      <div style="margin-bottom:10px;font-weight:800;color:var(--ink-soft);">
        ${t('Pick your buddy', 'Pilih teman belajarmu', mode)}
      </div>
      <div class="avatar-picker" id="avatar-picker">
        ${AVATARS.map(
          (a) => `
          <button type="button" class="avatar-option ${state.profile.avatar === a.emoji ? 'selected' : ''}" data-avatar="${a.emoji}">
            ${a.emoji}
            <span>${a.label}</span>
          </button>`
        ).join('')}
      </div>

      <div class="name-input-wrap">
        <label for="kid-name">${t("What's your name? (optional)", 'Siapa namamu? (opsional)', mode)}</label>
        <input id="kid-name" class="text-input" maxlength="20" placeholder="e.g. Budi / Aisyah" value="${escapeHtml(state.profile.name)}" />
      </div>

      <button type="button" class="btn btn-primary" id="btn-start" style="width:100%;max-width:320px;font-size:1.18rem;">
        🚀 ${t("Let's Learn!", 'Mulai Belajar!', mode)}
      </button>
    </section>
  `;

  $main.querySelectorAll('.avatar-option').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSfx('tap', state.settings.sound);
      state.profile.avatar = btn.dataset.avatar;
      $main.querySelectorAll('.avatar-option').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
  });

  document.getElementById('btn-start').addEventListener('click', () => {
    playSfx('correct', state.settings.sound);
    const val = document.getElementById('kid-name').value.trim();
    state.profile.name = val;
    state.onboarded = true;
    saveState(state);
    navigate('home');
  });
}

function renderHome() {
  const mode = state.settings.lang;
  const name = state.profile.name ? `, ${escapeHtml(state.profile.name)}` : '';
  const masteredCount = ALL_UNITS.filter((u) => (state.units[u.id]?.stars || 0) >= 3).length;
  const maxStars = ALL_UNITS.length * 3;
  const earnedUnitStars = ALL_UNITS.reduce((s, u) => s + (state.units[u.id]?.stars || 0), 0);
  const currentSub = SUBJECTS.find((s) => s.id === activeSubject) || SUBJECTS[0];

  $main.innerHTML = `
    <section class="hero-banner">
      <div class="hero-left">
        <div class="float">${mascotSvg('happy')}</div>
        <div class="hero-copy">
          <h1>${state.profile.avatar} ${mode === 'id' ? `Halo${name}!` : `Hi${name}!`}</h1>
          <p>${t('Math, English & Science in one playful place!', 'Matematika, Bahasa Inggris & Sains dalam satu aplikasi seru!', mode)}</p>
        </div>
      </div>
      <div class="hero-cta">
        <button type="button" class="btn btn-sky" id="btn-daily">
          ⚡ ${mode === 'id' ? UI.home.dailyBtn.id : UI.home.dailyBtn.en}
        </button>
        <div class="progress-mini">⭐ ${earnedUnitStars}/${maxStars} • ${masteredCount}/${ALL_UNITS.length} ${t('mastered', 'tuntas', mode)}</div>
      </div>
    </section>

    <div class="subject-tabs" role="tablist" aria-label="Subjects">
      ${SUBJECTS.map((s) => {
        const subStars = s.units.reduce((acc, u) => acc + (state.units[u.id]?.stars || 0), 0);
        const subMax = s.units.length * 3;
        return `
          <button type="button" role="tab" aria-selected="${s.id === activeSubject}" class="subject-tab ${s.id} ${s.id === activeSubject ? 'active' : ''}" data-subject="${s.id}">
            <span class="st-icon">${s.emoji}</span>
            <strong>${mode === 'id' ? s.idName : s.en}</strong>
            <small>⭐ ${subStars}/${subMax}</small>
          </button>`;
      }).join('')}
    </div>

    <div class="section-head">
      <h2>${currentSub.emoji} ${mode === 'id' ? currentSub.idName : currentSub.en}</h2>
      <span class="curriculum-chip">${currentSub.chip}</span>
    </div>

    <section class="units-grid">
      ${currentSub.units.map((u) => {
        const uState = state.units[u.id] || { stars: 0, sessions: 0 };
        const stars = uState.stars || 0;
        return `
          <article class="unit-card" style="--accent:${u.color}; --accent-soft:${u.soft};">
            <div class="unit-top">
              <div class="unit-icon" aria-hidden="true">${u.emoji}</div>
              <div class="unit-stars" aria-label="${stars} out of 3 stars">${renderStars(stars)}</div>
            </div>
            <div>
              <h3 class="unit-title">${bi(u.en, u.idName, mode)}</h3>
              <p class="unit-desc" style="margin-top:4px;">${mode === 'en' ? u.descEn : mode === 'id' ? u.descId : u.descEn}</p>
            </div>
            <div class="unit-meta">
              <span>${u.code}</span>
              <span>${uState.sessions ? `${uState.sessions}× ${t('played', 'latihan', mode)}` : t('New!', 'Baru!', mode)}</span>
            </div>
            <div class="unit-actions">
              <button type="button" class="btn btn-soft btn-sm" data-learn="${u.id}">
                📖 ${mode === 'id' ? UI.home.learn.id : UI.home.learn.en}
              </button>
              <button type="button" class="btn btn-leaf btn-sm" data-play="${u.id}">
                🎮 ${mode === 'id' ? UI.home.play.id : UI.home.play.en}
              </button>
            </div>
          </article>`;
      }).join('')}
    </section>
  `;

  $main.querySelectorAll('[data-subject]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSfx('tap', state.settings.sound);
      activeSubject = btn.dataset.subject;
      renderHome();
    });
  });

  document.getElementById('btn-daily').addEventListener('click', () => {
    playSfx('tap', state.settings.sound);
    startQuiz({ isDaily: true });
  });

  $main.querySelectorAll('[data-learn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSfx('tap', state.settings.sound);
      activeUnit = ALL_UNITS.find((u) => u.id === btn.dataset.learn);
      lessonIdx = 0;
      lessonCounted = 0;
      navigate('learn');
    });
  });

  $main.querySelectorAll('[data-play]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSfx('tap', state.settings.sound);
      startQuiz({ unitId: btn.dataset.play });
    });
  });
}

function renderLearn() {
  const mode = state.settings.lang;
  const u = activeUnit;
  const lesson = u.lessons[lessonIdx];

  $main.innerHTML = `
    <div class="view-header">
      <button type="button" class="btn btn-soft btn-sm" id="btn-back-home">← ${mode === 'id' ? 'Kembali' : 'Back'}</button>
      <div class="view-header-title">
        <h2>${u.emoji} ${mode === 'id' ? u.idName : u.en}</h2>
        <small>${t('Mini Lesson', 'Materi Singkat', mode)} ${lessonIdx + 1}/${u.lessons.length}</small>
      </div>
      <div style="width:76px;"></div>
    </div>

    <div class="learn-dots">
      ${u.lessons
        .map(
          (_, i) => `<span class="learn-dot ${i === lessonIdx ? 'active' : i < lessonIdx ? 'done' : ''}"></span>`
        )
        .join('')}
    </div>

    <section class="play-card">
      <div class="question-top">
        <div class="question-prompt">${bi(lesson.en, lesson.id, mode)}</div>
        <div class="speak-group">
          ${mode !== 'id' ? `<button type="button" class="speak-btn" id="speak-en">🔊 EN</button>` : ''}
          ${mode !== 'en' ? `<button type="button" class="speak-btn id-btn" id="speak-id">🔊 ID</button>` : ''}
        </div>
      </div>

      <div class="visual-stage" id="lesson-stage">
        ${lesson.visual()}
      </div>

      <div class="learn-tip">
        💡 ${mode === 'en' ? lesson.tipEn : mode === 'id' ? lesson.tipId : `${lesson.tipEn} — ${lesson.tipId}`}
      </div>

      <div class="learn-nav">
        <button type="button" class="btn btn-soft" id="btn-prev-lesson" ${lessonIdx === 0 ? 'disabled' : ''}>
          ← ${t('Prev', 'Sebelumnya', mode)}
        </button>
        ${
          lessonIdx < u.lessons.length - 1
            ? `<button type="button" class="btn btn-sky" id="btn-next-lesson">${t('Next', 'Lanjut', mode)} →</button>`
            : `<button type="button" class="btn btn-leaf" id="btn-start-quiz">🎮 ${t('Try Quiz!', 'Coba Latihan!', mode)}</button>`
        }
      </div>
    </section>
  `;

  document.getElementById('btn-back-home').addEventListener('click', () => navigate('home'));

  const spEn = document.getElementById('speak-en');
  if (spEn) spEn.addEventListener('click', () => speak(`${lesson.en} ${lesson.tipEn}`, 'en', state.settings.sound));
  const spId = document.getElementById('speak-id');
  if (spId) spId.addEventListener('click', () => speak(`${lesson.id} ${lesson.tipId}`, 'id', state.settings.sound));

  // Interactive apple counter in Counting lesson
  if (lesson.interactiveCount) {
    lessonCounted = 0;
    const items = $main.querySelectorAll('.count-item.interactive');
    items.forEach((el) => {
      el.addEventListener('click', () => {
        if (el.classList.contains('counted')) return;
        lessonCounted += 1;
        el.classList.add('counted');
        el.dataset.num = String(lessonCounted);
        playSfx('pop', state.settings.sound);
        speak(String(lessonCounted), mode === 'id' ? 'id' : 'en', state.settings.sound);
      });
    });
  }

  // Interactive shapes / phonics / vocab / senses / materials speech buttons
  $main.querySelectorAll('.shape-chip, .phonics-tile').forEach((chip) => {
    chip.addEventListener('click', () => {
      playSfx('tap', state.settings.sound);
      const useId = mode === 'id';
      speak(useId ? chip.dataset.speakId : chip.dataset.speakEn, useId ? 'id' : 'en', state.settings.sound);
    });
  });

  // Interactive clock controls (supports o'clock and half past)
  $main.querySelectorAll('[data-demo-hour]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const h = Number(btn.dataset.demoHour);
      const m = Number(btn.dataset.demoMin || 0);
      playSfx('tap', state.settings.sound);
      document.getElementById('demo-clock-wrap').innerHTML = renderAnalogClock(h, m, 160);
      const label = m === 30 ? `half past ${h} • Pukul ${h}.30` : `${h} o'clock • Pukul ${h}`;
      document.getElementById('demo-clock-label').textContent = label;
      const say = m === 30
        ? (mode === 'id' ? `Pukul ${h} lewat 30 menit` : `half past ${h}`)
        : (mode === 'id' ? `Pukul ${h}` : `${h} o'clock`);
      speak(say, mode === 'id' ? 'id' : 'en', state.settings.sound);
    });
  });

  document.getElementById('btn-prev-lesson')?.addEventListener('click', () => {
    playSfx('tap', state.settings.sound);
    lessonIdx -= 1;
    renderLearn();
  });

  document.getElementById('btn-next-lesson')?.addEventListener('click', () => {
    playSfx('tap', state.settings.sound);
    lessonIdx += 1;
    renderLearn();
  });

  document.getElementById('btn-start-quiz')?.addEventListener('click', () => {
    playSfx('tap', state.settings.sound);
    startQuiz({ unitId: u.id });
  });
}

function startQuiz({ unitId = null, isDaily = false }) {
  const unit = unitId ? ALL_UNITS.find((u) => u.id === unitId) : null;
  const questions = isDaily ? generateMixedDaily() : unit.generateQuestions(6);
  quiz = {
    unitId,
    unit,
    isDaily,
    questions,
    index: 0,
    correct: 0,
    answered: false,
    firstTryCorrect: true,
    hintShown: false,
    selectedMsg: null
  };
  navigate('quiz');
}

function renderQuiz() {
  const mode = state.settings.lang;
  const q = quiz.questions[quiz.index];
  const pct = Math.round(((quiz.index + (quiz.answered ? 1 : 0)) / quiz.questions.length) * 100);
  const title = quiz.isDaily
    ? `⚡ ${t('Daily Warm-Up', 'Pemanasan Harian', mode)}`
    : `${quiz.unit.emoji} ${mode === 'id' ? quiz.unit.idName : quiz.unit.en}`;
  const colsClass = q.cols === 2 || q.options.length === 2 ? '' : q.options.length === 4 ? 'cols-4' : 'cols-3';

  $main.innerHTML = `
    <div class="view-header">
      <button type="button" class="btn btn-soft btn-sm" id="btn-quit-quiz">← ${mode === 'id' ? 'Keluar' : 'Exit'}</button>
      <div class="view-header-title">
        <h2>${title}</h2>
        <small>${t('Question', 'Soal', mode)} ${quiz.index + 1} / ${quiz.questions.length}</small>
      </div>
      <div style="font-family:var(--font-display);font-weight:700;color:#8A5A00;background:#FFF3C4;padding:6px 12px;border-radius:999px;">
        ⭐ ${quiz.correct}
      </div>
    </div>

    <div class="progress-track" aria-label="Progress ${pct}%">
      <div class="progress-fill" style="width:${pct}%"></div>
    </div>

    <section class="play-card">
      <div class="question-top">
        <div class="question-prompt">${bi(q.promptEn, q.promptId, mode)}</div>
        <div class="speak-group">
          ${mode !== 'id' ? `<button type="button" class="speak-btn" id="q-speak-en">🔊 EN</button>` : ''}
          ${mode !== 'en' ? `<button type="button" class="speak-btn id-btn" id="q-speak-id">🔊 ID</button>` : ''}
        </div>
      </div>

      <div class="visual-stage">${q.visual}</div>

      <div class="options-grid ${colsClass}" id="options-grid">
        ${q.options
          .map(
            (opt) => `
          <button type="button" class="option-btn" data-val="${escapeHtml(opt.value)}">
            <span>${escapeHtml(opt.label)}</span>
            ${opt.sub && mode !== 'en' ? `<span class="opt-sub">${escapeHtml(opt.sub)}</span>` : ''}
          </button>`
          )
          .join('')}
      </div>

      <div id="hint-slot">
        ${
          quiz.hintShown
            ? `<div class="hint-box">💡 <span>${mode === 'en' ? escapeHtml(q.hintEn) : mode === 'id' ? escapeHtml(q.hintId) : `${escapeHtml(q.hintEn)} — ${escapeHtml(q.hintId)}`}</span></div>`
            : ''
        }
      </div>

      <div id="feedback-slot"></div>

      <div class="quiz-footer-tools">
        <button type="button" class="btn btn-soft btn-sm" id="btn-hint" ${quiz.answered ? 'disabled' : ''}>
          💡 ${t(UI.quiz.hint.en, UI.quiz.hint.id, mode)}
        </button>
        <span style="font-size:0.82rem;font-weight:800;color:var(--ink-muted);">
          ${t('Take your time!', 'Tidak usah buru-buru!', mode)}
        </span>
      </div>
    </section>
  `;

  document.getElementById('btn-quit-quiz').addEventListener('click', () => navigate('home'));

  document.getElementById('q-speak-en')?.addEventListener('click', () =>
    speak(q.speakEn || q.promptEn, 'en', state.settings.sound)
  );
  document.getElementById('q-speak-id')?.addEventListener('click', () =>
    speak(q.speakId || q.promptId, 'id', state.settings.sound)
  );

  document.getElementById('btn-hint').addEventListener('click', () => {
    playSfx('tap', state.settings.sound);
    quiz.hintShown = true;
    document.getElementById('hint-slot').innerHTML = `
      <div class="hint-box">💡 <span>${
        mode === 'en'
          ? escapeHtml(q.hintEn)
          : mode === 'id'
          ? escapeHtml(q.hintId)
          : `${escapeHtml(q.hintEn)} — ${escapeHtml(q.hintId)}`
      }</span></div>`;
  });

  const optButtons = $main.querySelectorAll('.option-btn');
  optButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (quiz.answered) return;
      const pickedVal = btn.dataset.val;
      if (pickedVal === q.answer) {
        quiz.answered = true;
        if (quiz.firstTryCorrect) quiz.correct += 1;
        btn.classList.add('correct', 'pop');
        optButtons.forEach((b) => (b.disabled = true));
        playSfx('correct', state.settings.sound);

        const praise = UI.quiz.correctMsgs[Math.floor(Math.random() * UI.quiz.correctMsgs.length)];
        const isLast = quiz.index >= quiz.questions.length - 1;
        document.getElementById('feedback-slot').innerHTML = `
          <div class="feedback-banner ok pop">
            <div class="feedback-msg">${bi(praise.en, praise.id, mode)}</div>
            <button type="button" class="btn btn-leaf" id="btn-next-q">
              ${isLast ? t(UI.quiz.finish.en, UI.quiz.finish.id, mode) : `${t(UI.quiz.next.en, UI.quiz.next.id, mode)} →`}
            </button>
          </div>`;
        document.getElementById('btn-next-q').addEventListener('click', advanceQuiz);
      } else {
        quiz.firstTryCorrect = false;
        btn.classList.add('wrong', 'wiggle');
        btn.disabled = true;
        playSfx('wrong', state.settings.sound);
        quiz.hintShown = true;
        document.getElementById('hint-slot').innerHTML = `
          <div class="hint-box">💡 <span>${
            mode === 'en'
              ? escapeHtml(q.hintEn)
              : mode === 'id'
              ? escapeHtml(q.hintId)
              : `${escapeHtml(q.hintEn)} — ${escapeHtml(q.hintId)}`
          }</span></div>`;
        document.getElementById('feedback-slot').innerHTML = `
          <div class="feedback-banner try">
            <div class="feedback-msg">${bi(UI.quiz.tryAgain.en, UI.quiz.tryAgain.id, mode)}</div>
          </div>`;
      }
    });
  });
}

function advanceQuiz() {
  playSfx('tap', state.settings.sound);
  if (quiz.index < quiz.questions.length - 1) {
    quiz.index += 1;
    quiz.answered = false;
    quiz.firstTryCorrect = true;
    quiz.hintShown = false;
    renderQuiz();
  } else {
    const res = recordSession(state, {
      unitId: quiz.unitId,
      correct: quiz.correct,
      total: quiz.questions.length,
      isDaily: quiz.isDaily
    });
    lastResult = {
      ...res,
      correct: quiz.correct,
      total: quiz.questions.length,
      unit: quiz.unit,
      isDaily: quiz.isDaily
    };
    playSfx('win', state.settings.sound);
    if (res.earnedStars >= 2) launchConfetti(54);
    syncChrome();
    navigate('result');
  }
}

function renderResult() {
  const mode = state.settings.lang;
  const r = lastResult;
  const newBadgeObjs = r.newlyUnlocked.map((id) => BADGES.find((b) => b.id === id)).filter(Boolean);

  $main.innerHTML = `
    <section class="result-card">
      <div class="float" style="width:96px;height:96px;margin:0 auto;">${mascotSvg('cheer')}</div>
      <h1 style="font-family:var(--font-display);font-size:1.9rem;margin:8px 0 4px;">
        ${r.earnedStars === 3 ? t('Superstar! 🎉', 'Luar Biasa! 🎉', mode) : r.earnedStars === 2 ? t('Great Work! 👏', 'Kerja Bagus! 👏', mode) : t('Nice Try! 💪', 'Usaha Hebat! 💪', mode)}
      </h1>
      <div class="result-stars">${renderStars(r.earnedStars)}</div>
      <div class="result-score">${r.correct} / ${r.total} ${t('first-try correct', 'benar di percobaan pertama', mode)}</div>

      ${
        newBadgeObjs.length
          ? `<div class="learn-tip" style="background:#FFF6D6;border-color:#F7CE68;color:#7A5400;">
              🏆 <strong>${t('New Sticker Unlocked!', 'Stiker Baru Terbuka!', mode)}</strong><br/>
              ${newBadgeObjs.map((b) => `${b.emoji} ${mode === 'id' ? b.id_name : b.en}`).join(' • ')}
            </div>`
          : ''
      }

      <div class="result-actions">
        <button type="button" class="btn btn-soft" id="res-home">🗺️ ${t('Worlds', 'Dunia', mode)}</button>
        <button type="button" class="btn btn-primary" id="res-replay">🔄 ${t('Play Again', 'Main Lagi', mode)}</button>
      </div>
    </section>
  `;

  document.getElementById('res-home').addEventListener('click', () => navigate('home'));
  document.getElementById('res-replay').addEventListener('click', () => {
    startQuiz({ unitId: r.unit?.id || null, isDaily: r.isDaily });
  });
}

function renderStickers() {
  const mode = state.settings.lang;
  $main.innerHTML = `
    <div class="section-head">
      <h2>🏆 ${t('Sticker Book', 'Buku Stiker', mode)}</h2>
      <span class="curriculum-chip">${state.badges.length} / ${BADGES.length}</span>
    </div>

    <section class="badges-grid">
      ${BADGES.map((b) => {
        const unlocked = state.badges.includes(b.id);
        return `
          <div class="badge-card ${unlocked ? 'pop' : 'locked'}">
            <div class="badge-emoji">${unlocked ? b.emoji : '🔒'}</div>
            <h3>${mode === 'id' ? b.id_name : b.en}</h3>
            <p>${mode === 'en' ? b.descEn : mode === 'id' ? b.descId : `${b.descEn}`}</p>
          </div>`;
      }).join('')}
    </section>
  `;
}

function renderParent() {
  const mode = state.settings.lang;
  if (!parentUnlocked) {
    if (!gateQuestion) {
      const a = 12 + Math.floor(Math.random() * 15);
      const b = 11 + Math.floor(Math.random() * 12);
      gateQuestion = { a, b, ans: a + b };
    }
    $main.innerHTML = `
      <section class="play-card parent-gate">
        <div style="font-size:2.6rem;">🔒</div>
        <h2 style="font-family:var(--font-display);margin:8px 0 4px;">${t('Parents Only', 'Khusus Orang Tua', mode)}</h2>
        <p style="color:var(--ink-soft);font-weight:700;">
          ${t('Please solve this question to open the dashboard:', 'Silakan jawab soal berikut untuk membuka laporan belajar:', mode)}
        </p>
        <div class="equation-pill" style="margin:14px 0;">${gateQuestion.a} + ${gateQuestion.b} = ?</div>
        <form id="gate-form" style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          <input type="number" inputmode="numeric" id="gate-input" class="text-input" style="max-width:140px;text-align:center;" required />
          <button type="submit" class="btn btn-sky">${t('Unlock', 'Buka', mode)}</button>
        </form>
      </section>
    `;
    document.getElementById('gate-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = Number(document.getElementById('gate-input').value);
      if (val === gateQuestion.ans) {
        parentUnlocked = true;
        playSfx('correct', state.settings.sound);
        renderParent();
      } else {
        playSfx('wrong', state.settings.sound);
        showToast(mode === 'id' ? 'Jawaban belum tepat, coba lagi.' : 'Not quite, try again.');
      }
    });
    return;
  }

  const acc = state.totalAnswered > 0 ? Math.round((state.totalCorrect / state.totalAnswered) * 100) : 0;
  const weakest = ALL_UNITS
    .map((u) => {
      const s = state.units[u.id];
      const pct = s && s.answered ? Math.round((s.correct / s.answered) * 100) : null;
      return { u, pct };
    })
    .filter((x) => x.pct !== null)
    .sort((a, b) => a.pct - b.pct)[0];

  $main.innerHTML = `
    <div class="section-head">
      <h2>👨‍👩‍👧 ${t('Parent Corner', 'Sudut Orang Tua', mode)}</h2>
      <span class="curriculum-chip">Cambridge • Singapore • UK Phonics • IB PYP</span>
    </div>

    <section class="parent-panel">
      <div class="kpi-row">
        <div class="kpi-box"><div class="kpi-val">${state.totalSessions}</div><div class="kpi-lbl">${t('Sessions', 'Sesi', mode)}</div></div>
        <div class="kpi-box"><div class="kpi-val">${acc}%</div><div class="kpi-lbl">${t('First-Try Acc.', 'Akurasi', mode)}</div></div>
        <div class="kpi-box"><div class="kpi-val">⭐ ${state.totalStars}</div><div class="kpi-lbl">${t('Stars', 'Bintang', mode)}</div></div>
        <div class="kpi-box"><div class="kpi-val">🔥 ${state.streak}</div><div class="kpi-lbl">${t('Day Streak', 'Hari Beruntun', mode)}</div></div>
      </div>

      <div class="parent-note">
        ${
          weakest
            ? `💡 <strong>Saran Pendampingan:</strong> Topik <em>${weakest.u.idName} (${weakest.u.en})</em> saat ini akurasinya ${weakest.pct}%. Coba ulangi kartu <strong>Belajar</strong> bersama anak dengan benda nyata di rumah.`
            : `💡 <strong>Tip Pendampingan:</strong> Mulai dari 1 sesi Pemanasan Harian (5 soal campuran Math, English & Science) setiap hari. Gunakan mode <strong>EN/ID</strong> agar anak terbiasa mendengar istilah Cambridge sambil memahami maknanya.`
        }
      </div>

      ${SUBJECTS.map((sub) => `
        <h3 class="parent-subject-head">${sub.emoji} ${sub.en} <span style="color:var(--ink-muted);font-size:0.82rem;font-family:var(--font-body);">• ${sub.chip}</span></h3>
        <div class="parent-topic-list">
          ${sub.units.map((u) => {
            const s = state.units[u.id] || { stars: 0, correct: 0, answered: 0, sessions: 0 };
            const pct = s.answered > 0 ? Math.round((s.correct / s.answered) * 100) : 0;
            return `
              <div class="parent-topic-row">
                <div class="parent-topic-head">
                  <span>${u.emoji} ${u.en} <span style="color:var(--ink-muted);font-weight:700;">• ${u.idName}</span></span>
                  <span>${renderStars(s.stars || 0)} &nbsp; ${s.answered ? `${pct}%` : '—'}</span>
                </div>
                <div class="mini-bar"><div style="width:${pct}%;background:${u.color};"></div></div>
              </div>`;
          }).join('')}
        </div>
      `).join('')}

      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-top:22px;padding-top:16px;border-top:2px solid var(--border);">
        <button type="button" class="btn btn-soft btn-sm" id="btn-edit-profile">✏️ ${t('Edit Profile', 'Ubah Profil', mode)}</button>
        <button type="button" class="btn btn-coral btn-sm" id="btn-reset">🗑️ ${t('Reset Progress', 'Ulang Progres', mode)}</button>
      </div>
    </section>
  `;

  document.getElementById('btn-edit-profile').addEventListener('click', () => {
    parentUnlocked = false;
    gateQuestion = null;
    navigate('welcome');
  });

  document.getElementById('btn-reset').addEventListener('click', () => {
    const ok = window.confirm('Reset all stars, stickers, and progress? / Hapus semua bintang dan progres belajar?');
    if (!ok) return;
    state = resetState();
    parentUnlocked = false;
    gateQuestion = null;
    showToast('Progress reset / Progres direset');
    navigate('welcome');
  });
}

// ---------- Main Render ----------

function render() {
  syncChrome();
  switch (view) {
    case 'welcome':
      renderWelcome();
      break;
    case 'home':
      renderHome();
      break;
    case 'learn':
      renderLearn();
      break;
    case 'quiz':
      renderQuiz();
      break;
    case 'result':
      renderResult();
      break;
    case 'stickers':
      renderStickers();
      break;
    case 'parent':
      renderParent();
      break;
    default:
      renderHome();
  }
}

// ---------- Global Event Bindings ----------

document.getElementById('btn-home').addEventListener('click', () => {
  playSfx('tap', state.settings.sound);
  if (state.onboarded) navigate('home');
});

document.getElementById('btn-sound').addEventListener('click', () => {
  state.settings.sound = !state.settings.sound;
  saveState(state);
  syncChrome();
  if (state.settings.sound) playSfx('tap', true);
  else stopSpeaking();
});

document.querySelectorAll('.lang-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.settings.lang = btn.dataset.lang;
    saveState(state);
    playSfx('tap', state.settings.sound);
    render();
  });
});

document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    playSfx('tap', state.settings.sound);
    if (btn.dataset.view !== 'parent') parentUnlocked = false;
    navigate(btn.dataset.view);
  });
});

// Preload voices gently
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.getVoices();
}

// Register service worker for offline PWA use
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

render();
