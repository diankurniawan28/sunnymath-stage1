// Studio Rekam Suara Keluarga — rekaman manusia adalah suara utama SunnyMath.
// Klip tersimpan lokal di perangkat (IndexedDB, dengan migrasi dari
// localStorage lama) dan tidak pernah diunggah ke mana pun.

import { beginCharacterSpeech, stopCharacterSpeech } from './components.js';
import { icon } from './icons.js';

export const FAMILY_CLIPS = [
  { id: 'hello', group: 'Sapaan', label: 'Sapaan pembuka', script: 'Halo [Nama]! Yuk belajar sambil bermain!' },
  { id: 'buddy', group: 'Sapaan', label: 'Sapaan Buddy', script: 'Pelan-pelan aja ya, [Nama], kamu pasti bisa!' },
  { id: 'good', group: 'Jawaban benar', label: 'Pujian 1', script: 'Hebat sekali, [Nama]!' },
  { id: 'good2', group: 'Jawaban benar', label: 'Pujian 2', script: 'Wah, tepat! Pintar banget!' },
  { id: 'good3', group: 'Jawaban benar', label: 'Pujian 3', script: 'Hore, benar! Lanjut yuk!' },
  { id: 'combo', group: 'Jawaban benar', label: 'Combo 3× beruntun', script: 'Wih, tiga kali benar berturut-turut! Keren!' },
  { id: 'retry', group: 'Coba lagi', label: 'Penyemangat 1', script: 'Hampir benar, coba lagi pelan-pelan ya!' },
  { id: 'retry2', group: 'Coba lagi', label: 'Penyemangat 2', script: 'Nggak apa-apa, yuk lihat petunjuknya dulu!' },
  { id: 'finish', group: 'Selebrasi', label: 'Selesai latihan', script: 'Yey! Latihannya selesai, kamu dapat bintang!' },
  { id: 'accessory', group: 'Selebrasi', label: 'Ganti aksesori Buddy', script: 'Wah, teman belajarmu jadi makin keren!' },
  { id: 'q-count', group: 'Instruksi soal', label: 'Menghitung benda', script: 'Hitung ada berapa benda di bawah ini?' },
  { id: 'q-missing', group: 'Instruksi soal', label: 'Angka hilang', script: 'Angka berapa yang hilang?' },
  { id: 'q-shape', group: 'Instruksi soal', label: 'Nama bangun', script: 'Apa nama bangun ini?' },
  { id: 'q-clock', group: 'Instruksi soal', label: 'Membaca jam', script: 'Jam berapa ini?' },
  { id: 'q-total', group: 'Instruksi soal', label: 'Jumlah semuanya', script: 'Berapa jumlah semuanya?' }
];

const CLIP_IDS = new Set(FAMILY_CLIPS.map((c) => c.id));
const legacyKey = (id) => `sunny-family-v1-${id}`;
const DB_NAME = 'sunny-family-voice';
const STORE = 'clips';
const MAX_MS = 8000;

const cache = new Map(); // id -> object URL / data URL siap putar
let playing = null;
let cancelRecording = null;
let initPromise = null;
let initSettled = false;
let playToken = 0;

function openDb() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error('IndexedDB unavailable'));
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx(db, mode, run) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const store = t.objectStore(STORE);
    let result;
    const req = run(store);
    if (req) req.onsuccess = () => { result = req.result; };
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

function setCache(id, blob) {
  const old = cache.get(id);
  if (old && old.startsWith('blob:')) URL.revokeObjectURL(old);
  cache.set(id, URL.createObjectURL(blob));
}

async function dataUrlToBlob(dataUrl) {
  const res = await fetch(dataUrl);
  return res.blob();
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}

// Muat semua klip ke cache + migrasikan rekaman lama dari localStorage.
export function initFamily() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    let db = null;
    try {
      db = await openDb();
      const rows = await tx(db, 'readonly', (s) => s.getAll());
      for (const row of rows || []) {
        if (CLIP_IDS.has(row.id) && row.blob) setCache(row.id, row.blob);
      }
    } catch { /* IndexedDB tidak tersedia: pakai localStorage lama saja */ }
    for (const id of CLIP_IDS) {
      let legacy = null;
      try { legacy = localStorage.getItem(legacyKey(id)); } catch { /* abaikan */ }
      if (!legacy) continue;
      if (cache.has(id)) continue;
      if (db) {
        try {
          const blob = await dataUrlToBlob(legacy);
          await tx(db, 'readwrite', (s) => s.put({ id, blob, type: blob.type, updatedAt: Date.now() }));
          setCache(id, blob);
          try { localStorage.removeItem(legacyKey(id)); } catch { /* abaikan */ }
          continue;
        } catch { /* jatuh ke cache data URL di bawah */ }
      }
      cache.set(id, legacy);
    }
  })().finally(() => { initSettled = true; });
  return initPromise;
}

export function hasFamily(id) {
  return cache.has(id);
}

export function familyProgress() {
  return { done: FAMILY_CLIPS.filter((c) => cache.has(c.id)).length, total: FAMILY_CLIPS.length };
}

export function stopFamily() {
  stopCharacterSpeech();
  playToken += 1; // batalkan playback yang masih menunggu IndexedDB
  if (playing) {
    playing.pause();
    playing = null;
  }
}

// Putar rekaman manusia. `ids` boleh satu id atau daftar variasi (dipilih acak
// dari yang sudah direkam). Mengembalikan true bila ada klip yang diputar.
// Tanpa klip, fallback (bila diberikan) dipanggil — pemanggil utama sengaja
// TIDAK memberi fallback TTS, supaya suara AI tidak bunyi otomatis.
export function playFamily(ids, fallback, onEnd) {
  const list = (Array.isArray(ids) ? ids : [ids]).filter((id) => cache.has(id));
  if (!list.length) {
    // Klip mungkin masih dimuat dari IndexedDB (mis. sapaan sesaat setelah
    // reload): tunggu init selesai, baru putuskan fallback. stopFamily()
    // (navigasi/tombol speaker) membatalkan playback tertunda ini.
    if (!initSettled) {
      const token = playToken;
      initFamily().then(() => {
        if (token !== playToken) return;
        playFamily(ids, fallback, onEnd);
      });
      return true;
    }
    if (fallback) fallback();
    return false;
  }
  stopFamily();
  const id = list[Math.floor(Math.random() * list.length)];
  const audio = new Audio(cache.get(id));
  const endSpeech = beginCharacterSpeech();
  playing = audio;
  audio.onended = () => {
    if (playing !== audio) return;
    endSpeech();
    playing = null;
    onEnd?.();
  };
  const failed = () => {
    if (playing !== audio) return;
    endSpeech();
    playing = null;
    fallback?.();
  };
  audio.onerror = failed;
  audio.play().catch(failed);
  return true;
}

async function saveClip(id, blob) {
  let saved = false;
  try {
    const db = await openDb();
    await tx(db, 'readwrite', (s) => s.put({ id, blob, type: blob.type, updatedAt: Date.now() }));
    saved = true;
  } catch { /* coba localStorage di bawah */ }
  if (!saved) {
    // Cadangan untuk browser tanpa IndexedDB (kuota kecil, klip pendek saja).
    const dataUrl = await blobToDataUrl(blob);
    localStorage.setItem(legacyKey(id), dataUrl);
  } else {
    try { localStorage.removeItem(legacyKey(id)); } catch { /* abaikan */ }
  }
  setCache(id, blob);
}

async function deleteClip(id) {
  stopFamily();
  try {
    const db = await openDb();
    await tx(db, 'readwrite', (s) => s.delete(id));
  } catch { /* abaikan */ }
  try { localStorage.removeItem(legacyKey(id)); } catch { /* abaikan */ }
  const old = cache.get(id);
  if (old && old.startsWith('blob:')) URL.revokeObjectURL(old);
  cache.delete(id);
}

export async function clearFamily() {
  cancelRecording?.();
  stopFamily();
  for (const id of [...CLIP_IDS]) await deleteClip(id);
}

async function exportPack() {
  const clips = {};
  let db = null;
  try { db = await openDb(); } catch { /* abaikan */ }
  for (const { id } of FAMILY_CLIPS) {
    let blob = null;
    if (db) {
      const row = await tx(db, 'readonly', (s) => s.get(id)).catch(() => null);
      if (row?.blob) blob = row.blob;
    }
    if (!blob) {
      let legacy = null;
      try { legacy = localStorage.getItem(legacyKey(id)); } catch { /* abaikan */ }
      if (legacy) blob = await dataUrlToBlob(legacy);
    }
    if (blob) clips[id] = { type: blob.type, data: await blobToDataUrl(blob) };
  }
  return {
    app: 'SunnyMath',
    kind: 'family-voice-pack',
    version: 1,
    exportedAt: new Date().toISOString(),
    clips
  };
}

async function importPack(pack) {
  if (!pack || pack.kind !== 'family-voice-pack' || typeof pack.clips !== 'object') {
    throw new Error('invalid pack');
  }
  // Validasi + dekode SEMUA klip dulu, supaya paket rusak tidak
  // menimpa sebagian rekaman lama. Klip 8 detik jauh di bawah batas ini.
  const decoded = [];
  for (const [id, entry] of Object.entries(pack.clips)) {
    if (!CLIP_IDS.has(id) || !entry || typeof entry.data !== 'string') continue;
    if (!entry.data.startsWith('data:audio/') || entry.data.length > 3_000_000) {
      throw new Error('invalid clip');
    }
    const blob = await dataUrlToBlob(entry.data);
    if (!blob.size || blob.size > 2_000_000) throw new Error('invalid clip');
    decoded.push([id, blob]);
  }
  if (!decoded.length) throw new Error('no clips');
  for (const [id, blob] of decoded) await saveClip(id, blob);
  return decoded.length;
}

function pickMimeType() {
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  return candidates.find((t) => window.MediaRecorder?.isTypeSupported?.(t)) || '';
}

export function recorder(panel, en, silence, childName = '') {
  cancelRecording?.();
  if (!panel) return;
  const text = (a, b) => (en ? a : b);
  const name = (childName || '').trim();
  const scriptFor = (clip) => clip.script.replaceAll('[Nama]', name || text('[Name]', '[Nama]'));

  panel.replaceChildren();
  const title = document.createElement('h3');
  title.innerHTML = `${icon('mic')} ${text('Family Voice Studio', 'Studio Rekam Suara Keluarga')}`;
  const intro = document.createElement('p');
  intro.textContent = text(
    'The cheerful Sunny voice pack is already active. Record these short lines in your own voice to override it — your recordings become the voice your child hears. Clips stay on this device only.',
    'Paket suara Sunny yang ceria sudah aktif. Rekam kalimat pendek ini dengan suara Ayah/Bunda sendiri untuk menimpanya — rekaman Ayah/Bunda yang akan didengar anak. Sebut nama anak di tempat bertanda [Nama]. Rekaman hanya tersimpan di perangkat ini.'
  );
  const progressWrap = document.createElement('div');
  progressWrap.className = 'family-progress';
  const progressBar = document.createElement('div');
  progressBar.className = 'family-progress-bar';
  const progressFill = document.createElement('div');
  progressFill.className = 'family-progress-fill';
  progressBar.append(progressFill);
  const progressLabel = document.createElement('strong');
  progressWrap.append(progressBar, progressLabel);

  const tools = document.createElement('div');
  tools.className = 'family-tools';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const box = document.createElement('div');
  box.className = 'clips';
  panel.append(title, intro, progressWrap, tools, status, box);

  let recordingActive = false;
  const supported = !!(window.MediaRecorder && navigator.mediaDevices?.getUserMedia);
  if (!supported) {
    status.textContent = text(
      'Recording is unavailable in this browser. Try Chrome/Edge, or import a voice pack recorded on another device.',
      'Perekam tidak tersedia di browser ini. Coba Chrome/Edge, atau impor paket rekaman dari perangkat lain.'
    );
  }

  function makeButton(label, action, cls = 'btn btn-soft btn-sm') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.innerHTML = label; // Only internal button text and decorative SVG.
    b.onclick = () => { silence?.(); action(b); };
    return b;
  }

  // Ekspor / impor paket rekaman antar perangkat.
  const exportBtn = makeButton(`${icon('download')} ${text('Export pack', 'Ekspor paket')}`, async () => {
    try {
      const pack = await exportPack();
      if (!Object.keys(pack.clips).length) {
        status.textContent = text('No clips recorded yet.', 'Belum ada klip yang direkam.');
        return;
      }
      const url = URL.createObjectURL(new Blob([JSON.stringify(pack)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sunnymath-suara-keluarga.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      status.textContent = text('Voice pack downloaded.', 'Paket rekaman terunduh.');
    } catch {
      status.textContent = text('Export failed.', 'Ekspor gagal.');
    }
  });
  const importInput = document.createElement('input');
  importInput.type = 'file';
  importInput.accept = 'application/json,.json';
  importInput.hidden = true;
  importInput.onchange = async () => {
    const file = importInput.files?.[0];
    importInput.value = '';
    if (!file) return;
    try {
      const count = await importPack(JSON.parse(await file.text()));
      status.textContent = text(`Imported ${count} clips.`, `${count} klip berhasil diimpor.`);
      draw();
    } catch {
      status.textContent = text('That file is not a SunnyMath voice pack.', 'File itu bukan paket rekaman SunnyMath.');
    }
  };
  const importBtn = makeButton(`${icon('upload')} ${text('Import pack', 'Impor paket')}`, () => importInput.click());
  tools.append(exportBtn, importBtn, importInput);

  function draw() {
    const { done, total } = familyProgress();
    progressFill.style.width = `${total ? Math.round((done / total) * 100) : 0}%`;
    progressLabel.textContent = text(`${done}/${total} clips recorded`, `${done}/${total} klip sudah direkam`);
    box.replaceChildren();
    let lastGroup = null;
    for (const clip of FAMILY_CLIPS) {
      if (clip.group !== lastGroup) {
        lastGroup = clip.group;
        const head = document.createElement('h4');
        head.className = 'family-group';
        head.textContent = clip.group;
        box.append(head);
      }
      const has = cache.has(clip.id);
      const row = document.createElement('div');
      row.className = `clip-row${has ? ' done' : ''}`;
      const info = document.createElement('div');
      info.className = 'clip-info';
      const label = document.createElement('strong');
      if (has) label.innerHTML = icon('check', 'ui-icon-sm') + ' ';
      label.append(clip.label);
      const script = document.createElement('span');
      script.className = 'clip-script';
      script.textContent = `“${scriptFor(clip)}”`;
      info.append(label, script);
      row.append(info);
      if (supported) {
        row.append(makeButton(
          has ? `${icon('refresh')} ${text('Re-record', 'Rekam ulang')}` : `${icon('record')} ${text('Record', 'Rekam')}`,
          (b) => capture(clip.id, b),
          has ? 'btn btn-soft btn-sm' : 'btn btn-coral btn-sm'
        ));
      }
      if (has) {
        row.append(makeButton(`${icon('play')} ${text('Listen', 'Dengar')}`, () => {
          playFamily(clip.id, () => {
            status.textContent = text('Cannot play this clip on this device.', 'Klip ini gagal diputar di perangkat ini.');
          });
        }));
        row.append(makeButton(`${icon('trash')} ${text('Delete', 'Hapus')}`,  async () => {
          await deleteClip(clip.id);
          status.textContent = text('Clip deleted.', 'Klip dihapus.');
          draw();
        }));
      }
      box.append(row);
    }
  }

  async function capture(id, button) {
    let stream = null;
    let rec = null;
    let timer = null;
    let ticker = null;
    let cancelled = false;
    const chunks = [];
    const release = () => {
      clearTimeout(timer);
      clearInterval(ticker);
      stream?.getTracks().forEach((t) => t.stop());
    };
    const finish = (msg) => {
      recordingActive = false;
      release();
      panel.querySelectorAll('button').forEach((el) => { el.disabled = false; });
      if (!cancelled) {
        cancelRecording = null;
        status.textContent = msg;
        draw();
      }
    };
    const fail = () => finish(text(
      'Could not record. Check microphone permission and storage.',
      'Gagal merekam. Cek izin mikrofon dan ruang penyimpanan.'
    ));
    cancelRecording = () => { cancelled = true; recordingActive = false; release(); };
    recordingActive = true;
    panel.querySelectorAll('button').forEach((el) => { el.disabled = true; });
    status.textContent = text('Allow microphone access…', 'Izinkan mikrofon…');
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (cancelled || !panel.isConnected) return release();
      const mimeType = pickMimeType();
      rec = new MediaRecorder(stream, {
        audioBitsPerSecond: 48000,
        ...(mimeType ? { mimeType } : {})
      });
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onerror = fail;
      rec.onstop = async () => {
        release();
        if (cancelled) return;
        if (!chunks.length) return fail();
        try {
          await saveClip(id, new Blob(chunks, { type: chunks[0].type || rec.mimeType || 'audio/webm' }));
          finish(text('Saved! Tap Listen to check it.', 'Tersimpan! Tekan Dengar untuk memeriksa.'));
        } catch { fail(); }
      };
      rec.start();
      const started = Date.now();
      button.disabled = false;
      const stop = () => {
        button.disabled = true;
        if (rec.state === 'recording') rec.stop();
      };
      button.onclick = stop;
      const tick = () => {
        const left = Math.max(0, Math.ceil((MAX_MS - (Date.now() - started)) / 1000));
        button.innerHTML = icon('stop') + ' ' + text(`Stop (${left}s)`, `Berhenti (${left} dtk)`);
        status.textContent = text('Recording… read the line warmly.', 'Sedang merekam… baca kalimatnya dengan hangat.');
      };
      tick();
      ticker = setInterval(tick, 250);
      timer = setTimeout(stop, MAX_MS);
    } catch { fail(); }
  }

  // Pastikan klip lama selesai dimuat sebelum menggambar statusnya.
  initFamily().then(() => { if (panel.isConnected && !recordingActive) draw(); });
  draw();
}
