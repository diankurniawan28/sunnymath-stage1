// Cambridge Primary Mathematics Stage 1 Curriculum (Bilingual EN/ID)
// 6 core worlds with interactive Mini-Lessons and dynamic Question Generators

import {
  renderAnalogClock,
  renderBalanceScale,
  renderBarModel,
  renderBaseTenBlocks,
  renderCountCluster,
  renderLengthBars,
  renderNumberBond,
  renderNumberLine,
  renderPatternRow,
  renderRupiahCoins,
  renderShapeSvg,
  renderTenFrame,
  renderTwoGroups
} from './components.js';

const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function makeNumericOptions(answer, min = 0, max = 20, count = 4) {
  const set = new Set([answer]);
  let guard = 0;
  while (set.size < count && guard < 40) {
    guard++;
    const delta = pick([-3, -2, -1, 1, 2, 3, 4]);
    const cand = answer + delta;
    if (cand >= min && cand <= max) set.add(cand);
  }
  while (set.size < count) {
    set.add(randInt(min, max));
  }
  return shuffle([...set]).map((v) => ({ value: String(v), label: String(v) }));
}

export const NUMBER_WORDS = [
  ['zero', 'nol'], ['one', 'satu'], ['two', 'dua'], ['three', 'tiga'], ['four', 'empat'],
  ['five', 'lima'], ['six', 'enam'], ['seven', 'tujuh'], ['eight', 'delapan'], ['nine', 'sembilan'],
  ['ten', 'sepuluh'], ['eleven', 'sebelas'], ['twelve', 'dua belas'], ['thirteen', 'tiga belas'],
  ['fourteen', 'empat belas'], ['fifteen', 'lima belas'], ['sixteen', 'enam belas'],
  ['seventeen', 'tujuh belas'], ['eighteen', 'delapan belas'], ['nineteen', 'sembilan belas'],
  ['twenty', 'dua puluh']
];

const COUNT_EMOJIS = ['🍎', '⭐', '🐟', '🐝', '🍪', '🍓', '🎈', '🐢', '🌸', '🦆'];

export const SHAPES_DATA = [
  { id: 'circle', en: 'Circle', idName: 'Lingkaran', kind: '2D', sides: 0, tipEn: 'Round with 0 straight sides.', tipId: 'Bulat, tidak punya sisi lurus.', realEn: 'a clock / pizza', realId: 'jam dinding / pizza', emoji: '🍕' },
  { id: 'square', en: 'Square', idName: 'Persegi', kind: '2D', sides: 4, tipEn: '4 equal sides and 4 corners.', tipId: '4 sisi sama panjang dan 4 sudut.', realEn: 'a cracker / window', realId: 'biskuit / jendela', emoji: '🪟' },
  { id: 'rectangle', en: 'Rectangle', idName: 'Persegi Panjang', kind: '2D', sides: 4, tipEn: '2 long sides and 2 short sides.', tipId: '2 sisi panjang dan 2 sisi pendek.', realEn: 'a door / book', realId: 'pintu / buku', emoji: '🚪' },
  { id: 'triangle', en: 'Triangle', idName: 'Segitiga', kind: '2D', sides: 3, tipEn: '3 straight sides and 3 corners.', tipId: '3 sisi lurus dan 3 sudut.', realEn: 'a slice of pizza', realId: 'potongan pizza', emoji: '⛺' },
  { id: 'cube', en: 'Cube', idName: 'Kubus', kind: '3D', sides: 6, tipEn: '6 flat square faces.', tipId: '6 sisi datar berbentuk persegi.', realEn: 'a dice / gift box', realId: 'dadu / kotak kado', emoji: '🎲' },
  { id: 'sphere', en: 'Sphere', idName: 'Bola', kind: '3D', sides: 0, tipEn: 'Completely round and rolls!', tipId: 'Bulat penuh dan bisa menggelinding!', realEn: 'a football / orange', realId: 'bola / jeruk', emoji: '⚽' },
  { id: 'cylinder', en: 'Cylinder', idName: 'Tabung', kind: '3D', sides: 2, tipEn: '2 flat round ends and curves.', tipId: '2 ujung lingkaran datar dan melengkung.', realEn: 'a drink can', realId: 'kaleng minuman', emoji: '🥫' },
  { id: 'cone', en: 'Cone', idName: 'Kerucut', kind: '3D', sides: 1, tipEn: '1 round flat base and a point.', tipId: '1 alas lingkaran dan ujung lancip.', realEn: 'an ice-cream cone', realId: 'cone es krim', emoji: '🍦' },
  { id: 'cuboid', en: 'Cuboid', idName: 'Balok', kind: '3D', sides: 6, tipEn: 'A long box shape with 6 faces.', tipId: 'Seperti kotak panjang dengan 6 sisi.', realEn: 'a cereal box / brick', realId: 'kotak sereal / batu bata', emoji: '🧱' }
];

// ---------- Unit Definitions ----------

export const UNITS = [
  {
    id: 'counting',
    order: 1,
    emoji: '🍎',
    color: '#FF6B6B',
    soft: '#FFEBEB',
    code: 'Stage 1 • Number',
    en: 'Counting & Numbers',
    idName: 'Berhitung & Angka',
    descEn: 'Count objects 0–20, number words & sequences.',
    descId: 'Hitung benda 0–20, nama angka & urutan.',
    lessons: [
      {
        en: 'Tap each apple to count aloud from 1 to 8!',
        id: 'Sentuh setiap apel untuk menghitung dari 1 sampai 8!',
        visual: () => renderCountCluster({ emoji: '🍎', count: 8, interactive: true }),
        interactiveCount: true,
        tipEn: 'Point to one object at a time so you do not skip any.',
        tipId: 'Tunjuk satu benda setiap kali menghitung supaya tidak terlewat.'
      },
      {
        en: 'Numbers can be written as words!',
        id: 'Angka juga bisa ditulis dalam bentuk kata!',
        visual: () => `
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:8px;width:100%;">
            ${[3, 5, 7, 10, 12, 15, 18, 20]
              .map(
                (n) => `
              <div style="background:#fff;border:2px solid #EFE3CE;border-radius:14px;padding:8px;">
                <div style="font-family:var(--font-display);font-size:1.5rem;font-weight:700;color:var(--coral-dark);">${n}</div>
                <div style="font-weight:800;font-size:0.86rem;">${NUMBER_WORDS[n][0]}</div>
                <div style="font-size:0.75rem;color:var(--ink-muted);font-weight:700;">${NUMBER_WORDS[n][1]}</div>
              </div>`
              )
              .join('')}
          </div>`,
        tipEn: 'Practice reading English number words together with Bahasa Indonesia.',
        tipId: 'Latih membaca nama angka dalam Bahasa Inggris dan Bahasa Indonesia.'
      },
      {
        en: 'A Ten-Frame helps us see numbers quickly!',
        id: 'Bingkai Sepuluh membantu kita melihat angka lebih cepat!',
        visual: () => `${renderTenFrame({ a: 7 })}<div style="font-weight:800;color:var(--ink-soft);">5 on top + 2 below = <strong>7</strong></div>`,
        tipEn: 'When the top row is full, that is already 5!',
        tipId: 'Kalau baris atas sudah penuh, itu sudah 5!'
      }
    ],
    generateQuestions(count = 6) {
      const qs = [];
      for (let i = 0; i < count; i++) {
        const type = i % 3;
        if (type === 0) {
          const n = randInt(3, 14);
          const emoji = pick(COUNT_EMOJIS);
          qs.push({
            unitId: 'counting', cue: 'core-q-count',
            promptEn: `How many ${emoji === '⭐' ? 'stars' : 'items'} are there?`,
            promptId: 'Ada berapa jumlah benda di bawah ini?',
            speakEn: `How many items are there? Count carefully.`,
            speakId: 'Ada berapa jumlah benda di bawah ini? Hitung pelan-pelan ya.',
            visual: renderCountCluster({ emoji, count: n }),
            answer: String(n),
            options: makeNumericOptions(n, 1, 18),
            hintEn: 'Try counting from the top row left to right.',
            hintId: 'Coba hitung dari baris atas, kiri ke kanan.'
          });
        } else if (type === 1) {
          const start = randInt(1, 15);
          const missingOffset = randInt(1, 3);
          const seq = [start, start + 1, start + 2, start + 3, start + 4];
          const answer = seq[missingOffset];
          seq[missingOffset] = null;
          qs.push({
            unitId: 'counting', cue: 'core-q-missing',
            promptEn: 'Which number is missing?',
            promptId: 'Angka berapa yang hilang?',
            speakEn: 'Which number is missing in the sequence?',
            speakId: 'Angka berapa yang hilang pada urutan ini?',
            visual: renderNumberLine(seq),
            answer: String(answer),
            options: makeNumericOptions(answer, 0, 22),
            hintEn: 'Count forward by 1 each time.',
            hintId: 'Hitung maju 1 angka setiap langkah.'
          });
        } else {
          const n = randInt(2, 16);
          const [wEn, wId] = NUMBER_WORDS[n];
          qs.push({
            unitId: 'counting', cue: 'q-word',
            promptEn: `Which number is "${wEn}"?`,
            promptId: `Manakah angka "${wId}" (${wEn})?`,
            speakEn: `Which number is ${wEn}?`,
            speakId: `Manakah angka ${wId}?`,
            visual: `<div class="equation-pill" style="color:var(--coral-dark);">${wEn}</div>`,
            answer: String(n),
            options: makeNumericOptions(n, 0, 20),
            hintEn: `In Bahasa Indonesia, "${wEn}" means "${wId}".`,
            hintId: `Dalam Bahasa Inggris, "${wId}" dibaca "${wEn}".`
          });
        }
      }
      return qs;
    }
  },

  {
    id: 'placevalue',
    order: 2,
    emoji: '🧱',
    color: '#4D96FF',
    soft: '#EBF3FF',
    code: 'Stage 1 • Number',
    en: 'Tens & Ones',
    idName: 'Puluhan & Satuan',
    descEn: 'Bundle 10 ones into 1 ten and read numbers to 40.',
    descId: 'Kelompokkan 10 satuan jadi 1 puluhan (hingga 40).',
    lessons: [
      {
        en: '10 small cubes make 1 Ten Rod!',
        id: '10 kubus kecil menjadi 1 batang Puluhan!',
        visual: () => renderBaseTenBlocks(13),
        tipEn: '1 ten and 3 ones make 13 (thirteen).',
        tipId: '1 puluhan dan 3 satuan menjadi 13 (tiga belas).'
      },
      {
        en: 'Count by tens first, then add the ones!',
        id: 'Hitung puluhannya dulu, baru tambahkan satuannya!',
        visual: () => `${renderBaseTenBlocks(24)}<div class="equation-pill" style="font-size:1.5rem;">20 + 4 = 24</div>`,
        tipEn: '2 tens = 20. Plus 4 ones = 24.',
        tipId: '2 puluhan = 20. Ditambah 4 satuan = 24.'
      }
    ],
    generateQuestions(count = 6) {
      const qs = [];
      for (let i = 0; i < count; i++) {
        if (i % 3 !== 2) {
          const tens = randInt(1, 3);
          const ones = randInt(1, 9);
          const val = tens * 10 + ones;
          qs.push({
            unitId: 'placevalue', cue: 'q-blocks',
            promptEn: 'What number do these blocks show?',
            promptId: 'Angka berapa yang ditunjukkan balok ini?',
            speakEn: 'Count the tens and ones. What number do these blocks show?',
            speakId: 'Hitung puluhan dan satuannya. Angka berapa yang ditunjukkan?',
            visual: renderBaseTenBlocks(val),
            answer: String(val),
            options: shuffle([
              val,
              val + 1,
              val - 1,
              ones * 10 + tens !== val ? ones * 10 + tens : val + 10
            ]).slice(0, 4).map((v) => ({ value: String(v), label: String(v) })),
            hintEn: `There are ${tens} blue rods (${tens * 10}) and ${ones} yellow cubes.`,
            hintId: `Ada ${tens} batang biru (${tens * 10}) dan ${ones} kubus kuning.`
          });
        } else {
          const tens = randInt(1, 3);
          const ones = randInt(0, 9);
          const val = tens * 10 + ones;
          qs.push({
            unitId: 'placevalue', cue: 'q-tens',
            promptEn: `How many tens are in ${val}?`,
            promptId: `Ada berapa puluhan pada angka ${val}?`,
            speakEn: `How many tens are in ${val}?`,
            speakId: `Ada berapa puluhan pada angka ${val}?`,
            visual: `<div class="equation-pill" style="color:var(--sky-dark);">${val}</div>`,
            answer: String(tens),
            options: makeNumericOptions(tens, 0, 5),
            hintEn: `Look at the first digit on the left of ${val}.`,
            hintId: `Lihat angka sebelah kiri pada ${val}.`
          });
        }
      }
      return qs;
    }
  },

  {
    id: 'addition',
    order: 3,
    emoji: '➕',
    color: '#4CC36D',
    soft: '#E8F9EE',
    code: 'Stage 1 • Calculation',
    en: 'Bonds & Addition',
    idName: 'Pasangan Angka & Tambah',
    descEn: 'Number bonds to 10, adding within 20 & stories.',
    descId: 'Pasangan angka 10, penjumlahan hingga 20 & soal cerita.',
    lessons: [
      {
        en: 'Number Bonds to 10 fill the Ten-Frame!',
        id: 'Pasangan Angka 10 selalu memenuhi Bingkai Sepuluh!',
        visual: () => `${renderTenFrame({ a: 6, b: 4 })}<div class="equation-pill" style="font-size:1.6rem;">6 + 4 = 10</div>`,
        tipEn: '6 red dots + 4 blue dots = 10! Other bonds: 5+5, 7+3, 8+2, 9+1.',
        tipId: '6 titik merah + 4 titik biru = 10! Pasangan lain: 5+5, 7+3, 8+2, 9+1.'
      },
      {
        en: 'Singapore Math Number Bond Tree!',
        id: 'Pohon Pasangan Angka ala Singapore Math!',
        visual: () => `${renderNumberBond({ whole: 10, partA: 7, partB: 3, missing: 'none' })}<div class="equation-pill" style="font-size:1.45rem;">7 + 3 = 10</div>`,
        tipEn: 'The top circle is the whole. The two bottom circles are the parts!',
        tipId: 'Lingkaran atas adalah jumlah total. Dua lingkaran bawah adalah bagiannya!'
      },
      {
        en: 'Count on from the bigger number!',
        id: 'Mulai menghitung maju dari angka yang lebih besar!',
        visual: () => `${renderTwoGroups({ emoji: '🍪', a: 5, b: 3, op: '+' })}<div class="equation-pill" style="font-size:1.6rem;">5 + 3 = 8</div>`,
        tipEn: 'Keep 5 in your head, then count: 6, 7, 8!',
        tipId: 'Simpan 5 di kepala, lalu hitung maju: 6, 7, 8!'
      }
    ],
    generateQuestions(count = 6) {
      const qs = [];
      for (let i = 0; i < count; i++) {
        const type = i % 3;
        if (type === 0) {
          const a = randInt(1, 9);
          const ans = 10 - a;
          qs.push({
            unitId: 'addition', cue: 'q-ten',
            promptEn: `Fill the Ten-Frame! ${a} + ? = 10`,
            promptId: `Penuhi bingkai 10! ${a} + ? = 10`,
            speakEn: `How many more to make ten? ${a} plus what equals 10?`,
            speakId: `Kurang berapa supaya jadi sepuluh? ${a} ditambah berapa sama dengan 10?`,
            visual: `${renderTenFrame({ a, showEmptyHint: true })}<div class="equation-pill">${a} + <span class="eq-blank">?</span> = 10</div>`,
            answer: String(ans),
            options: makeNumericOptions(ans, 1, 9),
            hintEn: 'Count the yellow dashed empty squares!',
            hintId: 'Hitung kotak kosong berwarna kuning!'
          });
        } else if (type === 1) {
          const a = randInt(2, 9);
          const b = randInt(2, 8);
          const sum = a + b;
          const emoji = pick(['🍓', '🎈', '🍪', '⭐', '🦆']);
          qs.push({
            unitId: 'addition', cue: 'core-q-total',
            promptEn: `What is ${a} + ${b}?`,
            promptId: `Berapakah ${a} + ${b}?`,
            speakEn: `What is ${a} plus ${b}?`,
            speakId: `Berapakah ${a} ditambah ${b}?`,
            visual: `${renderTwoGroups({ emoji, a, b, op: '+' })}<div class="equation-pill">${a} + ${b} = <span class="eq-blank">?</span></div>`,
            answer: String(sum),
            options: makeNumericOptions(sum, 2, 20),
            hintEn: `Start at ${Math.max(a, b)} and count on ${Math.min(a, b)} more!`,
            hintId: `Mulai dari ${Math.max(a, b)}, lalu hitung maju ${Math.min(a, b)} langkah!`
          });
        } else {
          const name = pick(['Ani', 'Budi', 'Mia', 'Leo', 'Siti']);
          const a = randInt(3, 8);
          const b = randInt(2, 6);
          const sum = a + b;
          qs.push({
            unitId: 'addition', cue: 'core-q-total',
            promptEn: `${name} has ${a} apples and gets ${b} more. How many altogether?`,
            promptId: `${name} punya ${a} apel, lalu dapat ${b} lagi. Berapa jumlah semuanya?`,
            speakEn: `${name} has ${a} apples and gets ${b} more. How many altogether?`,
            speakId: `${name} punya ${a} apel, lalu dapat ${b} lagi. Berapa jumlah semuanya?`,
            visual: renderTwoGroups({ emoji: '🍎', a, b, op: '+' }),
            answer: String(sum),
            options: makeNumericOptions(sum, 3, 18),
            hintEn: '"Altogether" means we add them together (+).',
            hintId: '"Semuanya" artinya kita jumlahkan (+).'
          });
        }
      }
      return qs;
    }
  },

  {
    id: 'subtraction',
    order: 4,
    emoji: '➖',
    color: '#9B5DE5',
    soft: '#F3ECFF',
    code: 'Stage 1 • Calculation',
    en: 'Subtraction',
    idName: 'Pengurangan',
    descEn: 'Take away visually & count back within 20.',
    descId: 'Kurangi benda secara visual & hitung mundur hingga 20.',
    lessons: [
      {
        en: 'Subtraction means taking away!',
        id: 'Pengurangan artinya mengambil sebagian benda!',
        visual: () => `${renderCountCluster({ emoji: '🎈', count: 7, crossed: 3 })}<div class="equation-pill" style="font-size:1.6rem;">7 − 3 = 4</div>`,
        tipEn: '3 balloons popped (crossed out). Count the 4 left!',
        tipId: '3 balon meletus (disilang). Hitung 4 balon yang tersisa!'
      },
      {
        en: 'We can also count back on a number line!',
        id: 'Kita juga bisa hitung mundur di garis bilangan!',
        visual: () => `${renderNumberLine([6, { v: 7, cls: 'highlight' }, 8, 9, { v: 10, cls: 'highlight' }])}<div class="equation-pill" style="font-size:1.5rem;">10 − 3 = 7</div>`,
        tipEn: 'Start at 10 and jump back 3 steps: 9, 8, 7!',
        tipId: 'Mulai dari 10, lompat mundur 3 langkah: 9, 8, 7!'
      }
    ],
    generateQuestions(count = 6) {
      const qs = [];
      for (let i = 0; i < count; i++) {
        if (i % 3 !== 2) {
          const total = randInt(5, 13);
          const take = randInt(1, Math.min(6, total - 1));
          const left = total - take;
          const emoji = pick(['🎈', '🍪', '⭐', '🌸', '🍓']);
          qs.push({
            unitId: 'subtraction', cue: 'q-left',
            promptEn: `Take away ${take}. How many are left?`,
            promptId: `Ambil ${take}. Berapa sisanya?`,
            speakEn: `What is ${total} minus ${take}? Count how many are left.`,
            speakId: `Berapakah ${total} dikurangi ${take}? Hitung yang tersisa ya.`,
            visual: `${renderCountCluster({ emoji, count: total, crossed: take })}<div class="equation-pill">${total} − ${take} = <span class="eq-blank">?</span></div>`,
            answer: String(left),
            options: makeNumericOptions(left, 0, 14),
            hintEn: 'Count only the items that do NOT have a red cross.',
            hintId: 'Hitung hanya benda yang TIDAK diberi tanda silang.'
          });
        } else {
          const total = randInt(7, 15);
          const take = randInt(2, 5);
          const left = total - take;
          qs.push({
            unitId: 'subtraction', cue: 'q-left',
            promptEn: `There are ${total} birds. ${take} fly away. How many remain?`,
            promptId: `Ada ${total} burung. ${take} terbang pergi. Berapa yang tinggal?`,
            speakEn: `There are ${total} birds. ${take} fly away. How many remain?`,
            speakId: `Ada ${total} burung. ${take} terbang pergi. Berapa yang tinggal?`,
            visual: renderCountCluster({ emoji: '🐦', count: total, crossed: take }),
            answer: String(left),
            options: makeNumericOptions(left, 1, 15),
            hintEn: `"Fly away" means subtract: ${total} − ${take}.`,
            hintId: `"Terbang pergi" artinya dikurangi: ${total} − ${take}.`
          });
        }
      }
      return qs;
    }
  },

  {
    id: 'shapes',
    order: 5,
    emoji: '🔺',
    color: '#2EC4B6',
    soft: '#E6FAF8',
    code: 'Stage 1 • Geometry',
    en: '2D & 3D Shapes',
    idName: 'Bangun Datar & Ruang',
    descEn: 'Name flat 2D & solid 3D shapes, sides & real objects.',
    descId: 'Kenali bangun datar 2D, ruang 3D, sisi & benda nyata.',
    lessons: [
      {
        en: 'Flat 2D Shapes (Bangun Datar)',
        id: 'Sentuh setiap bangun untuk mendengarkan namanya!',
        visual: () => `
          <div class="shape-chips">
            ${SHAPES_DATA.filter((s) => s.kind === '2D')
              .map(
                (s) => `
              <button type="button" class="shape-chip" data-speak-en="${s.en}. ${s.tipEn}" data-speak-id="${s.idName}. ${s.tipId}">
                ${renderShapeSvg(s.id, 66)}
                <strong>${s.en}</strong>
                <small>${s.idName}</small>
              </button>`
              )
              .join('')}
          </div>`,
        tipEn: '2D shapes are flat like drawings on paper!',
        tipId: 'Bangun 2D berbentuk datar seperti gambar di kertas!'
      },
      {
        en: 'Solid 3D Shapes (Bangun Ruang)',
        id: 'Bangun 3D bisa kita pegang seperti mainan dan bola!',
        visual: () => `
          <div class="shape-chips">
            ${SHAPES_DATA.filter((s) => s.kind === '3D')
              .map(
                (s) => `
              <button type="button" class="shape-chip" data-speak-en="${s.en}. ${s.tipEn}" data-speak-id="${s.idName}. ${s.tipId}">
                ${renderShapeSvg(s.id, 64)}
                <strong>${s.en}</strong>
                <small>${s.idName}</small>
              </button>`
              )
              .join('')}
          </div>`,
        tipEn: '3D shapes are solid objects you can hold in your hands.',
        tipId: 'Bangun 3D memiliki ruang dan bisa dipegang dengan tangan.'
      }
    ],
    generateQuestions(count = 6) {
      const qs = [];
      for (let i = 0; i < count; i++) {
        const type = i % 3;
        if (type === 0) {
          const target = pick(SHAPES_DATA);
          const others = shuffle(SHAPES_DATA.filter((s) => s.id !== target.id)).slice(0, 3);
          qs.push({
            unitId: 'shapes', cue: 'core-q-shape',
            promptEn: 'What is the name of this shape?',
            promptId: 'Apa nama bangun di bawah ini?',
            speakEn: 'What is the name of this shape?',
            speakId: 'Apa nama bangun di bawah ini?',
            visual: renderShapeSvg(target.id, 130),
            answer: target.id,
            options: shuffle([target, ...others]).map((s) => ({
              value: s.id,
              label: s.en,
              sub: s.idName
            })),
            hintEn: target.tipEn,
            hintId: target.tipId
          });
        } else if (type === 1) {
          const target = pick(SHAPES_DATA.filter((s) => s.kind === '2D'));
          qs.push({
            unitId: 'shapes', cue: 'q-sides',
            promptEn: `How many straight sides does a ${target.en} have?`,
            promptId: `Ada berapa sisi lurus pada ${target.idName}?`,
            speakEn: `How many straight sides does a ${target.en} have?`,
            speakId: `Ada berapa sisi lurus pada ${target.idName}?`,
            visual: renderShapeSvg(target.id, 128),
            answer: String(target.sides),
            options: shuffle([0, 3, 4, 5]).map((v) => ({ value: String(v), label: String(v) })),
            hintEn: 'Trace around the outside edge with your finger!',
            hintId: 'Telusuri tepi garis luarnya dengan jarimu!'
          });
        } else {
          const target = pick(SHAPES_DATA.filter((s) => s.kind === '3D'));
          const others = shuffle(SHAPES_DATA.filter((s) => s.kind === '3D' && s.id !== target.id)).slice(0, 3);
          qs.push({
            unitId: 'shapes', cue: 'q-solid',
            promptEn: `Which 3D shape looks like ${target.realEn}?`,
            promptId: `Bangun 3D mana yang mirip dengan ${target.realId}?`,
            speakEn: `Which 3D shape looks like ${target.realEn}?`,
            speakId: `Bangun 3D mana yang mirip dengan ${target.realId}?`,
            visual: `<div style="font-size:4.2rem;">${target.emoji}</div>`,
            answer: target.id,
            options: shuffle([target, ...others]).map((s) => ({
              value: s.id,
              label: s.en,
              sub: s.idName
            })),
            hintEn: target.tipEn,
            hintId: target.tipId
          });
        }
      }
      return qs;
    }
  },

  {
    id: 'measure',
    order: 6,
    emoji: '⏰',
    color: '#FFB703',
    soft: '#FFF6D8',
    code: 'Stage 1 • Measure & Time',
    en: 'Time, Measure & Patterns',
    idName: 'Waktu, Ukur & Pola',
    descEn: "Read o'clock, compare length/weight & spot patterns.",
    descId: 'Baca jam tepat, bandingkan panjang/berat & pola.',
    lessons: [
      {
        en: "When the long hand points to 12, it is o'clock!",
        id: 'Saat jarum panjang di angka 12, itu berarti jam tepat!',
        visual: () => `
          <div id="demo-clock-wrap">${renderAnalogClock(3, 0, 160)}</div>
          <div id="demo-clock-label" style="font-family:var(--font-display);font-size:1.3rem;font-weight:700;color:var(--sky-dark);">3 o'clock • Pukul 3</div>
          <div class="clock-controls">
            ${[
              { h: 1, m: 0, lbl: '1:00' },
              { h: 3, m: 0, lbl: '3:00' },
              { h: 6, m: 30, lbl: '6:30' },
              { h: 8, m: 30, lbl: '8:30' },
              { h: 10, m: 0, lbl: '10:00' }
            ].map((c) => `<button type="button" class="btn btn-soft btn-sm" data-demo-hour="${c.h}" data-demo-min="${c.m}">${c.lbl}</button>`).join('')}
          </div>`,
        tipEn: 'Short red hand = hour. Long green hand on 12 = o’clock, on 6 = half past!',
        tipId: 'Jarum merah = jam. Jarum hijau di 12 = tepat, di 6 = setengah (lewat 30 menit)!'
      },
      {
        en: 'Patterns repeat over and over in the same order!',
        id: 'Pola berulang dengan urutan yang sama!',
        visual: () => renderPatternRow(['🔴', '🔵', '🔴', '🔵', '🔴', '🔵']),
        tipEn: 'Red, Blue, Red, Blue... always look at what came before.',
        tipId: 'Merah, Biru, Merah, Biru... selalu lihat urutan sebelumnya.'
      }
    ],
    generateQuestions(count = 6) {
      const qs = [];
      for (let i = 0; i < count; i++) {
        const type = i % 3;
        if (type === 0) {
          const hour = randInt(1, 12);
          const isHalf = i >= 3 && Math.random() < 0.65;
          const minute = isHalf ? 30 : 0;
          const choices = shuffle([
            hour,
            ((hour + 1 - 1) % 12) + 1,
            ((hour + 2 - 1) % 12) + 1,
            ((hour + 5 - 1) % 12) + 1
          ]);
          const uniq = [...new Set(choices)];
          while (uniq.length < 4) uniq.push(randInt(1, 12));
          qs.push({
            unitId: 'measure', cue: 'core-q-clock',
            promptEn: 'What time is it?',
            promptId: 'Jam berapa ini?',
            speakEn: isHalf ? 'The long hand is on 6. What half past time is it?' : 'Look at the short red hand. What time is it?',
            speakId: isHalf ? 'Jarum panjang di angka 6. Jam berapa lewat 30 menit ini?' : 'Lihat jarum merah pendeknya. Jam berapa ini?',
            visual: renderAnalogClock(hour, minute, 168),
            answer: String(hour),
            options: shuffle(uniq.slice(0, 4)).map((h) => ({
              value: String(h),
              label: isHalf ? `half past ${h}` : `${h} o'clock`,
              sub: isHalf ? `Pukul ${h}.30` : `Pukul ${h}`
            })),
            hintEn: isHalf
              ? 'Long hand on 6 means "half past". Look which number the short red hand JUST passed!'
              : 'The long hand is on 12. Read where the short red hand points!',
            hintId: isHalf
              ? 'Jarum panjang di 6 berarti lewat 30 menit. Lihat angka yang BARU dilewati jarum merah!'
              : 'Jarum panjang di angka 12. Baca angka yang ditunjuk jarum merah pendek!'
          });
        } else if (type === 1) {
          const patternSets = [
            { a: '🔴', b: '🔵', labelA: 'Red', subA: 'Merah', labelB: 'Blue', subB: 'Biru' },
            { a: '⭐', b: '🌙', labelA: 'Star', subA: 'Bintang', labelB: 'Moon', subB: 'Bulan' },
            { a: '🍎', b: '🍌', labelA: 'Apple', subA: 'Apel', labelB: 'Banana', subB: 'Pisang' },
            { a: '🐸', b: '🐥', labelA: 'Frog', subA: 'Katak', labelB: 'Chick', subB: 'Anak Ayam' }
          ];
          const p = pick(patternSets);
          const mode = pick(['AB', 'AAB']);
          const full = mode === 'AB' ? [p.a, p.b, p.a, p.b, p.a, p.b] : [p.a, p.a, p.b, p.a, p.a, p.b];
          const ansEmoji = full[5];
          const display = [...full.slice(0, 5), null];
          qs.push({
            unitId: 'measure', cue: 'q-pattern',
            promptEn: 'What comes next in the pattern?',
            promptId: 'Apa gambar berikutnya pada pola ini?',
            speakEn: 'Look at the pattern. What comes next?',
            speakId: 'Lihat polanya. Gambar apa yang selanjutnya?',
            visual: renderPatternRow(display),
            answer: ansEmoji,
            options: shuffle([
              { value: p.a, label: p.a, sub: `${p.labelA} / ${p.subA}` },
              { value: p.b, label: p.b, sub: `${p.labelB} / ${p.subB}` }
            ]),
            cols: 2,
            hintEn: 'Say the pattern out loud in rhythm!',
            hintId: 'Ucapkan polanya pelan-pelan dengan irama!'
          });
        } else {
          if (Math.random() < 0.5) {
            const pair = pick([
              { heavy: '🐘', hEn: 'Elephant', hId: 'Gajah', light: '🐭', lEn: 'Mouse', lId: 'Tikus' },
              { heavy: '🍉', hEn: 'Watermelon', hId: 'Semangka', light: '🍓', lEn: 'Strawberry', lId: 'Stroberi' },
              { heavy: '📚', hEn: 'Books', hId: 'Buku', light: '🪶', lEn: 'Feather', lId: 'Bulu' }
            ]);
            const heavyOnLeft = Math.random() < 0.5;
            qs.push({
              unitId: 'measure', cue: 'q-weight',
              promptEn: 'Which one is heavier?',
              promptId: 'Manakah yang lebih berat?',
              speakEn: 'Look at the balance scale. Which one is heavier?',
              speakId: 'Lihat timbangannya. Manakah yang lebih berat?',
              visual: renderBalanceScale({
                leftEmoji: heavyOnLeft ? pair.heavy : pair.light,
                leftLabel: heavyOnLeft ? pair.hEn : pair.lEn,
                rightEmoji: heavyOnLeft ? pair.light : pair.heavy,
                rightLabel: heavyOnLeft ? pair.lEn : pair.hEn,
                tilt: heavyOnLeft ? 'left' : 'right'
              }),
              answer: 'heavy',
              options: shuffle([
                { value: 'heavy', label: `${pair.heavy} ${pair.hEn}`, sub: pair.hId },
                { value: 'light', label: `${pair.light} ${pair.lEn}`, sub: pair.lId }
              ]),
              cols: 2,
              hintEn: 'The heavier side always goes DOWN!',
              hintId: 'Benda yang lebih berat selalu turun ke BAWAH!'
            });
          } else {
            const redLong = Math.random() < 0.5;
            qs.push({
              unitId: 'measure', cue: 'q-length',
              promptEn: 'Which bar is longer?',
              promptId: 'Manakah yang lebih panjang?',
              speakEn: 'Which bar is longer?',
              speakId: 'Manakah pita yang lebih panjang?',
              visual: renderLengthBars([
                { label: 'Red / Merah', pct: redLong ? 88 : 42, color: '#FF6B6B' },
                { label: 'Blue / Biru', pct: redLong ? 42 : 88, color: '#4D96FF' }
              ]),
              answer: redLong ? 'red' : 'blue',
              options: [
                { value: 'red', label: '🔴 Red', sub: 'Merah' },
                { value: 'blue', label: '🔵 Blue', sub: 'Biru' }
              ],
              cols: 2,
              hintEn: 'Look which bar stretches further to the right!',
              hintId: 'Lihat pita mana yang memanjang lebih jauh ke kanan!'
            });
          }
        }
      }
      return qs;
    }
  },

  {
    id: 'barmodel',
    subject: 'math',
    order: 7,
    emoji: '📊',
    color: '#FF7597',
    soft: '#FFEBF0',
    code: 'Singapore Math • CPA',
    en: 'Bar Models & Money',
    idName: 'Bar Model & Uang',
    descEn: 'Solve stories with Singapore Bar Models & Rupiah coins.',
    descId: 'Pecahkan soal cerita dengan Bar Model & uang Rupiah.',
    lessons: [
      {
        en: 'Bar Models help us SEE word problems!',
        id: 'Bar Model membantu kita MELIHAT soal cerita!',
        visual: () => `${renderBarModel({ whole: 9, partA: 5, partB: 4, missing: 'whole', labelA: 'Red', labelB: 'Blue' })}<div class="equation-pill" style="font-size:1.45rem;">5 + 4 = 9</div>`,
        tipEn: 'When we know both parts, ADD them to find the whole bar on top!',
        tipId: 'Jika kedua bagian diketahui, JUMLAHKAN untuk mencari total di atas!'
      },
      {
        en: 'Finding a missing part with a Bar Model!',
        id: 'Mencari bagian yang hilang dengan Bar Model!',
        visual: () => `${renderBarModel({ whole: 10, partA: 6, partB: 4, missing: 'partB', labelA: 'Have', labelB: 'Left?' })}<div class="equation-pill" style="font-size:1.45rem;">10 − 6 = 4</div>`,
        tipEn: 'When we know the whole and one part, SUBTRACT to find the missing part!',
        tipId: 'Jika total dan satu bagian diketahui, KURANGI untuk mencari sisanya!'
      },
      {
        en: 'Counting simple Rupiah coins & notes!',
        id: 'Menghitung uang koin dan kertas Rupiah sederhana!',
        visual: () => `${renderRupiahCoins([500, 500, 1000])}<div class="equation-pill" style="font-size:1.45rem;">Rp500 + Rp500 + Rp1.000 = Rp2.000</div>`,
        tipEn: 'Two Rp500 coins make Rp1.000!',
        tipId: 'Dua koin Rp500 sama dengan Rp1.000!'
      }
    ],
    generateQuestions(count = 6) {
      const qs = [];
      const rpFmt = (v) => `Rp${v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
      for (let i = 0; i < count; i++) {
        const type = i % 3;
        if (type === 0) {
          const a = randInt(3, 9);
          const b = randInt(2, 8);
          const whole = a + b;
          qs.push({
            unitId: 'barmodel', cue: 'core-q-total',
            promptEn: `Find the missing whole! ${a} and ${b} make...?`,
            promptId: `Cari totalnya! ${a} dan ${b} menjadi berapa?`,
            speakEn: `Look at the bar model. ${a} and ${b} make what whole number?`,
            speakId: `Lihat bar modelnya. ${a} dan ${b} jumlahnya berapa?`,
            visual: renderBarModel({ whole, partA: a, partB: b, missing: 'whole', labelA: 'Part A', labelB: 'Part B' }),
            answer: String(whole),
            options: makeNumericOptions(whole, 3, 20),
            hintEn: `Add both parts together: ${a} + ${b}.`,
            hintId: `Jumlahkan kedua bagiannya: ${a} + ${b}.`
          });
        } else if (type === 1) {
          const whole = randInt(8, 15);
          const a = randInt(2, whole - 2);
          const b = whole - a;
          qs.push({
            unitId: 'barmodel', cue: 'q-part',
            promptEn: `Find the missing part! Total is ${whole}.`,
            promptId: `Cari bagian yang hilang! Totalnya ${whole}.`,
            speakEn: `The whole is ${whole} and one part is ${a}. What is the missing part?`,
            speakId: `Totalnya ${whole} dan satu bagiannya ${a}. Berapa bagian yang hilang?`,
            visual: renderBarModel({ whole, partA: a, partB: b, missing: 'partB', labelA: 'Known', labelB: 'Missing' }),
            answer: String(b),
            options: makeNumericOptions(b, 1, 14),
            hintEn: `Subtract the known part from the whole: ${whole} − ${a}.`,
            hintId: `Kurangi total dengan bagian yang sudah ada: ${whole} − ${a}.`
          });
        } else {
          const combos = [
            { coins: [500, 500], total: 1000 },
            { coins: [500, 1000], total: 1500 },
            { coins: [1000, 1000], total: 2000 },
            { coins: [500, 500, 1000], total: 2000 },
            { coins: [1000, 2000], total: 3000 },
            { coins: [2000, 2000], total: 4000 },
            { coins: [2000, 1000, 500], total: 3500 },
            { coins: [5000, 1000], total: 6000 }
          ];
          const c = pick(combos);
          const distractors = shuffle([1000, 1500, 2000, 2500, 3000, 3500, 4000, 5000, 6000].filter((v) => v !== c.total)).slice(0, 3);
          qs.push({
            unitId: 'barmodel', cue: 'q-money',
            promptEn: 'How much money altogether?',
            promptId: 'Berapa jumlah uang semuanya?',
            speakEn: 'Count the coins and notes. How much money altogether?',
            speakId: 'Hitung koin dan uang kertasnya. Berapa jumlah uang semuanya?',
            visual: renderRupiahCoins(c.coins),
            answer: String(c.total),
            options: shuffle([c.total, ...distractors]).map((v) => ({ value: String(v), label: rpFmt(v) })),
            hintEn: 'Start adding from the biggest coin or note first!',
            hintId: 'Mulai hitung dari nilai uang yang paling besar dulu!'
          });
        }
      }
      return qs;
    }
  }
];

export function generateDailyWarmup() {
  const mixed = shuffle(UNITS).slice(0, 5);
  return mixed.map((u) => u.generateQuestions(1)[0]);
}
