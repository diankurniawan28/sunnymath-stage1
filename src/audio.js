import { stopFamily } from './family.js';
import { stopSunny } from './voicepack.js';
import { beginCharacterSpeech, stopCharacterSpeech } from './components.js';
// Warm, kid-friendly Web Audio API sound effects (marimba/xylophone)
// + Smart neural-first Web Speech API TTS (EN & ID)
// + Optional SpeechRecognition helper for "Say Your Name!"

let audioCtx = null;
let cachedVoices = [];
let selectedVoiceNames = { en: '', id: '' }; // optional user override from Voice Picker
let speechRatePref = 0.96; // 0.85 slow | 0.96 normal | 1.05 lively
let deviceVoiceAllowed = false; // suara robot perangkat: mati sampai orang tua mengizinkan

function getCtx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

// Soft marimba / xylophone harmonic note
function playMarimba(freq, startOffset, duration = 0.22, gainPeak = 0.14) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + startOffset;

  // Fundamental (warm sine) + subtle 2nd harmonic (wooden sparkle)
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();
  const gain2 = ctx.createGain();

  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(freq, now);
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(freq * 2, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  gain2.gain.setValueAtTime(0.0001, now);
  gain2.gain.linearRampToValueAtTime(gainPeak * 0.2, now + 0.008);
  gain2.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.45);

  osc1.connect(gain);
  osc2.connect(gain2);
  gain2.connect(gain);
  gain.connect(ctx.destination);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + duration + 0.03);
  osc2.stop(now + duration + 0.03);
}

export function playSfx(kind, enabled = true) {
  if (!enabled) return;
  try {
    if (kind === 'tap') {
      playMarimba(587.33, 0, 0.1, 0.09); // D5 soft wood tap
    } else if (kind === 'pop') {
      const notes = [523.25, 587.33, 659.25, 783.99, 880];
      const f = notes[Math.floor(Math.random() * notes.length)];
      playMarimba(f, 0, 0.14, 0.11);
    } else if (kind === 'greet') {
      // Friendly two-note doorbell "hi!"
      playMarimba(523.25, 0, 0.16, 0.11);
      playMarimba(659.25, 0.1, 0.22, 0.12);
    } else if (kind === 'correct') {
      playMarimba(523.25, 0, 0.18, 0.14); // C5
      playMarimba(659.25, 0.08, 0.2, 0.15); // E5
      playMarimba(783.99, 0.16, 0.24, 0.16); // G5
      playMarimba(1046.5, 0.24, 0.34, 0.13); // C6 sparkle
    } else if (kind === 'combo') {
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => playMarimba(f, i * 0.07, 0.28, 0.15));
    } else if (kind === 'wrong') {
      // Gentle, non-scary wooden nudge
      playMarimba(349.23, 0, 0.14, 0.09); // F4
      playMarimba(329.63, 0.11, 0.18, 0.08); // E4
    } else if (kind === 'win') {
      const tune = [523.25, 659.25, 783.99, 659.25, 1046.5];
      const offs = [0, 0.11, 0.22, 0.34, 0.45];
      tune.forEach((f, i) => playMarimba(f, offs[i], i === 4 ? 0.55 : 0.2, 0.16));
    }
  } catch {
    // Ignore audio errors on restricted devices
  }
}

// ---------- Smart Voice Loading & Ranking ----------

export function setVoicePrefs({ enVoice, idVoice, rate, deviceVoice } = {}) {
  if (typeof enVoice === 'string') selectedVoiceNames.en = enVoice;
  if (typeof idVoice === 'string') selectedVoiceNames.id = idVoice;
  if (typeof rate === 'number' && rate >= 0.75 && rate <= 1.2) speechRatePref = rate;
  if (typeof deviceVoice === 'boolean') {
    deviceVoiceAllowed = deviceVoice;
    if (!deviceVoiceAllowed) {
      try { window.speechSynthesis?.cancel(); } catch { /* abaikan */ }
    }
  }
}

export function isDeviceVoiceAllowed() {
  return deviceVoiceAllowed;
}

function refreshVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const v = window.speechSynthesis.getVoices() || [];
  if (v.length) cachedVoices = v;
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    refreshVoices();
  };
}

function scoreVoice(voice, targetLang) {
  const lang = (voice.lang || '').toLowerCase();
  const name = (voice.name || '').toLowerCase();
  let score = 0;

  if (targetLang === 'id') {
    if (lang === 'id-id' || lang === 'id_id') score += 50;
    else if (lang.startsWith('id')) score += 40;
    else return -1000;

    if (name.includes('google')) score += 45;
    if (name.includes('gadis')) score += 48; // warm female Indonesian neural voice
    if (name.includes('damayanti')) score += 35; // Apple ID voice
    if (name.includes('natural') || name.includes('neural')) score += 42;
    if (name.includes('online')) score += 28;
    if (name.includes('enhanced') || name.includes('premium')) score += 30;
    if (name.includes('ardi')) score += 25;
  } else {
    if (lang === 'en-gb' || lang === 'en_gb') score += 50;
    else if (lang === 'en-us' || lang === 'en_us') score += 46;
    else if (lang === 'en-au' || lang === 'en_au') score += 42;
    else if (lang.startsWith('en')) score += 30;
    else return -1000;

    // Warm, friendly, child-loved voices across Chrome/Android/iOS/macOS/Windows
    const gems = ['samantha', 'karen', 'moira', 'tessa', 'sonia', 'libby', 'aria', 'jenny', 'serena', 'martha', 'flo', 'shelley'];
    if (gems.some((g) => name.includes(g))) score += 40;
    if (name.includes('google uk english female')) score += 55;
    if (name.includes('google us english')) score += 48;
    if (name.includes('google')) score += 30;
    if (name.includes('natural') || name.includes('neural')) score += 45;
    if (name.includes('enhanced') || name.includes('premium')) score += 32;
    if (name.includes('online')) score += 25;
    if (name.includes('female')) score += 14;
  }

  // Strongly penalize old robotic/novelty synthesizers
  const robotic = ['espeak', 'festival', 'flite', 'compact', 'zarvox', 'fred', 'trinoids', 'bells', 'boing', 'whisper', 'bad news', 'good news', 'deranged', 'hysterical', 'novelty', 'grandma', 'grandpa', 'albert'];
  if (robotic.some((r) => name.includes(r))) score -= 90;

  return score;
}

export function listVoicesFor(lang = 'en') {
  const all = refreshVoices();
  return all
    .map((v) => ({ voice: v, score: scoreVoice(v, lang) }))
    .filter((x) => x.score > -1000)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.voice);
}

export function pickBestVoice(lang = 'en') {
  const candidates = listVoicesFor(lang);
  if (!candidates.length) return null;
  const preferredName = selectedVoiceNames[lang];
  if (preferredName) {
    const found = candidates.find((v) => v.name === preferredName);
    if (found) return found;
  }
  return candidates[0];
}

// Clean text so TTS sounds natural and never reads raw emojis or symbols
export function cleanSpeechText(raw, lang = 'en') {
  if (!raw) return '';
  let s = String(raw);

  const id = lang === 'id';
  s = s.replace(/\bRp\s*([\d.]*\d)/gi, (_, amount) => `${amount.replaceAll('.', '')} rupiah`)
    .replace(/(\d)\s*[-−]\s*(?=\d|\?)/g, id ? '$1 dikurangi ' : '$1 minus ')
    .replace(/\+/g, id ? ' ditambah ' : ' plus ')
    .replace(/×/g, id ? ' kali ' : ' times ')
    .replace(/=/g, id ? ' sama dengan ' : ' equals ')
    .replace(/(ditambah|dikurangi|sama dengan|plus|minus|equals)\s*\?/gi, id ? '$1 berapa' : '$1 what');

  // Remove emojis & pictographs so voices don't say "sparkles" or "red apple emoji"
  try {
    s = s.replace(/\p{Extended_Pictographic}/gu, ' ');
  } catch {
    // Fallback for older browsers
  }

  // Smooth separators
  s = s
    .replace(/[•|]/g, ', ')
    .replace(/\s*\/\s*/g, lang === 'id' ? ' atau ' : ' or ')
    .replace(/\.{2,}/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();

  return s;
}

export function speak(text, lang = 'en', enabled = true, opts = {}) {
  // Gerbang terakhir: TTS perangkat tidak pernah bunyi tanpa izin eksplisit
  // orang tua, dari jalur mana pun speak() dipanggil.
  if (!deviceVoiceAllowed || !enabled || !text || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    const cleaned = cleanSpeechText(text, lang);
    if (!cleaned) return;
    if (!opts.queue) {
      stopFamily();
      window.speechSynthesis.cancel();
    }

    const utter = new SpeechSynthesisUtterance(cleaned);
    const voice = pickBestVoice(lang);
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang;
    } else {
      utter.lang = lang === 'id' ? 'id-ID' : 'en-GB';
    }

    utter.rate = opts.rate || speechRatePref;
    utter.pitch = 1;
    utter.volume = 1;

    let endSpeech;
    utter.onstart = event => {
      endSpeech = beginCharacterSpeech();
      if (typeof opts.onStart === 'function') opts.onStart.call(utter, event);
    };
    utter.onend = event => {
      endSpeech?.();
      if (typeof opts.onEnd === 'function') opts.onEnd.call(utter, event);
    };
    utter.onerror = () => endSpeech?.();

    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    // Speech synthesis unavailable
    return false;
  }
}

export function stopSpeaking() {
  stopCharacterSpeech();
  stopSunny();
  stopFamily();
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {}
}

// ---------- Optional Speech Recognition ("Say Your Name!") ----------

export function canListen() {
  return typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function listenOnce({ lang = 'id-ID', normalize = s => s.trim(), onStart, onPreview, onResult, onError, onEnd } = {}) {
  const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
  let settled = false;
  function finish(code, value) {
    if (settled) return;
    settled = true;
    if (code) onError?.(code);
    else onResult?.(value);
    onEnd?.();
  }
  if (!SR) {
    finish('unsupported');
    return null;
  }
  try {
    const rec = new SR();
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 4;
    rec.onstart = () => { if (!settled) onStart?.(); };
    rec.onresult = event => {
      if (settled) return;
      const results = Array.from(event.results || []);
      if (!results.length) return finish('no-speech');
      // Interim transcripts are previews only. Prefer a usable final name,
      // even if the first alternative contains only an introductory phrase.
      const parts = results.map(result => Array.from(result)
        .map(alt => ({ text: normalize(alt.transcript || ''), score: Number(alt.confidence) || 0 }))
        .filter(alt => alt.text)
        .sort((a,b) => b.score - a.score)[0]?.text || '');
      const value = parts.filter(Boolean).join(' ');
      if (results.some(result => result.isFinal === false)) {
        onPreview?.(value);
        return;
      }
      finish(value ? null : 'no-speech', value);
    };
    rec.onnomatch = () => finish('no-speech');
    rec.onerror = e => finish(e.error || 'error');
    rec.onend = () => finish('no-speech');
    rec.start();
    return rec;
  } catch (err) {
    const errors = {NotAllowedError:'not-allowed', SecurityError:'service-not-allowed', NotFoundError:'audio-capture', NotReadableError:'audio-capture', NetworkError:'network', AbortError:'aborted', NotSupportedError:'unsupported'};
    finish(errors[err?.name] || 'error');
    return null;
  }
}
