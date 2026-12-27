import { playFamily, clearFamily, initFamily, recorder } from './family.js';
import { playSunny, sunnyKeyForText } from './voicepack.js';
import { greetingKey, lines } from './lines.js';
// SunnyMath — Cambridge Primary Stage 1 Mathematics (Bilingual EN/ID)
// Main SPA Controller

import {
  isDeviceVoiceAllowed,
  listVoicesFor,
  playSfx,
  setVoicePrefs,
  speak,
  stopSpeaking
} from './audio.js';
import { reactCharacter, renderAnalogClock, renderBuddySvg } from './components.js';
import { createIntro, missingFields, nameGreeting, profileSummary, validName } from './intro.js';
import { ACCESSORIES, BUDDIES, formatBuddyLine, formatBuddyLineId, getBuddy, isAccessoryUnlocked } from './buddies.js';
import { UNITS as MATH_UNITS } from './curriculum.js';
import { ENGLISH_UNITS } from './english.js';
import { SCIENCE_UNITS } from './science.js';
import { bi, escapeHtml, t, UI } from './i18n.js';
import { BADGES, loadState, recordSession, resetState, saveState } from './storage.js';

import { icon } from './icons.js';

const SUBJECTS = [
  { id: 'math', icon: 'math', en: 'Math', idName: 'Matematika', chip: 'Cambridge + Singapore Math', units: MATH_UNITS },
  { id: 'english', icon: 'english', en: 'English', idName: 'Bahasa Inggris', chip: 'Cambridge + UK Phonics', units: ENGLISH_UNITS },
  { id: 'science', icon: 'science', en: 'Science', idName: 'Sains', chip: 'Cambridge + IB PYP / Finlandia', units: SCIENCE_UNITS }
];

const ALL_UNITS = [...MATH_UNITS, ...ENGLISH_UNITS, ...SCIENCE_UNITS];

function generateMixedDaily() {
  const pickOne = list => {
    const unit = list[Math.floor(Math.random() * list.length)];
    const questions = unit.generateQuestions(6);
    return questions[Math.floor(Math.random() * questions.length)];
  };
  return [
    pickOne(MATH_UNITS),
    pickOne(MATH_UNITS),
    pickOne(ENGLISH_UNITS),
    pickOne(ENGLISH_UNITS),
    pickOne(SCIENCE_UNITS)
  ];
}



let state = loadState();
initFamily(); // muat rekaman suara keluarga (IndexedDB) ke cache
// Apply saved voice preferences immediately
setVoicePrefs({
  enVoice: state.settings.enVoice || '',
  idVoice: state.settings.idVoice || '',
  rate: typeof state.settings.speechRate === 'number' ? state.settings.speechRate : 0.96,
  deviceVoice: state.settings.deviceVoice === true
});

let view = state.onboarded && !missingFields(state.profile).length ? 'home' : 'welcome';
let intro = createIntro(state);
let activeSubject = 'math';
let homeWorld = 'home'; // Neutral until a subject tab is tapped.
let parentUnlocked = false;
let gateQuestion = null;
let buddyLineIdx = 0;

function getChildName() {
  return (state.profile.name || '').trim();
}



function getBuddyPhrases() {
  const b = getBuddy(state.profile.avatar);
  const n = getChildName();
  return b.greetings.map((g) => ({
    en: formatBuddyLine(g.en, n),
    id: formatBuddyLineId(g.id, n)
  }));
}

function activeBuddySvg(mood = 'happy') {
  return renderBuddySvg(state.profile.avatar || '🦉', mood, state.profile.accessory || 'none');
}

// Suara utama = rekaman keluarga; bila belum ada, paket suara Sunny bawaan
// yang ceria langsung aktif. Suara robot perangkat tidak bunyi otomatis.
function audioLanguage() {
  return state.settings.lang === 'en' ? 'en' : 'id';
}

function react(ids, after) {
  const lang = audioLanguage();
  const keys = ids[0] === 'hello'
    ? `${greetingKey(state.profile.gender)}-${lang}`
    : lang === 'en' ? `core-${ids[0]}-en` : ids.map(id => `core-${id}`);
  // Personal recordings override reactions in all modes, not explicit EN lessons.
  listenHumanFirst({familyIds:ids, sunnyKeys:keys, lang, after});
}

function deviceVoiceOn() {
  return state.settings.deviceVoice === true && isDeviceVoiceAllowed();
}

// Tombol dengar tanpa suara robot: rekaman keluarga dulu, lalu paket suara
// Sunny bawaan (klip eksplisit atau cocok teks chip/pelajaran). TTS perangkat
// hanya bila orang tua menyalakan izinnya di Suara & Nama.
function listenHumanFirst({ familyIds, sunnyKeys, text = '', lang = 'id', after, automatic = false } = {}) {
  stopSpeaking();
  if (!state.settings.sound) return;
  const keys = sunnyKeys || sunnyKeyForText(text, lang);
  const failed = err => {
    if (err?.name !== 'NotAllowedError' && text && deviceVoiceOn() && (!automatic || state.settings.autoSpeak === true)) {
      if (speak(text, lang, true)) return;
    }
    if (state.settings.sound) playSfx('greet', true);
    after?.();
  };
  const fromPack = () => playSunny(keys, failed, after);
  if (familyIds) playFamily(familyIds, fromPack, after);
  else fromPack();
}

function sayQuestion(q, lang, automatic = false) {
  const core = q.cue?.startsWith('core-');
  listenHumanFirst({
    familyIds: core && lang === 'id' ? q.cue.slice(5) : null,
    sunnyKeys: core && lang === 'id' ? q.cue : `${q.cue}-${lang}`,
    text: lang === 'en' ? q.speakEn || q.promptEn : q.speakId || q.promptId,
    lang, automatic
  });
}

function playFeature(key, after) {
  listenHumanFirst({sunnyKeys:`${key}-${audioLanguage()}`, after});
}

function speakGreet(key) {
  playFeature(key);
}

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

const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
let starFrame = null;
let starTarget = 0;

function updateHeaderStars() {
  if (starFrame !== null) cancelAnimationFrame(starFrame);
  starFrame = null;
  const from = Number($stars.textContent);
  const to = state.totalStars || 0;
  const increasing = to > starTarget && to > from;
  starTarget = to;
  if (!increasing || reducedMotion?.matches || typeof requestAnimationFrame !== 'function') {
    $stars.textContent = String(to);
    return;
  }
  let start;
  function tick(now) {
    start ??= now;
    const t = Math.min(1, (now - start) / 600);
    if (t === 1 || reducedMotion?.matches) {
      $stars.textContent = String(to);
      starFrame = null;
      return;
    }
    const value = String(from + Math.floor((to - from) * (1 - (1 - t) ** 3)));
    if ($stars.textContent !== value) $stars.textContent = value;
    starFrame = requestAnimationFrame(tick);
  }
  starFrame = requestAnimationFrame(tick);
}

function celebrateStars(anchorEl) {
  if (reducedMotion?.matches) return;
  const rect = anchorEl.getBoundingClientRect();
  const burst = document.createElement('div');
  burst.className = 'answer-burst';
  burst.setAttribute('aria-hidden', 'true');
  burst.style.left = `${rect.left + rect.width / 2}px`;
  burst.style.top = `${rect.top + rect.height / 2}px`;
  const colors = ['--sun', '--coral', '--sky', '--mint'];
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const star = document.createElement('span');
    star.style.background = `var(${colors[i % colors.length]})`;
    star.style.setProperty('--dx', `${Math.cos(angle) * (rect.width / 2 + 28)}px`);
    star.style.setProperty('--dy', `${Math.sin(angle) * (rect.height / 2 + 22)}px`);
    burst.appendChild(star);
  }
  document.body.appendChild(burst);
  setTimeout(() => burst.remove(), 800);
}

function launchConfetti(pieces = 42) {
  if (reducedMotion?.matches) return;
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

function syncWorld() {
  let world = 'home';
  if (view === 'welcome') world = 'intro';
  else if (view === 'home') world = homeWorld;
  else if (view === 'learn' || view === 'quiz' || view === 'result') {
    const session = view === 'quiz' ? quiz : view === 'result' ? lastResult : null;
    if (!session?.isDaily) {
      const unit = view === 'learn' ? activeUnit : session?.unit;
      world = SUBJECTS.find(subject => subject.units.includes(unit))?.id || activeSubject;
    }
  }
  document.body.dataset.world = world;
}

function syncChrome() {
  syncWorld();
  const mode = state.settings.lang;
  updateHeaderStars();
  $streak.textContent = String(state.streak || 0);
  $soundBtn.innerHTML = icon(state.settings.sound ? 'volume' : 'volume-off');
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
  if (nextView !== 'welcome' && (!state.onboarded || missingFields(state.profile).length)) return;
  if (view === 'welcome') intro.leave();
  stopSpeaking();
  recorder(null);
  if (nextView !== 'parent') parentUnlocked = false;
  view = nextView;
  render();
  if (view === 'home') react(['hello']);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderStars(count) {
  return [1, 2, 3]
    .map((n) => `<span class="${n <= count ? '' : 'dim'}">${icon('star')}</span>`)
    .join('');
}

// ---------- Views ----------

function renderWelcome() {
  intro.show($main, profile => {
    state.profile = profile;
    state.onboarded = true;
    saveState(state);
    launchConfetti(28);
    navigate('home');
  });
}

function renderHome() {
  const mode = state.settings.lang;
  const greeting = lines[greetingKey(state.profile.gender)];
  const phrase = getBuddyPhrases()[buddyLineIdx % getBuddyPhrases().length];
  const masteredCount = ALL_UNITS.filter((u) => (state.units[u.id]?.stars || 0) >= 3).length;
  const maxStars = ALL_UNITS.length * 3;
  const earnedUnitStars = ALL_UNITS.reduce((s, u) => s + (state.units[u.id]?.stars || 0), 0);
  const currentSub = SUBJECTS.find((s) => s.id === activeSubject) || SUBJECTS[0];

  $main.innerHTML = `
    <section class="hero-banner">
      <div class="hero-left">
        <button type="button" class="mascot-btn" id="btn-mascot-greet" aria-label="Tap your buddy to greet" title="Tap ${escapeHtml(getBuddy(state.profile.avatar).name)}!">
          ${activeBuddySvg('happy')}
        </button>
        <div class="hero-copy">
          <h1>${nameGreeting(getChildName(), mode)}</h1>
          <p id="buddy-fact">${escapeHtml(mode === 'en' ? phrase.en : phrase.id)}</p>
          <button type="button" class="speech-bubble" id="btn-bubble-greet" aria-label="${t('Hear a greeting','Dengar sapaan',mode)}">${icon('volume')} <span>${bi(greeting.en, greeting.id, mode)}</span></button>
        </div>
      </div>
      <div class="hero-cta">
        <button type="button" class="btn btn-sky" id="btn-daily">
          ${icon('zap')} ${mode === 'id' ? UI.home.dailyBtn.id : UI.home.dailyBtn.en}
        </button>
        <div class="progress-mini">${icon('star', 'ui-icon-sm')} ${earnedUnitStars}/${maxStars} • ${masteredCount}/${ALL_UNITS.length} ${t('mastered', 'tuntas', mode)}</div>
      </div>
    </section>

    <div class="subject-tabs" role="tablist" aria-label="Subjects">
      ${SUBJECTS.map((s, i) => {
        const subStars = s.units.reduce((acc, u) => acc + (state.units[u.id]?.stars || 0), 0);
        const subMax = s.units.length * 3;
        return `
          <button type="button" role="tab" aria-selected="${s.id === activeSubject}" class="subject-tab ${s.id} stagger-in ${s.id === activeSubject ? 'active' : ''}" style="--stagger-i:${i}" data-subject="${s.id}">
            <span class="st-icon">${icon(s.icon)}</span>
            <strong>${mode === 'id' ? s.idName : s.en}</strong>
            <small>${icon('star', 'ui-icon-sm')} ${subStars}/${subMax}</small>
          </button>`;
      }).join('')}
    </div>

    <div class="section-head">
      <h2>${icon(currentSub.icon)} ${mode === 'id' ? currentSub.idName : currentSub.en}</h2>
      <span class="curriculum-chip">${currentSub.chip}</span>
    </div>

    <section class="units-grid">
      ${currentSub.units.map((u, i) => {
        const uState = state.units[u.id] || { stars: 0, sessions: 0 };
        const stars = uState.stars || 0;
        return `
          <article class="unit-card stagger-in" style="--stagger-i:${Math.min(i, 8)}; --accent:${u.color}; --accent-soft:${u.soft};">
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
                ${icon('book')} ${mode === 'id' ? UI.home.learn.id : UI.home.learn.en}
              </button>
              <button type="button" class="btn btn-leaf btn-sm" data-play="${u.id}">
                ${icon('game')} ${mode === 'id' ? UI.home.play.id : UI.home.play.en}
              </button>
            </div>
          </article>`;
      }).join('')}
    </section>
  `;

  const onGreetTap = () => {
    buddyLineIdx = (buddyLineIdx + 1) % getBuddyPhrases().length;
    const key = `buddy-${getBuddy(state.profile.avatar).name.toLowerCase()}`;
    const bubble = document.getElementById('buddy-fact');
    const mascotEl = document.getElementById('btn-mascot-greet');
    if (bubble) {
      bubble.textContent = lines[key][audioLanguage()];
      bubble.classList.remove('pop');
      void bubble.offsetWidth;
      bubble.classList.add('pop');
    }
    if (mascotEl) {
      mascotEl.innerHTML = activeBuddySvg('cheer');
      reactCharacter(mascotEl, 'happy');
      setTimeout(() => {
        if (mascotEl) mascotEl.innerHTML = activeBuddySvg('happy');
      }, 1500);
    }
    speakGreet(key);
  };
  document.getElementById('btn-mascot-greet')?.addEventListener('click', onGreetTap);
  document.getElementById('btn-bubble-greet')?.addEventListener('click', () => react(['hello']));

  $main.querySelectorAll('[data-subject]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSfx('tap', state.settings.sound);
      stopSpeaking();
      activeSubject = btn.dataset.subject;
      homeWorld = activeSubject;
      syncWorld();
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
  stopSpeaking();
  const mode = state.settings.lang;
  const u = activeUnit;
  const lesson = u.lessons[lessonIdx];

  $main.innerHTML = `
    <div class="view-header">
      <button type="button" class="btn btn-soft btn-sm" id="btn-back-home">${icon('arrow-left')} ${mode === 'id' ? 'Kembali' : 'Back'}</button>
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
          ${mode !== 'id' ? `<button type="button" class="speak-btn" id="speak-en">${icon('volume')} EN</button>` : ''}
          ${mode !== 'en' ? `<button type="button" class="speak-btn id-btn" id="speak-id">${icon('volume')} ID</button>` : ''}
        </div>
      </div>

      <div class="visual-stage" id="lesson-stage">
        ${lesson.visual()}
      </div>

      <div class="learn-tip">
        ${icon('bulb')} ${mode === 'en' ? lesson.tipEn : mode === 'id' ? lesson.tipId : `${lesson.tipEn} — ${lesson.tipId}`}
      </div>

      <div class="learn-nav">
        <button type="button" class="btn btn-soft" id="btn-prev-lesson" ${lessonIdx === 0 ? 'disabled' : ''}>
          ${icon('arrow-left')} ${t('Prev', 'Sebelumnya', mode)}
        </button>
        ${
          lessonIdx < u.lessons.length - 1
            ? `<button type="button" class="btn btn-sky" id="btn-next-lesson">${t('Next', 'Lanjut', mode)} ${icon('arrow-right')}</button>`
            : `<button type="button" class="btn btn-leaf" id="btn-start-quiz">${icon('game')} ${t('Try Quiz!', 'Coba Latihan!', mode)}</button>`
        }
      </div>
    </section>
  `;

  document.getElementById('btn-back-home').addEventListener('click', () => navigate('home'));

  const spEn = document.getElementById('speak-en');
  if (spEn) spEn.addEventListener('click', () => listenHumanFirst({ sunnyKeys: `lesson-${u.id}-${lessonIdx}-en`, text: `${lesson.en} ${lesson.tipEn}`, lang: 'en' }));
  const spId = document.getElementById('speak-id');
  if (spId) spId.addEventListener('click', () => listenHumanFirst({ sunnyKeys: `lesson-${u.id}-${lessonIdx}-id`, text: `${lesson.id} ${lesson.tipId}`, lang: 'id' }));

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
        const complete = lessonCounted === items.length;
        if (complete) launchConfetti(28);
        listenHumanFirst({
          sunnyKeys: `num-${audioLanguage()}-${lessonCounted}`,
          after: complete ? () => react(['good', 'good2', 'good3']) : undefined
        });
      });
    });
  }

  // Interactive shapes / phonics / vocab / senses / materials speech buttons
  $main.querySelectorAll('.shape-chip, .phonics-tile').forEach((chip) => {
    chip.addEventListener('click', () => {
      // English vocabulary and phonics model the English word, not its translation.
      const useId = u.subject !== 'english' && audioLanguage() === 'id';
      listenHumanFirst({
        text: useId ? chip.dataset.speakId : chip.dataset.speakEn,
        lang: useId ? 'id' : 'en'
      });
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
      listenHumanFirst({sunnyKeys:`clock-${audioLanguage()}-${h}${m === 30 ? '-30' : ''}`});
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
    combo: 0,
    answered: false,
    firstTryCorrect: true,
    hintShown: false,
    selectedMsg: null
  };
  navigate('quiz');
}

function renderQuiz() {
  stopSpeaking();
  const mode = state.settings.lang;
  const q = quiz.questions[quiz.index];
  const nm = getChildName();
  const pct = Math.round(((quiz.index + (quiz.answered ? 1 : 0)) / quiz.questions.length) * 100);
  const title = quiz.isDaily
    ? `${icon('zap')} ${t('Daily Warm-Up', 'Pemanasan Harian', mode)}`
    : `${quiz.unit.emoji} ${mode === 'id' ? quiz.unit.idName : quiz.unit.en}`;
  const colsClass = q.cols === 2 || q.options.length === 2 ? '' : q.options.length === 4 ? 'cols-4' : 'cols-3';

  $main.innerHTML = `
    <div class="view-header">
      <button type="button" class="btn btn-soft btn-sm" id="btn-quit-quiz">${icon('arrow-left')} ${mode === 'id' ? 'Keluar' : 'Exit'}</button>
      <div class="view-header-title">
        <h2>${title}</h2>
        <small>${t('Question', 'Soal', mode)} ${quiz.index + 1} / ${quiz.questions.length}</small>
      </div>
      <div style="display:flex;gap:6px;align-items:center;">
        ${quiz.combo >= 2 ? `<span class="combo-pill pop">${icon('fire')} ${quiz.combo}×</span>` : ''}
        <div style="font-family:var(--font-display);font-weight:700;color:#8A5A00;background:#FFF3C4;padding:6px 12px;border-radius:999px;">
          ${icon('star', 'ui-icon-sm')} ${quiz.correct}
        </div>
      </div>
    </div>

    <div class="progress-track" aria-label="Progress ${pct}%">
      <div class="progress-fill" style="width:${pct}%"></div>
    </div>

    <section class="play-card">
      <div class="quiz-buddy-row">
        <div id="quiz-mascot">${activeBuddySvg('think')}</div>
        <div class="buddy-chip" id="quiz-buddy-msg">
          ${escapeHtml(getBuddy(state.profile.avatar).name)}: ${nm ? (mode === 'en' ? `You've got this, ${escapeHtml(nm)}! Listen & tap!` : `Semangat, ${escapeHtml(nm)}! Dengar dan pilih ya!`) : t('Take your time! Tap speaker to listen.', 'Pelan-pelan ya! Tekan speaker untuk mendengar.', mode)}
        </div>
      </div>

      <div class="question-top">
        <div class="question-prompt">${bi(q.promptEn, q.promptId, mode)}</div>
        <div class="speak-group">
          ${mode !== 'id' ? `<button type="button" class="speak-btn" id="q-speak-en">${icon('volume')} EN</button>` : ''}
          ${mode !== 'en' ? `<button type="button" class="speak-btn id-btn" id="q-speak-id">${icon('volume')} ID</button>` : ''}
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
            ? `<div class="hint-box">${icon('bulb')} <span>${mode === 'en' ? escapeHtml(q.hintEn) : mode === 'id' ? escapeHtml(q.hintId) : `${escapeHtml(q.hintEn)} — ${escapeHtml(q.hintId)}`}</span></div>`
            : ''
        }
      </div>

      <div id="feedback-slot"></div>

      <div class="quiz-footer-tools">
        <button type="button" class="btn btn-soft btn-sm" id="btn-hint" ${quiz.answered ? 'disabled' : ''}>
          ${icon('bulb')} ${t(UI.quiz.hint.en, UI.quiz.hint.id, mode)}
        </button>
        <span style="font-size:0.82rem;font-weight:800;color:var(--ink-muted);">
          ${t('Take your time!', 'Tidak usah buru-buru!', mode)}
        </span>
      </div>
    </section>
  `;

  document.getElementById('btn-quit-quiz').addEventListener('click', () => navigate('home'));

  for (const lang of ['en', 'id']) {
    document.getElementById(`q-speak-${lang}`)?.addEventListener('click', () => sayQuestion(q, lang));
  }
  // Run in the initiating gesture. A new action cancels both the clip and its continuation.
  const readCurrent = () => {
    if (view !== 'quiz' || quiz.questions[quiz.index] !== q || quiz.answered || document.getElementById('voice-modal')) return;
    const english = mode === 'both' && ENGLISH_UNITS.some(u => u.id === q.unitId);
    sayQuestion(q, english ? 'en' : audioLanguage(), true);
  };
  if (quiz.isDaily && !quiz.introduced) {
    quiz.introduced = true;
    playFeature('daily', readCurrent);
  } else readCurrent();

  document.getElementById('btn-hint').addEventListener('click', () => {
    playSfx('tap', state.settings.sound);
    quiz.hintShown = true;
    document.getElementById('hint-slot').innerHTML = `
      <div class="hint-box">${icon('bulb')} <span>${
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
        if (quiz.firstTryCorrect) {
          quiz.correct += 1;
          quiz.combo += 1;
        }
        celebrateStars(btn);
        btn.classList.add('correct', 'pop');
        optButtons.forEach((b) => (b.disabled = true));

        const qMascot = document.getElementById('quiz-mascot');
        const qBuddy = document.getElementById('quiz-buddy-msg');
        if (qMascot) qMascot.innerHTML = activeBuddySvg('cheer');
        reactCharacter(qMascot, 'celebrate');

        const isCombo = quiz.combo >= 3;
        if (isCombo) {
          playSfx('combo', state.settings.sound);
          launchConfetti(26);
        } else {
          playSfx('correct', state.settings.sound);
        }

        const nm = getChildName();
        const buddy = getBuddy(state.profile.avatar);
        const bPraise = buddy.praise[Math.floor(Math.random() * buddy.praise.length)];
        const praiseEn = isCombo
          ? `Woohoo! ${quiz.combo} in a row${nm ? `, ${nm}` : ''}!`
          : formatBuddyLine(bPraise.en, nm);
        const praiseId = isCombo
          ? `Wih! ${quiz.combo} berturut-turut${nm ? `, ${nm}` : ''}!`
          : formatBuddyLineId(bPraise.id, nm);

        if (qBuddy) {
          qBuddy.textContent = mode === 'en' ? praiseEn : praiseId;
        }
        // The combo recording specifically says three, not four or five.
        react(quiz.combo === 3 ? ['combo'] : ['good', 'good2', 'good3']);

        const isLast = quiz.index >= quiz.questions.length - 1;
        document.getElementById('feedback-slot').innerHTML = `
          <div class="feedback-banner ok pop">
            <div class="feedback-msg">${bi(praiseEn, praiseId, mode)}</div>
            <button type="button" class="btn btn-leaf" id="btn-next-q">
              ${isLast ? t(UI.quiz.finish.en, UI.quiz.finish.id, mode) : `${t(UI.quiz.next.en, UI.quiz.next.id, mode)} ${icon('arrow-right')}`}
            </button>
          </div>`;
        document.getElementById('btn-next-q').addEventListener('click', advanceQuiz);
      } else {
        quiz.firstTryCorrect = false;
        quiz.combo = 0;
        btn.classList.add('wrong', 'wiggle');
        reactCharacter(document.getElementById('quiz-mascot'), 'encourage');
        btn.disabled = true;
        playSfx('wrong', state.settings.sound);

        const nm = getChildName();
        const buddy = getBuddy(state.profile.avatar);
        const tryEn = formatBuddyLine(buddy.tryAgain[0].en, nm);
        const tryId = formatBuddyLineId(buddy.tryAgain[0].id, nm);
        const qBuddy = document.getElementById('quiz-buddy-msg');
        if (qBuddy) qBuddy.textContent = mode === 'en' ? tryEn : tryId;
        react(['retry', 'retry2']);

        quiz.hintShown = true;
        document.getElementById('hint-slot').innerHTML = `
          <div class="hint-box">${icon('bulb')} <span>${
            mode === 'en'
              ? escapeHtml(q.hintEn)
              : mode === 'id'
              ? escapeHtml(q.hintId)
              : `${escapeHtml(q.hintEn)} — ${escapeHtml(q.hintId)}`
          }</span></div>`;
        document.getElementById('feedback-slot').innerHTML = `
          <div class="feedback-banner try">
            <div class="feedback-msg">${bi(tryEn, tryId, mode)}</div>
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
    navigate('result');
    playSfx('win', state.settings.sound);
    if (res.earnedStars >= 2) launchConfetti(54);
    const celebrate = res.newlyUnlocked.length ? () => playFeature('sticker') : undefined;
    if (res.earnedStars) react(['finish'], celebrate);
    else playFeature('done', celebrate);

  }
}

function renderResult() {
  const mode = state.settings.lang;
  const r = lastResult;
  const newBadgeObjs = r.newlyUnlocked.map((id) => BADGES.find((b) => b.id === id)).filter(Boolean);

  $main.innerHTML = `
    <section class="result-card">
      <div style="width:96px;height:96px;margin:0 auto;">${activeBuddySvg('cheer')}</div>
      <h1 style="font-family:var(--font-display);font-size:1.9rem;margin:8px 0 4px;">
        ${r.earnedStars === 3 ? t('Superstar!', 'Luar Biasa!', mode) : r.earnedStars === 2 ? t('Great Work!', 'Kerja Bagus!', mode) : t('Nice Try!', 'Usaha Hebat!', mode)}
        ${icon(r.earnedStars === 3 ? 'party' : r.earnedStars === 2 ? 'clap' : 'thumbs-up')}
      </h1>
      <div class="result-stars">${renderStars(r.earnedStars)}</div>
      <div class="result-score">${r.correct} / ${r.total} ${t('first-try correct', 'benar di percobaan pertama', mode)}</div>

      ${
        newBadgeObjs.length
          ? `<div class="learn-tip" style="background:#FFF6D6;border-color:#F7CE68;color:#7A5400;">
              ${icon('trophy')} <strong>${t('New Sticker Unlocked!', 'Stiker Baru Terbuka!', mode)}</strong><br/>
              ${newBadgeObjs.map((b) => `${b.emoji} ${mode === 'id' ? b.id_name : b.en}`).join(' • ')}
            </div>`
          : ''
      }

      <div class="result-actions">
        <button type="button" class="btn btn-soft" id="res-home">${icon('map')} ${t('Worlds', 'Dunia', mode)}</button>
        <button type="button" class="btn btn-primary" id="res-replay">${icon('refresh')} ${t('Play Again', 'Main Lagi', mode)}</button>
      </div>
    </section>
  `;

  document.getElementById('res-home').addEventListener('click', () => navigate('home'));
  document.getElementById('res-replay').addEventListener('click', () => {
    startQuiz({ unitId: r.unit?.id || null, isDaily: r.isDaily });
  });
}

function renderStickers(reveal = true) {
  const mode = state.settings.lang;
  const buddy = getBuddy(state.profile.avatar);
  const curAcc = state.profile.accessory || 'none';

  $main.innerHTML = `
    <section class="wardrobe-card">
      <div class="wardrobe-top">
        <div id="wardrobe-buddy">${activeBuddySvg('cheer')}</div>
        <div style="flex:1;min-width:190px;">
          <h2 style="font-family:var(--font-display);margin:0 0 4px;">${buddy.name} — ${mode === 'id' ? buddy.kindId : buddy.kindEn}</h2>
          <small>${escapeHtml(lines[`buddy-${buddy.name.toLowerCase()}`][audioLanguage()])}</small>
          <p style="margin:0;font-weight:700;color:#6B4D09;font-size:0.9rem;">
            ${t('Collect stars to dress up your buddy!', 'Kumpulkan bintang untuk mendandani teman belajarmu!', mode)}
          </p>
        </div>
        <button type="button" class="btn btn-soft btn-sm" id="btn-switch-buddy">${icon('swap')} ${t('Change Buddy', 'Ganti Buddy', mode)}</button>
      </div>
      <div class="wardrobe-grid">
        ${ACCESSORIES.map((acc) => {
          const unlocked = isAccessoryUnlocked(acc.id, state.totalStars);
          const active = curAcc === acc.id;
          return `
            <button type="button" class="acc-btn ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-acc="${acc.id}" ${unlocked ? '' : 'disabled'}>
              <span class="acc-emoji">${unlocked ? acc.emoji : icon('lock', 'ui-icon-lg')}</span>
              <span>${mode === 'id' ? acc.idName : acc.en}</span>
              <small>${unlocked ? (active ? t('On', 'Dipakai', mode) : t('Tap', 'Pakai', mode)) : `${icon('star', 'ui-icon-sm')} ${acc.starsReq}`}</small>
            </button>`;
        }).join('')}
      </div>
    </section>

    <div class="section-head">
      <h2>${icon('trophy')} ${t('Sticker Book', 'Buku Stiker', mode)}</h2>
      <span class="curriculum-chip">${state.badges.length} / ${BADGES.length}</span>
    </div>

    <section class="badges-grid">
      ${BADGES.map((b, i) => {
        const unlocked = state.badges.includes(b.id);
        return `
          <div class="badge-card ${reveal ? 'stagger-in' : ''} ${unlocked ? '' : 'locked'}" style="--stagger-i:${Math.min(i, 8)}">
            <div class="badge-emoji">${unlocked ? b.emoji : icon('lock', 'ui-icon-lg')}</div>
            <h3>${mode === 'id' ? b.id_name : b.en}</h3>
            <p>${mode === 'en' ? b.descEn : mode === 'id' ? b.descId : `${b.descEn}`}</p>
          </div>`;
      }).join('')}
    </section>
  `;

  document.getElementById('btn-switch-buddy')?.addEventListener('click', () => {
    const idx = BUDDIES.findIndex((b) => b.id === state.profile.avatar);
    const next = BUDDIES[(idx + 1) % BUDDIES.length];
    state.profile.avatar = next.id;
    saveState(state);
    playSfx('greet', state.settings.sound);
    playFeature(`buddy-${next.name.toLowerCase()}`);
    renderStickers(false);
    reactCharacter('#wardrobe-buddy', 'happy');
  });

  $main.querySelectorAll('[data-acc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const accId = btn.dataset.acc;
      if (!isAccessoryUnlocked(accId, state.totalStars)) return;
      state.profile.accessory = accId;
      saveState(state);
      playSfx('combo', state.settings.sound);
      launchConfetti(18);
      react(['accessory']);
      renderStickers(false);
      reactCharacter('#wardrobe-buddy', 'celebrate');
    });
  });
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
        <div>${icon('lock', 'ui-icon-xl')}</div>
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
      <h2>${icon('users')} ${t('Parent Corner', 'Sudut Orang Tua', mode)}</h2>
      <span class="curriculum-chip">Cambridge • Singapore • UK Phonics • IB PYP</span>
    </div>

    <section class="parent-panel">
      <div class="parent-note">${profileSummary(state.profile, mode)}</div>
      <div class="kpi-row">
        <div class="kpi-box"><div class="kpi-val">${state.totalSessions}</div><div class="kpi-lbl">${t('Sessions', 'Sesi', mode)}</div></div>
        <div class="kpi-box"><div class="kpi-val">${acc}%</div><div class="kpi-lbl">${t('First-Try Acc.', 'Akurasi', mode)}</div></div>
        <div class="kpi-box"><div class="kpi-val">${icon('star', 'ui-icon-sm')} ${state.totalStars}</div><div class="kpi-lbl">${t('Stars', 'Bintang', mode)}</div></div>
        <div class="kpi-box"><div class="kpi-val">${icon('fire')} ${state.streak}</div><div class="kpi-lbl">${t('Day Streak', 'Hari Beruntun', mode)}</div></div>
      </div>

      <section id="family" class="learn-tip"></section>
      <div class="parent-note">
        ${
          weakest
            ? `${icon('bulb')} <strong>Saran Pendampingan:</strong> Topik <em>${weakest.u.idName} (${weakest.u.en})</em> saat ini akurasinya ${weakest.pct}%. Coba ulangi kartu <strong>Belajar</strong> bersama anak dengan benda nyata di rumah.`
            : `${icon('bulb')} <strong>Tip Pendampingan:</strong> Mulai dari 1 sesi Pemanasan Harian (5 soal campuran Math, English & Science) setiap hari. Gunakan mode <strong>EN/ID</strong> agar anak terbiasa mendengar istilah Cambridge sambil memahami maknanya.`
        }
      </div>

      ${SUBJECTS.map((sub) => `
        <h3 class="parent-subject-head">${icon(sub.icon)} ${sub.en} <span style="color:var(--ink-muted);font-size:0.82rem;font-family:var(--font-body);">• ${sub.chip}</span></h3>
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
        <button type="button" class="btn btn-soft btn-sm" id="btn-edit-profile">${icon('edit')} ${t('Edit Profile', 'Ubah Profil', mode)}</button>
        <button type="button" class="btn btn-coral btn-sm" id="btn-reset">${icon('trash')} ${t('Reset Progress', 'Ulang Progres', mode)}</button>
      </div>
    </section>
  `;

  recorder(document.getElementById('family'), mode === 'en', stopSpeaking, getChildName());
  document.getElementById('btn-edit-profile').addEventListener('click', () => {
    parentUnlocked = false;
    gateQuestion = null;
    intro = createIntro(state, true);
    navigate('welcome');
  });

  document.getElementById('btn-reset').addEventListener('click', () => {
    const ok = window.confirm('Delete recordings and progress? / Hapus rekaman dan progres belajar?');
    if (!ok) return;
    clearFamily();
    state = resetState();
    setVoicePrefs({ deviceVoice:false });
    intro = createIntro(state);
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

// ---------- Voice & Name Settings Modal ----------

function openVoiceModal() {
  document.getElementById('voice-modal')?.remove();
  const mode = state.settings.lang;
  const enVoices = listVoicesFor('en');
  const idVoices = listVoicesFor('id');
  const curRate = state.settings.speechRate || 0.96;

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.id = 'voice-modal';
  backdrop.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Voice settings">
      <div class="modal-head">
        <h3>${icon('mic')} ${t('Voice & Name', 'Suara & Nama', mode)}</h3>
        <button type="button" class="icon-btn" id="close-voice-modal" aria-label="Close">${icon('close')}</button>
      </div>

      <div class="field-group">
        <label for="vm-name">${t("Child's Name", 'Nama Anak (untuk disapa Sunny)', mode)}</label>
        <input id="vm-name" class="text-input" maxlength="20" placeholder="e.g. Aisyah / Budi" value="${escapeHtml(state.profile.name)}" />
      </div>

      <div class="field-group">
        <label for="vm-id-voice">🇮🇩 ${t('Indonesian Voice', 'Suara Bahasa Indonesia', mode)}</label>
        <select id="vm-id-voice" class="select-input">
          <option value="">Auto</option>
          ${idVoices.map((v) => `<option value="${escapeHtml(v.name)}" ${state.settings.idVoice === v.name ? 'selected' : ''}>${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`).join('')}
        </select>
      </div>

      <div class="field-group">
        <label for="vm-en-voice">🇬🇧 ${t('English Voice', 'Suara Bahasa Inggris', mode)}</label>
        <select id="vm-en-voice" class="select-input">
          <option value="">Auto</option>
          ${enVoices.map((v) => `<option value="${escapeHtml(v.name)}" ${state.settings.enVoice === v.name ? 'selected' : ''}>${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`).join('')}
        </select>
      </div>

      <div class="field-group">
        <label>${t('Speaking Speed', 'Kecepatan Bicara', mode)}</label>
        <div class="speed-pills">
          <button type="button" class="speed-pill ${curRate <= 0.88 ? 'active' : ''}" data-rate="0.86">${icon('turtle')} Pelan</button>
          <button type="button" class="speed-pill ${curRate > 0.88 && curRate < 1.02 ? 'active' : ''}" data-rate="0.96">${icon('smile')} Pas</button>
          <button type="button" class="speed-pill ${curRate >= 1.02 ? 'active' : ''}" data-rate="1.05">${icon('rocket')} Ceria</button>
        </div>
      </div>

      <div class="field-group" style="display:flex;align-items:center;gap:10px;">
        <input type="checkbox" id="vm-devicevoice" ${state.settings.deviceVoice === true ? 'checked' : ''} style="width:20px;height:20px;" />
        <label for="vm-devicevoice" style="margin:0;">${t('Allow device robot voice (TTS) — off by default; cheerful Sunny voice pack is active, family recordings override it', 'Izinkan suara robot perangkat (TTS) — mati secara bawaan; paket suara Sunny yang ceria sudah aktif, rekaman keluarga menimpanya', mode)}</label>
      </div>

      <div class="field-group" style="display:flex;align-items:center;gap:10px;">
        <input type="checkbox" id="vm-autospeak" ${state.settings.autoSpeak === true && state.settings.deviceVoice === true ? 'checked' : ''} ${state.settings.deviceVoice === true ? '' : 'disabled'} style="width:20px;height:20px;" />
        <label for="vm-autospeak" style="margin:0;">${t('Auto-read questions with the robot voice (needs the permission above)', 'Bacakan soal otomatis dengan suara robot (butuh izin di atas)', mode)}</label>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px;">
        <button type="button" class="btn btn-soft btn-sm" id="vm-test-id" style="flex:1;">${icon('volume')} Tes ID</button>
        <button type="button" class="btn btn-soft btn-sm" id="vm-test-en" style="flex:1;">${icon('volume')} Test EN</button>
        <button type="button" class="btn btn-leaf btn-sm" id="vm-save" style="flex:1.2;">${icon('save')} ${t('Save', 'Simpan', mode)}</button>
      </div>
      <p style="font-size:0.75rem;color:var(--ink-muted);margin:12px 0 0;line-height:1.35;">
        ${t('The cheerful Sunny voice pack plays by default. Record family voice in Parents → Family Voice Studio to override it with your own voice. The robot voice only plays if you allow it above.', 'Paket suara Sunny yang ceria berbunyi secara bawaan. Rekam suara keluarga di Orang Tua → Studio Rekam Suara Keluarga untuk menimpanya dengan suara Ayah/Bunda sendiri. Suara robot hanya berbunyi bila izin di atas dinyalakan.', mode)}
      </p>
    </div>
  `;

  stopSpeaking();
  document.body.appendChild(backdrop);
  let draftRate = curRate;

  const close = () => {
    stopSpeaking();
    // Batal tanpa simpan: kembalikan gerbang robot ke pengaturan tersimpan.
    setVoicePrefs({ deviceVoice: state.settings.deviceVoice === true });
    backdrop.remove();
  };
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  document.getElementById('close-voice-modal').addEventListener('click', close);

  backdrop.querySelectorAll('.speed-pill').forEach((p) => {
    p.addEventListener('click', () => {
      draftRate = Number(p.dataset.rate);
      backdrop.querySelectorAll('.speed-pill').forEach((x) => x.classList.remove('active'));
      p.classList.add('active');
    });
  });

  const deviceVoiceBox = document.getElementById('vm-devicevoice');
  const autoSpeakBox = document.getElementById('vm-autospeak');
  const testIdBtn = document.getElementById('vm-test-id');
  const testEnBtn = document.getElementById('vm-test-en');
  const syncDeviceVoiceUi = () => {
    const on = deviceVoiceBox.checked;
    autoSpeakBox.disabled = !on;
    if (!on) autoSpeakBox.checked = false;
    // Tombol tes memutar paket Sunny, jadi selalu aktif.
    // Pilihan suara/kecepatan robot hanya relevan bila izinnya menyala.
    document.getElementById('vm-id-voice').disabled = !on;
    document.getElementById('vm-en-voice').disabled = !on;
    backdrop.querySelectorAll('.speed-pill').forEach((p) => { p.disabled = !on; });
    if (!on) stopSpeaking();
  };
  deviceVoiceBox.addEventListener('change', syncDeviceVoiceUi);
  syncDeviceVoiceUi();

  const applyDraft = () => {
    const nm = document.getElementById('vm-name').value.trim();
    const idV = document.getElementById('vm-id-voice').value;
    const enV = document.getElementById('vm-en-voice').value;
    const deviceVoice = deviceVoiceBox.checked;
    const autoS = deviceVoice && autoSpeakBox.checked;
    setVoicePrefs({ enVoice: enV, idVoice: idV, rate: draftRate, deviceVoice });
    return { nm, idV, enV, autoS, deviceVoice };
  };

  const sample = document.createElement('p');
  testIdBtn.disabled = testEnBtn.disabled = !state.settings.sound;
  if (!state.settings.sound) sample.textContent = t('Turn sound on first.', 'Aktifkan suara dahulu.', mode);
  sample.setAttribute('role', 'status');
  testEnBtn.parentElement.after(sample);
  for (const [button, lang] of [[testIdBtn, 'id'], [testEnBtn, 'en']]) {
    button.addEventListener('click', () => {
      stopSpeaking();
      sample.textContent = lines.test[lang];
      playSunny(`test-${lang}`, () => {
        sample.textContent = t('Sample unavailable.', 'Contoh suara belum tersedia.', mode);
      });
    });
  }

  document.getElementById('vm-save').addEventListener('click', () => {
    const field = document.getElementById('vm-name');
    if (!validName(field.value)) {
      field.setCustomValidity(t('Enter a name.', 'Isi nama dahulu.', mode));
      field.reportValidity();
      field.oninput = () => field.setCustomValidity('');
      return;
    }
    const { nm, idV, enV, autoS, deviceVoice } = applyDraft();
    state.profile.name = nm;
    state.settings.idVoice = idV;
    state.settings.enVoice = enV;
    state.settings.speechRate = draftRate;
    state.settings.deviceVoice = deviceVoice;
    state.settings.deviceVoiceMigrated = true;
    state.settings.autoSpeak = autoS;
    state.settings.autoSpeakMigrated = true;
    saveState(state);
    playSfx('correct', state.settings.sound);
    showToast(nm ? `Saved! Hi, ${nm}!` : 'Voice settings saved!');
    close();
    if (view !== 'quiz' || !quiz.answered) render();
  });
}

document.getElementById('btn-voice')?.addEventListener('click', () => {
  playSfx('tap', state.settings.sound);
  openVoiceModal();
});

// ---------- Global Event Bindings ----------

document.getElementById('btn-home').addEventListener('click', () => {
  playSfx('tap', state.settings.sound);
  if (view === 'welcome') intro.replay();
  else if (state.onboarded) navigate('home');
});

document.getElementById('btn-sound').addEventListener('click', () => {
  state.settings.sound = !state.settings.sound;
  saveState(state);
  syncChrome();
  if (view === 'welcome') { renderWelcome(); return; }
  if (state.settings.sound && view === 'home') { react(['hello']); return; }
  if (state.settings.sound) playSfx('tap', true);
  else stopSpeaking();
});

document.querySelectorAll('.lang-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (view === 'quiz' && quiz.answered) return;
    stopSpeaking();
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

// Register service worker for offline PWA use. updateViaCache 'none'
// membuat browser selalu memeriksa sw.js terbaru, dan saat versi baru
// mengambil alih halaman dimuat ulang SEKALI (penjaga sessionStorage
// mencegah reload loop) supaya HP tidak terjebak cache lama.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    try {
      if (sessionStorage.getItem('sunnymath-sw-reloaded')) return;
      sessionStorage.setItem('sunnymath-sw-reloaded', '1');
    } catch { /* sessionStorage tidak tersedia: tetap muat ulang sekali */ }
    location.reload();
  });
  navigator.serviceWorker
    .register('./sw.js', { updateViaCache: 'none' })
    .then((reg) => reg.update().catch(() => {}))
    .catch(() => {});
}

render();
if (view === 'home') react(['hello']);
