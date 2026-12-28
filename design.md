# SunnyMath — panduan desain untuk agen

Baca sebelum mengubah UI. Utamakan soal yang mudah dibaca, kontrol yang mudah disentuh, dan karakter yang merespons anak. Gunakan kembali komponen yang ada. Acuan: `styles.css`, `index.html`, `src/` dan `sw.js` pada `sunnymath-stage1-v20`. Dokumen ini bukan aset aplikasi; jangan masukkan ke `ASSETS`.

## 1. Warna dan dunia belajar

| Peran | Token `:root` dan nilai |
|---|---|
| Teks utama, pendamping, metadata | `--ink: #263042`, `--ink-soft: #5A667A`, `--ink-muted: #8490A6` |
| Latar dasar dan aksen | `--bg: #FFF9EE`, `--bg-accent: #FFEFC8` |
| Kartu, permukaan lembut, garis | `--surface: #FFFFFF`, `--surface-soft: #FFF5E1`, `--border: #EFE3CE` |
| Matahari | `--sun: #FFB703`, `--sun-dark: #D98E00` |
| Langit | `--sky: #4D96FF`, `--sky-dark: #2C6FD6` |
| Daun | `--leaf: #4CC36D`, `--leaf-dark: #2E9B4C` |
| Mint | `--mint: #2EC4B6`, `--mint-dark: #1E9A8E` |
| Koral | `--coral: #FF6B6B`, `--coral-dark: #D94848` |
| Lavender | `--lavender: #9B5DE5`, `--lavender-dark: #7438BE` |
| Beri | `--berry: #FF7597`, `--berry-dark: #D64B70` |

**Tab aktif berbeda dari latar dunia.** Urutan berikut adalah isi / garis / warna bayangan `0 4px 0`:

- Math: `#FFF3C4` / `--sun` / `--sun-dark`.
- English: `#E8F2FF` / `--sky` / `--sky-dark`.
- Science: `#E6FAF2` / `--leaf` / `--leaf-dark`.
- Kartu unit memakai `--accent` dan `--accent-soft` dari warna unit, bukan warna tab.

**Latar tahap 2** — `body[data-world]` memakai empat gradien radial statis di atas warna dasar. Urutan lapisan: A kiri atas, B kanan atas, C kanan bawah, B kiri bawah. Pertahankan bagian tengah pucat, tanpa gambar atau animasi latar.

| Dunia | `--world-base` | `--world-a` | `--world-b` | `--world-c` |
|---|---|---|---|---|
| `intro` | `#FFF8EF` | `rgba(255, 167, 109, .31)` | `rgba(255, 158, 191, .26)` | `rgba(184, 158, 244, .18)` |
| `home` | `#FFFCF1` | `rgba(255, 209, 91, .32)` | `rgba(132, 206, 255, .27)` | `rgba(99, 224, 189, .24)` |
| `math` | `#F3FAFF` | `rgba(91, 175, 255, .28)` | `rgba(69, 212, 197, .22)` | `rgba(255, 219, 107, .23)` |
| `english` | `#FCF7FF` | `rgba(161, 126, 235, .20)` | `rgba(245, 112, 171, .19)` | `rgba(255, 176, 125, .28)` |
| `science` | `#F3FFF7` | `rgba(101, 199, 105, .20)` | `rgba(72, 222, 199, .24)` | `rgba(137, 206, 255, .25)` |

`syncWorld()` di `src/app.js`: pembuka → `intro`; beranda awal dan `body` tanpa atribut → `home`. Setelah tab ditekan, beranda mengikuti mapel. Pelajaran, kuis dan hasil mengikuti unit; pemanasan campuran berikut hasilnya, stiker dan halaman orang tua memakai `home`.

**Pencapaian:** warna langsung di CSS, bukan variabel baru. Bintang `#E8A100` (lencana: latar `#FFF3C4`, garis `#FFD166`, teks `#8A5A00`). Api streak `#E85D2A` (latar `#FFE5DD`, garis `#FFB09C`, teks `#B4371A`).

## 2. Tipografi dan target sentuh

- `--font-display: 'Fredoka', 'Nunito', ui-rounded, 'SF Pro Rounded', system-ui, -apple-system, sans-serif` — judul, angka, tombol.
- `--font-body: 'Nunito', ui-rounded, system-ui, -apple-system, sans-serif` — isi dan terjemahan. Bobot umum: 600 untuk aksi, 700 untuk soal dan jawaban, 800 untuk label pendamping. Tanda silang benda memakai 900.
- Tidak ada minimum global. Judul intro `clamp(1.32rem,4vw,1.85rem)`; soal `.bi-en` `clamp(1.22rem, 3vw, 1.55rem)` dengan tinggi baris `1.25`, `.bi-id` `0.98rem`. Persamaan mulai `1.8rem`. Deskripsi unit `0.88rem`; sublabel jawaban `0.8rem`.
- Teks kecil bukan acuan untuk instruksi: nama buddy `0.72rem`, keterangan aksesori dan pecahan uang `0.68rem`. Label bahasa dan navigasi bawah `0.78rem` tanpa `min-height` eksplisit.

| Kontrol | Ukuran teks | Target aktual dan padding |
|---|---|---|
| `.btn` | `1.05rem` | Tinggi min. `52px`, padding `13px 22px`, jarak `8px` |
| `.btn-sm` | `0.9rem` | Tinggi min. `40px`, padding `8px 14px` |
| `.icon-btn` | SVG `24px` | Lebar dan tinggi min. `40px` |
| `.speak-btn` | `0.82rem` | Tinggi min. `42px`, padding `8px 11px` |
| `.intro #btn-mic-name` | `1.05rem` | Lebar `100%`, min. `54px` pada kedua sumbu, padding `10px` |
| `.intro-nav button` | `1rem`, `0.92rem` pada ≤460px | Lebar min. `100px`, tinggi min. `52px` dari `.btn`, padding `10px` |
| `.intro-options button` | `1.7rem`, gender `1.18rem` | Tinggi min. `64px` |
| `.option-btn` kuis | `1.35rem` | Tinggi min. `70px`, padding `12px 14px` |

## 3. Bentuk, kedalaman dan ruang

| Token | Nilai CSS |
|---|---|
| `--radius-sm` / `--radius-md` / `--radius-lg` / `--radius-pill` | `14px` / `22px` / `28px` / `999px` |
| `--shadow-card` | `0 6px 0 rgba(38, 48, 66, 0.08), 0 10px 24px rgba(38, 48, 66, 0.06)` |
| `--shadow-btn` | `0 5px 0 rgba(0, 0, 0, 0.16)` |
| `--shadow-soft` | `0 4px 14px rgba(38, 48, 66, 0.08)` |

Gunakan radius besar untuk kartu, sedang untuk tombol utama, kecil untuk tombol ringkas. Tombol berwarna memakai bayangan senada `0 5px 0` dengan varian `-dark`. Saat ditekan, `.btn` aktif turun `4px` dan bayangannya hilang.

- `.app-shell`: lebar maks. `980px`, padding `12px 16px 96px`, menjadi `18px 28px 104px` mulai `720px`. Mode pembuka menyisakan `24px` di bawah.
- `.units-grid`: jarak `16px`, 1/2/3 kolom pada lebar awal/`600px`/`900px`. Kartu unit: padding `18px`, jarak `12px`, garis `3px`.
- `.play-card`: lebar maks. `720px`, padding `22px 18px`, menjadi `28px 30px` mulai `640px`. Intro: `clamp(14px,4vw,32px)`.

## 4. Ikon antarmuka

Hugeicons Stroke Rounded, MIT (`assets/HUGEICONS-LICENSE.txt`). Gunakan `icon(name, cls)` dari `src/icons.js` atau `<use href="assets/icons.svg#icon-mic">` untuk markup statis. Sprite memakai bidang `24 × 24`, garis `2`, `currentColor`; `.ui-icon` memakai `fill:none`.

- Dasar `1.35em`, minimum `22px` per sisi. Varian `sm` / `lg` / `xl` = `20px` / `30px` / `44px`.
- Tombol ikon dan bintang unit `24px`, navigasi `26px`, tab mapel `30px`, gembok stiker/aksesori `32px`, bintang hasil `44px`.
- Emoji hanya untuk isi: unit, benda soal, fonik, pilihan gender, bendera, stiker dan aksesori. Jangan jadikan emoji ikon kontrol.

## 5. Karakter dan ritme respons

Sunny (matahari), Ollie (burung hantu), Pip (panda), Finn (rubah) dan Bibi (kelinci) bergaya 3D lembut. `src/components.js` memakai `assets/characters/{nama}.webp` sebagai `base` dan akhiran `-blink`, `-talk`, `-wave`, `-wave2`, `-happy`. Gerakkan mata, mulut dan lengan/sayap lewat frame, bukan sekadar menggoyang foto. Aksesori SVG mengikuti gambar.
Gunakan potongan karakter transparan tanpa latar atau bingkai foto, dengan bayangan elips lembut di bawah karakter.
**Rig kontinu v25 — aturan aktif, menggantikan semua acuan pose dan ritme lama di bagian ini:** satu `requestAnimationFrame` global menggerakkan badan, lengan terpisah ke arah luar (3–25°, pilihan nonaktif 2–14°), aksesori dan bayangan. Kelopak SVG dan garis bulu mata berkedip 420 ms tiap 2,4–4,2 detik; mulut mengikuti status suara tanpa mengganti gambar.
Lambai hingga 62° selama 2,6 detik, selebrasi hingga 50° selama 900 ms, penyemangat berupa kedip lambat. Mode reduced motion statis. Jika rig gagal, tampilkan `{nama}-alpha.webp`, lalu SVG cadangan.
**v27:** Rentang target rotasi CSS absolut untuk lambaian dan selebrasi menggantikan batas sudut di atas: Sunny [−28°, 18°], Ollie [−62°, −22°], Pip [−18°, 15°], Finn [−75°, −15°], Bibi [−60°, −15°].
**v28:** Ketuk/ganti buddy (`happy`) memakai `tap`: Sunny [−32°, 38°], Ollie [−72°, 5°], Pip [−26°, 40°], Finn [−66°, 4°], Bibi [−70°, 5°]. Lompatan hingga 11 px, skala +10% dan kemiringan ±6° mengikuti ayunan; idle tidak berubah dan selebrasi tetap memakai `wave` v27.
**v29:** Pip memakai `tap:[-8,48]` dan `wave:[-8,25]` agar telapaknya tidak menutup wajah. Finn memakai rig v29 dengan lengan terangkat asli, pivot bahu `[190,390]`, `wave:[-40,-2]` dan `tap:[-42,14]`.
**v30:** Ketuk Sunny di intro untuk memicu reaksi rig `happy` dan memutar ulang sapaan langkah aktif (cache `sunnymath-stage1-v30`).

| Keadaan | Urutan dan waktu yang dijadwalkan |
|---|---|
| Kedip | `blink` selama 120–180 ms, jeda acak 2.400–4.500 ms. Buddy yang tidak dipilih hanya berkedip tiap 3.500–6.500 ms. |
| Lambai saat diam | Pertama dan berikutnya 6.000–9.000 ms; `wave → wave2 → wave → wave2`, 290 ms/frame, total 1.160 ms. |
| Bicara | Langsung `talk`, lalu bergantian dengan `base` setiap 140–180 ms selama suara aktif. Hentikan saat klip selesai, gagal atau dibatalkan. |
| Ketuk/pilih/ganti buddy (`happy`) | `wave → wave2 → wave → wave2 → wave`, 290 ms/frame, total 1.450 ms. Lompatan CSS hanya 0,8 detik. |
| Benar/ganti aksesori (`celebrate`) | Tahan frame `happy` 850 ms dengan dua lompatan. |
| Coba lagi (`encourage`) | Tahan `blink` 300 ms dengan goyangan kecil. |

Prioritas: reaksi → bicara bila audio masih aktif → diam. Utamakan karakter utama/terpilih; tanpa penanda utama, karakter yang tampil boleh bicara kecuali pilihan nonaktif. Satu timer per karakter; bersihkan saat elemen dilepas. Varian gagal → kembali ke dasar, jangan ulangi varian rusak. Dasar gagal → SVG cadangan.

Gerak CSS pendamping saat diam maksimal `2px`, `0.8deg`, skala `1.01`. Periode Sunny/Ollie/Pip/Finn/Bibi: `3.2s` / `3.6s` / `4.6s` / `2.4s` / `1.8s`. Ayunan bicara `0.38s` bolak-balik, bukan tempo mulut.

## 6. Suara, identitas dan alur

- Pertahankan urutan pembuka baru: salam Sunny → nama → gender → kelas → usia → buddy. Sinkronkan klip dengan pertanyaan, bahasa dan fitur aktif. Jangan bacakan nama anak dengan robot.
- Paket Sunny ceria aktif secara bawaan. Jika fitur menyediakan `familyIds`, dahulukan rekaman keluarga yang tersedia, lalu paket Sunny. Jangan menimpa pelajaran EN eksplisit dengan rekaman ID. Pertahankan studio keluarga.
- TTS perangkat mati secara bawaan. Hanya orang tua yang boleh mengaktifkannya secara eksplisit; pembacaan otomatis juga memerlukan `autoSpeak`. Hormati tombol suara mati. Batalkan suara lama saat berpindah fitur.
- Ikuti `src/lines.js`: perempuan **“bintang kecil”**, tidak pernah “jagoan”; laki-laki **“jagoan”**; belum dipilih **“anak hebat”**. Setiap buddy memperkenalkan nama dan hewannya lewat klip `buddy-{nama}` sesuai bahasa, bukan satu sapaan generik.

## 7. Gerak UI — TAHAP 4 DITERAPKAN

- `--ease-cheer: cubic-bezier(0.34, 1.56, 0.64, 1)` untuk pop, transform tombol utama, pilihan jawaban, kartu unit, tab, pembukaan halaman/modal dan progres. Jangan terapkan pantulan pada warna atau ritme karakter.
- `.stagger-in` pada tab mapel, kartu unit dan stiker serta `:nth-child` pada chip/tile pelajaran: elemen muncul dari `translateY(8px) scale(.97)` selama 350 ms. Jeda `--stagger-i` × 50 ms per kelompok, maksimum 400 ms. Klik tetap aktif. Ganti buddy/aksesori tidak mengulang animasi stiker.
- `#header-stars`: kenaikan dihitung dari angka tampil dengan `requestAnimationFrame` dan perlambatan kubik selama 600 ms. Sinkronisasi baru membatalkan animasi lama; nilai sama atau turun langsung ditampilkan. Jangan tambahkan `aria-live` pada penghitung.
- Setiap jawaban benar memancarkan 12 bintang kecil selama 800 ms, tanpa menangkap sentuhan. Konfeti combo dan hasil tetap terpisah.
- `prefers-reduced-motion: reduce`: tampilkan kartu dan angka akhir langsung; lewati pembuatan bintang dan konfeti. Matikan animasi masuk, pop, goyang, melayang, denyut mikrofon dan transisi tombol/kartu. Karakter tetap memakai frame dasar statis. Jangan menunda aksi atau suara.

## 8. Aksesibilitas dan aturan kerja

- Letakkan teks penting berwarna `--ink` di tengah latar pucat atau kartu putih. Targetkan kontras ≥7:1 untuk `--ink` pada titik pastel tergelap; ukur sebelum mengklaim lulus. Jangan gunakan `--ink-muted` untuk soal utama.
- Beri tombol tanpa teks `aria-label` yang bermakna. SVG dekoratif memakai `aria-hidden="true"` dan `focusable="false"`. Pertahankan fokus terlihat: `:focus-visible` pada tombol/input memakai garis `3px solid var(--sky)` dengan offset `2px`; `.text-input:focus` memakai batas biru dan latar putih.
- Pertahankan target sentuh besar sesuai tabel. Periksa di HP sempit, dengan nama panjang dan mode EN/ID. Jangan mengecilkan tombol hanya agar ikon muat.
- Batasi diff pada permintaan. Jangan mengubah atau menghapus fitur yang sudah baik. Pisahkan usulan dari keadaan aktual; perbarui panduan bila token benar-benar berubah.
- QC 2–3 lapis sebelum serah: (1) tinjau diff dan sintaks; (2) uji alur, suara, frame dan tampilan di browser/HP; (3) setelah deploy yang diizinkan, cek versi cache, aset dan perilaku di situs live. Jangan menyatakan live sudah benar berdasarkan hasil lokal saja. Laporkan pemeriksaan yang belum terkonfirmasi.

## 9. Aset pendukung — Tahap 5

Lummi dilewati karena ketentuan watermark pada paket gratis ambigu. Akses gratis tanpa watermark belum terverifikasi untuk tiap aset. Karakter utama tetap karya Muse.

Dekorasi dibuat sendiri dengan CSS, tanpa unduhan tambahan. Di atas mesh statis, dua orb mengikuti palet `--world-*`: `--world-a` di kiri atas dan `--world-c` di kanan bawah. Orb bergerak perlahan selama 14 dan 18 detik per arah. Gelembung putih di sudut banner tetap statis. Semua dekorasi berada di belakang konten, memakai `pointer-events: none`, dan tidak dianimasikan saat `prefers-reduced-motion: reduce`.
