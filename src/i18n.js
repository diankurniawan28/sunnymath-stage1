// Bilingual helper for English (Cambridge) + Bahasa Indonesia

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Renders a bilingual text block according to current language mode.
 * mode: 'both' | 'en' | 'id'
 */
export function bi(en, id, mode = 'both') {
  if (mode === 'en') {
    return `<span class="bi-en">${escapeHtml(en)}</span>`;
  }
  if (mode === 'id') {
    return `<span class="bi-en">${escapeHtml(id)}</span>`;
  }
  return `<span class="bi-en">${escapeHtml(en)}</span><span class="bi-id">${escapeHtml(id)}</span>`;
}

export function t(en, id, mode = 'both') {
  if (mode === 'en') return en;
  if (mode === 'id') return id;
  return `${en} / ${id}`;
}

export const UI = {
  nav: {
    map: { en: 'Worlds', id: 'Dunia' },
    stickers: { en: 'Stickers', id: 'Stiker' },
    parent: { en: 'Parents', id: 'Orang Tua' }
  },
  home: {
    title: { en: 'Math Worlds', id: 'Dunia Matematika' },
    dailyBtn: { en: 'Daily Warm-Up (5 Qs)', id: 'Pemanasan Harian (5 Soal)' },
    learn: { en: 'Learn', id: 'Belajar' },
    play: { en: 'Play', id: 'Latihan' },
    mastered: { en: 'Mastered', id: 'Dikuasai' }
  },
  quiz: {
    back: { en: 'Back', id: 'Kembali' },
    hint: { en: 'Hint', id: 'Petunjuk' },
    next: { en: 'Next', id: 'Lanjut' },
    finish: { en: 'See Stars!', id: 'Lihat Bintang!' },
    tryAgain: { en: 'Almost! Try again!', id: 'Hampir benar! Coba lagi yuk!' },
    correctMsgs: [
      { en: 'Awesome job! 🌟', id: 'Hebat sekali! 🌟' },
      { en: 'Spot on! You got it!', id: 'Tepat sekali! Kamu pintar!' },
      { en: 'Super math star! ⭐', id: 'Bintang matematika super! ⭐' },
      { en: 'Yay! Keep going!', id: 'Hore! Lanjutkan!' },
      { en: 'Brilliant thinking!', id: 'Cara berpikir yang cemerlang!' }
    ]
  }
};
