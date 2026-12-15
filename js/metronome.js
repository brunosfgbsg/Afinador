// Metrónomo com agendamento antecipado no Web Audio (temporização precisa,
// independente de atrasos no ecrã).
import { getContext, unlockAudio } from './audio.js';
import * as settings from './settings.js';
import { keepAwake, allowSleep } from './wakelock.js';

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
  };

  let timer = 0;
  let raf = 0;
  let nextTime = 0;
  let beat = 0;
  const queue = []; // {beat, time} para sincronizar o ecrã com o som

  const beatsPerBar = () => (SIGNATURES.find((s) => s.id === settings.get('signature')) || SIGNATURES[2]).beats;

  function click(time, accent) {
    const ac = getContext();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.frequency.value = accent ? 1760 : 1100;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(accent ? 0.9 : 0.55, time + 0.001);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
    osc.connect(gain).connect(ac.destination);
    osc.start(time);
    osc.stop(time + 0.06);
  }

  function scheduler() {
    const ac = getContext();
    while (nextTime < ac.currentTime + SCHEDULE_AHEAD) {
      const accent = beat === 0 && settings.get('accent');
      click(nextTime, accent);
      queue.push({ beat, time: nextTime });
      nextTime += 60 / settings.get('bpm');
      beat = (beat + 1) % beatsPerBar();
    }
  }

  function draw() {
    raf = requestAnimationFrame(draw);
    const now = getContext().currentTime;
    let current = null;
    while (queue.length && queue[0].time <= now) current = queue.shift();
    if (current) {
      [...els.dots.children].forEach((d, i) => {
        d.classList.toggle('on', i === current.beat);
        d.classList.toggle('accent', i === current.beat && i === 0 && settings.get('accent'));
      });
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
    if (navigator.audioSession) {
      try { navigator.audioSession.type = 'playback'; } catch { /* ignora */ }
    }
    if (ac.state !== 'running') await ac.resume();
    beat = 0;
    queue.length = 0;
    nextTime = ac.currentTime + 0.05;
    scheduler();
    timer = setInterval(scheduler, LOOKAHEAD_MS);
    raf = requestAnimationFrame(draw);
    els.start.textContent = 'Parar';
    els.start.classList.add('on');
  }

  function stop() {
    clearInterval(timer);
    cancelAnimationFrame(raf);
    timer = 0;
    queue.length = 0;
    allowSleep('metronome');
    if (navigator.audioSession) {
      try { navigator.audioSession.type = 'auto'; } catch { /* ignora */ }
    }
    [...els.dots.children].forEach((d) => d.classList.remove('on', 'accent'));
    els.start.textContent = 'Começar';
    els.start.classList.remove('on');
  }

  const setBpm = (v) => settings.set('bpm', clampBpm(v));

  // --- Controlos ---
  SIGNATURES.forEach((s) => els.sig.add(new Option(s.id, s.id)));
  els.sig.value = settings.get('signature');
  els.sig.addEventListener('change', () => {
    settings.set('signature', els.sig.value);
    beat = 0;
    renderDots();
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

  renderBpm();
  renderDots();
  return { stop, isRunning: () => !!timer };
}
