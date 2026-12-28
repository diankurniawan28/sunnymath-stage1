import { bi, escapeHtml, t } from './i18n.js';
import { BUDDIES, getBuddy } from './buddies.js';
import { mascotSvg, reactCharacter, renderBuddySvg } from './components.js';
import { canListen, listenOnce, stopSpeaking } from './audio.js';
import { playSunny } from './voicepack.js';
import { lines } from './lines.js';
import { icon } from './icons.js';

const genders = ['boy', 'girl'];
const genderLabels = { boy: ['Boy','Laki-laki'], girl: ['Girl','Perempuan'] };
const grades = ['TK', '1', '2', '3'];

export function normalizeSpokenName(raw) {
  const name = String(raw || '').normalize('NFC').trim()
    .replace(/[.,!?:;…]+/gu, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(?:hai|halo|hello|hi)(?:\s+|$)/i, '')
    .replace(/^(?:nama (?:aku|saya|ku)|nama panggilan(?:ku| saya| aku)|namaku|panggil (?:aku|saya)|aku|saya|my name is|my name['’]s|i am|i['’]m|call me)(?:\s+|$)/i, '')
    .replace(/^(?:adalah|itu)(?:\s+|$)/i, '').trim();
  if (!/\p{L}/u.test(name)) return '';
  return name.toLowerCase().replace(/(^|[\s’-]|')\p{L}/gu, part => part.toUpperCase());
}

const micMessages = {
  'no-speech': ['I couldn’t hear a name. Try again or type it.', 'Nama belum terdengar. Coba lagi atau ketik namamu.'],
  'audio-capture': ['The microphone is unavailable or busy. Type your name.', 'Mikrofon tidak tersedia atau sedang dipakai. Ketik namamu, ya.'],
  'not-allowed': ['Microphone permission is off. Ask an adult or type your name.', 'Izin mikrofon belum diberikan. Minta bantuan orang tua atau ketik namamu.'],
  'service-not-allowed': ['Speech recognition is blocked. Type your name instead.', 'Layanan pengenal suara diblokir. Ketik namamu saja, ya.'],
  network: ['Voice recognition needs a connection. Try again or type your name.', 'Koneksi pengenal suara bermasalah. Coba lagi atau ketik namamu.'],
  unsupported: ['This browser cannot recognise speech. Type your name.', 'Browser ini tidak mendukung pengenalan suara. Ketik namamu, ya.'],
  aborted: ['Listening stopped. Try again or type your name.', 'Mikrofon berhenti mendengarkan. Coba lagi atau ketik namamu.'],
  error: ['I couldn’t recognise your name. Try again or type it.', 'Nama belum dikenali. Coba lagi atau ketik namamu.']
};

export function nameGreeting(name, mode) {
  const safe = escapeHtml(name); return bi(`Hello, ${safe}!`, `Halo, ${safe}!`, mode);
}
const ages = [4, 5, 6, 7, 8, 9];
export const validName = value => typeof value === 'string' && !!value.trim();
export function missingFields(profile) {
  const fields = [];
  if (!validName(profile.name)) fields.push('name');
  if (!genders.includes(profile.gender)) fields.push('gender');
  if (!grades.includes(String(profile.grade))) fields.push('grade');
  if (!ages.includes(Number(profile.age))) fields.push('age');
  return fields;
}

export function profileSummary({name, gender, grade, age}, mode) {
  const genderText = genders.includes(gender) ? ` · ${t(...genderLabels[gender], mode)}` : '';
  const level = grade === 'TK' ? t('Kindergarten', 'TK', mode) : `${t('Grade', 'Kelas', mode)} ${escapeHtml(grade)}`;
  return `<strong>${escapeHtml(name)}</strong>${genderText} · ${level} · ${Number(age)} ${t('years old', 'tahun', mode)}
    ${String(grade) === '1' ? '' : `<p>${bi('Lessons are still Stage 1. Grade and age do not change the content.', 'Materi tetap Stage 1. Kelas dan usia tidak mengubah materi.', mode)}</p>`}`;
}

// Keep edits separate from the saved profile until the last confirmation.
export function createIntro(state, editing = false) {
  const draft = { ...state.profile };
  const returning = state.onboarded || validName(draft.name);
  const profileSteps = ['name', 'gender', 'grade', 'age', 'ready'];
  const steps = editing || returning ? profileSteps : ['hello', ...profileSteps];
  let index = 0;
  let recognition;
  let attempt = 0;
  function stopListening() {
    attempt++;
    const active = recognition;
    recognition = null;
    active?.abort?.();
  }
  let events;
  let repeat;
  function leave() {
    events?.abort();
    stopListening();
    repeat = null;
    stopSpeaking();
  }
  function show(root, finish) {
    leave();
    events = new AbortController();
    const { signal } = events;
    const step = steps[index];
    const mode = state.settings.lang;
    const lang = mode === 'en' ? 'en' : 'id';
    const last = index === steps.length - 1;
    const text = (en, id) => t(en, id, mode);
    const prompt = lines[`intro-${step}`];
    const options = { gender:genders, grade:grades, age:ages }[step];
    const choice = !!options;
    const optionLabel = v => step === 'gender'
      ? `<span aria-hidden="true">${v === 'girl' ? '👧' : '👦'}</span>${bi(...genderLabels[v], mode)}` : v;
    const replay = l => `<button type="button" class="speak-btn ${l === 'id' ? 'id-btn' : ''}" data-replay="${l}">${icon('volume')} ${l === 'id' ? 'Dengar' : 'Listen'}</button>`;
    root.innerHTML = `<form class="welcome-card intro" novalidate>
      <div class="intro-progress">${text('Step','Langkah')} ${index + 1} / ${steps.length}
        <progress value="${index + 1}" max="${steps.length}"></progress></div>
      <button type="button" class="mascot-btn intro-sunny" id="intro-sunny" aria-label="${text('Tap Sunny to hear the greeting','Ketuk Sunny untuk mendengar sapaan')}">${mascotSvg(step === 'hello' || step === 'ready' ? 'cheer' : 'happy')}</button>
      ${validName(draft.name) && !['hello','name'].includes(step) ? `<div class="name-hello">${nameGreeting(draft.name, mode)}</div>` : ''}
      <h1 id="intro-question" tabindex="-1" class="welcome-title">${bi(prompt.en, prompt.id, mode)}</h1>
      <div class="speak-group">${mode !== 'en' ? replay('id') : ''}${mode !== 'id' ? replay('en') : ''}</div>
      <div class="intro-status" role="status"></div>
      ${step === 'name' ? `<div class="name-input-wrap"><div class="name-row">
        <input id="kid-name" aria-labelledby="intro-question" aria-describedby="intro-error" class="text-input" maxlength="20" required autocomplete="off" placeholder="${text('Nickname','Nama panggilan')}" value="${escapeHtml(draft.name || '')}">
        </div>
        <button type="button" class="mic-btn" id="btn-mic-name" aria-describedby="mic-status" ${canListen() ? '' : 'disabled'}>${icon('mic')} ${text('Say your name','Sebutkan nama')}</button>
        <div id="mic-status" role="status" aria-live="polite"></div>
        <div class="name-hello" id="name-preview" aria-live="polite"></div>
      </div>` : ''}
      ${choice ? `<div class="intro-options ${step}" role="group" aria-labelledby="intro-question">${options.map(v => `<button class="option-btn" type="button" data-choice="${v}" aria-pressed="${String(draft[step]) === String(v)}">${optionLabel(v)}</button>`).join('')}</div>` : ''}
      ${step === 'ready' ? `<div>${profileSummary(draft, mode)}</div><h2>${text('Pick your buddy','Pilih teman belajarmu')}</h2>
        <div class="avatar-picker">${BUDDIES.map(b => `<button type="button" class="avatar-option" data-avatar="${b.id}" aria-pressed="${draft.avatar === b.id}">${renderBuddySvg(b.id)}<span>${b.name}</span></button>`).join('')}</div>
        <small id="buddy-intro" aria-live="polite"></small>` : ''}
      <div id="intro-error" role="alert"></div>
      <div class="intro-nav"><button class="btn btn-soft" type="button" id="intro-back" ${index ? '' : 'disabled'}>${icon('arrow-left')} ${text('Back','Kembali')}</button>
      <button id="btn-start" type="submit" class="btn btn-primary">${last ? text('Start','Mulai') : text('Next','Lanjut')} ${icon('arrow-right')}</button></div>
    </form>`;
    const $ = sel => root.querySelector(sel);
    const input = $('#kid-name');
    const error = $('#intro-error');
    const status = $('.intro-status');
    const title = $('#intro-question');
    title.focus({preventScroll:true});
    const next = $('#btn-start');
    const nextLabel = next.innerHTML;
    let blocked = false;
    let triedGesture = false;
    function say(l = lang) {
      if (signal.aborted || !state.settings.sound) return;
      if (blocked) triedGesture = true;
      blocked = false;
      next.innerHTML = nextLabel;
      status.textContent = '';
      if (recognition) {
        stopListening();
        resetMic();
        micStatus.textContent = text(...micMessages.aborted);
      }
      stopSpeaking();
      playSunny(`intro-${step}-${l}`, err => {
        if (signal.aborted) return;
        blocked = err?.name === 'NotAllowedError';
        if (blocked && step === 'hello' && !triedGesture) next.innerHTML = `${icon('volume')} ${text('Meet Sunny', 'Kenalan dulu')}`;
        status.textContent = blocked ? text('Tap the speaker button to listen.', 'Ketuk tombol speaker untuk mendengar.') : text('Audio unavailable.', 'Audio belum tersedia.');
      });
    }
    repeat = say;
    root.querySelectorAll('[data-replay]').forEach(b => {
      b.disabled = !state.settings.sound;
      b.onclick = () => say(b.dataset.replay);
    });
    const sunnyBtn = $('#intro-sunny');
    if (sunnyBtn) sunnyBtn.onclick = () => { reactCharacter(sunnyBtn, 'happy'); say(); };
    // A blocked first greeting turns the main action into an explicit play button once.
    document.addEventListener('click', e => {
      if (blocked && !e.target.closest('button')) say();
    }, { signal, capture:true });
    const mic = $('#btn-mic-name');
    const micStatus = $('#mic-status');
    function resetMic() {
      mic.disabled = !canListen();
      mic.classList.remove('listening');
      mic.innerHTML = `${icon('mic')} ${text('Say your name','Sebutkan nama')}`;
    }
    if (input) {
      const hint = () => text(...(canListen() ? ['Type your name or tap the microphone.', 'Ketik namamu atau tekan mikrofon.'] : micMessages.unsupported));
      function preview() {
        draft.name = input.value;
        error.textContent = '';
        $('#name-preview').innerHTML = validName(draft.name) ? nameGreeting(draft.name.trim(), mode) : '';
      }
      preview();
      micStatus.textContent = hint();
      input.oninput = () => {
        // A correction typed while the recogniser is running always wins.
        stopListening();
        resetMic();
        micStatus.textContent = hint();
        preview();
      };
      mic.onclick = () => {
        if (mic.classList.contains('listening')) {
          stopListening();
          resetMic();
          micStatus.textContent = text(...micMessages.aborted);
          return;
        }
        stopSpeaking();
        stopListening();
        const session = attempt;
        const current = () => !signal.aborted && session === attempt;
        blocked = false;
        status.textContent = error.textContent = '';
        mic.classList.add('listening');
        mic.innerHTML = `${icon('stop')} ${text('Stop listening','Berhenti mendengarkan')}`;
        const listening = text('Listening… say your name.', 'Mendengarkan… sebutkan namamu.');
        micStatus.textContent = listening;
        recognition = listenOnce({
          onStart: () => { if (current()) micStatus.textContent = listening; },
          lang: lang === 'en' ? 'en-GB' : 'id-ID', normalize: normalizeSpokenName,
          onPreview: value => { if (current()) micStatus.textContent = value ? `${listening} ${value}` : listening; },
          onResult: value => {
            if (!current() || !validName(value)) return;
            input.value = value.slice(0, input.maxLength).trim();
            preview();
            micStatus.textContent = text('Is that right? You can edit it.', 'Sudah benar? Kalau belum, boleh diperbaiki.');
          },
          onError: code => {
            if (current()) micStatus.textContent = text(...(Object.hasOwn(micMessages, code) ? micMessages[code] : micMessages.error));
          },
          onEnd: () => { if (current()) { recognition = null; resetMic(); } }
        });
      };
    }
    function showBuddy(play) {
      const { name } = getBuddy(draft.avatar);
      const key = `buddy-${name.toLowerCase()}`;
      $('#buddy-intro').textContent = `${name}: ${lines[key][lang]}`;
      if (play && state.settings.sound) {
        stopSpeaking();
        playSunny(`${key}-${lang}`);
      }
    }
    if (step === 'ready') showBuddy(false);
    const choices = root.querySelectorAll('[data-choice], [data-avatar]');
    choices.forEach(b => b.onclick = () => {
      // Tandai terpilih dulu supaya animasi bicara menempel ke buddy yang baru.
      choices.forEach(el => el.setAttribute('aria-pressed', String(el === b)));
      if (choice) draft[step] = step === 'age' ? Number(b.dataset.choice) : b.dataset.choice;
      else {
        draft.avatar = b.dataset.avatar;
        blocked = false;
        status.textContent = '';
        showBuddy(true);
        reactCharacter(b, 'happy');
      }
      error.textContent = '';
      if (blocked) say();
    });
    $('#intro-back').onclick = () => { if (index) { index--; show(root, finish); window.scrollTo(0, 0); } };
    $('form').onsubmit = e => {
      e.preventDefault();
      if (blocked && step === 'hello' && !triedGesture) { say(); return; }
      if (input) draft.name = input.value.trim();
      if (missingFields(draft).includes(step)) {
        error.textContent = input ? text('Enter your name first.', 'Isi namamu dulu, ya.') : text('Choose an answer first.', 'Pilih dulu, ya.');
        (input || choices[0])?.focus();
        return;
      }
      if (!last) { index++; show(root, finish); window.scrollTo(0, 0); return; }
      leave();
      finish({...draft, grade:String(draft.grade), age:Number(draft.age)});
    };
    say();
  }
  return {show, leave, replay: () => repeat?.()};
}
