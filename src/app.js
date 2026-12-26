import { playFamily, clearFamily, initFamily, recorder } from './family.js';
// SunnyMath — Cambridge Primary Stage 1 Mathematics (Bilingual EN/ID)
// Main SPA Controller

import {
  canListen,
  isDeviceVoiceAllowed,
  listVoicesFor,
  listenOnce,
  playSfx,
  setVoicePrefs,
  speak,
  stopSpeaking
} from './audio.js';
import { mascotSvg, renderAnalogClock, renderBuddySvg } from './components.js';
import { ACCESSORIES, BUDDIES, formatBuddyLine, formatBuddyLineId, getBuddy, isAccessoryUnlocked } from './buddies.js';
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

const AVATARS = BUDDIES.map((b) => ({ emoji: b.id, label: b.name, kindEn: b.kindEn, kindId: b.kindId }));

let state = loadState();
initFamily(); // muat rekaman suara keluarga (IndexedDB) ke cache
// Apply saved voice preferences immediately
setVoicePrefs({
  enVoice: state.settings.enVoice || '',
  idVoice: state.settings.idVoice || '',
  rate: typeof state.settings.speechRate === 'number' ? state.settings.speechRate : 0.96,
  deviceVoice: state.settings.deviceVoice === true
});

let view = state.onboarded ? 'home' : 'welcome';
let activeSubject = 'math';
let parentUnlocked = false;
let gateQuestion = null;
let buddyLineIdx = 0;

function getChildName() {
  return (state.profile.name || '').trim();
}

function capitalizeName(raw) {
  return raw
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function extractSpokenName(transcript) {
  if (!transcript) return '';
  let s = transcript.trim().replace(/[.!?,]+$/g, '');
  // Strip common intro phrases in ID & EN
  s = s.replace(/^(halo|hai|hi|hello|nama\s+aku|namaku|nama\s+saya|aku|saya|panggil\s+aku|my\s+name\s+is|i\s+am|i'm|call\s+me)\s+/i, '');
  return capitalizeName(s);
}

function timeGreeting(mode = 'both') {
  const h = new Date().getHours();
  const name = getChildName();
  const enName = name ? `, ${name}` : '';
  const idName = name ? `, ${name}` : '';
  if (h < 11) {
    return { en: `Good morning${enName}!`, id: `Selamat pagi${idName}!` };
  }
  if (h < 15) {
    return { en: `Good afternoon${enName}!`, id: `Selamat siang${idName}!` };
  }
  if (h < 18) {
    return { en: `Good afternoon${enName}!`, id: `Selamat sore${idName}!` };
  }
  return { en: `Good evening${enName}!`, id: `Selamat malam${idName}!` };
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

// Suara utama = rekaman manusia/keluarga. Tanpa klip rekaman, momen ini
// cukup ditemani efek suara — suara AI/TTS tidak bunyi otomatis.
function react(ids) {
  stopSpeaking();
  if (!state.settings.sound) return;
  playFamily(ids);
}

function deviceVoiceOn() {
  return state.settings.deviceVoice === true && isDeviceVoiceAllowed();
}

// Tombol dengar tanpa suara robot: rekaman keluarga yang relevan dulu;
// tanpa rekaman, marimba lembut + petunjuk singkat untuk orang tua.
// TTS perangkat hanya bila orang tua menyalakan izinnya di Suara & Nama.
function listenHumanFirst({ familyIds = null, text = '', lang = 'id' } = {}) {
  stopSpeaking();
  if (!state.settings.sound) return;
  const noRobot = () => {
    if (deviceVoiceOn() && text) {
      speak(text, lang, true);
      return;
    }
    playSfx('greet', true);
    const mode = state.settings.lang;
    showToast(t(
      '🎙️ Record family voice in Parents → Family Voice Studio',
      '🎙️ Rekam suara keluarga di Orang Tua → Studio Rekam',
      mode
    ));
  };
  if (familyIds) playFamily(familyIds, noRobot);
  else noRobot();
}

function familyInstructionFor(q) {
  const idText = q.speakId || q.promptId || '';
  if (/berapa jumlah benda|ada berapa/i.test(idText)) return 'q-count';
  if (/angka berapa yang hilang/i.test(idText)) return 'q-missing';
  if (/nama bangun/i.test(idText)) return 'q-shape';
  if (/jam berapa/i.test(idText)) return 'q-clock';
  if (/berapa jumlah semuanya|jumlah semuanya/i.test(idText)) return 'q-total';
  return null;
}

function speakGreet() {
  react(['hello', 'buddy']);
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
  recorder(null);
  if (nextView !== 'parent') parentUnlocked = false;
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
  const hasMic = canListen();
  $main.innerHTML = `
    <section class="welcome-card">
      <div class="float" style="width:96px;height:96px;margin:0 auto;">${activeBuddySvg('cheer')}</div>
      <h1 class="welcome-title">Welcome to SunnyMath!</h1>
      <p class="welcome-sub">Cambridge Primary Stage 1 • Math, English & Science (EN / ID)</p>

      <div style="margin-bottom:10px;font-weight:800;color:var(--ink-soft);">
        ${t('Pick your buddy', 'Pilih teman belajarmu', mode)}
      </div>
      <div class="avatar-picker" id="avatar-picker">
        ${AVATARS.map(
          (a) => `
          <button type="button" class="avatar-option ${state.profile.avatar === a.emoji ? 'selected' : ''}" data-avatar="${a.emoji}">
            ${renderBuddySvg(a.emoji, state.profile.avatar === a.emoji ? 'cheer' : 'happy', 'none')}
            <span>${a.label}</span>
          </button>`
        ).join('')}
      </div>

      <div class="name-input-wrap">
        <label for="kid-name">${t("What's your name? (so Sunny can greet you!)", 'Siapa namamu? (supaya Sunny bisa menyapamu!)', mode)}</label>
        <div class="name-row">
          <input id="kid-name" class="text-input" maxlength="20" placeholder="e.g. Aisyah / Budi" value="${escapeHtml(state.profile.name)}" />
          ${
            hasMic
              ? `<button type="button" class="mic-btn" id="btn-mic-name" aria-label="Say your name" title="Say your name / Sebutkan namamu">🎤</button>`
              : ''
          }
        </div>
        <div id="greet-preview" class="greet-preview" style="display:${getChildName() ? 'block' : 'none'};">
          ${getChildName() ? `☀️ Halo, <strong>${escapeHtml(getChildName())}</strong>! Senang bertemu denganmu!` : ''}
        </div>
      </div>

      <button type="button" class="btn btn-primary" id="btn-start" style="width:100%;max-width:320px;font-size:1.18rem;">
        🚀 ${t("Let's Learn!", 'Mulai Belajar!', mode)}
      </button>
    </section>
  `;

  const nameInput = document.getElementById('kid-name');
  const greetPreview = document.getElementById('greet-preview');
  const updatePreview = (raw) => {
    const clean = raw.trim();
    if (!clean) {
      greetPreview.style.display = 'none';
      return;
    }
    greetPreview.style.display = 'block';
    greetPreview.innerHTML =
      mode === 'en'
        ? `☀️ Hi <strong>${escapeHtml(clean)}</strong>! Nice to meet you!`
        : `☀️ Halo <strong>${escapeHtml(clean)}</strong>! Senang bertemu denganmu!`;
  };

  nameInput.addEventListener('input', (e) => updatePreview(e.target.value));

  const micBtn = document.getElementById('btn-mic-name');
  if (micBtn) {
    micBtn.addEventListener('click', () => {
      playSfx('tap', state.settings.sound);
      micBtn.classList.add('listening');
      showToast(mode === 'en' ? 'Listening... say your name!' : 'Mendengarkan... sebutkan namamu ya!');
      listenOnce({
        lang: mode === 'en' ? 'en-GB' : 'id-ID',
        onResult: (transcript) => {
          const picked = extractSpokenName(transcript);
          if (picked) {
            nameInput.value = picked;
            state.profile.name = picked;
            updatePreview(picked);
            playSfx('greet', state.settings.sound);
            react(['hello']);
          }
        },
        onError: () => {
          showToast(mode === 'en' ? 'Mic not available, type your name!' : 'Mikrofon belum aktif, ketik namamu ya!');
        },
        onEnd: () => micBtn.classList.remove('listening')
      });
    });
  }

  $main.querySelectorAll('.avatar-option').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSfx('tap', state.settings.sound);
      state.profile.avatar = btn.dataset.avatar;
      $main.querySelectorAll('.avatar-option').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
  });

  document.getElementById('btn-start').addEventListener('click', () => {
    const val = capitalizeName(nameInput.value);
    state.profile.name = val;
    state.onboarded = true;
    saveState(state);
    playSfx('correct', state.settings.sound);
    launchConfetti(28);
    navigate('home');
    react(['hello']);
  });
}

function renderHome() {
  const mode = state.settings.lang;
  const g = timeGreeting(mode);
  const phrase = getBuddyPhrases()[buddyLineIdx % getBuddyPhrases().length];
  const masteredCount = ALL_UNITS.filter((u) => (state.units[u.id]?.stars || 0) >= 3).length;
  const maxStars = ALL_UNITS.length * 3;
  const earnedUnitStars = ALL_UNITS.reduce((s, u) => s + (state.units[u.id]?.stars || 0), 0);
  const currentSub = SUBJECTS.find((s) => s.id === activeSubject) || SUBJECTS[0];

  $main.innerHTML = `
    <section class="hero-banner">
      <div class="hero-left">
        <button type="button" class="mascot-btn float" id="btn-mascot-greet" aria-label="Tap your buddy to greet" title="Tap ${escapeHtml(getBuddy(state.profile.avatar).name)}!">
          ${activeBuddySvg('happy')}
        </button>
        <div class="hero-copy">
          <h1>${escapeHtml(mode === 'id' ? g.id : g.en)}</h1>
          <button type="button" class="speech-bubble" id="btn-bubble-greet">
            <span>💬 ${escapeHtml(mode === 'en' ? phrase.en : mode === 'id' ? phrase.id : phrase.id)}</span>
            <span aria-hidden="true">🔊</span>
          </button>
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

  const onGreetTap = () => {
    buddyLineIdx = (buddyLineIdx + 1) % getBuddyPhrases().length;
    const nextP = getBuddyPhrases()[buddyLineIdx];
    const bubble = document.getElementById('btn-bubble-greet');
    const mascotEl = document.getElementById('btn-mascot-greet');
    if (bubble) {
      bubble.innerHTML = `<span>💬 ${escapeHtml(mode === 'en' ? nextP.en : nextP.id)}</span><span aria-hidden="true">🔊</span>`;
      bubble.classList.remove('pop');
      void bubble.offsetWidth;
      bubble.classList.add('pop');
    }
    if (mascotEl) {
      mascotEl.innerHTML = activeBuddySvg('cheer');
      setTimeout(() => {
        if (mascotEl) mascotEl.innerHTML = activeBuddySvg('happy');
      }, 1500);
    }
    speakGreet();
  };
  document.getElementById('btn-mascot-greet')?.addEventListener('click', onGreetTap);
  document.getElementById('btn-bubble-greet')?.addEventListener('click', onGreetTap);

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
  if (spEn) spEn.addEventListener('click', () => listenHumanFirst({ text: `${lesson.en} ${lesson.tipEn}`, lang: 'en' }));
  const spId = document.getElementById('speak-id');
  if (spId) spId.addEventListener('click', () => listenHumanFirst({ text: `${lesson.id} ${lesson.tipId}`, lang: 'id' }));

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
        if (lessonCounted === items.length) {
          const nm = getChildName();
          playSfx('combo', state.settings.sound);
          launchConfetti(28);
          react(['good', 'good2', 'good3']);
        } else if (state.settings.autoSpeak === true && deviceVoiceOn()) {
          // Angka cukup tampil di benda + efek pop; suara perangkat hanya
          // bila orang tua sengaja mengaktifkan baca-otomatis.
          speak(String(lessonCounted), mode === 'id' ? 'id' : 'en', state.settings.sound);
        }
      });
    });
  }

  // Interactive shapes / phonics / vocab / senses / materials speech buttons
  $main.querySelectorAll('.shape-chip, .phonics-tile').forEach((chip) => {
    chip.addEventListener('click', () => {
      const useId = mode === 'id';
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
      const say = m === 30
        ? (mode === 'id' ? `Pukul ${h} lewat 30 menit` : `half past ${h}`)
        : (mode === 'id' ? `Pukul ${h}` : `${h} o'clock`);
      if (state.settings.autoSpeak === true && deviceVoiceOn()) speak(say, mode === 'id' ? 'id' : 'en', state.settings.sound);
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
  const mode = state.settings.lang;
  const q = quiz.questions[quiz.index];
  const nm = getChildName();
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
      <div style="display:flex;gap:6px;align-items:center;">
        ${quiz.combo >= 2 ? `<span class="combo-pill pop">🔥 ${quiz.combo}×</span>` : ''}
        <div style="font-family:var(--font-display);font-weight:700;color:#8A5A00;background:#FFF3C4;padding:6px 12px;border-radius:999px;">
          ⭐ ${quiz.correct}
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
    listenHumanFirst({ text: q.speakEn || q.promptEn, lang: 'en' })
  );
  document.getElementById('q-speak-id')?.addEventListener('click', () =>
    listenHumanFirst({
      familyIds: familyInstructionFor(q),
      text: q.speakId || q.promptId,
      lang: 'id'
    })
  );

  let pendingRead;
  $main.addEventListener('click', () => clearTimeout(pendingRead), { once: true, capture: true });
  // Instruksi soal dari rekaman keluarga (mode ID/bilingual). TTS hanya
  // membacakan soal otomatis bila orang tua sengaja mengaktifkannya.
  if (state.settings.sound && !quiz.answered) {
    pendingRead = setTimeout(() => {
      if (view !== 'quiz' || quiz.questions[quiz.index] !== q || document.getElementById('voice-modal') || quiz.answered) return;
      const instruction = mode !== 'en' ? familyInstructionFor(q) : null;
      const autoRead = () => {
        if (state.settings.autoSpeak !== true || !deviceVoiceOn()) return;
        if (mode === 'en' || (mode === 'both' && ENGLISH_UNITS.some(u => u.id === q.unitId))) speak(q.speakEn || q.promptEn, 'en', state.settings.sound);
        else speak(q.speakId || q.promptId, 'id', state.settings.sound);
      };
      // Rekaman keluarga dulu; TTS opt-in hanya bila klip tidak ada/gagal putar.
      if (instruction) playFamily(instruction, autoRead);
      else autoRead();
    }, 350);
  }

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
        if (quiz.firstTryCorrect) {
          quiz.correct += 1;
          quiz.combo += 1;
        }
        btn.classList.add('correct', 'pop');
        optButtons.forEach((b) => (b.disabled = true));

        const qMascot = document.getElementById('quiz-mascot');
        const qBuddy = document.getElementById('quiz-buddy-msg');
        if (qMascot) qMascot.innerHTML = activeBuddySvg('cheer');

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
        react(isCombo ? ['combo'] : ['good', 'good2', 'good3']);

        const isLast = quiz.index >= quiz.questions.length - 1;
        document.getElementById('feedback-slot').innerHTML = `
          <div class="feedback-banner ok pop">
            <div class="feedback-msg">${bi(praiseEn, praiseId, mode)}</div>
            <button type="button" class="btn btn-leaf" id="btn-next-q">
              ${isLast ? t(UI.quiz.finish.en, UI.quiz.finish.id, mode) : `${t(UI.quiz.next.en, UI.quiz.next.id, mode)} →`}
            </button>
          </div>`;
        document.getElementById('btn-next-q').addEventListener('click', advanceQuiz);
      } else {
        quiz.firstTryCorrect = false;
        quiz.combo = 0;
        btn.classList.add('wrong', 'wiggle');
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
          <div class="hint-box">💡 <span>${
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
    const nm = getChildName();
    react(['finish']);

  }
}

function renderResult() {
  const mode = state.settings.lang;
  const r = lastResult;
  const newBadgeObjs = r.newlyUnlocked.map((id) => BADGES.find((b) => b.id === id)).filter(Boolean);

  $main.innerHTML = `
    <section class="result-card">
      <div class="float" style="width:96px;height:96px;margin:0 auto;">${activeBuddySvg('cheer')}</div>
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
  const buddy = getBuddy(state.profile.avatar);
  const curAcc = state.profile.accessory || 'none';
  const nm = getChildName();

  $main.innerHTML = `
    <section class="wardrobe-card">
      <div class="wardrobe-top">
        <div id="wardrobe-buddy" class="float">${activeBuddySvg('cheer')}</div>
        <div style="flex:1;min-width:190px;">
          <h2 style="font-family:var(--font-display);margin:0 0 4px;">${buddy.name} — ${mode === 'id' ? buddy.kindId : buddy.kindEn}</h2>
          <p style="margin:0;font-weight:700;color:#6B4D09;font-size:0.9rem;">
            ${t('Collect stars to dress up your buddy!', 'Kumpulkan bintang untuk mendandani teman belajarmu!', mode)}
          </p>
        </div>
        <button type="button" class="btn btn-soft btn-sm" id="btn-switch-buddy">🔄 ${t('Change Buddy', 'Ganti Buddy', mode)}</button>
      </div>
      <div class="wardrobe-grid">
        ${ACCESSORIES.map((acc) => {
          const unlocked = isAccessoryUnlocked(acc.id, state.totalStars);
          const active = curAcc === acc.id;
          return `
            <button type="button" class="acc-btn ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-acc="${acc.id}" ${unlocked ? '' : 'disabled'}>
              <span class="acc-emoji">${unlocked ? acc.emoji : '🔒'}</span>
              <span>${mode === 'id' ? acc.idName : acc.en}</span>
              <small>${unlocked ? (active ? t('On', 'Dipakai', mode) : t('Tap', 'Pakai', mode)) : `⭐ ${acc.starsReq}`}</small>
            </button>`;
        }).join('')}
      </div>
    </section>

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

  document.getElementById('btn-switch-buddy')?.addEventListener('click', () => {
    const idx = BUDDIES.findIndex((b) => b.id === state.profile.avatar);
    const next = BUDDIES[(idx + 1) % BUDDIES.length];
    state.profile.avatar = next.id;
    saveState(state);
    playSfx('greet', state.settings.sound);
    react(['buddy', 'hello']);
    renderStickers();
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
      renderStickers();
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

      <section id="family" class="learn-tip"></section>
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

  recorder(document.getElementById('family'), mode === 'en', stopSpeaking, getChildName());
  document.getElementById('btn-edit-profile').addEventListener('click', () => {
    parentUnlocked = false;
    gateQuestion = null;
    navigate('welcome');
  });

  document.getElementById('btn-reset').addEventListener('click', () => {
    const ok = window.confirm('Delete recordings and progress? / Hapus rekaman dan progres belajar?');
    if (!ok) return;
    clearFamily();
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
        <h3>🎙️ ${t('Voice & Name', 'Suara & Nama', mode)}</h3>
        <button type="button" class="icon-btn" id="close-voice-modal" aria-label="Close">✕</button>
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
          <button type="button" class="speed-pill ${curRate <= 0.88 ? 'active' : ''}" data-rate="0.86">🐢 Pelan</button>
          <button type="button" class="speed-pill ${curRate > 0.88 && curRate < 1.02 ? 'active' : ''}" data-rate="0.96">😊 Pas</button>
          <button type="button" class="speed-pill ${curRate >= 1.02 ? 'active' : ''}" data-rate="1.05">🚀 Ceria</button>
        </div>
      </div>

      <div class="field-group" style="display:flex;align-items:center;gap:10px;">
        <input type="checkbox" id="vm-devicevoice" ${state.settings.deviceVoice === true ? 'checked' : ''} style="width:20px;height:20px;" />
        <label for="vm-devicevoice" style="margin:0;">${t('Allow device robot voice (TTS) — off by default; family recordings are the main voice', 'Izinkan suara robot perangkat (TTS) — mati secara bawaan; rekaman keluarga adalah suara utama', mode)}</label>
      </div>

      <div class="field-group" style="display:flex;align-items:center;gap:10px;">
        <input type="checkbox" id="vm-autospeak" ${state.settings.autoSpeak === true && state.settings.deviceVoice === true ? 'checked' : ''} ${state.settings.deviceVoice === true ? '' : 'disabled'} style="width:20px;height:20px;" />
        <label for="vm-autospeak" style="margin:0;">${t('Auto-read questions with the robot voice (needs the permission above)', 'Bacakan soal otomatis dengan suara robot (butuh izin di atas)', mode)}</label>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px;">
        <button type="button" class="btn btn-soft btn-sm" id="vm-test-id" style="flex:1;">🔊 Tes ID</button>
        <button type="button" class="btn btn-soft btn-sm" id="vm-test-en" style="flex:1;">🔊 Test EN</button>
        <button type="button" class="btn btn-leaf btn-sm" id="vm-save" style="flex:1.2;">💾 ${t('Save', 'Simpan', mode)}</button>
      </div>
      <p style="font-size:0.75rem;color:var(--ink-muted);margin:12px 0 0;line-height:1.35;">
        ${t('Family recordings are the main voice. Record them in Parents → Family Voice Studio. Speaker buttons play family recordings, not the robot voice, unless you allow it above.', 'Suara utama adalah rekaman keluarga. Rekam di Orang Tua → Studio Rekam Suara Keluarga. Tombol speaker memutar rekaman keluarga, bukan suara robot, kecuali izin di atas dinyalakan.', mode)}
      </p>
    </div>
  `;

  stopSpeaking();
  document.body.appendChild(backdrop);
  let draftRate = curRate;

  const close = () => {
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
    testIdBtn.disabled = !on;
    testEnBtn.disabled = !on;
    // Pilihan suara/kecepatan robot hanya relevan bila izinnya menyala.
    document.getElementById('vm-id-voice').disabled = !on;
    document.getElementById('vm-en-voice').disabled = !on;
    backdrop.querySelectorAll('.speed-pill').forEach((p) => { p.disabled = !on; });
    if (!on) stopSpeaking();
  };
  deviceVoiceBox.addEventListener('change', syncDeviceVoiceUi);
  syncDeviceVoiceUi();

  const applyDraft = () => {
    const nm = capitalizeName(document.getElementById('vm-name').value);
    const idV = document.getElementById('vm-id-voice').value;
    const enV = document.getElementById('vm-en-voice').value;
    const deviceVoice = deviceVoiceBox.checked;
    const autoS = deviceVoice && autoSpeakBox.checked;
    setVoicePrefs({ enVoice: enV, idVoice: idV, rate: draftRate, deviceVoice });
    return { nm, idV, enV, autoS, deviceVoice };
  };

  testIdBtn.addEventListener('click', () => {
    const { nm, deviceVoice } = applyDraft();
    if (!deviceVoice) return;
    playSfx('greet', true);
    speak(`Halo ${nm || 'teman kecil'}! Aku Sunny, yuk belajar sambil bermain!`, 'id', true);
  });

  testEnBtn.addEventListener('click', () => {
    const { nm, deviceVoice } = applyDraft();
    if (!deviceVoice) return;
    playSfx('greet', true);
    speak(`Hello ${nm || 'friend'}! I am Sunny. Let's learn and play together!`, 'en', true);
  });

  document.getElementById('vm-save').addEventListener('click', () => {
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
    showToast(nm ? `Saved! Hi, ${nm}! ☀️` : 'Voice settings saved!');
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
