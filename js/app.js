import { VERSION } from './version.js';
import * as settings from './settings.js';
import { checkForUpdates, autoCheck, applyUpdate } from './updater.js';
import { CHANGELOG } from './changelog.js';
import { initShortcuts } from './shortcuts.js';
import { initTuner } from './tuner.js';
import { initMetronome } from './metronome.js';
import { initPiano } from './piano.js';
import { initIntonation } from './intonation.js';
import { listInputs } from './audio.js';
import { t, LANG, translateDom } from './i18n.js';

translateDom();

// --- Separadores ---
const tabs = document.querySelectorAll('.tab');
tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabs.forEach((t) => t.classList.toggle('active', t === tab));
    document.querySelectorAll('.view').forEach((v) => {
      v.classList.toggle('active', v.id === tab.dataset.view);
    });
    document.dispatchEvent(new CustomEvent('tab-change', { detail: tab.dataset.view }));
  });
});

// --- Definições ---
const dialog = document.getElementById('settings');
const a4Input = document.getElementById('a4');
const statusEl = document.getElementById('update-status');
const updateBtn = document.getElementById('btn-update');

document.getElementById('version').textContent = VERSION;
document.getElementById('credits-text').textContent = `Afinador ${VERSION} · Designed and Developed by Bruno S. Gonçalves`; // sempre igual, em qualquer idioma;

document.getElementById('btn-settings').addEventListener('click', () => {
  refreshInputs();
  statusEl.textContent = '';
  statusEl.className = 'status';
  dialog.showModal();
});

// Fecha ao tocar fora da folha.
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close();
});

function renderA4() {
  const v = settings.get('a4');
  a4Input.value = v;
  document.querySelectorAll('.a4-label').forEach((el) => {
    el.textContent = v;
    // Só mostra a linha "Lá = …" no afinador quando não é o habitual 440 Hz.
    el.parentElement.classList.toggle('default-a4', v === 440);
  });
}

function setA4(value) {
  settings.set('a4', settings.clampA4(value));
}

a4Input.addEventListener('change', () => setA4(a4Input.value));
document.querySelectorAll('.step').forEach((btn) => {
  btn.addEventListener('click', () => setA4(settings.get('a4') + Number(btn.dataset.step)));
});
document.getElementById('a4-reset').addEventListener('click', () => setA4(440));
settings.onChange((name) => { if (name === 'a4') renderA4(); });
renderA4();

updateBtn.addEventListener('click', async () => {
  updateBtn.disabled = true;
  await checkForUpdates((msg, kind) => {
    statusEl.textContent = msg;
    statusEl.className = `status ${kind || ''}`;
  });
  updateBtn.disabled = false;
});

// --- Entrada áudio ---
const inputSelect = document.getElementById('input-select');

async function refreshInputs() {
  let inputs = [];
  try { inputs = await listInputs(); } catch { /* sem suporte */ }
  const current = settings.get('inputId');
  inputSelect.replaceChildren(new Option(t('Por omissão do sistema'), ''));
  inputs
    .filter((d) => d.id && d.id !== 'default' && d.id !== 'communications')
    .forEach((d) => inputSelect.add(new Option(d.label, d.id)));
  inputSelect.value = [...inputSelect.options].some((o) => o.value === current) ? current : '';
}

const gainInput = document.getElementById('gain');
const gainValue = document.getElementById('gain-value');
const agcInput = document.getElementById('agc');
function renderAudioSettings() {
  gainInput.value = settings.get('gainDb');
  gainValue.textContent = `+${settings.get('gainDb')} dB`;
  agcInput.checked = settings.get('agc');
}
gainInput.addEventListener('input', () => settings.set('gainDb', Number(gainInput.value)));
agcInput.addEventListener('change', () => settings.set('agc', agcInput.checked));
settings.onChange((n) => { if (n === 'gainDb' || n === 'agc') renderAudioSettings(); });
renderAudioSettings();

inputSelect.addEventListener('change', () => settings.set('inputId', inputSelect.value));
document.addEventListener('audio-permission', refreshInputs);
navigator.mediaDevices?.addEventListener?.('devicechange', refreshInputs);
refreshInputs();

// --- Preferências simples (selects ligados a uma definição) ---
[['theme', 'theme'], ['lang', 'lang'], ['note-style', 'noteStyle'], ['accidental', 'accidental'], ['channel', 'channel']].forEach(([id, key]) => {
  const el = document.getElementById(id);
  el.value = settings.get(key);
  el.addEventListener('change', () => settings.set(key, el.value));
});

// --- Tema e modo palco ---
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const t = settings.get('theme');
  const theme = t === 'auto' ? (darkQuery.matches ? 'dark' : 'light') : t;
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name=theme-color]').content = theme === 'light' ? '#f5f7fa' : '#111418';
}
darkQuery.addEventListener?.('change', applyTheme);
const stageBtn = document.getElementById('btn-stage');
function applyStage() {
  document.body.classList.toggle('stage', settings.get('stage'));
  stageBtn.classList.toggle('active', settings.get('stage'));
}
stageBtn.addEventListener('click', () => settings.set('stage', !settings.get('stage')));
settings.onChange((n) => {
  if (n === 'theme') applyTheme();
  if (n === 'stage') applyStage();
  if (n === 'lang') location.reload();
});
applyTheme();
applyStage();

// --- Afinador e metrónomo ---
initTuner();
initMetronome();
initPiano();
initIntonation();

// --- Novidades ---
const newsDialog = document.getElementById('news');
const newsBody = document.getElementById('news-body');

function showNews(onlyNew = false) {
  const seen = localStorage.getItem('afinador.seenVersion');
  let entries = CHANGELOG;
  if (onlyNew) {
    const idx = CHANGELOG.findIndex((e) => e.version === seen);
    entries = idx === -1 ? CHANGELOG.slice(0, 1) : CHANGELOG.slice(0, idx);
  }
  newsBody.replaceChildren(...entries.map((e) => {
    const sec = document.createElement('section');
    const h = document.createElement('h3');
    h.textContent = e.version;
    const ul = document.createElement('ul');
    ((LANG === 'en' && e.en) || e.items).forEach((txt) => { const li = document.createElement('li'); li.textContent = txt; ul.append(li); });
    sec.append(h, ul);
    return sec;
  }));
  if (dialog.open) dialog.close();
  newsDialog.showModal();
  localStorage.setItem('afinador.seenVersion', VERSION);
}

document.getElementById('btn-news').addEventListener('click', () => showNews(false));
newsDialog.addEventListener('click', (e) => { if (e.target === newsDialog) newsDialog.close(); });

// Depois de atualizar, mostra o que mudou (só uma vez por versão).
{
  const seen = localStorage.getItem('afinador.seenVersion');
  if (!seen) localStorage.setItem('afinador.seenVersion', VERSION); // primeira utilização
  else if (seen !== VERSION) showNews(true);
}

// --- Aviso de nova versão ao abrir ---
const banner = document.getElementById('update-banner');
const bannerText = document.getElementById('update-banner-text');
const bannerGo = document.getElementById('update-banner-go');
let pendingVersion = null;

async function checkBanner() {
  const remote = await autoCheck();
  if (!remote || sessionStorage.getItem('afinador.dismissed') === remote) return;
  pendingVersion = remote;
  bannerText.textContent = t('Nova versão {v} disponível.', { v: remote });
  banner.hidden = false;
}

bannerGo.addEventListener('click', async () => {
  bannerGo.disabled = true;
  await applyUpdate(pendingVersion, (msg) => { bannerText.textContent = msg; });
  bannerGo.disabled = false;
});
document.getElementById('update-banner-close').addEventListener('click', () => {
  banner.hidden = true;
  if (pendingVersion) sessionStorage.setItem('afinador.dismissed', pendingVersion);
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkBanner(); });
checkBanner();

// --- Atalhos de teclado ---
initShortcuts();

// --- Service worker (funcionar offline e atualizações) ---
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch((err) => {
      console.warn('Service worker não registado:', err);
    });
  });
}
