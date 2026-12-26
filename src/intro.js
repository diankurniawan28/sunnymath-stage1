import { bi, escapeHtml, t } from './i18n.js';
import { BUDDIES } from './buddies.js';
import { mascotSvg, renderBuddySvg } from './components.js';
import { canListen, listenOnce, stopSpeaking } from './audio.js';
import { playSunny } from './voicepack.js';
import { lines } from './lines.js';

const grades = ['TK', '1', '2', '3'];
const ages = [4, 5, 6, 7, 8, 9];
export const validName = value => typeof value === 'string' && !!value.trim();
export function missingFields(profile) {
  const fields = [];
  if (!validName(profile.name)) fields.push('name');
  if (!grades.includes(String(profile.grade))) fields.push('grade');
  if (!ages.includes(Number(profile.age))) fields.push('age');
  return fields;
}

export function profileSummary({name, grade, age}, mode) {
  const level = grade === 'TK' ? t('Kindergarten', 'TK', mode) : `${t('Grade', 'Kelas', mode)} ${escapeHtml(grade)}`;
  return `<strong>${escapeHtml(name)}</strong> · ${level} · ${Number(age)} ${t('years old', 'tahun', mode)}
    ${String(grade) === '1' ? '' : `<p>${bi('Lessons are still Stage 1. Grade and age do not change the content.', 'Materi tetap Stage 1. Kelas dan usia tidak mengubah materi.', mode)}</p>`}`;
}

// Keep edits separate from the saved profile until the last confirmation.
export function createIntro(state, editing = false) {
  const draft = { ...state.profile };
  const returning = state.onboarded || validName(draft.name);
  const steps = editing ? ['name', 'grade', 'age', 'ready'] : returning
    ? missingFields(draft) : ['hello', 'name', 'grade', 'age', 'ready'];
  if (!steps.length) steps.push('ready');
  let index = 0;
  let recognition;
  let events;
  let repeat;
  function leave() {
    events?.abort();
    recognition?.abort();
    recognition = null;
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
    const options = step === 'grade' ? grades : ages;
    const choice = step === 'grade' || step === 'age';
    const replay = l => `<button type="button" class="speak-btn ${l === 'id' ? 'id-btn' : ''}" data-replay="${l}">🔊 ${l === 'id' ? 'Dengar' : 'Listen'}</button>`;
    root.innerHTML = `<form class="welcome-card intro" novalidate>
      <div class="intro-progress">${text('Step','Langkah')} ${index + 1} / ${steps.length}
        <progress value="${index + 1}" max="${steps.length}"></progress></div>
      <div class="float" aria-hidden="true">${mascotSvg(step === 'hello' || step === 'ready' ? 'cheer' : 'happy')}</div>
      <h1 id="intro-question" tabindex="-1" class="welcome-title">${bi(prompt.en, prompt.id, mode)}</h1>
      <div class="speak-group">${mode !== 'en' ? replay('id') : ''}${mode !== 'id' ? replay('en') : ''}</div>
      <div class="intro-status" role="status"></div>
      ${step === 'name' ? `<div class="name-input-wrap"><div class="name-row">
        <input id="kid-name" aria-labelledby="intro-question" aria-describedby="intro-error" class="text-input" maxlength="20" required autocomplete="off" placeholder="${text('Nickname','Nama panggilan')}" value="${escapeHtml(draft.name || '')}">
        ${canListen() ? `<button type="button" class="mic-btn" id="btn-mic-name" aria-label="${text('Say your name','Sebutkan nama')}">🎤</button>` : ''}</div></div>` : ''}
      ${choice ? `<div class="intro-options ${step}" role="group" aria-labelledby="intro-question">${options.map(v => `<button class="option-btn" type="button" data-choice="${v}" aria-pressed="${String(draft[step]) === String(v)}">${v}</button>`).join('')}</div>` : ''}
      ${step === 'ready' ? `<div>${profileSummary(draft, mode)}</div><h2>${text('Pick your buddy','Pilih teman belajarmu')}</h2>
        <div class="avatar-picker">${BUDDIES.map(b => `<button type="button" class="avatar-option" data-avatar="${b.id}" aria-pressed="${draft.avatar === b.id}">${renderBuddySvg(b.id)}<span>${b.name}</span></button>`).join('')}</div>` : ''}
      <div id="intro-error" role="alert"></div>
      <div class="intro-nav"><button class="btn btn-soft" type="button" id="intro-back" ${index ? '' : 'disabled'}>← ${text('Back','Kembali')}</button>
      <button id="btn-start" type="submit" class="btn btn-primary">${last ? text('Start','Mulai') : text('Next','Lanjut')} →</button></div>
    </form>`;
    const $ = sel => root.querySelector(sel);
    const input = $('#kid-name');
    const error = $('#intro-error');
    const status = $('.intro-status');
    const title = $('#intro-question');
    title.focus({preventScroll:true});
    const next = $('#btn-start');
    const nextLabel = next.textContent;
    let blocked = false;
    let triedGesture = false;
    function say(l = lang) {
      if (signal.aborted || !state.settings.sound) return;
      if (blocked) triedGesture = true;
      blocked = false;
      next.textContent = nextLabel;
      status.textContent = '';
      recognition?.abort();
      stopSpeaking();
      playSunny(`intro-${step}-${l}`, err => {
        if (signal.aborted) return;
        blocked = err?.name === 'NotAllowedError';
        if (blocked && step === 'hello' && !triedGesture) next.textContent = `🔊 ${text('Meet Sunny', 'Kenalan dulu')}`;
        status.textContent = blocked ? text('Tap 🔊 to listen.', 'Ketuk 🔊 untuk mendengar.') : text('Audio unavailable.', 'Audio belum tersedia.');
      });
    }
    repeat = say;
    root.querySelectorAll('[data-replay]').forEach(b => {
      b.disabled = !state.settings.sound;
      b.onclick = () => say(b.dataset.replay);
    });
    // A blocked first greeting turns the main action into an explicit play button once.
    document.addEventListener('click', e => {
      if (blocked && !e.target.closest('button')) say();
    }, { signal, capture:true });
    if (input) input.oninput = () => { draft.name = input.value; error.textContent = ''; };
    const mic = $('#btn-mic-name');
    if (mic) mic.onclick = () => {
      stopSpeaking();
      mic.disabled = true;
      mic.classList.add('listening');
      const end = () => { mic.disabled = false; mic.classList.remove('listening'); };
      recognition = listenOnce({lang: lang === 'en' ? 'en-GB' : 'id-ID',
        onResult: raw => {
          if (signal.aborted) return;
          input.value = raw.replace(/^(?:(?:halo|hai|hello|hi)[, ]+)?(?:nama aku|namaku|nama saya|aku|saya|panggil aku|my name is|i am|i'm|call me)\s+/i,'').replace(/[.!?,]+$/,'').trim().slice(0,20);
          input.oninput();
        },
        onError: code => { end(); if (!signal.aborted && code !== 'aborted') error.textContent = text('Please type your name.', 'Ketik namamu ya.'); }, onEnd:end
      });
    };
    const choices = root.querySelectorAll('[data-choice], [data-avatar]');
    choices.forEach(b => b.onclick = () => {
      if (choice) draft[step] = step === 'age' ? Number(b.dataset.choice) : b.dataset.choice;
      else draft.avatar = b.dataset.avatar;
      choices.forEach(el => el.setAttribute('aria-pressed', String(el === b)));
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
