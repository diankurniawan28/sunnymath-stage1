# SunnyMath — Cambridge Primary Stage 1 Mathematics (Bilingual EN / ID)

Aplikasi web interaktif untuk membantu anak **Kelas 1 SD (usia 6–7 tahun)** belajar **Matematika kurikulum Cambridge Primary Stage 1** secara menyenangkan dalam dua bahasa (**English + Bahasa Indonesia**).

Dibangun dengan HTML, CSS, dan JavaScript modern (**zero-build**), sehingga ringan, ramah tablet/HP/laptop, mendukung **offline PWA**, dan bisa langsung di-deploy gratis ke **GitHub Pages**.

---

## Fitur Utama

- **3 Mode Bahasa:** `EN/ID` (Bilingual — default), `EN` (English Immersion), dan `ID` (Bahasa Indonesia).
- **Audio & Efek Suara:** Pembacaan soal/materi menggunakan *Web Speech API* (`en-GB` & `id-ID`) plus efek suara lembut dari *Web Audio API*.
- **6 Dunia Belajar (Cambridge Primary Stage 1):**
  1. **Counting & Numbers (Berhitung & Angka 0–20)** — menghitung benda interaktif, nama angka, garis bilangan, dan *ten-frame*.
  2. **Tens & Ones (Puluhan & Satuan)** — visual *base-ten blocks* (batang puluhan & kubus satuan).
  3. **Bonds & Addition (Pasangan Angka & Penjumlahan)** — *number bonds to 10*, penjumlahan hingga 20, dan soal cerita dwibahasa.
  4. **Subtraction (Pengurangan)** — pengurangan visual (silang benda), garis bilangan mundur, dan soal cerita.
  5. **2D & 3D Shapes (Bangun Datar & Ruang)** — lingkaran, persegi, persegi panjang, segitiga, kubus, bola, tabung, kerucut, balok, serta benda nyata.
  6. **Time, Measure & Patterns (Waktu, Ukur & Pola)** — membaca jam analog (*o'clock*), timbangan (*heavier/lighter*), panjang (*longer/shorter*), dan pola berulang.
- **Materi Mini Interaktif + Latihan Dinamis:** Soal digenerate acak setiap sesi agar anak tidak sekadar menghafal jawaban, lengkap dengan petunjuk lembut (*hint*) dan pujian positif.
- **Gamifikasi Ringan:** Bintang penguasaan (0–3 bintang per unit), *Daily Warm-Up* (5 soal campuran), *daily streak*, dan 9 stiker/lencana pencapaian.
- **Sudut Orang Tua (Parent Corner):** Dilindungi soal pengaman sederhana, menampilkan akurasi percobaan pertama per topik, progres visual, dan saran pendampingan di rumah.
- **Simpan Otomatis Offline:** Progres tersimpan di `localStorage` perangkat (tanpa perlu login atau server).

---

## Cara Menjalankan di Lokal

Karena tidak membutuhkan build step, cukup jalankan server statis sederhana:

```bash
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000` di browser.

---

## Struktur Proyek

```
├── index.html          # Shell utama & navigasi
├── styles.css          # Desain visual ceria & responsif
├── manifest.json       # Konfigurasi PWA (install ke home screen)
├── sw.js               # Service Worker untuk dukungan offline
└── src/
    ├── app.js          # Controller SPA & seluruh tampilan
    ├── audio.js        # Web Audio API SFX & Text-to-Speech (EN/ID)
    ├── components.js   # Manipulatif visual SVG (jam, timbangan, bangun, dll.)
    ├── curriculum.js   # Materi & generator soal Cambridge Stage 1
    ├── i18n.js         # Helper tampilan bilingual EN/ID
    └── storage.js      # Penyimpanan progres, streak & stiker
```

---

## Deploy ke GitHub Pages

1. Push proyek ini ke repository GitHub.
2. Buka **Settings → Pages**.
3. Di bagian **Build and deployment**, pilih **Source: Deploy from a branch**, branch `main`, folder `/ (root)`.
4. Simpan, lalu tunggu beberapa detik — aplikasi langsung online dan siap dipakai di tablet atau HP!

---

## Roadmap Berikutnya

- [ ] Tambahkan *half past* pada topik jam & pengenalan uang sederhana (Stage 1 extension)
- [ ] Tambahkan mata pelajaran **Cambridge Primary Stage 1 English** (Phonics & Reading)
- [ ] Tambahkan mata pelajaran **Cambridge Primary Stage 1 Science** (Living Things, Materials, Sound)
- [ ] Opsi ekspor/impor progres belajar antar perangkat
