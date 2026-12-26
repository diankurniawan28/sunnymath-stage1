// Paket suara Sunny bawaan — suara ceria yang langsung aktif tanpa rekaman.
// Prioritas putar: rekaman keluarga > paket Sunny ini > marimba.
// Suara robot perangkat tetap mati kecuali orang tua mengizinkannya.
import { SUNNY_FILES, SUNNY_TEXT } from './voicepack-data.js';

import { beginCharacterSpeech, stopCharacterSpeech } from './components.js';

let playing = null;

export function stopSunny() {
  stopCharacterSpeech();
  if (playing) {
    playing.pause();
    playing = null;
  }
}

export function hasSunny(key) {
  return !!(key && SUNNY_FILES[key]);
}

// Putar satu klip paket (atau variasi acak dari daftar kunci yang tersedia).
// Mengembalikan true bila klip ditemukan dan mulai diputar.
export function playSunny(keys, fallback, onEnd) {
  const list = (Array.isArray(keys) ? keys : [keys]).filter((k) => hasSunny(k));
  if (!list.length) {
    if (fallback) fallback();
    return false;
  }
  stopSunny();
  const key = list[Math.floor(Math.random() * list.length)];
  const audio = new Audio(SUNNY_FILES[key]);
  const endSpeech = beginCharacterSpeech();
  playing = audio;
  audio.onended = () => {
    if (playing !== audio) return;
    endSpeech();
    playing = null;
    onEnd?.();
  };
  // A rejected play() from the previous screen must not restart old audio.
  const fail = err => {
    if (playing !== audio) return;
    endSpeech();
    playing = null;
    fallback?.(err);
  };
  audio.onerror = fail;
  audio.play().catch(fail);
  return true;
}

const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

// Cari kunci klip dari teks persis (chip phonics/vocab/bentuk/sains, pelajaran).
export function sunnyKeyForText(text, lang) {
  return SUNNY_TEXT[`${lang}|${norm(text)}`] || null;
}

export function sunnyClipCount() {
  return Object.keys(SUNNY_FILES).length;
}
