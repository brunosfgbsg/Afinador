// Piano de notas de referência (toca a nota para afinar de ouvido) e drone
// (nota contínua para praticar escalas e afinação).
import { getContext, unlockAudio, isMicActive } from './audio.js';
import { midiToFreq, noteLabel } from './notes.js';
import * as settings from './settings.js';

const OCTAVES = 2;
const MIN_START = 24; // C1
const MAX_START = 72; // C5

const $ = (id) => document.getElementById(id);

export function initPiano() {
  const els = { keys: $('piano'), down: $('oct-down'), up: $('oct-up'), range: $('oct-range'), drone: $('drone') };
  let drone = null; // { midi, stop() }

  function ensureSession() {
    // iPhone: tocar mesmo com o botão de silêncio, se o microfone não estiver em uso.
    if (navigator.audioSession && !isMicActive()) {
      try { navigator.audioSession.type = 'playback'; } catch { /* ignora */ }
    }
  }

  function voice(freq, sustain) {
    const ac = getContext();
    const t = ac.currentTime + 0.01;
    const out = ac.createGain();
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = Math.min(8000, freq * 8);
    lp.connect(out).connect(ac.destination);
    // Harmónicos como numa corda: 1, 1/2, 1/3...
    const oscs = [1, 2, 3, 4, 5].map((h) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.frequency.value = freq * h;
      g.gain.value = 0.5 / h;
      o.connect(g).connect(lp);
      o.start(t);
      return o;
    });
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.35, t + 0.01);
    if (sustain) {
      out.gain.exponentialRampToValueAtTime(0.22, t + 0.4);
    } else {
      out.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
      oscs.forEach((o) => o.stop(t + 2.6));
    }
    return {
      stop() {
        const now = ac.currentTime;
        out.gain.cancelScheduledValues(now);
        out.gain.setValueAtTime(out.gain.value || 0.2, now);
        out.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
        oscs.forEach((o) => { try { o.stop(now + 0.3); } catch { /* já parou */ } });
      },
    };
  }

  function press(midi, keyEl) {
    unlockAudio();
    ensureSession();
    const freq = midiToFreq(midi, settings.get('a4'));
    if (settings.get('droneOn')) {
      const same = drone && drone.midi === midi;
      drone?.stop();
      drone = null;
      els.keys.querySelectorAll('.held').forEach((k) => k.classList.remove('held'));
      if (!same) {
        drone = { midi, ...voice(freq, true) };
        keyEl.classList.add('held');
      }
    } else {
      voice(freq, false);
      keyEl.classList.add('hit');
      setTimeout(() => keyEl.classList.remove('hit'), 180);
    }
  }

  function stopDrone() {
    drone?.stop();
    drone = null;
    els.keys.querySelectorAll('.held').forEach((k) => k.classList.remove('held'));
  }

  function render() {
    const start = settings.get('pianoStart');
    const lab = (m) => noteLabel(m, settings.get('noteStyle'), settings.get('accidental'));
    const whites = [];
    const blacks = [];
    for (let m = start; m <= start + 12 * OCTAVES; m++) {
      const pc = m % 12;
      const black = [1, 3, 6, 8, 10].includes(pc);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = black ? 'key black' : 'key white';
      b.dataset.midi = m;
      b.setAttribute('aria-label', `${lab(m)}${Math.floor(m / 12) - 1}`);
      if (!black) b.innerHTML = `<span>${lab(m)}${pc === 0 ? `<sub>${Math.floor(m / 12) - 1}</sub>` : ''}</span>`;
      if (drone && drone.midi === m) b.classList.add('held');
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); press(m, b); });
      (black ? blacks : whites).push(b);
      if (black) b.style.setProperty('--i', whites.length); // posição: entre a tecla branca anterior e a seguinte
    }
    els.keys.style.setProperty('--whites', whites.length);
    els.keys.replaceChildren(...whites, ...blacks);
    els.range.textContent = `${lab(start)}${Math.floor(start / 12) - 1} – ${lab(start + 12 * OCTAVES)}${Math.floor(start / 12) - 1 + OCTAVES}`;
    els.down.disabled = start <= MIN_START;
    els.up.disabled = start >= MAX_START;
  }

  els.down.addEventListener('click', () => settings.set('pianoStart', Math.max(MIN_START, settings.get('pianoStart') - 12)));
  els.up.addEventListener('click', () => settings.set('pianoStart', Math.min(MAX_START, settings.get('pianoStart') + 12)));
  els.drone.checked = settings.get('droneOn');
  els.drone.addEventListener('change', () => {
    settings.set('droneOn', els.drone.checked);
    if (!els.drone.checked) stopDrone();
  });
  settings.onChange((n) => {
    if (['pianoStart', 'noteStyle', 'accidental'].includes(n)) render();
    if (n === 'a4' && drone) { const m = drone.midi; stopDrone(); drone = { midi: m, ...voice(midiToFreq(m, settings.get('a4')), true) }; render(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopDrone(); });
  render();
}
