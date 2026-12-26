// LocalStorage persistence for progress, stars, streak, badges, and parent analytics

const STORAGE_KEY = 'sunnymath_stage1_v1';

export const BADGES = [
  {
    id: 'first-star',
    emoji: '🌟',
    en: 'First Star',
    id_name: 'Bintang Pertama',
    descEn: 'Finish your first quiz',
    descId: 'Selesaikan latihan pertamamu'
  },
  {
    id: 'counter',
    emoji: '🍎',
    en: 'Number Explorer',
    id_name: 'Penjelajah Angka',
    descEn: 'Get 3 stars in Counting',
    descId: 'Raih 3 bintang di Berhitung'
  },
  {
    id: 'tens-hero',
    emoji: '🧱',
    en: 'Tens & Ones Hero',
    id_name: 'Ahli Nilai Tempat',
    descEn: 'Get 3 stars in Place Value',
    descId: 'Raih 3 bintang di Nilai Tempat'
  },
  {
    id: 'bond-builder',
    emoji: '➕',
    en: 'Bond Builder',
    id_name: 'Ahli Penjumlahan',
    descEn: 'Get 3 stars in Addition',
    descId: 'Raih 3 bintang di Penjumlahan'
  },
  {
    id: 'minus-ninja',
    emoji: '🚀',
    en: 'Take-Away Star',
    id_name: 'Bintang Pengurangan',
    descEn: 'Get 3 stars in Subtraction',
    descId: 'Raih 3 bintang di Pengurangan'
  },
  {
    id: 'shape-detective',
    emoji: '🔺',
    en: 'Shape Detective',
    id_name: 'Detektif Bangun',
    descEn: 'Get 3 stars in Shapes',
    descId: 'Raih 3 bintang di Bangun'
  },
  {
    id: 'clock-starter',
    emoji: '⏰',
    en: 'Time & Pattern Pro',
    id_name: 'Ahli Waktu & Pola',
    descEn: 'Get 3 stars in Time & Patterns',
    descId: 'Raih 3 bintang di Waktu & Pola'
  },
  {
    id: 'barmodel-pro',
    emoji: '📊',
    en: 'Bar Model Pro',
    id_name: 'Ahli Bar Model',
    descEn: 'Get 3 stars in Bar Models & Money',
    descId: 'Raih 3 bintang di Bar Model & Uang'
  },
  {
    id: 'phonics-star',
    emoji: '🔤',
    en: 'Phonics Explorer',
    id_name: 'Penjelajah Phonics',
    descEn: 'Get 3 stars in Phonics & Sounds',
    descId: 'Raih 3 bintang di Phonics'
  },
  {
    id: 'reader-star',
    emoji: '✍️',
    en: 'Young Reader',
    id_name: 'Pembaca Cilik',
    descEn: 'Get 3 stars in Sentences & Reading',
    descId: 'Raih 3 bintang di Kalimat & Membaca'
  },
  {
    id: 'science-scout',
    emoji: '🌱',
    en: 'Nature Scout',
    id_name: 'Penjelajah Alam',
    descEn: 'Get 3 stars in Living & Plants',
    descId: 'Raih 3 bintang di Makhluk Hidup'
  },
  {
    id: 'material-lab',
    emoji: '🧪',
    en: 'Mini Scientist',
    id_name: 'Ilmuwan Cilik',
    descEn: 'Get 3 stars in Materials & Sound',
    descId: 'Raih 3 bintang di Bahan & Suara'
  },
  {
    id: 'streak-3',
    emoji: '🔥',
    en: '3-Day Streak',
    id_name: 'Rajin 3 Hari',
    descEn: 'Play 3 days in a row',
    descId: 'Belajar 3 hari berturut-turut'
  },
  {
    id: 'superstar',
    emoji: '👑',
    en: 'Math Superstar',
    id_name: 'Superstar Matematika',
    descEn: 'Collect 15 total stars',
    descId: 'Kumpulkan 15 total bintang'
  }
];

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function yesterdayStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function defaultState() {
  return {
    onboarded: false,
    profile: { name: '', gender: null, grade: null, age: null, avatar: '🦉', accessory: 'none' },
    settings: { lang: 'both', sound: true, enVoice: '', idVoice: '', speechRate: 0.96, autoSpeak: false, autoSpeakMigrated: true, deviceVoice: false, deviceVoiceMigrated: true },
    streak: 0,
    lastActiveDate: null,
    totalStars: 0,
    totalSessions: 0,
    totalCorrect: 0,
    totalAnswered: 0,
    units: {}, // { [unitId]: { stars: 0..3, sessions: 0, correct: 0, answered: 0, bestScore: 0 } }
    badges: [],
    history: [] // last 15 sessions
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const settings = { ...defaultState().settings, ...(parsed.settings || {}) };
    // Suara keluarga jadi suara utama: TTS tidak lagi membacakan soal
    // otomatis kecuali orang tua sengaja mengaktifkannya lagi.
    if (!parsed.settings?.autoSpeakMigrated) {
      settings.autoSpeak = false;
      settings.autoSpeakMigrated = true;
    }
    // Suara robot perangkat (TTS) mati secara bawaan untuk semua pengguna,
    // termasuk pengguna lama: hanya bunyi bila orang tua menyalakannya
    // secara eksplisit di modal Suara & Nama.
    if (!parsed.settings?.deviceVoiceMigrated) {
      settings.deviceVoice = false;
      settings.deviceVoiceMigrated = true;
    }
    if (settings.deviceVoice !== true) settings.autoSpeak = false;
    return {
      ...defaultState(),
      ...parsed,
      profile: { ...defaultState().profile, ...(parsed.profile || {}) },
      settings,
      units: parsed.units || {},
      badges: Array.isArray(parsed.badges) ? parsed.badges : [],
      history: Array.isArray(parsed.history) ? parsed.history : []
    };
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full / unavailable
  }
}

export function resetState() {
  const fresh = defaultState();
  saveState(fresh);
  return fresh;
}

export function recordSession(state, { unitId, correct, total, isDaily = false }) {
  const today = todayStr();
  if (state.lastActiveDate === today) {
    // streak stays
  } else if (state.lastActiveDate === yesterdayStr()) {
    state.streak = (state.streak || 0) + 1;
  } else {
    state.streak = 1;
  }
  state.lastActiveDate = today;

  const ratio = total > 0 ? correct / total : 0;
  const earnedStars = ratio >= 0.84 ? 3 : ratio >= 0.5 ? 2 : ratio > 0 ? 1 : 0;

  state.totalSessions += 1;
  state.totalCorrect += correct;
  state.totalAnswered += total;

  if (!isDaily && unitId) {
    const prev = state.units[unitId] || { stars: 0, sessions: 0, correct: 0, answered: 0, bestScore: 0 };
    const prevStars = prev.stars || 0;
    const newBestStars = Math.max(prevStars, earnedStars);
    prev.stars = newBestStars;
    prev.sessions += 1;
    prev.correct += correct;
    prev.answered += total;
    prev.bestScore = Math.max(prev.bestScore || 0, Math.round(ratio * 100));
    state.units[unitId] = prev;
  }

  // Recompute total stars from unit mastery + bonus for daily warm-ups
  if (isDaily) {
    state.totalStars += earnedStars;
  } else {
    const unitStarSum = Object.values(state.units).reduce((acc, u) => acc + (u.stars || 0), 0);
    state.totalStars = Math.max(state.totalStars + (earnedStars > 0 ? 1 : 0), unitStarSum);
  }

  state.history.unshift({
    date: new Date().toISOString(),
    unitId: isDaily ? 'daily' : unitId,
    correct,
    total,
    stars: earnedStars
  });
  state.history = state.history.slice(0, 15);

  const newlyUnlocked = [];
  const unlock = (id) => {
    if (!state.badges.includes(id)) {
      state.badges.push(id);
      newlyUnlocked.push(id);
    }
  };

  if (state.totalSessions >= 1) unlock('first-star');
  if (state.units.counting?.stars >= 3) unlock('counter');
  if (state.units.placevalue?.stars >= 3) unlock('tens-hero');
  if (state.units.addition?.stars >= 3) unlock('bond-builder');
  if (state.units.subtraction?.stars >= 3) unlock('minus-ninja');
  if (state.units.shapes?.stars >= 3) unlock('shape-detective');
  if (state.units.measure?.stars >= 3) unlock('clock-starter');
  if (state.units.barmodel?.stars >= 3) unlock('barmodel-pro');
  if (state.units.phonics?.stars >= 3) unlock('phonics-star');
  if (state.units.sentences?.stars >= 3) unlock('reader-star');
  if (state.units.living?.stars >= 3) unlock('science-scout');
  if (state.units.materials?.stars >= 3) unlock('material-lab');
  if (state.streak >= 3) unlock('streak-3');
  if (state.totalStars >= 15) unlock('superstar');

  saveState(state);
  return { earnedStars, newlyUnlocked };
}
