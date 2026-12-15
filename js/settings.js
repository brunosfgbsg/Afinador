// Definições guardadas no aparelho (localStorage).

const KEY = 'afinador.settings';
const DEFAULTS = { a4: 440, tuning: 'guitar', inputId: '', bpm: 100, signature: '4/4', accent: true, gainDb: 24, agc: true, noteStyle: 'letters', accidental: 'sharp', capo: 0, channel: 'mix', display: 'needle',
  subdivision: '1', sound: 'click', flash: false,
  rampOn: false, rampStep: 5, rampBars: 4, rampMax: 160, muteOn: false, mutePct: 25,
  pianoStart: 36, droneOn: false, theme: 'auto', stage: false, lang: 'auto' };
export const A4_MIN = 415;
export const A4_MAX = 466;

const listeners = new Set();
let state = load();

function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}

export function get(name) {
  return state[name];
}

export function set(name, value) {
  state = { ...state, [name]: value };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* modo privado */ }
  listeners.forEach((fn) => fn(name, value));
}

export function onChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function clampA4(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return DEFAULTS.a4;
  return Math.min(A4_MAX, Math.max(A4_MIN, n));
}
