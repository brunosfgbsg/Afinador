// Metrónomo com agendamento antecipado no Web Audio (temporização precisa,
// independente de atrasos no ecrã).
import { getContext, unlockAudio, setAudioSession } from './audio.js';
import * as settings from './settings.js';
import { keepAwake, allowSleep } from './wakelock.js';
import { t } from './i18n.js';

export const BPM_MIN = 30;
export const BPM_MAX = 250;
const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD = 0.12; // segundos

export const SIGNATURES = [
  { id: '2/4', beats: 2 },
  { id: '3/4', beats: 3 },
  { id: '4/4', beats: 4 },
  { id: '5/4', beats: 5 },
  { id: '6/8', beats: 6 },
  { id: '7/8', beats: 7 },
];

export const clampBpm = (v) => Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(Number(v) || 120)));

const $ = (id) => document.getElementById(id);

export function initMetronome() {
  const els = {
    bpm: $('bpm'),
    slider: $('bpm-slider'),
    sig: $('signature'),
    accent: $('accent'),
    dots: $('beats'),
    start: $('btn-metro'),
    tap: $('btn-tap'),
    barInfo: $('bar-info'),
    flash: $('flash'),
  };

  let timer = 0;
  let raf = 0;
  let nextTime = 0;
  let beat = 0;
  let sub = 0;
  let bar = 0;
  let mutedBar = false;
  const queue = []; // {beat, sub, time, muted} para sincronizar o ecrã com o som
  let noise = null;

  const beatsPerBar = () => (SIGNATURES.find((s) => s.id === settings.get('signature')) || SIGNATURES[2]).beats;

  function noiseBuffer(ac) {
    if (!noise || noise.sampleRate !== ac.sampleRate) {
      noise = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.2), ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noise;
  }

  /** level: 2 = 1.º tempo acentuado, 1 = tempo, 0 = subdivisão */
  function playSound(time, level) {
    const ac = getContext();
    const vol = [0.25, 0.55, 0.9][level];
    const out = ac.createGain();
    out.connect(ac.destination);
    const sound = settings.get('sound');

    if (sound === 'hihat') {
      const src = ac.createBufferSource();
      src.buffer = noiseBuffer(ac);
      const hp = ac.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = level === 2 ? 6000 : 8000;
      const len = level === 2 ? 0.09 : 0.045;
      out.gain.setValueAtTime(vol, time);
      out.gain.exponentialRampToValueAtTime(0.0001, time + len);
      src.connect(hp).connect(out);
      src.start(time);
      src.stop(time + len + 0.01);
      return;
    }

    const osc = ac.createOscillator();
    if (sound === 'wood') {
      // Bloco de madeira: tom curto com queda rápida de altura.
      const f = [700, 950, 1250][level];
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f * 1.25, time);
      osc.frequency.exponentialRampToValueAtTime(f, time + 0.02);
      out.gain.setValueAtTime(0.0001, time);
      out.gain.exponentialRampToValueAtTime(vol, time + 0.001);
      out.gain.exponentialRampToValueAtTime(0.0001, time + 0.06);
    } else {
      osc.frequency.value = [880, 1100, 1760][level];
      out.gain.setValueAtTime(0.0001, time);
      out.gain.exponentialRampToValueAtTime(vol, time + 0.001);
      out.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
    }
    osc.connect(out);
    osc.start(time);
    osc.stop(time + 0.08);
  }

  function startOfBar() {
    // Treino: sobe o BPM a cada N compassos.
    if (bar > 0 && settings.get('rampOn') && bar % settings.get('rampBars') === 0) {
      const next = Math.min(settings.get('rampMax'), settings.get('bpm') + settings.get('rampStep'));
      if (next !== settings.get('bpm')) settings.set('bpm', clampBpm(next));
    }
    // Treino: silencia compassos ao acaso (nunca o primeiro nem dois seguidos).
    mutedBar = bar > 0 && !mutedBar && settings.get('muteOn') && Math.random() * 100 < settings.get('mutePct');
    bar++;
  }

  function scheduler() {
    const ac = getContext();
    while (nextTime < ac.currentTime + SCHEDULE_AHEAD) {
      const subs = Number(settings.get('subdivision')) || 1;
      if (beat === 0 && sub === 0) startOfBar();
      const level = sub > 0 ? 0 : (beat === 0 && settings.get('accent') ? 2 : 1);
      if (!mutedBar) playSound(nextTime, level);
      queue.push({ beat, sub, time: nextTime, muted: mutedBar, bar });
      nextTime += 60 / settings.get('bpm') / subs;
      sub += 1;
      if (sub >= subs) {
        sub = 0;
        beat = (beat + 1) % beatsPerBar();
      }
    }
  }

  function draw() {
    raf = requestAnimationFrame(draw);
    const now = getContext().currentTime;
    let current = null;
    while (queue.length && queue[0].time <= now) current = queue.shift();
    if (current && current.sub === 0) {
      [...els.dots.children].forEach((d, i) => {
        d.classList.toggle('on', i === current.beat);
        d.classList.toggle('accent', i === current.beat && i === 0 && settings.get('accent'));
        d.classList.toggle('muted', current.muted);
      });
      els.barInfo.textContent = t('Compasso {n}', { n: current.bar }) + (current.muted ? t(' · silêncio') : '');
      if (current.beat === 0 && settings.get('flash') && !current.muted) {
        els.flash.classList.remove('go');
        void els.flash.offsetWidth; // reinicia a animação
        els.flash.classList.add('go');
      }
    }
  }

  function renderDots() {
    els.dots.replaceChildren(...Array.from({ length: beatsPerBar() }, () => {
      const d = document.createElement('span');
      d.className = 'dot';
      return d;
    }));
  }

  function renderBpm() {
    const v = settings.get('bpm');
    els.bpm.textContent = v;
    els.slider.value = v;
  }

  async function start() {
    keepAwake('metronome');
    const ac = getContext();
    // iPhone: tocar mesmo com o botão de silêncio ligado (Safari 16.4+).
    setAudioSession('playback');
    if (ac.state !== 'running') await ac.resume();
    beat = 0;
    sub = 0;
    bar = 0;
    mutedBar = false;
    queue.length = 0;
    nextTime = ac.currentTime + 0.05;
    scheduler();
    timer = setInterval(scheduler, LOOKAHEAD_MS);
    raf = requestAnimationFrame(draw);
    els.start.textContent = t('Parar');
    els.start.classList.add('on');
  }

  function stop() {
    clearInterval(timer);
    cancelAnimationFrame(raf);
    timer = 0;
    queue.length = 0;
    allowSleep('metronome');
    setAudioSession('auto');
    [...els.dots.children].forEach((d) => d.classList.remove('on', 'accent', 'muted'));
    els.barInfo.textContent = '';
    els.start.textContent = t('Começar');
    els.start.classList.remove('on');
  }

  const setBpm = (v) => settings.set('bpm', clampBpm(v));

  // --- Controlos ---
  SIGNATURES.forEach((s) => els.sig.add(new Option(s.id, s.id)));
  els.sig.value = settings.get('signature');
  els.sig.addEventListener('change', () => {
    settings.set('signature', els.sig.value);
    beat = 0;
    sub = 0;
    renderDots();
  });

  // Subdivisão, som, flash e treino: selects/checkboxes/números ligados às definições.
  document.querySelectorAll('[data-setting]').forEach((el) => {
    const key = el.dataset.setting;
    const read = () => (el.type === 'checkbox' ? el.checked : el.type === 'number' ? Number(el.value) : el.value);
    const write = () => { if (el.type === 'checkbox') el.checked = settings.get(key); else el.value = settings.get(key); };
    write();
    el.addEventListener('change', () => {
      if (el.type === 'number') {
        const v = Math.min(Number(el.max) || 999, Math.max(Number(el.min) || 0, Math.round(Number(el.value) || 0)));
        settings.set(key, v);
        el.value = v;
      } else {
        settings.set(key, read());
      }
    });
    settings.onChange((n) => { if (n === key) write(); });
  });

  els.accent.checked = settings.get('accent');
  els.accent.addEventListener('change', () => settings.set('accent', els.accent.checked));

  els.slider.min = BPM_MIN;
  els.slider.max = BPM_MAX;
  els.slider.addEventListener('input', () => setBpm(els.slider.value));
  document.querySelectorAll('.bpm-step').forEach((b) => {
    b.addEventListener('click', () => setBpm(settings.get('bpm') + Number(b.dataset.step)));
  });

  // Tap tempo: média dos últimos toques.
  let taps = [];
  els.tap.addEventListener('click', () => {
    const now = performance.now();
    taps = taps.filter((t) => now - t < 2500);
    taps.push(now);
    if (taps.length >= 2) {
      const gaps = taps.slice(1).map((t, i) => t - taps[i]);
      const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      setBpm(60000 / avg);
    }
    if (taps.length > 6) taps.shift();
  });

  els.start.addEventListener('click', () => {
    if (timer) { stop(); return; }
    unlockAudio(); // síncrono, dentro do toque (iPhone/iPad)
    start();
  });

  settings.onChange((name) => { if (name === 'bpm') renderBpm(); });
  // Ao sair da app o motor de áudio é fechado: pára o metrónomo.
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) stop(); });

  renderBpm();
  renderDots();
  return { stop, isRunning: () => !!timer };
}
