// Lightweight Web Audio API sound effects + Web Speech API TTS (EN & ID)

let audioCtx = null;

function getCtx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, startOffset, duration, type = 'sine', gainPeak = 0.14) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSfx(kind, enabled = true) {
  if (!enabled) return;
  try {
    if (kind === 'tap') {
      playTone(520, 0, 0.08, 'triangle', 0.09);
    } else if (kind === 'correct') {
      playTone(523.25, 0, 0.12, 'triangle', 0.15); // C5
      playTone(659.25, 0.09, 0.14, 'triangle', 0.15); // E5
      playTone(783.99, 0.18, 0.24, 'triangle', 0.17); // G5
    } else if (kind === 'wrong') {
      playTone(290, 0, 0.14, 'sine', 0.11);
      playTone(230, 0.11, 0.18, 'sine', 0.11);
    } else if (kind === 'win') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => playTone(f, i * 0.1, i === 3 ? 0.42 : 0.14, 'triangle', 0.16));
    } else if (kind === 'pop') {
      playTone(440 + Math.random() * 180, 0, 0.07, 'sine', 0.08);
    }
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export function speak(text, lang = 'en', enabled = true) {
  if (!enabled || !text || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const targetPrefix = lang === 'id' ? 'id' : 'en';
    const voices = window.speechSynthesis.getVoices() || [];
    const matched =
      voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix === 'en' ? 'en-gb' : 'id-id')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix));
    if (matched) utter.voice = matched;
    utter.lang = matched ? matched.lang : targetPrefix === 'en' ? 'en-GB' : 'id-ID';
    utter.rate = targetPrefix === 'en' ? 0.88 : 0.94; // slightly slower for Grade 1 kids
    utter.pitch = 1.08;
    window.speechSynthesis.speak(utter);
  } catch {
    // Speech synthesis unavailable
  }
}

export function stopSpeaking() {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {}
}
