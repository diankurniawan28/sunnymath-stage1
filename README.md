# SunnyMath — Cambridge Primary Stage 1 (Math • English • Science)

Aplikasi web interaktif untuk membantu anak **Kelas 1 SD (usia 6–7 tahun)** belajar **3 mata pelajaran inti** dalam dua bahasa (**English + Bahasa Indonesia**), memadukan kurikulum terbaik dunia:

- **📐 Math:** Cambridge Primary Stage 1 + **Singapore Math (CPA)** (*Number Bonds*, *Ten-Frame*, *Bar Model*, *half past*, & uang Rupiah)
- **📖 English:** Cambridge Primary Stage 1 + **UK Synthetic Phonics** (bunyi huruf, rima, kosakata bergambar, *capital letter* & *full stop*, membaca cerita pendek)
- **🔬 Science:** Cambridge Primary Stage 1 + **IB PYP / Finlandia Inquiry** (makhluk hidup & bagian tumbuhan, panca indera, bahan benda sehari-hari, suara keras/pelan)

Live App: **https://diankurniawan28.github.io/sunnymath-stage1/**

Dibangun dengan HTML, CSS, dan JavaScript modern (**zero-build**), sehingga ringan, ramah tablet/HP/laptop, mendukung **offline PWA**, dan otomatis ter-deploy via **GitHub Pages**.

---

## Fitur Utama

- **3 Mode Bahasa:** `EN/ID` (Bilingual — default), `EN` (English Immersion), dan `ID` (Bahasa Indonesia).
- **Audio & Efek Suara:** **Paket suara Sunny yang ceria** (331 klip `assets/voice/*.mp3`) langsung aktif secara bawaan dan sinkron dengan fiturnya: salam pengenalan + tanya nama/kelas/usia di alur pembuka, sapaan, pujian, penyemangat, selebrasi, instruksi tiap jenis soal, pemanasan harian, stiker, chip phonics/vocab/bentuk/sains, angka 0–20, jam, dan materi pelajaran EN/ID. **Rekaman suara keluarga** dari **Studio Rekam Suara Keluarga** (Orang Tua → 15 klip inti; IndexedDB, ekspor/impor antar perangkat) menimpa paket bawaan bila ada. Suara robot perangkat/TTS mati secara bawaan di semua jalur dan hanya berbunyi bila orang tua menyalakan izin suara robot di modal Suara & Nama. Efek suara lembut dari *Web Audio API*.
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
    ├── app.js          # Controller SPA, tab mata pelajaran & seluruh tampilan
    ├── audio.js        # Web Audio API SFX & Text-to-Speech (EN/ID)
    ├── components.js   # Manipulatif visual SVG (Bar Model, Number Bond, jam, tumbuhan, dll.)
    ├── curriculum.js   # 7 unit Math (Cambridge + Singapore Math + Rupiah)
    ├── english.js      # 3 unit English (UK Phonics, Vocabulary, Sentences & Reading)
    ├── science.js      # 3 unit Science (Living & Plants, 5 Senses, Materials & Sound)
    ├── i18n.js         # Helper tampilan bilingual EN/ID
    └── storage.js      # Penyimpanan progres, streak & 14 stiker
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
