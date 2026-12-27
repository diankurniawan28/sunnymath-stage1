// Reusable SVG & HTML visual math manipulatives for Cambridge Stage 1

let speechGeneration = 0;
let speaking = false;
const actors = new Map();
const brokenFrames = new Set();
const preloaded = [];
const motion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)');
const randomMs = (min, max) => Math.round(min + Math.random() * (max - min));
const framePath = (id, frame = '') => `assets/characters/${id}${frame ? '-' + frame : ''}-alpha.webp`;
const step = (frame, delay, fade) => ({ frame, delay, fade });
const wave = ['wave', 'wave2', 'wave', 'wave2'].map(frame => step(frame, 300, 210));
const reactions = {
  happy: [...wave, wave[0]],
  celebrate: [step('happy', 850, 170)],
  encourage: [step('blinkhalf', 90, 80), step('blink', 160, 80), step('blinkhalf', 110, 80)]
};

// Keep front opaque throughout; only the incoming layer fades.
function finishFade(a, commit = true) {
  clearTimeout(a.fadeTimer);
  if (commit && a.pending) a.img.src = a.pending;
  a.back.style.transition = 'none';
  a.back.style.opacity = '0';
  a.pending = null;
  a.current = a.img.getAttribute('src');
}

function showFrame(a, frame = '', fadeMs = 0) {
  const path = framePath(a.id, frame);
  const src = a.reduced || brokenFrames.has(path) ? a.base : path;
  if (a.current === src && !(a.reduced && a.pending)) return;
  if (a.pending) finishFade(a, !a.reduced);
  a.current = src;
  if (!fadeMs || a.reduced) {
    a.img.src = src;
    return;
  }
  a.pending = src;
  a.back.src = src;
  void a.back.offsetWidth;
  a.back.style.transition = `opacity ${fadeMs}ms cubic-bezier(.37,0,.63,1)`;
  a.back.style.opacity = '1';
  a.fadeTimer = setTimeout(() => finishFade(a), fadeMs);
}

function failedVariant(path) {
  brokenFrames.add(path);
  for (const a of actors.values()) {
    if (a.back.getAttribute('src') === path && a.pending === path) finishFade(a, false);
    if (a.img.getAttribute('src') === path) {
      a.img.src = a.base;
      if (!a.pending) a.current = a.base;
    }
  }
}

// One pending wake-up per portrait, shared by idle, speech and reactions.
function later(a, ms, next) {
  clearTimeout(a.timer);
  a.timer = setTimeout(() => {
    if (!a.el.isConnected) return detach(a);
    next();
  }, ms);
}

function stopSway(a) {
  a.sway?.cancel();
  a.sway = null;
}

function sequence(a, steps, exitFade = steps[0].fade, index = 0) {
  const { frame, delay, fade } = steps[index];
  if (index === 0 && frame === 'wave') {
    a.sway = a.el.animate?.([{ transform: 'rotate(-1.1deg)' }, { transform: 'rotate(1.1deg)' }], {
      duration: 300, iterations: steps.length, direction: 'alternate', easing: 'ease-in-out'
    });
  }
  showFrame(a, frame, fade);
  later(a, delay, () => {
    if (index + 1 < steps.length) return sequence(a, steps, exitFade, index + 1);
    clearReaction(a);
    resume(a, exitFade);
  });
}

function talk(a, index = 0) {
  const half = index % 2 === 0;
  showFrame(a, half ? 'talkhalf' : index === 1 ? 'talk' : '', half ? 55 : 70);
  const delay = half ? 60 : index === 1 ? randomMs(110, 150) : randomMs(90, 130);
  later(a, delay, () => talk(a, (index + 1) % 4));
}

function idle(a) {
  const now = Date.now();
  if (now >= a.waveAt) {
    a.waveAt = now + randomMs(6000, 9000);
    return sequence(a, wave);
  }
  if (now >= a.blinkAt) {
    a.blinkAt = now + (a.quiet ? randomMs(3500, 6500) : randomMs(2400, 4500));
    return sequence(a, [
      step('blinkhalf', 70, 60), step('blink', randomMs(90, 140), 70), step('blinkhalf', 90, 80)
    ], 90);
  }
  later(a, Math.min(a.blinkAt, a.waveAt) - now, () => idle(a));
}

function resume(a, fadeMs = 100) {
  clearTimeout(a.timer);
  stopSway(a);
  if (a.reduced || a.fallback) return showFrame(a);
  if (a.talking) return talk(a);
  showFrame(a, '', fadeMs);
  const now = Date.now();
  if (!(a.blinkAt > now)) a.blinkAt = now + (a.quiet ? randomMs(3500, 6500) : randomMs(2400, 4500));
  if (a.quiet) a.waveAt = Infinity;
  else if (!a.waveAt || !Number.isFinite(a.waveAt)) a.waveAt = now + randomMs(6000, 9000);
  idle(a);
}

function clearReaction(a) {
  stopSway(a);
  if (a.reaction) a.el.classList.remove(a.reaction);
  a.reaction = null;
}

function detach(a) {
  clearTimeout(a.timer);
  clearReaction(a);
  a.el.classList.remove('is-speaking');
  finishFade(a, false);
  a.img.onerror = a.back.onerror = null;
  actors.delete(a.el);
}

function attach(el, img, back) {
  const id = el.dataset.character;
  const a = { el, img, back, id, base: framePath(id), current: img.getAttribute('src'),
    pending: null, fallback: el.classList.contains('character-fallback') };
  actors.set(el, a);
  back.onerror = () => {
    const src = back.getAttribute('src');
    if (src !== a.base) failedVariant(src);
    else if (a.pending === src) finishFade(a, false);
  };
  img.onerror = () => {
    const src = img.getAttribute('src');
    if (src !== a.base) return failedVariant(src);
    a.fallback = true;
    finishFade(a, false);
    clearTimeout(a.timer);
    clearReaction(a);
    el.classList.add('character-fallback');
  };
  return a;
}

function syncCharacters() {
  if (typeof document === 'undefined') return;
  for (const a of actors.values()) {
    if (!a.el.isConnected || a.img.parentElement !== a.el || a.back.parentElement !== a.el) detach(a);
  }
  const primary = new Set(document.querySelectorAll(
    '#btn-mascot-greet .character-3d, #quiz-mascot .character-3d, ' +
    '#wardrobe-buddy .character-3d, .avatar-option[aria-pressed="true"] .character-3d'
  ));
  document.querySelectorAll('.character-3d').forEach(el => {
    const img = el.querySelector('.character-frame-front');
    const back = el.querySelector('.character-frame-back');
    if (!img || !back) return;
    const a = actors.get(el) || attach(el, img, back);
    const picker = el.closest('.avatar-option');
    const quiet = !!picker && picker.getAttribute('aria-pressed') !== 'true';
    const talking = speaking && !quiet && (!primary.size || primary.has(el));
    const reduced = !!motion?.matches;
    if (a.quiet === quiet && a.talking === talking && a.reduced === reduced) return;
    if (a.quiet !== quiet) a.blinkAt = a.waveAt = 0;
    if (talking || reduced) a.waveAt = 0;
    Object.assign(a, { quiet, talking, reduced });
    el.classList.toggle('is-speaking', talking);
    if (quiet || reduced) clearReaction(a);
    if (!a.reaction) resume(a);
  });
}

if (typeof document !== 'undefined') {
  if (typeof Image !== 'undefined') {
    for (const id of ['sunny', 'ollie', 'pip', 'finn', 'bibi']) {
      for (const frame of ['', 'blink', 'blinkhalf', 'talk', 'talkhalf', 'wave', 'wave2', 'happy']) {
        const img = new Image();
        const path = framePath(id, frame);
        if (frame) img.onerror = () => failedVariant(path);
        img.src = path;
        preloaded.push(img);
      }
    }
  }
  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(syncCharacters).observe(document, {
      childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed']
    });
  }
  if (motion?.addEventListener) motion.addEventListener('change', syncCharacters);
  else motion?.addListener?.(syncCharacters);
  syncCharacters();
}

function setCharacterSpeech(active) {
  speaking = active;
  syncCharacters();
}

export function beginCharacterSpeech() {
  const generation = ++speechGeneration;
  setCharacterSpeech(true);
  return () => {
    if (generation === speechGeneration) stopCharacterSpeech();
  };
}

export function stopCharacterSpeech() {
  speechGeneration++;
  setCharacterSpeech(false);
}

export function reactCharacter(root, kind) {
  if (typeof document === 'undefined' || !['happy', 'celebrate', 'encourage'].includes(kind)) return;
  const target = typeof root === 'string' ? document.querySelector(root) : root;
  const el = target?.matches?.('.character-3d') ? target : target?.querySelector?.('.character-3d');
  if (!el) return;
  syncCharacters();
  const a = actors.get(el);
  if (!a || a.quiet || a.reduced || a.fallback) return;
  clearReaction(a);
  void el.offsetWidth;
  a.waveAt = 0;
  a.reaction = `character-react-${kind}`;
  el.classList.add(a.reaction);
  sequence(a, reactions[kind]);
}

function characterImage(name, fallback, overlay) {
  const id = name.toLowerCase();
  return `<span class="hero-mascot character-3d character-${id}" data-character="${id}">
    <img class="character-frame character-frame-front" src="${framePath(id)}" alt="${name}" loading="lazy" decoding="async"
      onerror="this.parentElement.classList.add('character-fallback')">
    <img class="character-frame character-frame-back" src="${framePath(id)}" alt="" aria-hidden="true" decoding="async">
    ${fallback}
    ${overlay ? `<svg class="character-overlay" viewBox="0 0 100 100" aria-hidden="true">${overlay}</svg>` : ''}
  </span>`;
}

export function mascotSvg(mood = 'happy') {
  const mouth =
    mood === 'cheer'
      ? `<path d="M35 61 Q50 77 65 61 Z" fill="#D94848"/><path d="M40 67 Q50 74 60 67" fill="#FF8FA3"/>`
      : mood === 'think'
      ? `<path d="M41 64 Q50 61 59 65" fill="none" stroke="#263042" stroke-width="4" stroke-linecap="round"/>`
      : `<path d="M37 60 Q50 72 63 60" fill="none" stroke="#263042" stroke-width="4" stroke-linecap="round"/>`;

  const sparkles =
    mood === 'cheer'
      ? `<text x="6" y="24" font-size="16">✨</text><text x="80" y="24" font-size="16">⭐</text>`
      : '';

  const fallback = `
  <svg viewBox="0 0 100 100" class="character-original" role="img" aria-label="Sunny">
    ${sparkles}
    <g fill="#FFB703">
      <circle cx="50" cy="8" r="7"/>
      <circle cx="50" cy="92" r="7"/>
      <circle cx="8" cy="50" r="7"/>
      <circle cx="92" cy="50" r="7"/>
      <circle cx="20" cy="20" r="6"/>
      <circle cx="80" cy="20" r="6"/>
      <circle cx="20" cy="80" r="6"/>
      <circle cx="80" cy="80" r="6"/>
    </g>
    <circle cx="50" cy="50" r="35" fill="#FFC83D" stroke="#D98E00" stroke-width="3.5"/>
    <circle cx="50" cy="50" r="28" fill="#FFD966"/>
    <circle cx="38" cy="45" r="4.5" fill="#263042"/>
    <circle cx="62" cy="45" r="4.5" fill="#263042"/>
    <circle cx="39.5" cy="43.5" r="1.5" fill="#FFFFFF"/>
    <circle cx="63.5" cy="43.5" r="1.5" fill="#FFFFFF"/>
    <circle cx="30" cy="55" r="5" fill="#FF8FA3" opacity="0.55"/>
    <circle cx="70" cy="55" r="5" fill="#FF8FA3" opacity="0.55"/>
    ${mouth}
  </svg>`;
  return characterImage('Sunny', fallback, sparkles);
}

export function renderTenFrame({ a = 0, b = 0, showEmptyHint = false }) {
  let cells = '';
  for (let i = 0; i < 10; i++) {
    if (i < a) {
      cells += `<div class="ten-cell filled-a"><span class="dot dot-a"></span></div>`;
    } else if (i < a + b) {
      cells += `<div class="ten-cell filled-b"><span class="dot dot-b"></span></div>`;
    } else {
      cells += `<div class="ten-cell ${showEmptyHint ? 'filled-empty-hint' : ''}"></div>`;
    }
  }
  return `<div class="ten-frame" aria-label="Ten frame">${cells}</div>`;
}

export function renderCountCluster({ emoji, count, crossed = 0, interactive = false }) {
  const items = [];
  for (let i = 0; i < count; i++) {
    const isCrossed = i >= count - crossed;
    const cls = `count-item ${isCrossed ? 'crossed' : ''} ${interactive ? 'interactive' : ''}`;
    items.push(`<span class="${cls}" data-idx="${i}" role="${interactive ? 'button' : 'img'}" aria-label="${emoji}">${emoji}</span>`);
  }
  return `<div class="items-cluster">${items.join('')}</div>`;
}

export function renderTwoGroups({ emoji, a, b, op = '+' }) {
  const make = (n) =>
    Array.from({ length: n }, () => `<span class="count-item">${emoji}</span>`).join('');
  return `
    <div class="two-groups">
      <div class="group-box">${make(a)}</div>
      <div class="group-op">${op}</div>
      <div class="group-box">${make(b)}</div>
    </div>`;
}

export function renderBaseTenBlocks(value) {
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  const rods = Array.from({ length: tens }, () => {
    const segs = Array.from({ length: 10 }, () => '<span></span>').join('');
    return `<div class="ten-rod">${segs}</div>`;
  }).join('');
  const cubes = Array.from({ length: ones }, () => `<div class="one-cube"></div>`).join('');

  return `
    <div class="blocks-stage" aria-label="${tens} tens and ${ones} ones">
      <div style="text-align:center;">
        <div class="tens-group">${rods || '<span style="color:#aaa;font-weight:800;">0</span>'}</div>
        <div class="block-label">Tens / Puluhan</div>
      </div>
      <div style="text-align:center;">
        <div class="ones-group">${cubes || '<span style="color:#aaa;font-weight:800;">0</span>'}</div>
        <div class="block-label">Ones / Satuan</div>
      </div>
    </div>`;
}

export function renderNumberLine(items) {
  return `
    <div class="number-line-wrap">
      <div class="number-strip">
        ${items
          .map((it) => {
            if (it === null) return `<div class="num-tile missing">?</div>`;
            if (typeof it === 'object') {
              return `<div class="num-tile ${it.cls || ''}">${it.v}</div>`;
            }
            return `<div class="num-tile">${it}</div>`;
          })
          .join('')}
      </div>
    </div>`;
}

export function renderShapeSvg(shapeId, size = 120) {
  const s = size;
  switch (shapeId) {
    case 'circle':
      return `<svg width="${s}" height="${s}" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="46" fill="#FF6B6B" stroke="#C93B3B" stroke-width="5"/>
        <circle cx="44" cy="44" r="9" fill="#FFFFFF" opacity="0.32"/>
      </svg>`;
    case 'square':
      return `<svg width="${s}" height="${s}" viewBox="0 0 120 120">
        <rect x="20" y="20" width="80" height="80" rx="8" fill="#4D96FF" stroke="#2462C9" stroke-width="5"/>
        <rect x="30" y="30" width="22" height="10" rx="5" fill="#FFFFFF" opacity="0.3"/>
      </svg>`;
    case 'rectangle':
      return `<svg width="${s * 1.2}" height="${s}" viewBox="0 0 150 120">
        <rect x="12" y="28" width="126" height="64" rx="8" fill="#2EC4B6" stroke="#188E83" stroke-width="5"/>
        <rect x="24" y="38" width="34" height="10" rx="5" fill="#FFFFFF" opacity="0.3"/>
      </svg>`;
    case 'triangle':
      return `<svg width="${s}" height="${s}" viewBox="0 0 120 120">
        <polygon points="60,16 108,100 12,100" fill="#FFB703" stroke="#CC8800" stroke-width="5" stroke-linejoin="round"/>
      </svg>`;
    case 'cube':
      return `<svg width="${s}" height="${s}" viewBox="0 0 120 120">
        <polygon points="60,16 104,38 60,60 16,38" fill="#7FB5FF" stroke="#2462C9" stroke-width="4" stroke-linejoin="round"/>
        <polygon points="16,38 60,60 60,104 16,82" fill="#4D96FF" stroke="#2462C9" stroke-width="4" stroke-linejoin="round"/>
        <polygon points="104,38 60,60 60,104 104,82" fill="#2D74DA" stroke="#2462C9" stroke-width="4" stroke-linejoin="round"/>
      </svg>`;
    case 'sphere':
      return `<svg width="${s}" height="${s}" viewBox="0 0 120 120">
        <defs>
          <radialGradient id="sphGrad" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stop-color="#FF9EB5"/>
            <stop offset="65%" stop-color="#FF5C8A"/>
            <stop offset="100%" stop-color="#C82F5E"/>
          </radialGradient>
        </defs>
        <circle cx="60" cy="60" r="46" fill="url(#sphGrad)" stroke="#A32049" stroke-width="4"/>
        <ellipse cx="42" cy="40" rx="12" ry="7" transform="rotate(-25 42 40)" fill="#FFFFFF" opacity="0.45"/>
      </svg>`;
    case 'cylinder':
      return `<svg width="${s}" height="${s}" viewBox="0 0 120 120">
        <path d="M26,32 L26,88 A34,14 0 0 0 94,88 L94,32 Z" fill="#2EC4B6" stroke="#188E83" stroke-width="4"/>
        <ellipse cx="60" cy="32" rx="34" ry="14" fill="#6FE3D8" stroke="#188E83" stroke-width="4"/>
      </svg>`;
    case 'cone':
      return `<svg width="${s}" height="${s}" viewBox="0 0 120 120">
        <path d="M60,16 L20,88 A40,14 0 0 0 100,88 Z" fill="#9B5DE5" stroke="#682FB0" stroke-width="4" stroke-linejoin="round"/>
        <ellipse cx="60" cy="88" rx="40" ry="14" fill="#7D41C9" stroke="#682FB0" stroke-width="3" opacity="0.45"/>
      </svg>`;
    case 'cuboid':
      return `<svg width="${s * 1.2}" height="${s}" viewBox="0 0 150 120">
        <polygon points="44,24 132,24 106,44 18,44" fill="#FFD166" stroke="#C98A00" stroke-width="4" stroke-linejoin="round"/>
        <polygon points="18,44 106,44 106,96 18,96" fill="#FFB703" stroke="#C98A00" stroke-width="4" stroke-linejoin="round"/>
        <polygon points="106,44 132,24 132,76 106,96" fill="#E09600" stroke="#C98A00" stroke-width="4" stroke-linejoin="round"/>
      </svg>`;
    default:
      return '';
  }
}

export function renderAnalogClock(hour, minute = 0, size = 164) {
  const cx = 80;
  const cy = 80;
  const r = 68;
  const hourAngle = ((hour % 12) + minute / 60) * 30 - 90;
  const minAngle = minute * 6 - 90;

  const rad = (deg) => (deg * Math.PI) / 180;
  const hx = cx + Math.cos(rad(hourAngle)) * 34;
  const hy = cy + Math.sin(rad(hourAngle)) * 34;
  const mx = cx + Math.cos(rad(minAngle)) * 50;
  const my = cy + Math.sin(rad(minAngle)) * 50;

  let numbers = '';
  for (let n = 1; n <= 12; n++) {
    const a = rad(n * 30 - 90);
    const nx = cx + Math.cos(a) * 53;
    const ny = cy + Math.sin(a) * 53 + 5;
    numbers += `<text x="${nx.toFixed(1)}" y="${ny.toFixed(1)}" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-size="13" font-weight="700" fill="#263042">${n}</text>`;
  }

  return `
  <svg width="${size}" height="${size}" viewBox="0 0 160 160" role="img" aria-label="Analog clock showing ${hour}:${String(minute).padStart(2, '0')}">
    <circle cx="${cx}" cy="${cy}" r="${r + 6}" fill="#4D96FF" stroke="#2462C9" stroke-width="4"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" stroke="#DCEAFF" stroke-width="3"/>
    ${numbers}
    <line x1="${cx}" y1="${cy}" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="#2EC4B6" stroke-width="5" stroke-linecap="round"/>
    <line x1="${cx}" y1="${cy}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#FF6B6B" stroke-width="7" stroke-linecap="round"/>
    <circle cx="${cx}" cy="${cy}" r="6" fill="#263042"/>
  </svg>`;
}

export function renderBalanceScale({ leftEmoji, leftLabel, rightEmoji, rightLabel, tilt = 'left' }) {
  // tilt: 'left' means left is heavier (goes down), 'right' means right is heavier
  const angle = tilt === 'left' ? -10 : tilt === 'right' ? 10 : 0;
  return `
  <svg width="280" height="145" viewBox="0 0 280 145" role="img" aria-label="Balance scale">
    <polygon points="140,128 112,140 168,140" fill="#7D8CA3"/>
    <rect x="134" y="42" width="12" height="90" rx="6" fill="#7D8CA3"/>
    <g transform="rotate(${angle} 140 46)">
      <rect x="44" y="40" width="192" height="12" rx="6" fill="#FFB703" stroke="#C98A00" stroke-width="3"/>
      <line x1="62" y1="48" x2="62" y2="80" stroke="#A6B1C2" stroke-width="3"/>
      <path d="M32,80 Q62,98 92,80 Z" fill="#4D96FF" stroke="#2462C9" stroke-width="3"/>
      <text x="62" y="75" text-anchor="middle" font-size="30">${leftEmoji}</text>
      <text x="62" y="108" text-anchor="middle" font-family="Nunito, sans-serif" font-size="11" font-weight="800" fill="#263042">${leftLabel}</text>
      <line x1="218" y1="48" x2="218" y2="80" stroke="#A6B1C2" stroke-width="3"/>
      <path d="M188,80 Q218,98 248,80 Z" fill="#FF6B6B" stroke="#C93B3B" stroke-width="3"/>
      <text x="218" y="75" text-anchor="middle" font-size="30">${rightEmoji}</text>
      <text x="218" y="108" text-anchor="middle" font-family="Nunito, sans-serif" font-size="11" font-weight="800" fill="#263042">${rightLabel}</text>
    </g>
    <circle cx="140" cy="46" r="8" fill="#263042"/>
  </svg>`;
}

export function renderLengthBars(bars) {
  return `
    <div class="bars-compare">
      ${bars
        .map(
          (b) => `
        <div class="bar-row">
          <div class="bar-label">${b.label}</div>
          <div class="bar-visual" style="width:${b.pct}%; background:${b.color};"></div>
        </div>`
        )
        .join('')}
    </div>`;
}

export function renderPatternRow(seq) {
  return `
    <div class="pattern-row">
      ${seq
        .map((item) =>
          item === null
            ? `<div class="pattern-cell blank">?</div>`
            : `<div class="pattern-cell">${item}</div>`
        )
        .join('')}
    </div>`;
}

// ---------- Singapore Math (CPA) Visuals ----------

export function renderNumberBond({ whole, partA, partB, missing = 'whole' }) {
  const show = (val, key, color, fill) => {
    const isMiss = missing === key;
    const text = isMiss ? '?' : String(val);
    const stroke = isMiss ? '#D98E00' : color;
    const bg = isMiss ? '#FFF3C4' : fill;
    const dash = isMiss ? 'stroke-dasharray="6 4"' : '';
    const txtColor = isMiss ? '#9D6900' : '#263042';
    return { text, stroke, bg, dash, txtColor };
  };
  const w = show(whole, 'whole', '#4D96FF', '#EAF3FF');
  const a = show(partA, 'partA', '#FF6B6B', '#FFEBEB');
  const b = show(partB, 'partB', '#4CC36D', '#E8F9EE');

  return `
  <svg width="240" height="170" viewBox="0 0 240 170" role="img" aria-label="Number bond diagram">
    <line x1="106" y1="62" x2="64" y2="112" stroke="#C9BCA4" stroke-width="5" stroke-linecap="round"/>
    <line x1="134" y1="62" x2="176" y2="112" stroke="#C9BCA4" stroke-width="5" stroke-linecap="round"/>
    <circle cx="120" cy="40" r="30" fill="${w.bg}" stroke="${w.stroke}" stroke-width="4" ${w.dash}/>
    <text x="120" y="49" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-size="24" font-weight="700" fill="${w.txtColor}">${w.text}</text>
    <circle cx="56" cy="128" r="28" fill="${a.bg}" stroke="${a.stroke}" stroke-width="4" ${a.dash}/>
    <text x="56" y="137" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-size="22" font-weight="700" fill="${a.txtColor}">${a.text}</text>
    <circle cx="184" cy="128" r="28" fill="${b.bg}" stroke="${b.stroke}" stroke-width="4" ${b.dash}/>
    <text x="184" y="137" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-size="22" font-weight="700" fill="${b.txtColor}">${b.text}</text>
  </svg>`;
}

export function renderBarModel({ whole, partA, partB, missing = 'whole', labelA = '', labelB = '' }) {
  const safeWhole = Math.max(whole || partA + partB, 1);
  const pctA = Math.max(24, Math.min(76, Math.round((partA / safeWhole) * 100)));
  const pctB = 100 - pctA;

  const wTxt = missing === 'whole' ? '?' : whole;
  const aTxt = missing === 'partA' ? '?' : partA;
  const bTxt = missing === 'partB' ? '?' : partB;

  return `
    <div class="bar-model" role="img" aria-label="Singapore bar model">
      <div class="bm-whole ${missing === 'whole' ? 'bm-missing' : ''}">
        <span>${wTxt}</span>
        <small>Whole / Total</small>
      </div>
      <div class="bm-parts">
        <div class="bm-part bm-a ${missing === 'partA' ? 'bm-missing' : ''}" style="width:${pctA}%">
          <strong>${aTxt}</strong>
          ${labelA ? `<small>${labelA}</small>` : ''}
        </div>
        <div class="bm-part bm-b ${missing === 'partB' ? 'bm-missing' : ''}" style="width:${pctB}%">
          <strong>${bTxt}</strong>
          ${labelB ? `<small>${labelB}</small>` : ''}
        </div>
      </div>
    </div>`;
}

export function renderRupiahCoins(values = []) {
  const formatRp = (v) => `Rp${v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
  return `
    <div class="money-row" aria-label="Rupiah coins and notes">
      ${values
        .map((v) => {
          const isNote = v >= 2000;
          if (isNote) {
            const cls = v >= 5000 ? 'note-5k' : v >= 2000 ? 'note-2k' : 'note-1k';
            return `<div class="rp-note ${cls}"><strong>${formatRp(v)}</strong><span>Uang</span></div>`;
          }
          const cls = v >= 1000 ? 'coin-1k' : v >= 500 ? 'coin-500' : 'coin-200';
          return `<div class="rp-coin ${cls}"><strong>${v}</strong><small>Rp</small></div>`;
        })
        .join('')}
    </div>`;
}

export function renderPlantSvg(highlight = 'none') {
  const hl = (part) => (highlight === part ? '#FFB703' : '#263042');
  const ring = (part) => (highlight === part ? 'stroke="#FF6B6B" stroke-width="5"' : '');
  return `
  <svg width="210" height="190" viewBox="0 0 210 190" role="img" aria-label="Parts of a plant">
    <rect x="0" y="138" width="210" height="52" rx="14" fill="#E6CCB2"/>
    <path d="M105,138 C95,152 80,162 66,174 M105,138 C115,155 130,164 146,174 M105,138 L105,178" fill="none" stroke="${highlight === 'root' ? '#D94848' : '#7F5539'}" stroke-width="${highlight === 'root' ? '7' : '5'}" stroke-linecap="round"/>
    <rect x="99" y="64" width="12" height="78" rx="6" fill="${highlight === 'stem' ? '#FFB703' : '#4CC36D'}" stroke="#26733C" stroke-width="2.5"/>
    <ellipse cx="70" cy="104" rx="28" ry="13" transform="rotate(-22 70 104)" fill="${highlight === 'leaf' ? '#FFB703' : '#52D17A'}" stroke="#26733C" stroke-width="2.5"/>
    <ellipse cx="140" cy="96" rx="28" ry="13" transform="rotate(20 140 96)" fill="${highlight === 'leaf' ? '#FFB703' : '#52D17A'}" stroke="#26733C" stroke-width="2.5"/>
    <g ${ring('flower')}>
      <circle cx="105" cy="30" r="14" fill="#FF7597"/>
      <circle cx="123" cy="44" r="14" fill="#FF7597"/>
      <circle cx="87" cy="44" r="14" fill="#FF7597"/>
      <circle cx="94" cy="60" r="14" fill="#FF7597"/>
      <circle cx="116" cy="60" r="14" fill="#FF7597"/>
      <circle cx="105" cy="46" r="14" fill="#FFD166" stroke="#C98A00" stroke-width="2.5"/>
    </g>
    <text x="150" y="42" font-family="Nunito,sans-serif" font-size="11" font-weight="800" fill="${hl('flower')}">${highlight === 'flower' ? '?' : 'Flower'}</text>
    <text x="166" y="102" font-family="Nunito,sans-serif" font-size="11" font-weight="800" fill="${hl('leaf')}">${highlight === 'leaf' ? '?' : 'Leaf'}</text>
    <text x="48" y="128" font-family="Nunito,sans-serif" font-size="11" font-weight="800" fill="${hl('stem')}">${highlight === 'stem' ? '?' : 'Stem'}</text>
    <text x="150" y="168" font-family="Nunito,sans-serif" font-size="11" font-weight="800" fill="${hl('root')}">${highlight === 'root' ? '?' : 'Root'}</text>
  </svg>`;
}

// ---------- Living Buddy SVG Companion with Moods & Unlockable Accessories ----------

function accessorySvg(acc) {
  switch (acc) {
    case 'scarf':
      return `<path d="M25,77 Q50,89 75,77 L75,86 Q50,97 25,86 Z" fill="#FF6B6B" stroke="#C93B3B" stroke-width="2.2"/>
              <rect x="61" y="81" width="11" height="16" rx="4" fill="#FF6B6B" stroke="#C93B3B" stroke-width="2"/>
              <line x1="61" y1="88" x2="72" y2="88" stroke="#FFD166" stroke-width="2.5"/>`;
    case 'glasses':
      return `<rect x="26" y="42" width="21" height="14" rx="6" fill="#263042" opacity="0.86" stroke="#FFB703" stroke-width="2.5"/>
              <rect x="53" y="42" width="21" height="14" rx="6" fill="#263042" opacity="0.86" stroke="#FFB703" stroke-width="2.5"/>
              <line x1="47" y1="48" x2="53" y2="48" stroke="#FFB703" stroke-width="3"/>
              <line x1="30" y1="45" x2="36" y2="45" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
              <line x1="57" y1="45" x2="63" y2="45" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.7"/>`;
    case 'gradcap':
      return `<polygon points="50,6 82,19 50,31 18,19" fill="#2B3448" stroke="#182030" stroke-width="2" stroke-linejoin="round"/>
              <rect x="33" y="23" width="34" height="8" rx="3" fill="#2B3448"/>
              <path d="M76,21 L76,34" stroke="#FFB703" stroke-width="2.5" stroke-linecap="round"/>
              <circle cx="76" cy="36" r="3.5" fill="#FFB703"/>`;
    case 'partyhat':
      return `<polygon points="50,4 30,30 70,30" fill="#9B5DE5" stroke="#682FB0" stroke-width="2.5" stroke-linejoin="round"/>
              <circle cx="43" cy="22" r="3" fill="#FFD166"/>
              <circle cx="57" cy="23" r="3" fill="#2EC4B6"/>
              <circle cx="50" cy="4" r="4.5" fill="#FF7597"/>`;
    case 'crown':
      return `<polygon points="27,29 31,11 42,21 50,7 58,21 69,11 73,29" fill="#FFC83D" stroke="#C98A00" stroke-width="2.5" stroke-linejoin="round"/>
              <circle cx="50" cy="21" r="3.5" fill="#FF6B6B"/>
              <circle cx="38" cy="23" r="2.2" fill="#4D96FF"/>
              <circle cx="62" cy="23" r="2.2" fill="#4CC36D"/>`;
    default:
      return '';
  }
}

export function renderBuddySvg(avatar = '🦉', mood = 'happy', accessory = 'none') {
  const sparkles =
    mood === 'cheer'
      ? `<text x="3" y="22" font-size="14">✨</text><text x="82" y="22" font-size="14">⭐</text>`
      : mood === 'think'
      ? `<circle cx="84" cy="18" r="5" fill="#EAF3FF" stroke="#4D96FF" stroke-width="2"/><circle cx="77" cy="26" r="2.8" fill="#EAF3FF" stroke="#4D96FF" stroke-width="1.5"/>`
      : '';

  const eyeShift = mood === 'think' ? 1.8 : 0;
  const eyes =
    mood === 'cheer'
      ? `<path d="M33,49 Q38,43 43,49" fill="none" stroke="#263042" stroke-width="3.6" stroke-linecap="round"/>
         <path d="M57,49 Q62,43 67,49" fill="none" stroke="#263042" stroke-width="3.6" stroke-linecap="round"/>`
      : `<circle cx="${38 + eyeShift}" cy="49" r="4.5" fill="#263042"/>
         <circle cx="${62 + eyeShift}" cy="49" r="4.5" fill="#263042"/>
         <circle cx="${39.5 + eyeShift}" cy="47.2" r="1.5" fill="#FFFFFF"/>
         <circle cx="${63.5 + eyeShift}" cy="47.2" r="1.5" fill="#FFFFFF"/>`;

  const mouth =
    mood === 'cheer'
      ? `<path d="M40,62 Q50,74 60,62 Z" fill="#D94848"/>`
      : mood === 'think'
      ? `<path d="M43,65 Q50,62 57,66" fill="none" stroke="#263042" stroke-width="3" stroke-linecap="round"/>`
      : `<path d="M41,61 Q50,69 59,61" fill="none" stroke="#263042" stroke-width="3" stroke-linecap="round"/>`;

  let base = '';
  if (avatar === '🐼') {
    base = `
      <circle cx="28" cy="30" r="11" fill="#263042"/>
      <circle cx="72" cy="30" r="11" fill="#263042"/>
      <circle cx="50" cy="54" r="32" fill="#FFFFFF" stroke="#263042" stroke-width="3.5"/>
      <ellipse cx="37" cy="50" rx="9" ry="10" fill="#263042" opacity="0.16"/>
      <ellipse cx="63" cy="50" rx="9" ry="10" fill="#263042" opacity="0.16"/>
      <circle cx="30" cy="60" r="4.5" fill="#FF8FA3" opacity="0.55"/>
      <circle cx="70" cy="60" r="4.5" fill="#FF8FA3" opacity="0.55"/>
      ${eyes}
      <ellipse cx="50" cy="56" rx="4.5" ry="3.2" fill="#263042"/>
      ${mouth}`;
  } else if (avatar === '🦊') {
    base = `
      <polygon points="22,42 28,16 44,34" fill="#F4843F" stroke="#B84B14" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="78,42 72,16 56,34" fill="#F4843F" stroke="#B84B14" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="27,37 30,22 39,33" fill="#FFF1DC"/>
      <polygon points="73,37 70,22 61,33" fill="#FFF1DC"/>
      <ellipse cx="50" cy="55" rx="33" ry="29" fill="#F4843F" stroke="#B84B14" stroke-width="3.2"/>
      <path d="M22,56 Q34,54 50,74 Q66,54 78,56 Q72,82 50,84 Q28,82 22,56 Z" fill="#FFF5E4"/>
      ${eyes}
      <polygon points="46,56 54,56 50,61" fill="#263042"/>
      ${mouth}`;
  } else if (avatar === '🐰') {
    base = `
      <ellipse cx="36" cy="24" rx="9" ry="18" transform="rotate(-10 36 24)" fill="#FFFFFF" stroke="#D9C8C0" stroke-width="3"/>
      <ellipse cx="64" cy="24" rx="9" ry="18" transform="rotate(10 64 24)" fill="#FFFFFF" stroke="#D9C8C0" stroke-width="3"/>
      <ellipse cx="36" cy="25" rx="4.5" ry="11" transform="rotate(-10 36 25)" fill="#FFC2D1"/>
      <ellipse cx="64" cy="25" rx="4.5" ry="11" transform="rotate(10 64 25)" fill="#FFC2D1"/>
      <circle cx="50" cy="56" r="31" fill="#FFFFFF" stroke="#D9C8C0" stroke-width="3.2"/>
      <circle cx="31" cy="59" r="5" fill="#FF8FA3" opacity="0.55"/>
      <circle cx="69" cy="59" r="5" fill="#FF8FA3" opacity="0.55"/>
      ${eyes}
      <circle cx="50" cy="56" r="3.2" fill="#FF7597"/>
      ${mouth}`;
  } else {
    // Default: Ollie the Owl
    base = `
      <polygon points="28,36 26,20 40,30" fill="#8C5A3C" stroke="#5A3722" stroke-width="2.5" stroke-linejoin="round"/>
      <polygon points="72,36 74,20 60,30" fill="#8C5A3C" stroke="#5A3722" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="50" cy="55" r="31" fill="#A06B47" stroke="#5A3722" stroke-width="3.2"/>
      <ellipse cx="50" cy="64" rx="22" ry="19" fill="#FFF1DC"/>
      <circle cx="38" cy="49" r="11" fill="#FFFFFF" stroke="#7D4E32" stroke-width="2"/>
      <circle cx="62" cy="49" r="11" fill="#FFFFFF" stroke="#7D4E32" stroke-width="2"/>
      ${eyes}
      <polygon points="45,56 55,56 50,65" fill="#FFB703" stroke="#C98A00" stroke-width="1.8" stroke-linejoin="round"/>`;
  }

  // Anchor the original accessories to each portrait's eyes, neck or head.
  const [name, x, eyesY, neckY, hatY, tilt] = {
    '🐼': ['Pip', 47, 38, 57, 17, -16],
    '🦊': ['Finn', 51, 38, 56, 21, 14],
    '🐰': ['Bibi', 51, 43, 61, 27, 10]
  }[avatar] || ['Ollie', 53, 36, 53, 19, 12];
  const gear = accessorySvg(accessory);
  const fallback = `
  <svg viewBox="0 0 100 100" class="character-original" role="img" aria-label="${name}">
    ${sparkles}
    ${base}
    ${gear}
  </svg>`;
  const [y, origin, scale] = accessory === 'glasses' ? [eyesY, 49, 0.85]
    : accessory === 'scarf' ? [neckY, 81, 0.76] : [hatY, 29, 0.74];
  const overlay = gear ? `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${scale}) translate(-50 ${-origin})">${gear}</g>` : '';
  return characterImage(name, fallback, sparkles + overlay);
}
