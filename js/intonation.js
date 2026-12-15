// Modo entoação: compara a corda solta com o 12.º traste para regular a sela.
// 1) toca a corda solta, 2) toca a mesma corda no 12.º traste (harmónico não!).
// Se o 12.º traste soar alto, a corda está curta: afastar a sela do braço.
import { freqToMidi, noteLabel } from './notes.js';
import * as settings from './settings.js';
import { t, LANG } from './i18n.js';

const SAMPLES = 24;       // leituras estáveis por passo (~0,4 s)
const OK_CENTS = 2;

const $ = (id) => document.getElementById(id);

export function initIntonation() {
  const els = {
    panel: $('intonation'), open: $('btn-intonation'), close: $('into-close'),
    restart: $('into-restart'), step: $('into-step'), bar: $('into-bar'), result: $('into-result'),
    view: $('view-tuner'),
  };
  let state = 'idle'; // 'open' | 'fret12' | 'done'
  let target = null;
  let readings = [];
  let openCents = 0;

  const lab = (m) => `${noteLabel(m, settings.get('noteStyle'), settings.get('accidental'))}${Math.floor(m / 12) - 1}`;
  const fmt = (c) => `${c >= 0 ? '+' : '−'}${Math.abs(c).toFixed(1).replace('.', LANG === 'en' ? '.' : ',')} cents`;
  const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

  function setStep(text, progress = 0) {
    els.step.textContent = text;
    els.bar.style.width = `${Math.round(progress * 100)}%`;
  }

  function begin() {
    state = 'open';
    target = null;
    readings = [];
    els.result.textContent = '';
    els.result.className = 'into-result';
    setStep(t('1/2 · Toca a corda solta e deixa soar.'));
  }

  function finish(fretCents) {
    state = 'done';
    const diff = fretCents - openCents;
    setStep(t('Resultado'), 1);
    let advice;
    if (diff > OK_CENTS) {
      advice = t('O 12.º traste está alto: a corda está curta. Afasta a sela do braço (para trás) e repete.');
      els.result.classList.add('warn');
    } else if (diff < -OK_CENTS) {
      advice = t('O 12.º traste está baixo: a corda está comprida. Aproxima a sela do braço (para a frente) e repete.');
      els.result.classList.add('warn');
    } else {
      advice = t('Entoação certa nesta corda.');
      els.result.classList.add('ok');
    }
    els.result.innerHTML = `${t('Solta')} (${lab(target)}): ${fmt(openCents)}<br>${t('12.º traste')} (${lab(target + 12)}): ${fmt(fretCents)}<br><strong>${t('Diferença')}: ${fmt(diff)}</strong><br>${advice}<br><small>${t('Afina primeiro a corda solta para perto de 0 e confirma que tocas a nota pisada, não o harmónico.')}</small>`;
  }

  document.addEventListener('tuner-pitch', (e) => {
    if (state !== 'open' && state !== 'fret12') return;
    const midi = freqToMidi(e.detail.freq, settings.get('a4'));
    if (state === 'open' && target == null) target = Math.round(midi);
    const want = state === 'open' ? target : target + 12;
    const cents = (midi - want) * 100;
    if (Math.abs(cents) > 50) { readings = []; setStep(state === 'open' ? t('1/2 · Toca a corda solta e deixa soar.') : t('2/2 · Agora toca {n} no 12.º traste da mesma corda.', { n: lab(target + 12) }), 0); return; }
    readings.push(cents);
    setStep(state === 'open' ? t('1/2 · A medir {n}…', { n: lab(target) }) : t('2/2 · A medir {n}…', { n: lab(target + 12) }), readings.length / SAMPLES);
    if (readings.length >= SAMPLES) {
      const m = median(readings);
      readings = [];
      if (state === 'open') {
        openCents = m;
        state = 'fret12';
        setStep(t('2/2 · Agora toca {n} no 12.º traste da mesma corda.', { n: lab(target + 12) }), 0);
      } else {
        finish(m);
      }
    }
  });

  els.open.addEventListener('click', () => {
    els.panel.hidden = false;
    els.view.classList.add('into-on');
    if (!document.getElementById('btn-start').classList.contains('on')) document.getElementById('btn-start').click();
    begin();
  });
  els.restart.addEventListener('click', begin);
  els.close.addEventListener('click', () => { els.panel.hidden = true; els.view.classList.remove('into-on'); state = 'idle'; });
}
