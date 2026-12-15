// Ecrã do afinador.
import { YinDetector } from './pitch.js';
import { TUNINGS, getTuning, analyse, noteToMidi, midiName } from './notes.js';
import { AudioInput, describeError, unlockAudio } from './audio.js';
import * as settings from './settings.js';

const IN_TUNE_CENTS = 3;
const HOLD_MS = 1500;

/** Sensibilidade 1–10 -> nível mínimo (RMS) para considerar que há som. */
export function gateForSensitivity(sens) {
  const s = Math.min(10, Math.max(1, Number(sens) || 8));
  return 0.003 * 10 ** (-((s - 1) / 9) * 1.6);
}
 // mantém a última nota visível depois de a corda parar

const $ = (id) => document.getElementById(id);
const hz = (f) => f.toFixed(1).replace(".", ",");

export function initTuner() {
  const els = {
    tuning: $('tuning'),
    strings: $('strings'),
    note: $('note'),
    octave: $('octave'),
    cents: $('cents'),
    freq: $('freq'),
    needle: $('needle'),
    gauge: $('gauge'),
    start: $('btn-start'),
    message: $('tuner-message'),
    view: $('view-tuner'),
    level: $('level'),
  };

  const input = new AudioInput();
  let detector = null;
  let raf = 0;
  let lockedString = null;
  let lastHit = 0;
  let smoothCents = 0;
  let noiseFloor = 0;
  const recent = [];

  // --- Afinações ---
  TUNINGS.forEach((t) => els.tuning.add(new Option(t.label, t.id)));
  els.tuning.value = settings.get('tuning');
  els.tuning.addEventListener('change', () => {
    settings.set('tuning', els.tuning.value);
    lockedString = null;
    renderStrings();
    reset();
  });

  function renderStrings(active = null) {
    const t = getTuning(settings.get('tuning'));
    els.strings.hidden = !t.strings.length;
    els.strings.replaceChildren(...t.strings.map((s, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'string';
      const { name } = midiName(noteToMidi(s));
      b.innerHTML = `${name}<sub>${s.slice(-1)}</sub>`;
      b.title = lockedString === i ? 'Corda fixada (toca para voltar ao automático)' : 'Toca para fixar esta corda';
      b.classList.toggle('locked', lockedString === i);
      b.classList.toggle('active', active === i);
      b.addEventListener('click', () => {
        lockedString = lockedString === i ? null : i;
        renderStrings(active);
      });
      return b;
    }));
  }

  function setActiveString(i) {
    [...els.strings.children].forEach((b, k) => b.classList.toggle('active', k === i));
  }

  function reset() {
    els.note.textContent = '–';
    els.octave.textContent = '';
    els.cents.textContent = '';
    els.freq.textContent = '';
    els.view.classList.remove('in-tune', 'detected');
    setNeedle(0, false);
    setActiveString(null);
    recent.length = 0;
  }

  function setNeedle(cents, visible = true) {
    const c = Math.max(-50, Math.min(50, cents));
    els.needle.style.transform = `rotate(${c * 1.2}deg)`; // ±50 cents = ±60°
    els.needle.style.opacity = visible ? 1 : 0.25;
  }

  function median(arr) {
    const s = [...arr].sort((a, b) => a - b);
    return s[s.length >> 1];
  }

  function frame() {
    raf = requestAnimationFrame(frame);
    const now = performance.now();
    const buf = input.read();

    // Nível de entrada (para ver se o som está a chegar).
    let peak = 0;
    let sq = 0;
    for (let i = 0; i < buf.length; i += 2) {
      const v = buf[i];
      sq += v * v;
      if (Math.abs(v) > peak) peak = Math.abs(v);
    }
    const rms = Math.sqrt(sq / (buf.length / 2));
    const db = 20 * Math.log10(peak || 1e-7);
    els.level.style.width = `${Math.max(0, Math.min(100, ((db + 80) / 80) * 100))}%`;

    // Limiar: o da sensibilidade, ou acima do ruído de fundo da sala se for maior.
    detector.minRms = Math.max(gateForSensitivity(settings.get('sensitivity')), noiseFloor * 1.8);
    const res = detector.detect(buf);
    if (!res) noiseFloor = noiseFloor ? noiseFloor * 0.97 + rms * 0.03 : rms;

    if (res && res.clarity > 0.7) {
      recent.push(res.freq);
      if (recent.length > 5) recent.shift();
      const freq = median(recent);
      const t = getTuning(settings.get('tuning'));
      const a = analyse(freq, t, settings.get('a4'), lockedString);

      // Suaviza o ponteiro sem atrasar demasiado.
      smoothCents = Math.abs(a.cents - smoothCents) > 30 ? a.cents : smoothCents * 0.6 + a.cents * 0.4;
      lastHit = now;

      els.note.textContent = a.name;
      els.octave.textContent = a.octave;
      const rounded = Math.round(smoothCents);
      els.cents.textContent = rounded === 0 ? '0 cents' : `${rounded > 0 ? '+' : '−'}${Math.abs(rounded)} cents`;
      els.freq.textContent = `${hz(freq)} Hz → ${hz(a.targetFreq)} Hz`;
      els.view.classList.add('detected');
      els.view.classList.toggle('in-tune', Math.abs(smoothCents) <= IN_TUNE_CENTS);
      setNeedle(smoothCents);
      setActiveString(a.stringIndex);
    } else if (now - lastHit > HOLD_MS && els.view.classList.contains('detected')) {
      reset();
    }
  }

  async function start() {
    els.message.textContent = '';
    els.start.disabled = true;
    try {
      const { sampleRate, label } = await input.start(settings.get('inputId'), 4096, { agc: settings.get('agc') });
      noiseFloor = 0;
      detector = new YinDetector(sampleRate, input.buffer.length);
      els.start.textContent = 'Parar';
      els.start.classList.add('on');
      els.message.textContent = label ? `Entrada: ${label}` : '';
      document.dispatchEvent(new CustomEvent('audio-permission'));
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    } catch (err) {
      els.message.textContent = describeError(err);
    } finally {
      els.start.disabled = false;
    }
  }

  function stop() {
    cancelAnimationFrame(raf);
    input.stop();
    els.start.textContent = 'Começar';
    els.start.classList.remove('on');
    els.level.style.width = '0%';
    reset();
  }

  els.start.addEventListener('click', () => {
    if (input.running) { stop(); return; }
    unlockAudio(); // tem de ser síncrono, dentro do toque (iPhone/iPad)
    start();
  });

  // Poupa bateria: liberta o microfone quando a app fica em segundo plano.
  let resumeOnShow = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && input.running) { resumeOnShow = true; stop(); }
    else if (!document.hidden && resumeOnShow) { resumeOnShow = false; start(); }
  });

  // Trocar de entrada nas Definições reinicia o áudio.
  settings.onChange((name) => {
    if ((name === 'inputId' || name === 'agc') && input.running) start();
  });

  renderStrings();
  reset();

  return { stop, isRunning: () => input.running };
}
