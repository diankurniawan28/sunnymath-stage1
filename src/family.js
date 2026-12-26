const slots = {
  hello: ['Greeting', 'Sapaan'], good: ['Correct answer', 'Jawaban benar'],
  retry: ['Try again', 'Coba lagi'], finish: ['Quiz complete', 'Selesai latihan']
};
const key = id => `sunny-family-v1-${id}`;
let playing, cancelRecording;
function read(id) {
  try { return localStorage.getItem(key(id)); } catch { return null; }
}
export function stopFamily() {
  playing?.pause();
  playing = null;
}
export function playFamily(id, fallback) {
  const data = read(id);
  if (!data) return fallback();
  stopFamily();
  const audio = playing = new Audio(data);
  audio.play().catch(() => { if (playing === audio) fallback(); });
}
export function clearFamily() {
  cancelRecording?.();
  stopFamily();
  for (const id in slots) localStorage.removeItem(key(id));
}
export function recorder(panel, en, silence) {
  cancelRecording?.();
  if (!panel) return;
  const text = (a,b) => en ? a : b;
  panel.innerHTML = `<h3>🎙️ ${text('Family voice','Suara keluarga')}</h3>
    <p>${text('Record up to 6 seconds per message. The same clips play in all languages on this browser only. Deleting a clip restores the device voice.', 'Rekam maksimal 6 detik per pesan. Boleh sebut nama anak. Rekaman langsung tersimpan di browser ini saja dan dipakai untuk semua bahasa. Hapus untuk kembali ke suara perangkat.')}</p>
    <div class="clips"></div><p role="status"></p>`;
  const status = panel.querySelector('[role=status]');
  const box = panel.querySelector('.clips');
  const supported = window.MediaRecorder && navigator.mediaDevices?.getUserMedia;
  if (!supported) status.textContent = text('Recording unavailable here.','Perekam tidak tersedia di browser ini.');
  function draw() {
    box.replaceChildren();
    for (const [id, label] of Object.entries(slots)) {
      const row = document.createElement('div');
      row.className = 'clip-row';
      const has = !!read(id);
      row.innerHTML = `<strong>${label[en ? 0 : 1]}</strong>`;
      function button(title, action) {
        const b = document.createElement('button');
        b.className = 'btn btn-soft btn-sm'; b.textContent = title;
        b.onclick = () => { silence(); action(b); };
        row.append(b);
      }
      if (supported) button(has ? text('Replace','Rekam ulang') : text('Record','Rekam'), b => capture(id,b));
      if (has) {
        button(text('Listen','Dengar'), () => playFamily(id, () => status.textContent = text('Cannot play','Gagal memutar')));
        button(text('Delete','Hapus'), () => { localStorage.removeItem(key(id)); status.textContent = ''; draw(); });
      }
      box.append(row);
    }
  }
  async function capture(id, b) {
    let stream, rec, timer, cancelled = false;
    const chunks = [];
    const release = () => { clearTimeout(timer); stream?.getTracks().forEach(t => t.stop()); };
    const done = msg => { release(); if (!cancelled) { cancelRecording = null; status.textContent = msg; draw(); } };
    const fail = () => { done(text('Could not save. Check microphone and storage.', 'Gagal menyimpan. Cek izin mikrofon dan ruang penyimpanan.')); cancelled = true; };
    cancelRecording = () => { cancelled = true; release(); };
    box.querySelectorAll('button').forEach(el => el.disabled = true);
    status.textContent = text('Allow microphone access…','Izinkan mikrofon…');
    try {
      stream = await navigator.mediaDevices.getUserMedia({audio:true});
      if (cancelled || !panel.isConnected) return release();
      rec = new MediaRecorder(stream, {audioBitsPerSecond: 32000});
      rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      rec.onerror = fail;
      rec.onstop = () => {
        release();
        if (cancelled) return;
        if (!chunks.length) return fail();
        const reader = new FileReader();
        reader.onerror = fail;
        reader.onload = () => {
          if (cancelled) return;
          try { localStorage.setItem(key(id), reader.result); done(text('Saved. Tap Listen.', 'Tersimpan. Tekan Dengar untuk memeriksa.')); } catch { fail(); }
        };
        reader.readAsDataURL(new Blob(chunks, {type: chunks[0].type || rec.mimeType}));
      };
      rec.start();
      status.textContent = text('Recording…','Sedang merekam…');
      b.disabled = false; b.textContent = text('Stop','Berhenti');
      b.onclick = () => { b.disabled = true; if (rec.state === 'recording') rec.stop(); release(); };
      timer = setTimeout(b.onclick, 6000);
    } catch { fail(); }
  }
  draw();
}
