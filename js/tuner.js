// Ecrã do afinador.
import { YinDetector } from './pitch.js';
import { TUNINGS, getTuning, analyse, noteLabel } from './notes.js';
import { AudioInput, describeError, unlockAudio } from './audio.js';
import * as settings from './settings.js';
import { keepAwake, allowSleep } from './wakelock.js';
import { Strobe } from './strobe.js';
import { t, LANG } from './i18n.js';

const IN_TUNE_CENTS = 3;
const HOLD_MS = 1500; // mantém a última nota visível depois de a corda parar

const $ = (id) => document.getElementById(id);
const hz = (f) => f.toFixed(1).replace('.', LANG === 'en' ? '.' : ',');

export function initTuner() {
  const els = {
    tuning: $('tuning'),
    capo: $('capo'),
    strings: $('strings'),
    note: $('note'),
    octave: $('octave'),
    cents: $('cents'),
    freq: $('freq'),
    needle: $('needle'),
    gauge: $('gauge'),
    start: $('btn-start'),
    tapHint: $('tap-hint'),
    message: $('tuner-message'),
    view: $('view-tuner'),
    level: $('level'),
    strobeCanvas: $('strobe'),
    displayBtns: document.querySelectorAll('.display-btn'),
  };

  // --- Ponteiro ou strobe ---
  const strobe = new Strobe(els.strobeCanvas);
  function renderDisplay() {
    const mode = settings.get('display');
    els.view.dataset.display = mode;
    els.displayBtns.forEach((b) => b.classList.toggle('active', b.dataset.display === mode));
    if (mode === 'strobe') strobe.update(null, false);
  }
  els.displayBtns.forEach((b) => b.addEventListener('click', () => settings.set('display', b.dataset.display)));
  settings.onChange((n) => { if (n === 'display') renderDisplay(); });
  renderDisplay();

  const input = new AudioInput();
  let detector = null;
  let raf = 0;
  let lockedString = null;
  let lastHit = 0;
  let smoothCents = 0;
  const recent = [];

  // --- Afinações ---
  TUNINGS.forEach((tu) => els.tuning.add(new Option(t(tu.label), tu.id)));
  els.tuning.value = settings.get('tuning');
  els.tuning.addEventListener('change', () => {
    settings.set('tuning', els.tuning.value);
    lockedString = null;
    renderStrings();
    reset();
  });

  const currentTuning = () => getTuning(settings.get('tuning'), settings.get('capo'));
  const label = (midi) => noteLabel(midi, settings.get('noteStyle'), settings.get('accidental'));

  // --- Capotraste ---
  els.capo.add(new Option(t('Sem capo'), 0));
  for (let i = 1; i <= 12; i++) els.capo.add(new Option(t('Capo {n}', { n: i }), i));
  els.capo.value = settings.get('capo');
  els.capo.addEventListener('change', () => settings.set('capo', Number(els.capo.value)));

  function renderStrings(active = null) {
    const tu = currentTuning();
    els.strings.hidden = !tu.strings.length;
    els.capo.hidden = !tu.strings.length;
    els.strings.replaceChildren(...tu.midis.map((m, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'string';
      b.innerHTML = `${label(m)}<sub>${Math.floor(m / 12) - 1}</sub>`;
      b.title = lockedString === i ? t('Corda fixada (toca para voltar ao automático)') : t('Toca para fixar esta corda');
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
    strobe.update(null, false);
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
    if (!input.running || !input.analyser) return;
    const now = performance.now();
    const buf = input.read();

    // Nível de entrada (para ver se o som está a chegar).
    let peak = 0;
    for (let i = 0; i < buf.length; i += 2) {
      const v = buf[i];
      if (Math.abs(v) > peak) peak = Math.abs(v);
    }
    // Proteção: áudio "morto" (só zeros) durante ~2 s => reinicia o microfone.
    if (peak === 0) {
      if (++silentFrames === 120) restartHard();
    } else {
      silentFrames = 0;
      hardRestarts = 0;
    }
    const db = 20 * Math.log10(peak || 1e-7);
    els.level.style.width = `${Math.max(0, Math.min(100, ((db + 60) / 60) * 100))}%`;

    const res = detector.detect(buf);

    if (res && res.clarity > 0.6) {
      recent.push(res.freq);
      if (recent.length > 5) recent.shift();
      const freq = median(recent);
      const a = analyse(freq, currentTuning(), settings.get('a4'), lockedString);
      document.dispatchEvent(new CustomEvent('tuner-pitch', { detail: { freq: res.freq } }));

      // Suaviza o ponteiro sem atrasar demasiado.
      smoothCents = Math.abs(a.cents - smoothCents) > 30 ? a.cents : smoothCents * 0.6 + a.cents * 0.4;
      lastHit = now;

      els.note.textContent = label(a.target);
      els.octave.textContent = a.octave;
      const rounded = Math.round(smoothCents);
      els.cents.textContent = rounded === 0 ? '0 cents' : `${rounded > 0 ? '+' : '−'}${Math.abs(rounded)} cents`;
      els.freq.textContent = `${hz(freq)} Hz → ${hz(a.targetFreq)} Hz`;
      els.view.classList.add('detected');
      els.view.classList.toggle('in-tune', Math.abs(smoothCents) <= IN_TUNE_CENTS);
      setNeedle(smoothCents);
      if (settings.get('display') === 'strobe') strobe.update(a.cents, Math.abs(smoothCents) <= IN_TUNE_CENTS);
      setActiveString(a.stringIndex);
    } else if (now - lastHit > HOLD_MS && els.view.classList.contains('detected')) {
      reset();
    } else if (settings.get('display') === 'strobe' && now - lastHit > 150) {
      strobe.update(null, false);
    }
  }

  // O afinador liga-se sozinho. "wanted" = o utilizador não o pôs em pausa.
  let wanted = true;
  let silentFrames = 0;
  let hardRestarts = 0;

  function restartHard() {
    if (hardRestarts >= 2) return; // evita ciclos; o utilizador pode pausar/retomar
    hardRestarts++;
    cancelAnimationFrame(raf);
    input.stop();
    start();
  }
  let starting = false;
  const tunerVisible = () => !document.hidden && els.view.classList.contains('active');

  function renderIndicator() {
    const on = input.running;
    els.start.classList.toggle('on', on);
    els.start.classList.toggle('paused', !on && !wanted);
    els.start.textContent = on ? t('A ouvir') : wanted ? t('A ligar…') : t('Em pausa · toca para retomar');
    els.start.title = on ? t('Toca para pausar') : '';
  }

  function showTapHint(show) {
    els.tapHint.hidden = !show;
    if (show) {
      // Qualquer toque no ecrã arranca o áudio (o Safari exige um toque).
      document.addEventListener('pointerdown', onAnyTap, { capture: true, once: true });
    }
  }

  function onAnyTap() {
    if (!wanted || !tunerVisible() || input.running) { els.tapHint.hidden = true; return; }
    unlockAudio(); // síncrono, dentro do toque
    start();
  }

  async function start() {
    if (starting) return;
    starting = true;
    cancelAnimationFrame(raf);
    keepAwake('tuner');
    els.message.textContent = '';
    try {
      const { sampleRate, label } = await input.start(settings.get('inputId'), 4096, { agc: settings.get('agc'), gainDb: settings.get('gainDb'), channel: settings.get('channel') });
      detector = new YinDetector(sampleRate, input.buffer.length);
      silentFrames = 0;
      showTapHint(false);
      els.message.textContent = label ? t('Entrada: {name}', { name: label }) : '';
      document.dispatchEvent(new CustomEvent('audio-permission'));
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
      // Se entretanto mudou de separador ou ficou em segundo plano, pára.
      if (!tunerVisible()) stop();
    } catch (err) {
      allowSleep('tuner');
      if (err?.name === 'AudioSuspended') {
        showTapHint(true);
      } else {
        els.message.textContent = describeError(err);
      }
    } finally {
      starting = false;
      renderIndicator();
    }
  }

  // Pausa (mantém o microfone, para o browser não voltar a pedir autorização).
  function stop() {
    cancelAnimationFrame(raf);
    input.pause();
    allowSleep('tuner');
    els.level.style.width = '0%';
    reset();
    renderIndicator();
  }

  // O indicador serve para pausar e retomar.
  els.start.addEventListener('click', () => {
    if (input.running) { wanted = false; stop(); return; }
    wanted = true;
    unlockAudio(); // tem de ser síncrono, dentro do toque (iPhone/iPad)
    start();
  });

  // Separadores: liga no Afinador, desliga no Metrónomo.
  document.addEventListener('tab-change', () => {
    if (tunerVisible()) {
      if (wanted && !input.running) { unlockAudio(); start(); }
    } else if (input.running) {
      stop();
    }
  });

  // Poupa bateria: liberta o microfone quando a app fica em segundo plano.
  // Sair da app larga sempre o microfone (no iPhone/iPad, depois de uma
  // interrupção o microfone antigo pode ficar "morto"); ao voltar, pede-o de novo.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      input.stop();
      allowSleep('tuner');
      reset();
      renderIndicator();
    } else if (tunerVisible() && wanted && !input.running) {
      start();
    }
  });

  // O sistema terminou o microfone (ex.: chamada, outra app): reinicia.
  document.addEventListener('mic-ended', () => {
    input.stop();
    if (tunerVisible() && wanted) start(); else renderIndicator();
  });

  // Trocar de entrada nas Definições reinicia o áudio.
  settings.onChange((name) => {
    if ((name === 'inputId' || name === 'agc' || name === 'channel') && input.running) start();
    if (['noteStyle', 'accidental', 'capo'].includes(name)) { els.capo.value = settings.get('capo'); renderStrings(); }
    if (name === 'gainDb') input.setGainDb(settings.get('gainDb'));
  });

  renderStrings();
  reset();
  renderIndicator();
  // Tenta arrancar logo ao abrir (no Mac costuma dar; no iPhone pede um toque).
  if (tunerVisible()) start();

  return { stop, isRunning: () => input.running };
}
