// Reusable SVG & HTML visual math manipulatives for Cambridge Stage 1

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

  return `
  <svg viewBox="0 0 100 100" class="hero-mascot" role="img" aria-label="Sunny mascot">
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
