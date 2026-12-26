// Cambridge Primary Stage 1 English + UK Synthetic Phonics (Bilingual EN/ID)

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const PHONICS_SOUNDS = [
  { letter: 's', sound: 's', word: 'sun', idWord: 'matahari', emoji: '☀️' },
  { letter: 'a', sound: 'a', word: 'apple', idWord: 'apel', emoji: '🍎' },
  { letter: 't', sound: 't', word: 'turtle', idWord: 'kura-kura', emoji: '🐢' },
  { letter: 'p', sound: 'p', word: 'panda', idWord: 'panda', emoji: '🐼' },
  { letter: 'b', sound: 'b', word: 'banana', idWord: 'pisang', emoji: '🍌' },
  { letter: 'c', sound: 'k', word: 'cat', idWord: 'kucing', emoji: '🐱' },
  { letter: 'd', sound: 'd', word: 'duck', idWord: 'bebek', emoji: '🦆' },
  { letter: 'f', sound: 'f', word: 'fish', idWord: 'ikan', emoji: '🐟' },
  { letter: 'm', sound: 'm', word: 'moon', idWord: 'bulan', emoji: '🌙' },
  { letter: 'r', sound: 'r', word: 'rabbit', idWord: 'kelinci', emoji: '🐰' }
];

const RHYME_FAMILIES = [
  { family: '-at', words: ['cat', 'hat', 'bat', 'mat'], other: ['dog', 'sun', 'pen', 'cup'] },
  { family: '-an', words: ['pan', 'man', 'van', 'fan'], other: ['bed', 'pig', 'top', 'fox'] },
  { family: '-og', words: ['dog', 'log', 'fog', 'frog'], other: ['cat', 'sun', 'hat', 'cup'] },
  { family: '-en', words: ['pen', 'hen', 'ten', 'men'], other: ['bag', 'cup', 'dog', 'sun'] },
  { family: '-un', words: ['sun', 'run', 'bun', 'fun'], other: ['cat', 'pen', 'box', 'map'] }
];

const VOCAB_ITEMS = [
  { cat: 'Animal', en: 'cat', id: 'kucing', emoji: '🐱' },
  { cat: 'Animal', en: 'duck', id: 'bebek', emoji: '🦆' },
  { cat: 'Animal', en: 'rabbit', id: 'kelinci', emoji: '🐰' },
  { cat: 'Animal', en: 'turtle', id: 'kura-kura', emoji: '🐢' },
  { cat: 'Animal', en: 'bee', id: 'lebah', emoji: '🐝' },
  { cat: 'Fruit', en: 'apple', id: 'apel', emoji: '🍎' },
  { cat: 'Fruit', en: 'banana', id: 'pisang', emoji: '🍌' },
  { cat: 'Fruit', en: 'orange', id: 'jeruk', emoji: '🍊' },
  { cat: 'Fruit', en: 'strawberry', id: 'stroberi', emoji: '🍓' },
  { cat: 'School', en: 'book', id: 'buku', emoji: '📘' },
  { cat: 'School', en: 'pencil', id: 'pensil', emoji: '✏️' },
  { cat: 'School', en: 'bag', id: 'tas', emoji: '🎒' },
  { cat: 'School', en: 'clock', id: 'jam', emoji: '⏰' }
];

const SENTENCE_FIXES = [
  {
    right: 'The cat is happy.',
    wrongs: ['the cat is happy', 'the cat is happy.', 'The cat is happy'],
    id: 'Kucing itu senang.'
  },
  {
    right: 'I like red apples.',
    wrongs: ['i like red apples', 'I like red apples', 'i like red apples.'],
    id: 'Aku suka apel merah.'
  },
  {
    right: 'She has a blue bag.',
    wrongs: ['she has a blue bag.', 'She has a blue bag', 'she has a blue bag'],
    id: 'Dia punya tas biru.'
  },
  {
    right: 'We go to school.',
    wrongs: ['we go to school', 'We go to school', 'we go to school.'],
    id: 'Kami pergi ke sekolah.'
  }
];

const MINI_STORIES = [
  {
    story: 'The red cat sits on the soft bed.',
    storyId: 'Kucing merah duduk di atas tempat tidur yang empuk.',
    cue: 'q-cat', qEn: 'Where does the cat sit?',
    qId: 'Di mana kucing itu duduk?',
    ans: 'On the bed',
    ansId: 'Di tempat tidur',
    distractors: [
      { label: 'In the tree', sub: 'Di pohon' },
      { label: 'In the water', sub: 'Di air' }
    ],
    emoji: '🐱🛏️'
  },
  {
    story: 'Budi has three sweet bananas in his bag.',
    storyId: 'Budi punya tiga pisang manis di dalam tasnya.',
    cue: 'q-bag', qEn: 'What is inside Budi’s bag?',
    qId: 'Apa yang ada di dalam tas Budi?',
    ans: 'Bananas',
    ansId: 'Pisang',
    distractors: [
      { label: 'Apples', sub: 'Apel' },
      { label: 'Books', sub: 'Buku' }
    ],
    emoji: '🍌🎒'
  },
  {
    story: 'The little duck swims in the blue pond.',
    storyId: 'Bebek kecil berenang di kolam biru.',
    cue: 'q-duck', qEn: 'What does the duck do?',
    qId: 'Apa yang dilakukan bebek itu?',
    ans: 'Swims',
    ansId: 'Berenang',
    distractors: [
      { label: 'Sleeps', sub: 'Tidur' },
      { label: 'Flies high', sub: 'Terbang tinggi' }
    ],
    emoji: '🦆💧'
  }
];

export const ENGLISH_UNITS = [
  {
    id: 'phonics',
    subject: 'english',
    order: 1,
    emoji: '🔤',
    color: '#4D96FF',
    soft: '#E8F2FF',
    code: 'UK Phonics • Stage 1',
    en: 'Phonics & Sounds',
    idName: 'Bunyi Huruf (Phonics)',
    descEn: 'Letter sounds, beginning letters & simple rhymes.',
    descId: 'Bunyi awal huruf, kata rima & ejaan CVC sederhana.',
    lessons: [
      {
        en: 'Tap each letter to hear its English sound & word!',
        id: 'Sentuh setiap huruf untuk mendengar bunyi & contoh katanya!',
        visual: () => `
          <div class="phonics-grid">
            ${PHONICS_SOUNDS.slice(0, 6)
              .map(
                (p) => `
              <button type="button" class="phonics-tile" data-speak-en="${p.letter} for ${p.word}. ${p.word}." data-speak-id="${p.letter} untuk ${p.idWord}">
                <span class="ph-letter">${p.letter}</span>
                <span class="ph-emoji">${p.emoji}</span>
                <strong>${p.word}</strong>
                <small>${p.idWord}</small>
              </button>`
              )
              .join('')}
          </div>`,
        tipEn: 'In UK Phonics, say the short sound of the letter, not just its name!',
        tipId: 'Dalam UK Phonics, latih bunyi pendek hurufnya saat memulai kata.'
      },
      {
        en: 'Rhyming words end with the same sound!',
        id: 'Kata rima punya bunyi akhir yang sama!',
        visual: () => `
          <div class="items-cluster" style="gap:12px;">
            <div class="equation-pill" style="font-size:1.35rem;">🐱 c<strong>at</strong></div>
            <div class="equation-pill" style="font-size:1.35rem;">🎩 h<strong>at</strong></div>
            <div class="equation-pill" style="font-size:1.35rem;">🦇 b<strong>at</strong></div>
          </div>`,
        tipEn: 'Cat, hat, bat — all end with "-at"!',
        tipId: 'Cat, hat, bat — semuanya berakhiran bunyi "-at"!'
      }
    ],
    generateQuestions(count = 6) {
      const qs = [];
      for (let i = 0; i < count; i++) {
        if (i % 2 === 0) {
          const target = pick(PHONICS_SOUNDS);
          const others = shuffle(PHONICS_SOUNDS.filter((p) => p.letter !== target.letter)).slice(0, 3);
          qs.push({
            unitId: 'phonics', cue: 'q-sound',
            promptEn: `Which letter starts the word "${target.word}"?`,
            promptId: `Huruf apa yang mengawali kata "${target.word}" (${target.idWord})?`,
            speakEn: `Which letter starts the word ${target.word}?`,
            speakId: `Huruf apa yang mengawali kata ${target.word}, artinya ${target.idWord}?`,
            visual: `<div style="font-size:4rem;">${target.emoji}</div><div class="equation-pill" style="font-size:1.5rem;">_ ${target.word.slice(1)}</div>`,
            answer: target.letter,
            options: shuffle([target, ...others]).map((p) => ({
              value: p.letter,
              label: p.letter.toUpperCase() + ' ' + p.letter
            })),
            hintEn: `Say "${target.word}" slowly and listen to the very first sound!`,
            hintId: `Ucapkan "${target.word}" pelan-pelan dan dengar bunyi pertamanya!`
          });
        } else {
          const fam = pick(RHYME_FAMILIES);
          const promptWord = fam.words[0];
          const right = pick(fam.words.slice(1));
          const wrongs = shuffle(fam.other).slice(0, 3);
          qs.push({
            unitId: 'phonics', cue: 'q-rhyme',
            promptEn: `Which word rhymes with "${promptWord}"?`,
            promptId: `Kata mana yang bunyi akhirnya mirip "${promptWord}"?`,
            speakEn: `Which word rhymes with ${promptWord}?`,
            speakId: `Kata mana yang berima dengan ${promptWord}?`,
            visual: `<div class="equation-pill" style="color:var(--sky-dark);">${promptWord}</div>`,
            answer: right,
            options: shuffle([right, ...wrongs]).map((w) => ({ value: w, label: w })),
            hintEn: `Look for the word ending in "${fam.family}"!`,
            hintId: `Cari kata yang berakhiran "${fam.family}"!`
          });
        }
      }
      return qs;
    }
  },

  {
    id: 'vocab',
    subject: 'english',
    order: 2,
    emoji: '🖼️',
    color: '#9B5DE5',
    soft: '#F3ECFF',
    code: 'Cambridge • Vocabulary',
    en: 'Picture Words',
    idName: 'Kosakata Bergambar',
    descEn: 'Everyday words: animals, fruits & school things.',
    descId: 'Kosakata harian: hewan, buah & benda sekolah.',
    lessons: [
      {
        en: 'Tap any picture card to hear it in English!',
        id: 'Sentuh kartu gambar untuk mendengarnya dalam Bahasa Inggris!',
        visual: () => `
          <div class="phonics-grid">
            ${VOCAB_ITEMS.slice(0, 8)
              .map(
                (v) => `
              <button type="button" class="phonics-tile" data-speak-en="${v.en}" data-speak-id="${v.id}">
                <span class="ph-emoji" style="font-size:2rem;">${v.emoji}</span>
                <strong>${v.en}</strong>
                <small>${v.id}</small>
              </button>`
              )
              .join('')}
          </div>`,
        tipEn: 'Try pointing at real things at home and naming them in English!',
        tipId: 'Coba tunjuk benda di rumah dan sebut namanya dalam Bahasa Inggris!'
      }
    ],
    generateQuestions(count = 6) {
      const qs = [];
      for (let i = 0; i < count; i++) {
        const target = pick(VOCAB_ITEMS);
        const others = shuffle(VOCAB_ITEMS.filter((v) => v.en !== target.en)).slice(0, 3);
        if (i % 2 === 0) {
          qs.push({
            unitId: 'vocab', cue: 'q-vocab',
            promptEn: 'What is this in English?',
            promptId: `Apa Bahasa Inggris dari "${target.id}"?`,
            speakEn: 'What is this picture in English?',
            speakId: `Apa Bahasa Inggris dari ${target.id}?`,
            visual: `<div style="font-size:4.6rem;">${target.emoji}</div>`,
            answer: target.en,
            options: shuffle([target, ...others]).map((v) => ({
              value: v.en,
              label: v.en
            })),
            hintEn: `It starts with the letter "${target.en[0].toUpperCase()}".`,
            hintId: `Katanya diawali huruf "${target.en[0].toUpperCase()}".`
          });
        } else {
          qs.push({
            unitId: 'vocab', cue: 'q-picture',
            promptEn: `Tap the picture for "${target.en}"!`,
            promptId: `Pilih gambar untuk kata "${target.en}"!`,
            speakEn: `Find the ${target.en}.`,
            speakId: `Pilih gambar untuk kata ${target.en}.`,
            visual: `<div class="equation-pill" style="color:var(--lavender-dark);">${target.en}</div>`,
            answer: target.en,
            options: shuffle([target, ...others]).map((v) => ({
              value: v.en,
              label: v.emoji,
              sub: v.id
            })),
            hintEn: `In Bahasa Indonesia, "${target.en}" means "${target.id}".`,
            hintId: `Artinya adalah "${target.id}".`
          });
        }
      }
      return qs;
    }
  },

  {
    id: 'sentences',
    subject: 'english',
    order: 3,
    emoji: '✍️',
    color: '#FF7597',
    soft: '#FFEBF0',
    code: 'Cambridge • Reading & Writing',
    en: 'Sentences & Reading',
    idName: 'Kalimat & Membaca',
    descEn: 'Capital letters, full stops & short story reading.',
    descId: 'Huruf besar, titik & membaca cerita pendek.',
    lessons: [
      {
        en: 'Every sentence starts with a Capital Letter and ends with a full stop.',
        id: 'Setiap kalimat dimulai dengan Huruf Besar dan diakhiri titik.',
        visual: () => `<div class="sentence-box"><mark>T</mark>he cat is happy<mark>.</mark></div>`,
        tipEn: 'Big letter at the front, tiny dot (.) at the end!',
        tipId: 'Huruf besar di depan, titik (.) di akhir kalimat!'
      }
    ],
    generateQuestions(count = 6) {
      const qs = [];
      for (let i = 0; i < count; i++) {
        if (i % 2 === 0) {
          const item = pick(SENTENCE_FIXES);
          const opts = shuffle([item.right, ...item.wrongs]).map((s) => ({ value: s, label: s }));
          qs.push({
            unitId: 'sentences', cue: 'q-sentence',
            promptEn: 'Which sentence is written correctly?',
            promptId: 'Kalimat mana yang penulisannya benar?',
            speakEn: 'Which sentence has a capital letter and a full stop?',
            speakId: 'Pilih kalimat yang memakai huruf besar di awal dan titik di akhir.',
            visual: `<div class="sentence-box" style="font-size:1.1rem;color:var(--ink-soft);">"${item.id}"</div>`,
            answer: item.right,
            options: opts,
            cols: 2,
            hintEn: 'Check for a BIG letter at the start AND a dot (.) at the end!',
            hintId: 'Periksa huruf BESAR di awal DAN tanda titik (.) di akhir!'
          });
        } else {
          const st = pick(MINI_STORIES);
          const opts = shuffle([
            { value: st.ans, label: st.ans, sub: st.ansId },
            ...st.distractors.map((d) => ({ value: d.label, label: d.label, sub: d.sub }))
          ]);
          qs.push({
            unitId: 'sentences', cue: st.cue,
            promptEn: st.qEn,
            promptId: st.qId,
            speakEn: `${st.story} ${st.qEn}`,
            speakId: `${st.storyId} ${st.qId}`,
            visual: `<div style="font-size:2.6rem;">${st.emoji}</div><div class="sentence-box">${st.story}</div>`,
            answer: st.ans,
            options: opts,
            cols: 3,
            hintEn: 'Re-read the sentence carefully to find the clue!',
            hintId: 'Baca ulang kalimat pendek di atas untuk menemukan jawabannya!'
          });
        }
      }
      return qs;
    }
  }
];
