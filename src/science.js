// Cambridge Primary Stage 1 Science + IB PYP / Finlandia Inquiry (Bilingual EN/ID)

import { renderPlantSvg } from './components.js';

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const LIVING_ITEMS = [
  { emoji: '🐱', en: 'Cat', id: 'Kucing', living: true },
  { emoji: '🌱', en: 'Plant', id: 'Tumbuhan', living: true },
  { emoji: '🐟', en: 'Fish', id: 'Ikan', living: true },
  { emoji: '🐦', en: 'Bird', id: 'Burung', living: true },
  { emoji: '👧', en: 'Child', id: 'Anak', living: true },
  { emoji: '🪨', en: 'Rock', id: 'Batu', living: false },
  { emoji: '🪑', en: 'Chair', id: 'Kursi', living: false },
  { emoji: '🚗', en: 'Toy Car', id: 'Mobil Mainan', living: false },
  { emoji: '✏️', en: 'Pencil', id: 'Pensil', living: false },
  { emoji: '⚽', en: 'Ball', id: 'Bola', living: false }
];

const SENSES = [
  { id: 'see', emoji: '👀', organEn: 'Eyes', organId: 'Mata', actionEn: 'See', actionId: 'Melihat', exampleEn: 'read a book & see colors', exampleId: 'membaca buku & melihat warna' },
  { id: 'hear', emoji: '👂', organEn: 'Ears', organId: 'Telinga', actionEn: 'Hear', actionId: 'Mendengar', exampleEn: 'listen to music & birds', exampleId: 'mendengar musik & burung' },
  { id: 'smell', emoji: '👃', organEn: 'Nose', organId: 'Hidung', actionEn: 'Smell', actionId: 'Mencium bau', exampleEn: 'smell a sweet flower', exampleId: 'mencium wangi bunga' },
  { id: 'taste', emoji: '👅', organEn: 'Tongue', organId: 'Lidah', actionEn: 'Taste', actionId: 'Mengecap rasa', exampleEn: 'taste sweet mango', exampleId: 'merasakan manisnya mangga' },
  { id: 'touch', emoji: '✋', organEn: 'Hands / Skin', organId: 'Tangan / Kulit', actionEn: 'Touch', actionId: 'Meraba', exampleEn: 'feel soft fur or cold ice', exampleId: 'merasakan bulu halus atau es dingin' }
];

const MATERIALS = [
  { id: 'wood', en: 'Wood', idName: 'Kayu', emoji: '🪑', objEn: 'table / chair', objId: 'meja / kursi', tipEn: 'Comes from trees and feels hard.', tipId: 'Berasal dari pohon dan terasa keras.' },
  { id: 'glass', en: 'Glass', idName: 'Kaca', emoji: '🪟', objEn: 'window', objId: 'jendela', tipEn: 'We can see right through it!', tipId: 'Bening sehingga kita bisa melihat menembusnya!' },
  { id: 'fabric', en: 'Fabric', idName: 'Kain', emoji: '👕', objEn: 'shirt / pillow', objId: 'baju / bantal', tipEn: 'Soft and comfy to wear.', tipId: 'Lembut dan nyaman dipakai.' },
  { id: 'metal', en: 'Metal', idName: 'Logam', emoji: '🥄', objEn: 'spoon / key', objId: 'sendok / kunci', tipEn: 'Shiny, strong, and hard.', tipId: 'Mengilap, kuat, dan keras.' },
  { id: 'plastic', en: 'Plastic', idName: 'Plastik', emoji: '🧴', objEn: 'water bottle / toy', objId: 'botol minum / mainan', tipEn: 'Light and waterproof.', tipId: 'Ringan dan tahan air.' }
];

const SOUNDS_DATA = [
  { emoji: '🥁', en: 'Drum', id: 'Drum', kind: 'loud' },
  { emoji: '🚒', en: 'Fire truck', id: 'Mobil pemadam', kind: 'loud' },
  { emoji: '⚡', en: 'Thunder', id: 'Petir', kind: 'loud' },
  { emoji: '🤫', en: 'Whisper', id: 'Bisikan', kind: 'quiet' },
  { emoji: '🍃', en: 'Falling leaf', id: 'Daun jatuh', kind: 'quiet' },
  { emoji: '🐈', en: 'Cat purring', id: 'Dengkuran kucing', kind: 'quiet' }
];

export const SCIENCE_UNITS = [
  {
    id: 'living',
    subject: 'science',
    order: 1,
    emoji: '🌱',
    color: '#4CC36D',
    soft: '#E8F9EE',
    code: 'IB PYP • Living Things',
    en: 'Living & Plants',
    idName: 'Makhluk Hidup & Tumbuhan',
    descEn: 'Explore living vs non-living things & parts of a plant.',
    descId: 'Kenali makhluk hidup vs benda mati & bagian tumbuhan.',
    lessons: [
      {
        en: 'Ask like a scientist: Does it grow, breathe, and need food?',
        id: 'Bertanya seperti ilmuwan: Apakah ia tumbuh, bernapas, & butuh makan?',
        visual: () => `
          <div class="two-groups">
            <div class="group-box" style="flex-direction:column;max-width:210px;">
              <strong style="color:var(--leaf-dark);">Living / Hidup</strong>
              <div style="font-size:2rem;">🐱 🌱 👧</div>
            </div>
            <div class="group-box" style="flex-direction:column;max-width:210px;">
              <strong style="color:var(--ink-soft);">Non-living / Benda Mati</strong>
              <div style="font-size:2rem;">🪨 🪑 ⚽</div>
            </div>
          </div>`,
        tipEn: 'If it grows and needs water or food, it is living!',
        tipId: 'Kalau bisa tumbuh dan butuh air/makanan, berarti makhluk hidup!'
      },
      {
        en: 'Look at the 4 main parts of a plant!',
        id: 'Kenali 4 bagian utama tumbuhan!',
        visual: () => renderPlantSvg('none'),
        tipEn: 'Roots drink water underground, leaves catch sunlight!',
        tipId: 'Akar menyerap air dari tanah, daun menangkap sinar matahari!'
      }
    ],
    generateQuestions(count = 6) {
      const qs = [];
      for (let i = 0; i < count; i++) {
        if (i % 2 === 0) {
          const item = pick(LIVING_ITEMS);
          qs.push({
            unitId: 'living', cue: 'q-living',
            promptEn: `Is a ${item.en} living or non-living?`,
            promptId: `Apakah ${item.id} (${item.en}) makhluk hidup atau benda mati?`,
            speakEn: `Is a ${item.en} living or non-living?`,
            speakId: `Apakah ${item.id} itu makhluk hidup atau benda mati?`,
            visual: `<div style="font-size:4.4rem;">${item.emoji}</div><div style="font-family:var(--font-display);font-size:1.3rem;font-weight:700;">${item.en} • ${item.id}</div>`,
            answer: item.living ? 'living' : 'nonliving',
            options: [
              { value: 'living', label: '🌱 Living', sub: 'Makhluk Hidup' },
              { value: 'nonliving', label: '🪨 Non-living', sub: 'Benda Mati' }
            ],
            cols: 2,
            hintEn: 'Ask: Does it grow and need food or water?',
            hintId: 'Tanyakan: Apakah ia bisa tumbuh dan butuh air/makanan?'
          });
        } else {
          const parts = [
            { id: 'flower', en: 'Flower', idName: 'Bunga', hintEn: 'It is colorful at the very top.', hintId: 'Bagian berwarna-warni di paling atas.' },
            { id: 'leaf', en: 'Leaf', idName: 'Daun', hintEn: 'Green and flat to catch sunlight.', hintId: 'Hijau dan pipih untuk menangkap cahaya matahari.' },
            { id: 'stem', en: 'Stem', idName: 'Batang', hintEn: 'Holds the plant up tall!', hintId: 'Menopang tumbuhan agar berdiri tegak!' },
            { id: 'root', en: 'Root', idName: 'Akar', hintEn: 'Hides underground to drink water.', hintId: 'Ada di dalam tanah untuk menyerap air.' }
          ];
          const target = pick(parts);
          qs.push({
            unitId: 'living', cue: 'q-plant',
            promptEn: 'Which part of the plant is highlighted?',
            promptId: 'Bagian tumbuhan manakah yang ditandai "?"',
            speakEn: 'Which part of the plant has the question mark?',
            speakId: 'Bagian tumbuhan manakah yang diberi tanda tanya?',
            visual: renderPlantSvg(target.id),
            answer: target.id,
            options: shuffle(parts).map((p) => ({ value: p.id, label: p.en, sub: p.idName })),
            hintEn: target.hintEn,
            hintId: target.hintId
          });
        }
      }
      return qs;
    }
  },

  {
    id: 'senses',
    subject: 'science',
    order: 2,
    emoji: '👀',
    color: '#FFB703',
    soft: '#FFF6D8',
    code: 'Cambridge • Humans',
    en: 'My 5 Senses',
    idName: 'Panca Inderaku',
    descEn: 'Discover how we see, hear, smell, taste & touch.',
    descId: 'Kenali cara kita melihat, mendengar, mencium, mengecap & meraba.',
    lessons: [
      {
        en: 'Tap each sense to hear how it helps us explore!',
        id: 'Sentuh setiap indera untuk mengetahui fungsinya!',
        visual: () => `
          <div class="phonics-grid">
            ${SENSES.map(
              (s) => `
              <button type="button" class="phonics-tile" data-speak-en="We use our ${s.organEn} to ${s.exampleEn}." data-speak-id="Kita memakai ${s.organId} untuk ${s.exampleId}.">
                <span class="ph-emoji" style="font-size:2rem;">${s.emoji}</span>
                <strong>${s.actionEn}</strong>
                <small>${s.organId}</small>
              </button>`
            ).join('')}
          </div>`,
        tipEn: 'Our 5 senses help us learn about the world every day!',
        tipId: 'Kelima indera membantu kita mengenal dunia setiap hari!'
      }
    ],
    generateQuestions(count = 6) {
      const qs = [];
      for (let i = 0; i < count; i++) {
        const target = pick(SENSES);
        const others = shuffle(SENSES.filter((s) => s.id !== target.id)).slice(0, 3);
        qs.push({
          unitId: 'senses', cue: 'q-senses',
          promptEn: `Which body part helps us ${target.exampleEn}?`,
          promptId: `Bagian tubuh mana untuk ${target.exampleId}?`,
          speakEn: `Which body part helps us ${target.exampleEn}?`,
          speakId: `Bagian tubuh mana yang membantu kita ${target.exampleId}?`,
          visual: `<div class="sentence-box" style="font-size:1.25rem;">${target.actionEn} • ${target.actionId}</div>`,
          answer: target.id,
          options: shuffle([target, ...others]).map((s) => ({
            value: s.id,
            label: `${s.emoji} ${s.organEn}`,
            sub: s.organId
          })),
          hintEn: `This sense is called "${target.actionEn}".`,
          hintId: `Indera ini dipakai untuk "${target.actionId}".`
        });
      }
      return qs;
    }
  },

  {
    id: 'materials',
    subject: 'science',
    order: 3,
    emoji: '🧪',
    color: '#2EC4B6',
    soft: '#E6FAF8',
    code: 'Cambridge • Materials & Sound',
    en: 'Materials & Sound',
    idName: 'Bahan Benda & Suara',
    descEn: 'What everyday objects are made of + loud & quiet sounds.',
    descId: 'Kenali bahan benda sehari-hari serta suara keras & pelan.',
    lessons: [
      {
        en: 'Objects around us are made of different materials!',
        id: 'Benda di sekitar kita terbuat dari bahan yang berbeda!',
        visual: () => `
          <div class="phonics-grid">
            ${MATERIALS.map(
              (m) => `
              <button type="button" class="phonics-tile" data-speak-en="${m.en}. ${m.tipEn}" data-speak-id="${m.idName}. ${m.tipId}">
                <span class="ph-emoji" style="font-size:2rem;">${m.emoji}</span>
                <strong>${m.en}</strong>
                <small>${m.idName}</small>
              </button>`
            ).join('')}
          </div>`,
        tipEn: 'Look around your room: what is made of wood or plastic?',
        tipId: 'Lihat sekitarmu: benda apa yang terbuat dari kayu atau plastik?'
      }
    ],
    generateQuestions(count = 6) {
      const qs = [];
      for (let i = 0; i < count; i++) {
        if (i % 2 === 0) {
          const target = pick(MATERIALS);
          const others = shuffle(MATERIALS.filter((m) => m.id !== target.id)).slice(0, 3);
          qs.push({
            unitId: 'materials', cue: 'q-material',
            promptEn: `What material is a ${target.objEn} usually made of?`,
            promptId: `Biasanya ${target.objId} terbuat dari bahan apa?`,
            speakEn: `What material is a ${target.objEn} usually made of?`,
            speakId: `Biasanya ${target.objId} terbuat dari bahan apa?`,
            visual: `<div style="font-size:4.2rem;">${target.emoji}</div>`,
            answer: target.id,
            options: shuffle([target, ...others]).map((m) => ({
              value: m.id,
              label: m.en,
              sub: m.idName
            })),
            hintEn: target.tipEn,
            hintId: target.tipId
          });
        } else {
          const snd = pick(SOUNDS_DATA);
          qs.push({
            unitId: 'materials', cue: 'q-volume',
            promptEn: `Is a ${snd.en} sound loud or quiet?`,
            promptId: `Apakah suara ${snd.id} itu keras atau pelan?`,
            speakEn: `Is a ${snd.en} sound loud or quiet?`,
            speakId: `Apakah suara ${snd.id} itu keras atau pelan?`,
            visual: `<div style="font-size:4.2rem;">${snd.emoji}</div><div style="font-family:var(--font-display);font-size:1.3rem;font-weight:700;">${snd.en} • ${snd.id}</div>`,
            answer: snd.kind,
            options: [
              { value: 'loud', label: '📢 Loud', sub: 'Keras' },
              { value: 'quiet', label: '🤫 Quiet', sub: 'Pelan' }
            ],
            cols: 2,
            hintEn: 'Imagine hearing it right next to your ears!',
            hintId: 'Bayangkan mendengarnya tepat di dekat telingamu!'
          });
        }
      }
      return qs;
    }
  }
];
